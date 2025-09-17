// server.prod.cjs - Next.js Standalone + Socket.IO (production, no TSX)
const { createServer } = require('http');
const next = require('next');
const { Server } = require('socket.io');

// Make dotenv optional in production images
try {
  require('dotenv/config');
} catch (_) {
  // no-op
}

// Global error handlers for better diagnostics
process.on('uncaughtException', (err) => {
  if (process.env.NODE_ENV === 'development') {
    console.error('[uncaughtException]', err);
  } else {
    console.error('[uncaughtException] An error occurred');
  }
  process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  if (process.env.NODE_ENV === 'development') {
    console.error('[unhandledRejection]', reason);
  } else {
    console.error('[unhandledRejection] An error occurred');
  }
});

// Inline Socket.IO setup (CommonJS) to avoid importing TS files in production
function setupSocket(io) {
  io.on('connection', (socket) => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Client connected:', socket.id);
    }

    socket.on('message', (msg) => {
      try {
        socket.emit('message', {
          text: `Echo: ${msg?.text}`,
          senderId: 'system',
          timestamp: new Date().toISOString(),
        });
      } catch (e) {
        if (process.env.NODE_ENV === 'development') {
          console.error('socket message handler error', e);
        } else {
          console.error('socket message handler error occurred');
        }
      }
    });

    socket.on('disconnect', () => {
      if (process.env.NODE_ENV === 'development') {
        console.log('Client disconnected:', socket.id);
      }
    });

    socket.emit('message', {
      text: 'Welcome to WebSocket Echo Server!',
      senderId: 'system',
      timestamp: new Date().toISOString(),
    });
  });
}

const dev = process.env.NODE_ENV !== 'production';
const currentPort = Number(process.env.PORT) || 3000;
const hostname = '0.0.0.0';

async function createCustomServer() {
  try {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[server] NODE_ENV=${process.env.NODE_ENV} PORT=${currentPort}`);
    }
    const nextApp = next({
      dev,
      dir: process.cwd(),
      conf: dev ? undefined : { distDir: './.next' },
    });

    await nextApp.prepare();
    if (process.env.NODE_ENV === 'development') {
      console.log('[server] Next.js prepared');
    }
    const handle = nextApp.getRequestHandler();

    const fs = require('fs');
    const path = require('path');

    const uploadsDir = process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');

    const server = createServer((req, res) => {
      try {
        if (req.url && req.url.startsWith('/api/socketio')) {
          return; // handled by socket.io below
        }

        // Serve uploads statically
        if (req.url && req.url.startsWith('/uploads/')) {
          const rel = decodeURIComponent(req.url.replace(/^\/uploads\//, ''));
          const filePath = path.join(uploadsDir, rel);
          // prevent path traversal
          if (!filePath.startsWith(uploadsDir)) {
            res.statusCode = 403; res.end('Forbidden'); return;
          }
          if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            const stream = fs.createReadStream(filePath);
            const ext = path.extname(filePath).toLowerCase();
            const mime = ({'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.gif':'image/gif','.webp':'image/webp'}[ext]) || 'application/octet-stream';
            res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'public, max-age=31536000' });
            stream.pipe(res);
            return;
          } else {
            res.statusCode = 404; res.end('Not found'); return;
          }
        }

        handle(req, res);
      } catch (e) {
        console.error('Static file serve error', e);
        res.statusCode = 500; res.end('Server error');
      }
    });

    const io = new Server(server, {
      path: '/api/socketio',
      cors: { origin: '*', methods: ['GET', 'POST'] },
    });

    setupSocket(io);

    server.listen(currentPort, hostname, () => {
      if (process.env.NODE_ENV === 'development') {
        console.log(`> Ready on http://${hostname}:${currentPort}`);
        console.log(`> Socket.IO server running at ws://${hostname}:${currentPort}/api/socketio`);
      }
    });
  } catch (err) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Server startup error:', err);
    } else {
      console.error('Server startup error occurred');
    }
    process.exit(1);
  }
}

createCustomServer();
