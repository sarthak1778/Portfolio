// Structured LinkedIn Sync Endpoint & GitHub API Ingestor
// Path: /api/sync-linkedin
// Hardened with crypto.timingSafeEqual, rate limiting, and strict input validation

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cache = require('./lib/cache');

const DATA_FILE = path.join(__dirname, '..', 'data', 'linkedin-activity.json');
const GITHUB_REPO = process.env.GITHUB_REPO || 'sarthak1778/Portfolio';
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || 'main';

/**
 * In-memory sliding-window rate limiter
 * NOTE ON SERVERLESS: In stateless serverless environments (e.g., Vercel Lambda/Edge),
 * each instance maintains its own in-memory state. While this provides immediate protection
 * against high-frequency bursts hitting a warm container, an external distributed store
 * (such as Upstash Redis) is recommended for globally synchronized distributed rate limiting.
 */
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 6;     // Max 6 sync attempts per window per IP

function isRateLimited(clientIp) {
  const now = Date.now();
  const clientData = rateLimitMap.get(clientIp) || { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };

  if (now > clientData.resetAt) {
    clientData.count = 0;
    clientData.resetAt = now + RATE_LIMIT_WINDOW_MS;
  }

  clientData.count += 1;
  rateLimitMap.set(clientIp, clientData);

  // Periodically sweep expired entries (max 500 items)
  if (rateLimitMap.size > 500) {
    for (const [ip, data] of rateLimitMap.entries()) {
      if (now > data.resetAt) rateLimitMap.delete(ip);
    }
  }

  return clientData.count > RATE_LIMIT_MAX_REQUESTS;
}

/**
 * Constant-time safe string comparison preventing timing attacks.
 * Rejects length mismatches and non-string inputs safely.
 */
function safeTimingEqual(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string') {
    return false;
  }
  const bufProvided = Buffer.from(provided, 'utf-8');
  const bufExpected = Buffer.from(expected, 'utf-8');

  if (bufProvided.length !== bufExpected.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufProvided, bufExpected);
}

/**
 * Strict Payload Validation
 * - title: 1 to 120 chars
 * - description: 1 to 2000 chars
 * - url: must be valid https:// URL
 * - technologies: max 10 strings, each <= 40 chars
 * - type: enum ['post', 'milestone', 'certification', 'project']
 */
const ALLOWED_TYPES = ['post', 'milestone', 'certification', 'project'];

function validatePayload(update) {
  const errors = [];

  if (!update || typeof update !== 'object') {
    return { valid: false, errors: ['Payload must be a JSON object'] };
  }

  const title = typeof update.title === 'string' ? update.title.trim() : '';
  const description = typeof update.description === 'string' ? update.description.trim() : '';

  if (!title || title.length > 120) {
    errors.push('Title is required and must be between 1 and 120 characters.');
  }

  if (!description || description.length > 2000) {
    errors.push('Description is required and must be between 1 and 2000 characters.');
  }

  // Type validation
  const type = (update.type || 'post').toLowerCase().trim();
  if (!ALLOWED_TYPES.includes(type)) {
    errors.push(`Invalid type "${type}". Allowed types: ${ALLOWED_TYPES.join(', ')}.`);
  }

  // URL validation (must be HTTPS only)
  let directUrl = (update.url || '').trim();
  if (directUrl) {
    try {
      const parsed = new URL(directUrl);
      if (parsed.protocol !== 'https:') {
        errors.push('URL must use secure HTTPS protocol only.');
      }
    } catch (e) {
      errors.push('Invalid URL format.');
    }
  } else {
    // Fallback safe HTTPS URLs based on category
    if (type === 'certification') {
      directUrl = 'https://www.linkedin.com/in/sarthak-choudhary-455098293/details/certifications/';
    } else if (type === 'milestone') {
      directUrl = 'https://www.linkedin.com/in/sarthak-choudhary-455098293/details/honors/';
    } else {
      directUrl = 'https://www.linkedin.com/in/sarthak-choudhary-455098293/recent-activity/all/';
    }
  }

  // Technologies / tags validation
  let technologies = [];
  if (Array.isArray(update.technologies)) {
    technologies = update.technologies;
  } else if (typeof update.technologies === 'string') {
    technologies = update.technologies.split(',').map(s => s.trim()).filter(Boolean);
  } else if (typeof update.tags === 'string') {
    technologies = update.tags.split(',').map(s => s.trim()).filter(Boolean);
  }

  if (technologies.length > 10) {
    errors.push('Technologies list cannot exceed 10 items.');
  }

  const sanitizedTechs = technologies.slice(0, 10).map(t => String(t).trim().slice(0, 40)).filter(Boolean);
  if (sanitizedTechs.length === 0) {
    sanitizedTechs.push('LinkedIn', 'Engineering');
  }

  // Engagement validation (optional numeric values)
  let engagement = null;
  if (update.engagement && typeof update.engagement === 'object') {
    engagement = {
      reactions: Math.max(0, parseInt(update.engagement.reactions, 10) || 0),
      comments: Math.max(0, parseInt(update.engagement.comments, 10) || 0)
    };
  } else if (update.reactions !== undefined) {
    engagement = {
      reactions: Math.max(0, parseInt(update.reactions, 10) || 0),
      comments: Math.max(0, parseInt(update.comments, 10) || 0)
    };
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      title,
      description,
      type,
      url: directUrl,
      technologies: sanitizedTechs,
      engagement
    }
  };
}

