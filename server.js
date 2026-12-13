
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const STORE = path.join(ROOT, 'data.json');
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || 'CAMBIA-ESTA-CLAVE';

function send(res, code, obj) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(obj));
}

function readStore() {
  try {
    return JSON.parse(fs.readFileSync(STORE, 'utf8'));
  } catch {
    return { content: '' };
  }
}

function countItems(content) {
  return (content.match(/^#EXTINF/gm) || []).length;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 20 * 1024 * 1024)
        reject(new Error('Archivo demasiado grande'));
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(data || '{}'));
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');

  try {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Headers': 'content-type,x-admin-key',
        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
      });
      return res.end();
    }

    if (url.pathname === '/api/playlist' && req.method === 'GET') {
      const saved = readStore();
      return send(res, 200, {
        exists: !!saved.content,
        content: saved.content || '',
        items: countItems(saved.content || ''),
        updated: saved.updated || null
      });
    }

    if (url.pathname === '/api/playlist' && req.method === 'POST') {
      if (req.headers['x-admin-key'] !== ADMIN_KEY)
        return send(res, 401, { error: 'Clave incorrecta' });

      const body = await readBody(req);

      if (typeof body.content !== 'string' ||
          !body.content.includes('#EXTM3U')) {
        return send(res, 400, { error: 'Lista M3U no válida' });
      }

      fs.writeFileSync(STORE, JSON.stringify({
        content: body.content,
        updated: new Date().toISOString()
      }));

      return send(res, 200, {
        ok: true,
        items: countItems(body.content)
      });
    }

    if (url.pathname === '/api/import' && req.method === 'GET') {
      if (req.headers['x-admin-key'] !== ADMIN_KEY)
        return send(res, 401, { error: 'Clave incorrecta' });

      const target = url.searchParams.get('url');
      if (!target)
        return send(res, 400, { error: 'Falta URL' });

      const parsed = new URL(target);
      if (!['http:', 'https:'].includes(parsed.protocol))
        return send(res, 400, { error: 'URL no permitida' });

      const response = await fetch(target, {
        signal: AbortSignal.timeout(20000)
      });

      if (!response.ok)
        return send(res, 502, { error: 'HTTP ' + response.status });

      const content = await response.text();

      if (!content.includes('#EXTM3U'))
        return send(res, 400, { error: 'Lista M3U no válida' });

      return send(res, 200, { content });
    }

    const requested = decodeURIComponent(
      url.pathname === '/' ? '/index.html' : url.pathname
    );

    const file = path.resolve(ROOT, '.' + requested);

    if (!file.startsWith(ROOT + path.sep) ||
        ['server.js', 'package.json', 'data.json'].includes(path.basename(file))) {
      return send(res, 404, { error: 'No encontrado' });
    }

    if (!fs.existsSync(file) || !fs.statSync(file).isFile())
      return send(res, 404, { error: 'No encontrado' });

    const ext = path.extname(file).toLowerCase();

    const types = {
      '.html': 'text/html; charset=utf-8',
      '.mp4': 'video/mp4',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.css': 'text/css',
      '.js': 'application/javascript'
    };

    res.writeHead(200, {
      'Content-Type': types[ext] || 'application/octet-stream'
    });

    fs.createReadStream(file).pipe(res);

  } catch (error) {
    send(res, 500, { error: error.message });
  }
});

server.listen(PORT, () => {
  console.log('JN TV funcionando en puerto ' + PORT);
});
