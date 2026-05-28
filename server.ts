import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = parseInt(process.env.PORT || '3000', 10);

console.log(`[NITO'S] 🚀 Iniciando servidor...`);
console.log(`[NITO'S] Puerto: ${port} | Host: ${hostname} | Ambiente: ${dev ? 'desarrollo' : 'produccion'}`);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Global Socket.io instance
let io: import('socket.io').Server | null = null;

app.prepare().then(async () => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);

    // Endpoint INTERNO para emitir notificaciones desde las API routes de Next.js
    // Este endpoint NO es publico - solo se usa internamente
    if (req.method === 'POST' && parsedUrl.pathname === '/api/internal/emit-order') {
      let body = '';
      req.on('data', (chunk: Buffer) => { body += chunk.toString(); });
      req.on('end', () => {
        try {
          const order = JSON.parse(body);
          if (io) {
            io.to('pos-room').emit('new-order', order);
            console.log(`[SOCKET] ✅ Notificacion enviada: #${order.orderNumber} desde ${order.source || 'unknown'}`);
          }
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true }));
        } catch {
          console.error('[SOCKET] ❌ JSON invalido recibido');
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid JSON' }));
        }
      });
      return;
    }

    // Todas las demas peticiones van a Next.js
    handle(req, res, parsedUrl);
  });

  // Inicializar Socket.io en el MISMO servidor HTTP (mismo puerto)
  const { Server } = await import('socket.io');
  io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
    path: '/api/socket.io', // Ruta dedicada para WebSocket
  });

  io.on('connection', (socket) => {
    console.log(`[SOCKET] 🔌 Cliente conectado: ${socket.id}`);

    socket.on('join-pos', () => {
      socket.join('pos-room');
      console.log(`[SOCKET] 👨‍🍳 ${socket.id} se unio a la sala del POS`);
    });

    socket.on('leave-pos', () => {
      socket.leave('pos-room');
      console.log(`[SOCKET] 👋 ${socket.id} salio de la sala del POS`);
    });

    socket.on('disconnect', () => {
      console.log(`[SOCKET] 🔌 Cliente desconectado: ${socket.id}`);
    });
  });

  // REGLA 1: PORT desde process.env.PORT (Railway lo asigna)
  // REGLA 2: Host siempre 0.0.0.0 (Railway necesita esto)
  httpServer.listen(port, hostname, () => {
    console.log(`[NITO'S] ✅ Servidor listo en http://${hostname}:${port}`);
    console.log(`[NITO'S] 📡 Socket.io disponible en /api/socket.io`);
    console.log(`[NITO'S] 🔗 Internal emit: /api/internal/emit-order`);
  });
});
