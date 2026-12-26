// Avisos em tempo real (mensagens, presentes, pedidos, pedidos de amizade...) por WebSocket.
// O React Native já tem WebSocket embutido, então o app não precisa de nenhum pacote.
// O app conecta em  wss://SEU-DOMINIO/ws?token=TOKEN_DE_ACESSO  e recebe { type, data }.
// Implementação mínima do protocolo (RFC 6455), só mensagens de texto.
import { createHash } from 'node:crypto';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function frame(text) {
  const payload = Buffer.from(text);
  const len = payload.length;
  let head;
  if (len < 126) head = Buffer.from([0x81, len]);
  else if (len < 65536) {
    head = Buffer.alloc(4);
    head[0] = 0x81;
    head[1] = 126;
    head.writeUInt16BE(len, 2);
  } else {
    head = Buffer.alloc(10);
    head[0] = 0x81;
    head[1] = 127;
    head.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([head, payload]);
}

export class Hub {
  constructor() {
    this.clients = new Map(); // userId -> Set<socket>
  }

  // Liga o WebSocket ao servidor HTTP. authenticate(token) devolve o userId ou null.
  attach(server, authenticate) {
    server.on('upgrade', (req, socket) => {
      const url = new URL(req.url, 'http://x');
      if (url.pathname === '/ws/lendas' && this.lendas) return this.jogo(req, socket, url);
      const key = req.headers['sec-websocket-key'];
      const userId = url.pathname === '/ws' && key ? authenticate(url.searchParams.get('token')) : null;
      if (!userId) {
        socket.end('HTTP/1.1 401 Unauthorized\r\n\r\n');
        return;
      }
      const accept = createHash('sha1').update(key + GUID).digest('base64');
      socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
      socket.setNoDelay(true);
      // app=android|ios: o celular com o app na frente. Fechou ou foi para o segundo plano, ele desconecta.
      socket.rzApp = /^(android|ios)$/.test(url.searchParams.get('app') || '') ? url.searchParams.get('app') : 'web';
      this.add(userId, socket);
      // Quem quiser saber que a pessoa abriu o app (ex.: marcar mensagens como entregues).
      for (const fn of this.aoConectar || []) {
        try {
          fn(userId);
        } catch (e) {}
      }
      let buf = Buffer.alloc(0);
      socket.on('data', (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        while (buf.length >= 2) {
          const op = buf[0] & 0x0f;
          let len = buf[1] & 0x7f;
          let off = 2;
          if (len === 126) {
            if (buf.length < 4) return;
            len = buf.readUInt16BE(2);
            off = 4;
          } else if (len === 127) {
            if (buf.length < 10) return;
            len = Number(buf.readBigUInt64BE(2));
            off = 10;
          }
          const masked = buf[1] & 0x80;
          const total = off + (masked ? 4 : 0) + len;
          if (buf.length < total) return;
          const mask = masked ? buf.subarray(off, off + 4) : null;
          const data = Buffer.from(buf.subarray(off + (masked ? 4 : 0), total));
          if (mask) for (let i = 0; i < data.length; i++) data[i] ^= mask[i % 4];
          buf = buf.subarray(total);
          if (op === 0x8) return socket.end(Buffer.from([0x88, 0]));
          if (op === 0x9) socket.write(Buffer.concat([Buffer.from([0x8a, data.length]), data])); // ping → pong
          if (op === 0x1 && data.toString() === 'ping') socket.write(frame('{"type":"pong"}'));
        }
      });
      const drop = () => this.remove(userId, socket);
      socket.on('close', drop);
      socket.on('error', drop);
      socket.write(frame(JSON.stringify({ type: 'ready' })));
    });
  }

  // Realyz Lendas (src/lendasVivo.js): conexão própria da página do jogo, com bilhete de uso único.
  jogo(req, socket, url) {
    const key = req.headers['sec-websocket-key'];
    const conta = key ? this.lendas.usar(url.searchParams.get('bilhete')) : null;
    if (!conta) return void socket.end('HTTP/1.1 401 Unauthorized\r\n\r\n');
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + GUID).digest('base64')}\r\n\r\n`);
    socket.setNoDelay(true);
    const j = this.lendas.entra(conta, {
      // Internet lenta demais: pula o recado em vez de acumular na memória.
      envia: (t) => {
        if (!socket.destroyed && socket.writable && socket.writableLength < 262144) socket.write(frame(t));
      },
      fecha: () => socket.end(Buffer.from([0x88, 0])),
    });
    this.jogando = this.jogando || new Set();
    this.jogando.add(socket);
    let buf = Buffer.alloc(0);
    socket.setTimeout(45000, () => socket.destroy()); // o jogo manda sinal a cada poucos segundos
    socket.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (buf.length > 65536) return socket.destroy();
      while (buf.length >= 6) {
        const op = buf[0] & 0x0f;
        let len = buf[1] & 0x7f;
        let off = 2;
        if (!(buf[1] & 0x80) || len === 127) return socket.destroy();
        if (len === 126) {
          if (buf.length < 8) return;
          len = buf.readUInt16BE(2);
          off = 4;
        }
        const total = off + 4 + len;
        if (buf.length < total) return;
        const mask = buf.subarray(off, off + 4);
        const data = Buffer.from(buf.subarray(off + 4, total));
        for (let i = 0; i < data.length; i++) data[i] ^= mask[i % 4];
        buf = buf.subarray(total);
        if (op === 0x8) return socket.end(Buffer.from([0x88, 0]));
        if (op === 0x9 && data.length < 126) socket.write(Buffer.concat([Buffer.from([0x8a, data.length]), data]));
        if (op === 0x1) {
          try {
            j.recebe(data.toString());
          } catch (e) {
            console.error('lendas', e);
          }
        }
      }
    });
    const fim = () => {
      this.jogando.delete(socket);
      j.saiu();
    };
    socket.on('close', fim);
    socket.on('error', fim);
  }
  onConnect(fn) {
    (this.aoConectar = this.aoConectar || []).push(fn);
  }
  add(userId, socket) {
    if (!this.clients.has(userId)) this.clients.set(userId, new Set());
    this.clients.get(userId).add(socket);
  }
  remove(userId, socket) {
    const set = this.clients.get(userId);
    if (!set) return;
    set.delete(socket);
    if (!set.size) this.clients.delete(userId);
  }
  online(userId) {
    return this.clients.has(userId);
  }
  // Envia um aviso para todos os aparelhos conectados de uma pessoa.
  // Quem não está com o app aberto recebe o aviso como notificação no celular (this.offline, em push.js).
  // Com o site aberto no computador, o celular ainda recebe a notificação (o celular não está na frente).
  send(userId, type, data) {
    const set = this.clients.get(userId);
    const celularNaFrente = !!set && [...set].some((s) => s.rzApp && s.rzApp !== 'web');
    if (!celularNaFrente && this.offline) this.offline(userId, type, data);
    if (!set) return;
    const f = frame(JSON.stringify({ type, data, at: Date.now() }));
    for (const s of set) {
      try {
        s.write(f);
      } catch (e) {}
    }
  }
  closeAll() {
    for (const set of this.clients.values()) for (const s of set) s.destroy();
    this.clients.clear();
    for (const s of this.jogando || []) s.destroy();
  }
}
