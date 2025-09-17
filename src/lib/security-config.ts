// إعدادات الأمان والخصوصية
export const SECURITY_CONFIG = {
  // إعدادات الـ logging
  logging: {
    enableProductionLogs: false,
    sanitizeSensitiveData: true,
    sensitiveKeys: [
      'password', 'token', 'secret', 'key', 'api_key', 'apikey',
      'jwt', 'session', 'auth', 'authorization', 'cookie', 'credentials'
    ],
    maxLogRetentionDays: 30,
    logLevel: process.env.NODE_ENV === 'production' ? 'error' : 'debug'
  },

  // إعدادات rate limiting
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100,
    skipSuccessfulRequests: false,
    skipFailedRequests: false
  },

  // إعدادات CORS
  cors: {
    allowedOrigins: process.env.NODE_ENV === 'production'
      ? ['https://yourdomain.com']
      : ['http://localhost:3000', 'http://127.0.0.1:3000'],
    allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    credentials: true,
    maxAge: 86400 // 24 hours
  },

  // إعدادات الـ headers الأمنية
  headers: {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
    'Strict-Transport-Security': process.env.NODE_ENV === 'production'
      ? 'max-age=31536000; includeSubDomains'
      : null
  },

  // إعدادات قاعدة البيانات
  database: {
    enableQueryLogging: process.env.NODE_ENV === 'development',
    slowQueryThreshold: 1000, // ms
    maxConnections: 10,
    connectionTimeout: 30000
  },

  // إعدادات التشفير
  encryption: {
    algorithm: 'aes-256-gcm',
    keyLength: 32,
    ivLength: 16,
    saltRounds: 12
  }
};

// دالة للتحقق من صحة المتغيرات البيئية الحساسة
export function validateEnvironmentVariables() {
  const requiredVars = [
    'JWT_SECRET',
    'DATABASE_URL'
  ];

  const missingVars = requiredVars.filter(varName => !process.env[varName]);

  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
  }

  // التحقق من قوة JWT_SECRET
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    console.warn('⚠️ JWT_SECRET is too short. Use at least 32 characters for security.');
  }

  // التحقق من كلمات المرور الافتراضية
  if (process.env.DEFAULT_ADMIN_PASSWORD === 'CHANGE_THIS_DEFAULT_PASSWORD') {
    console.warn('⚠️ DEFAULT_ADMIN_PASSWORD is still set to default value. Change it immediately!');
  }

  if (process.env.ROOT_ADMIN_PASSWORD === 'CHANGE_THIS_DEFAULT_PASSWORD') {
    console.warn('⚠️ ROOT_ADMIN_PASSWORD is still set to default value. Change it immediately!');
  }
}

// دالة لتنظيف البيانات الحساسة
export function sanitizeData(data: any, additionalKeys: string[] = []): any {
  if (!data || typeof data !== 'object') return data;

  const allSensitiveKeys = [
    ...SECURITY_CONFIG.logging.sensitiveKeys,
    ...additionalKeys
  ];

  const sanitized = { ...data };

  for (const key of Object.keys(sanitized)) {
    if (allSensitiveKeys.some(sensitive => key.toLowerCase().includes(sensitive))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      sanitized[key] = sanitizeData(sanitized[key], additionalKeys);
    }
  }

  return sanitized;
}

// دالة للتحقق من صحة الطلبات
export function validateRequest(request: Request) {
  // التحقق من حجم الطلب
  const contentLength = request.headers.get('content-length');
  if (contentLength && parseInt(contentLength) > 10 * 1024 * 1024) { // 10MB
    throw new Error('Request too large');
  }

  // التحقق من نوع المحتوى
  const contentType = request.headers.get('content-type');
  if (contentType && !contentType.includes('application/json') && !contentType.includes('multipart/form-data')) {
    throw new Error('Invalid content type');
  }
}

// تشغيل التحقق عند بدء التطبيق
if (typeof window === 'undefined') {
  validateEnvironmentVariables();
}
