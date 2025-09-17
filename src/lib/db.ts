// استخدام عميل Prisma واحد عبر التطبيق لتفادي تعدد الاتصالات والمشاكل في التطوير
// استخدام عميل Prisma واحد عبر التطبيق لتفادي تعدد الاتصالات والمشاكل في التطوير
import { PrismaClient } from '@prisma/client';
import logger from './logger';

// تأكد من أن الكود الذي يستخدم وحدات Node.js يعمل فقط على الخادم
if (typeof window === 'undefined') {
  import('dotenv/config');
  import('fs').then(fs => {
    import('path').then(path => {
      // Ensure DATABASE_URL is absolute to avoid relative-path race conditions when multiple processes start
      // and to avoid Prisma attaching a different relative file. In production we do not override.
      try {
        const candidates = [
          path.resolve(process.cwd(), 'prisma-data', 'production.db'),
          path.resolve(process.cwd(), 'prisma', 'prisma-data', 'production.db'),
          path.resolve(process.cwd(), 'prisma', 'prisma', 'prisma-data', 'production.db'),
        ];

  // Pick the candidate that exists and has the largest file size (prefer populated DB)
  // If sizes tie, prefer the first candidate in the list (prisma-data/production.db)
        let best: string | null = null;
        let bestSize = -1;
        for (const c of candidates) {
          try {
            if (fs.existsSync(c)) {
              const st = fs.statSync(c);
              if (st.size > bestSize) {
                bestSize = st.size;
                best = c;
              }
            }
          } catch (err) {
            // ignore
          }
        }

  // Only force an absolute DB URL in non-production to avoid surprising prod deployments.
  if (best && String(process.env.NODE_ENV) !== 'production') {
          const abs = best;
          const newUrl = `file:${abs}`;
          if (process.env.DATABASE_URL !== newUrl) {
            // استخدم متغير بيئة مؤقت بدلاً من تعديل DATABASE_URL
            process.env.PRIVATE_DATABASE_URL = newUrl;
            logger.info('🛠️  [db enforce] Using absolute DB path:', newUrl);
          }
        }
        } catch (e) {
          if (process.env.NODE_ENV === 'development') {
            console.log('🛠️  [db enforce] Failed to resolve absolute DATABASE_URL', e);
          }
        }

      // تسجيل اتصال قاعدة البيانات
  // Debug information about which DATABASE_URL and file path are used (dev only)
  if (String(process.env.NODE_ENV) !== 'production') {
        // Provide a clear, canonical DATABASE_URL value if not set. If a PRIVATE_DATABASE_URL
        // was computed above (from candidate absolute paths), prefer it in development so
        // the running process and Prisma use a consistent file path.
        try {
          const defaultDb = 'file:./prisma-data/production.db';
          // Prefer PRIVATE_DATABASE_URL when present (set earlier from candidates)
            const dbUrl = process.env.PRIVATE_DATABASE_URL || process.env.DATABASE_URL || defaultDb;
            // If we computed a PRIVATE_DATABASE_URL, apply it to DATABASE_URL so Prisma and all
            // parts of the app see the same canonical DB path in development.
            if (process.env.PRIVATE_DATABASE_URL && process.env.NODE_ENV !== 'production') {
              process.env.DATABASE_URL = process.env.PRIVATE_DATABASE_URL;
              logger.debug('[db debug] Applied PRIVATE_DATABASE_URL to DATABASE_URL for this process');
            }
          // normalize to file path when possible
          const dbPath = typeof dbUrl === 'string' && dbUrl.startsWith('file:') ? dbUrl.replace(/^file:/, '') : dbUrl;
          // Debug information moved to logger.debug to avoid noisy stdout
          logger.debug('[db debug] NODE_ENV=', process.env.NODE_ENV);
          logger.debug('[db debug] process.cwd()=', process.cwd());
          logger.debug('[db debug] DATABASE_URL=', dbUrl);
          logger.debug('[db debug] resolved dbPath=', dbPath);
          if (dbPath && typeof dbPath === 'string') {
            try {
              logger.debug('[db debug] db file exists=', fs.existsSync(dbPath));
              if (fs.existsSync(dbPath)) {
                const stat = fs.statSync(dbPath);
                logger.debug('[db debug] db file size=', stat.size);
              }
            } catch (e) {
              const ee: any = e;
              logger.debug('[db debug] fs check error', ee && ee.message ? ee.message : ee);
            }
          }
        } catch (e) {
          const ee: any = e;
          logger.debug('[db debug] unable to run fs checks', ee && ee.message ? ee.message : ee);
        }
      }
    });
  });
}

declare global {
  var prisma: PrismaClient | undefined;
}

export const db: PrismaClient =
  global.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

// في بيئة التطوير، خزن النسخة على global لتفادي إنشاء عميل جديد مع كل HMR
if (String(process.env.NODE_ENV) !== 'production') {
  global.prisma = db;
}

db.$connect()
  .then(() => {
    logger.info('✅ Database connected successfully');
  })
  .catch((error) => {
    logger.error('❌ Failed to connect to database', error);
  });

export default db;
