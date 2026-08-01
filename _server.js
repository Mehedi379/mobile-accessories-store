const http = require('http');
const fs = require('fs');
const path = require('path');
const PORT = 8801;

// Maps every request path → actual .html file
// Supports both clean URLs (/store) and direct filenames (/mobile-accessories-catalog.html)
const ROUTES = {
  '/': '/mobile-accessories-catalog.html',
  '/index.html': '/index.html',
  '/store': '/mobile-accessories-catalog.html',
  '/mobile-accessories-catalog': '/mobile-accessories-catalog.html',
  '/mobile-accessories-catalog.html': '/mobile-accessories-catalog.html',
  '/account': '/mobile-accessories-account.html',
  '/mobile-accessories-account': '/mobile-accessories-account.html',
  '/mobile-accessories-account.html': '/mobile-accessories-account.html',
  '/search': '/mobile-accessories-search.html',
  '/mobile-accessories-search': '/mobile-accessories-search.html',
  '/mobile-accessories-search.html': '/mobile-accessories-search.html',
  '/admin': '/mobile-accessories-admin.html',
  '/mobile-accessories-admin': '/mobile-accessories-admin.html',
  '/mobile-accessories-admin.html': '/mobile-accessories-admin.html',
  '/info': '/mobile-accessories-info.html',
  '/mobile-accessories-info': '/mobile-accessories-info.html',
  '/mobile-accessories-info.html': '/mobile-accessories-info.html'
};

const MIME = {
  'html': 'text/html', 'js': 'text/javascript', 'css': 'text/css',
  'json': 'application/json', 'png': 'image/png', 'jpg': 'image/jpeg',
  'jpeg': 'image/jpeg', 'svg': 'image/svg+xml', 'ico': 'image/x-icon'
};

http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  const mapped = ROUTES[urlPath];

  if (mapped) {
    // Route matched → serve the mapped .html file
    try {
      const data = fs.readFileSync(path.join(__dirname, mapped));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
      res.end(data);
    } catch {
      res.writeHead(500);
      res.end('500 - Server error reading ' + mapped);
    }
    return;
  }

  // Fallback: try to serve the file directly (favicon, images, shared.js, etc.)
  const fp = path.join(__dirname, urlPath);
  try {
    const data = fs.readFileSync(fp);
    const ext = path.extname(fp).slice(1).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`
      <h1>404 — Not Found</h1>
      <p>Try one of these pages:</p>
      <ul>
        <li><a href="/">/ (Store)</a></li>
        <li><a href="/store">/store</a></li>
        <li><a href="/account">/account</a></li>
        <li><a href="/search">/search</a></li>
        <li><a href="/admin">/admin</a></li>
        <li><a href="/info">/info</a></li>
      </ul>
    `);
  }
}).listen(PORT, () => console.log(
  'READY http://localhost:' + PORT +
  '\n  Routes: /store /account /search /admin /info' +
  '\n  Direct: /mobile-accessories-catalog.html …'
));
