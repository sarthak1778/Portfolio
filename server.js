// Zero-dependency local development server
// Serves static files and mounts Vercel serverless API handlers from /api/*

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8'
};

// Route mapping for /api
const API_ROUTES = {
  '/api/activity': require('./api/activity'),
  '/api/certifications': require('./api/certifications'),
  '/api/contact': require('./api/contact'),
  '/api/github': require('./api/github'),
  '/api/sync-linkedin': require('./api/sync-linkedin')
};

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // Check API route
  const apiHandler = API_ROUTES[pathname];
  if (apiHandler) {
    try {
      await apiHandler(req, res);
    } catch (err) {
      console.error(`Error handling ${pathname}:`, err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: err.message }));
      }
    }
    return;
  }

  // Serve static files cleanly with URL decoding and root confinement
  let decodedPath = pathname;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch (_) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'text/plain');
    res.end('400 Bad Request');
    return;
  }

  let safePath = path.normalize(decodedPath).replace(/^(\.\.[\/\\])+/, '');
  if (safePath === '/' || safePath === '\\') {
    safePath = '/index.html';
  } else if (safePath === '/sync' || safePath === '\\sync') {
    safePath = '/sync.html';
  }

  const normalizedRel = safePath.replace(/^[\/\\]+/, '');
  const rootDirResolved = path.resolve(PUBLIC_DIR);
  const publicDirResolved = path.resolve(PUBLIC_DIR, 'public');
  const rootFilePath = path.resolve(rootDirResolved, normalizedRel);
  const publicFilePath = path.resolve(publicDirResolved, normalizedRel);

  const isInside = (target, base) => target === base || target.startsWith(base + path.sep);

  const resolveStaticFile = () => {
    try {
      if (isInside(rootFilePath, rootDirResolved) && fs.existsSync(rootFilePath) && fs.statSync(rootFilePath).isFile()) {
        return rootFilePath;
      }
      if (isInside(publicFilePath, publicDirResolved) && fs.existsSync(publicFilePath) && fs.statSync(publicFilePath).isFile()) {
        return publicFilePath;
      }
    } catch (_) {
      return null;
    }
    return null;
  };

  const filePath = resolveStaticFile();

  if (!filePath) {
    const notFoundPath = path.join(PUBLIC_DIR, '404.html');
    if (fs.existsSync(notFoundPath)) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      fs.createReadStream(notFoundPath).pipe(res);
    } else {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain');
      res.end('404 Not Found');
    }
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  res.statusCode = 200;
  res.setHeader('Content-Type', contentType);
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`[portfolio] Server running locally at http://localhost:${PORT}`);
  console.log(`[portfolio] API route mounted at http://localhost:${PORT}/api/activity`);
});