/**
 * Commit updated file directly to GitHub repository via REST API
 * Uses fine-grained personal access token with contents:write permission.
 */
async function commitToGitHub(filePath, updatedContent, commitMessage, token) {
  const url = `https://api.github.com/repos/${GITHUB_REPO}/contents/${filePath}?ref=${GITHUB_BRANCH}`;
  const headers = {
    'Authorization': `Bearer ${token.trim()}`,
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'Sarthak-Portfolio-Sync/2.0'
  };

  // 1. Get current file sha
  const getRes = await fetch(url, { headers });
  if (!getRes.ok) {
    throw new Error(`GitHub get file failed (HTTP ${getRes.status}): ${await getRes.text()}`);
  }
  const fileData = await getRes.json();
  const sha = fileData.sha;

  // 2. Commit updated content
  const base64Content = Buffer.from(updatedContent, 'utf-8').toString('base64');
  const putRes = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${filePath}`, {
    method: 'PUT',
    headers: {
      ...headers,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      message: commitMessage,
      content: base64Content,
      sha,
      branch: GITHUB_BRANCH
    })
  });

  if (!putRes.ok) {
    throw new Error(`GitHub commit failed (HTTP ${putRes.status}): ${await putRes.text()}`);
  }

  return await putRes.json();
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Sync-Secret');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  // Apply rate limiting
  const clientIp = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket?.remoteAddress || 'unknown-client';
  if (isRateLimited(clientIp)) {
    res.statusCode = 429;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Retry-After', '60');
    return res.end(JSON.stringify({
      status: 'error',
      message: 'Rate limit exceeded: Maximum 6 sync attempts per minute. Please try again shortly.'
    }));
  }

  // GET: Return current synced records and sync engine diagnostics (sanitized, zero secrets)
  if (req.method === 'GET') {
    try {
      let items = [];
      if (fs.existsSync(DATA_FILE)) {
        items = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.end(JSON.stringify({
        status: 'ok',
        count: items.length,
        githubTokenConfigured: Boolean(process.env.GITHUB_TOKEN),
        syncSecretConfigured: Boolean(process.env.SYNC_SECRET),
        repo: GITHUB_REPO,
        branch: GITHUB_BRANCH,
        lastSync: items.length > 0 ? items[0].date : new Date().toISOString(),
        items
      }, null, 2));
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ status: 'error', message: err.message }));
    }
  }

  // POST: Ingest new LinkedIn update (from Webhook or Quick-Sync UI)
  if (req.method === 'POST') {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const syncSecret = req.headers['x-sync-secret'] || parsedUrl.searchParams.get('secret');

    // Strict authentication: Read ONLY from process.env.SYNC_SECRET (NO hardcoded fallback)
    const expectedSecret = process.env.SYNC_SECRET;
    if (!expectedSecret) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({
        status: 'error',
        message: 'Server configuration error: SYNC_SECRET environment variable is not set.'
      }));
    }

    // Timing-safe constant-time authentication check
    if (!safeTimingEqual(syncSecret, expectedSecret)) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({
        status: 'unauthorized',
        message: 'Invalid or missing synchronization secret authentication.'
      }));
    }

    let body = '';
    req.on('data', chunk => {
      body += chunk;
      // Safeguard against oversized payloads (> 50KB)
      if (body.length > 50000) {
        res.statusCode = 413;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ status: 'error', message: 'Payload too large.' }));
        req.destroy();
      }
    });

    req.on('end', async () => {
      try {
        let payload = {};
        try {
          payload = JSON.parse(body || '{}');
        } catch (e) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify({ status: 'bad_request', message: 'Malformed JSON payload.' }));
        }

        const rawUpdate = payload.update || payload;
        const validation = validatePayload(rawUpdate);

        if (!validation.valid) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          return res.end(JSON.stringify({
            status: 'bad_request',
            message: 'Validation failed',
            errors: validation.errors
          }));
        }

        const validData = validation.data;
        const nowIso = new Date().toISOString();

        const newItem = {
          id: `li-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
          source: 'linkedin',
          sourceType: 'verified-feed',
          type: validData.type,
          title: validData.title,
          description: validData.description,
          url: validData.url,
          date: nowIso,
          timestamp: nowIso,
          category: validData.type === 'certification' ? 'certifications' : (validData.type === 'milestone' ? 'milestones' : 'achievements'),
          technologies: validData.technologies,
          metadata: {
            author: 'Sarthak Choudhary',
            handle: '@sarthak-choudhary',
            engagement: validData.engagement,
            source: 'authenticated-sync',
            syncedAt: nowIso
          }
        };

        // Load existing items
        let existing = [];
        if (fs.existsSync(DATA_FILE)) {
          try {
            existing = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
          } catch (e) {
            existing = [];
          }
        }

        // Deduplicate
        existing = existing.filter(item => {
          if (validData.url && item.url && item.url === validData.url && !validData.url.includes('recent-activity')) {
            return false;
          }
          if (item.id === newItem.id) return false;
          return true;
        });

        // Insert at beginning of feed
        existing.unshift(newItem);
        const formattedJson = JSON.stringify(existing, null, 2);

        let githubCommitted = false;
        let commitResult = null;

        // If GITHUB_TOKEN is available, commit directly to GitHub repository
        const token = process.env.GITHUB_TOKEN;
        if (token) {
          try {
            commitResult = await commitToGitHub(
              'data/linkedin-activity.json',
              formattedJson,
              `chore(feed): sync LinkedIn update: "${newItem.title.slice(0, 48)}"`,
              token
            );
            githubCommitted = true;
          } catch (ghErr) {
            console.error('[Sync Error] GitHub API commit failed:', ghErr.message);
          }
        }

        // Also write to local file if available
        try {
          fs.writeFileSync(DATA_FILE, formattedJson, 'utf-8');
        } catch (fileErr) {
          // If in read-only environment, ignore
        }

        // Invalidate in-memory caches
        cache.del('linkedin_activity');
        cache.del('all_activity_feed');

        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({
          status: 'ok',
          message: githubCommitted
            ? 'LinkedIn update committed to GitHub repo; Vercel deployment triggered!'
            : 'LinkedIn update saved locally to data/linkedin-activity.json',
          githubCommitted,
          commitSha: commitResult?.commit?.sha || null,
          item: newItem,
          totalItems: existing.length
        }));
      } catch (err) {
        console.error('[Sync Error] Handler exception:', err);
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify({ status: 'error', message: err.message }));
      }
    });
  }
};
