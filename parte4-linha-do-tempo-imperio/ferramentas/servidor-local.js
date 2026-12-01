// Servidor local simples para testar a RA no computador (sem instalar nada além do Node).
//
// Uso:  node servidor-local.js  [pasta]  [porta]
// Depois abra no navegador:  http://localhost:8123/
//
// Por que existe: o navegador bloqueia a leitura de modelos 3D (.glb) e de alvos (.mind)
// quando o HTML é aberto com dois cliques (endereço file://). Por um servidor local isso funciona,
// e a câmera também é liberada em "localhost".
// Atenção: este endereço só vale neste computador. Para o celular é preciso publicar em https.

const http = require('http');
const fs = require('fs');
const path = require('path');

const pasta = path.resolve(process.argv[2] || '.');
const porta = Number(process.argv[3] || 8123);

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.usdz': 'model/vnd.usdz+zip',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.mind': 'application/octet-stream', '.patt': 'text/plain', '.dat': 'application/octet-stream',
  '.pdf': 'application/pdf', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8',
};

http.createServer((req, res) => {
  let caminho = decodeURIComponent(req.url.split('?')[0]);
  if (caminho.endsWith('/')) caminho += 'index.html';
  const arquivo = path.join(pasta, caminho);
  if (!arquivo.startsWith(pasta)) { res.writeHead(403); return res.end('Proibido'); }
  fs.readFile(arquivo, (erro, dados) => {
    if (erro) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Arquivo não encontrado: ' + caminho); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arquivo).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(dados);
  });
}).listen(porta, '127.0.0.1', () => {
  console.log('Servindo a pasta: ' + pasta);
  console.log('Abra no navegador: http://localhost:' + porta + '/');
  console.log('Para parar: Ctrl + C');
});
