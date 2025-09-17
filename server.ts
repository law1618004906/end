// server.ts - Next.js Standalone + Socket.IO
import { setupSocket } from '@/lib/socket';
import { createServer } from 'http';
import { Server } from 'socket.io';
import next from 'next';

// Load environment variables early
import 'dotenv/config';

const dev = process.env.NODE_ENV !== 'production';
const currentPort = Number(process.env.PORT) || 3000;
const hostname = '0.0.0.0';

// Custom server with Socket.IO integration
async function createCustomServer() {
  try {
    // Create Next.js app
    const nextApp = next({ 
      dev,
      dir: process.cwd(),
      // In production, use the current directory where .next is located
      conf: dev ? undefined : { distDir: './.next' }
    });

    await nextApp.prepare();
    const handle = nextApp.getRequestHandler();

    // Create HTTP server that will handle both Next.js and Socket.IO
    const server = createServer((req, res) => {
      // استخدام خدمة معالجة الكوكيز لمعالجة مشاكل SameSite
      if (dev) {
        const { sanitizeCookieHeaders } = require('./src/lib/cookies');
        const origSetHeader = (res as any).setHeader.bind(res);

        (res as any).setHeader = (name: any, value: any) => {
          try {
            // معالجة رؤوس Set-Cookie فقط
            if (String(name).toLowerCase() === 'set-cookie') {
              const proto = (req.headers['x-forwarded-proto'] as string) || 
                           (req.socket && (req.socket as any).encrypted ? 'https' : 'http');
              const isEncrypted = proto === 'https';

              // Instead of calling sanitizeCookieHeaders which mutates res and calls setHeader,
              // compute sanitized cookie strings and set them once via origSetHeader to avoid recursion.
              const { sanitizeCookieValue } = require('./src/lib/cookies');
              const sanitized = sanitizeCookieValue(value, isEncrypted);
              return origSetHeader(name, sanitized);
            }
          } catch (e) {
            if (process.env.NODE_ENV === 'development') {
              console.error('[Cookie Handler] Error processing cookies', e);
            }
          }
          return origSetHeader(name, value);
        };
      }

      // Skip socket.io requests from Next.js handler
      if (req.url?.startsWith('/api/socketio')) {
        return;
      }
      handle(req, res);
    });

    // Setup Socket.IO
    const io = new Server(server, {
      path: '/api/socketio',
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });

    setupSocket(io as any);

    // Start the server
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

// Start the server
createCustomServer();
