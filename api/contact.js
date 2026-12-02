// Serverless Contact Form Handler (/api/contact)
// Validates contact inquiries and dispatches via Resend REST API when RESEND_API_KEY is configured.
// When unconfigured, returns HTTP 503 with { configured: false, mode: 'mailto-fallback' } so the frontend
// can transparently hand off a pre-filled email draft to the visitor's mail client.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BODY_BYTES = 16 * 1024;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const rateLimitMap = new Map();

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function isRateLimited(ip) {
  const now = Date.now();
  const entry = rateLimitMap.get(ip) || { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + RATE_LIMIT_WINDOW_MS;
  }
  entry.count += 1;
  rateLimitMap.set(ip, entry);

  if (rateLimitMap.size > 500) {
    for (const [k, v] of rateLimitMap.entries()) {
      if (now > v.resetAt) rateLimitMap.delete(k);
    }
  }
  return entry.count > RATE_LIMIT_MAX_REQUESTS;
}

function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      raw += chunk.toString('utf8');
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (_) {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function validateContactInput(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 120) : 'General Inquiry';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const website = typeof body.website === 'string' ? body.website.trim() : '';

  if (website) {
    return { honeypot: true };
  }
  if (name.length < 2 || name.length > 100) {
    return { error: 'Please provide your name (2 to 100 characters).' };
  }
  if (!EMAIL_RE.test(email) || email.length > 200) {
    return { error: 'Please provide a valid email address.' };
  }
  if (message.length < 10 || message.length > 4000) {
    return { error: 'Please provide a message between 10 and 4000 characters.' };
  }

  return {
    data: {
      name,
      email,
      topic: topic || 'General Inquiry',
      message
    }
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed. Use POST.' });
  }

  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    return sendJson(res, 429, {
      ok: false,
      error: 'Too many requests. Please wait a minute or email directly.'
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    if (err.message === 'PAYLOAD_TOO_LARGE') {
      return sendJson(res, 413, { ok: false, error: 'Request payload is too large.' });
    }
    return sendJson(res, 400, { ok: false, error: 'Invalid JSON request body.' });
  }

  const validation = validateContactInput(body);
  if (validation.honeypot) {
    return sendJson(res, 200, { ok: true, mode: 'filtered' });
  }
  if (validation.error) {
    return sendJson(res, 400, { ok: false, error: validation.error });
  }

  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    return sendJson(res, 200, {
      ok: false,
      configured: false,
      mode: 'mailto-fallback',
      message: 'Server email dispatch is not configured; falling back to email client draft.'
    });
  }

  const toEmail = (process.env.CONTACT_TO_EMAIL || 'sarthakchoudhary1778@gmail.com').trim();
  const fromEmail = (process.env.CONTACT_FROM_EMAIL || 'onboarding@resend.dev').trim();
  const { name, email, topic, message } = validation.data;

  try {
    const upstream = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject: `[Portfolio Inquiry] ${topic} - from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\nMessage:\n${message}\n\n---\nSent via sarthak-choudhary.vercel.app contact API.`
      })
    });

    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return sendJson(res, 502, {
        ok: false,
        configured: true,
        mode: 'mailto-fallback',
        error: result.message || 'Upstream email service failed.'
      });
    }

    return sendJson(res, 200, {
      ok: true,
      configured: true,
      mode: 'email-api',
      id: result.id || null
    });
  } catch (err) {
    return sendJson(res, 502, {
      ok: false,
      configured: true,
      mode: 'mailto-fallback',
      error: 'Network error communicating with email service.'
    });
  }
};
