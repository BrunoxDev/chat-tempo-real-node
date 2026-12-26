// Chat em tempo real — Node.js puro + Server-Sent Events
const http = require('http');
const clientes = new Set();

const PAGINA = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<title>Chat</title></head><body>
<h1>Chat da turma</h1><ul id="msgs"></ul>
<input id="nome" placeholder="Seu nome"> <input id="texto" placeholder="Mensagem">
<button onclick="enviar()">Enviar</button>
<script>
const fonte = new EventSource('/eventos');
fonte.onmessage = (e) => {
  const li = document.createElement('li');
  li.textContent = e.data;
  document.getElementById('msgs').appendChild(li);
};
async function enviar() {
  const nome = document.getElementById('nome').value || 'Anonimo';
  const texto = document.getElementById('texto').value;
  if (!texto) return;
  await fetch('/mensagem', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome, texto }) });
  document.getElementById('texto').value = '';
}
</script></body></html>`;

http.createServer((req, res) => {
  if (req.url === '/' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(PAGINA);
  }
  if (req.url === '/eventos' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.write('data: Bem-vindo ao chat!\n\n');
    clientes.add(res);
    req.on('close', () => clientes.delete(res));
    return;
  }
  if (req.url === '/mensagem' && req.method === 'POST') {
    let corpo = '';
    req.on('data', (c) => (corpo += c));
    req.on('end', () => {
      try {
        const { nome, texto } = JSON.parse(corpo);
        const linha = `data: ${nome}: ${texto}\n\n`;
        clientes.forEach((c) => c.write(linha));
        res.writeHead(204); res.end();
      } catch { res.writeHead(400); res.end(); }
    });
    return;
  }
  res.writeHead(404); res.end();
}).listen(3000, () => console.log('Chat em http://localhost:3000'));
