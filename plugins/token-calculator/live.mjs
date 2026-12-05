import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

export function createLiveServer() {
  const files = new Map([
    ['/', ['live.html', 'text/html']],
    ['/draft.mjs', ['draft.mjs', 'text/javascript']],
    ['/estimate.mjs', ['estimate.mjs', 'text/javascript']],
    ['/models.json', ['models.json', 'application/json']],
  ].map(([url, [file, type]]) => [url, [readFileSync(new URL(file, import.meta.url)), type]]));

  const server = createServer((request, response) => {
    if (request.headers.host !== '127.0.0.1:' + server.address().port) {
      response.writeHead(403).end();
      return;
    }
    const file = files.get(request.url);
    if (request.method !== 'GET' || !file) {
      response.writeHead(404).end();
      return;
    }
    const [body, type] = file;
    response.writeHead(200, {
      'Content-Type': type + '; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'none'",
      'Cross-Origin-Resource-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
    }).end(body);
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createLiveServer();
  server.on('error', error => {
    console.error('Yerel taslak ekranı başlatılamadı. ' + error.message);
    process.exitCode = 1;
  });
  server.listen(0, '127.0.0.1', () => {
    console.log('TokenSnitch · Canlı taslak');
    console.log('Tarayıcıda açın: http://127.0.0.1:' + server.address().port);
    console.log('Kapatmak için Ctrl+C.');
  });
}
