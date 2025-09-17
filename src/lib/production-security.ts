// إعدادات الأمان الإضافية للإنتاج
export const PRODUCTION_SECURITY = {
  // إعدادات الـ logging الآمنة
  logging: {
    // قائمة بالملفات التي يُسمح لها بالـ logging في الإنتاج
    allowedLogFiles: [
      'logs/app-*.log',
      'logs/error-*.log'
    ],

    // مستويات الـ logging المسموحة
    allowedLevels: {
      development: ['debug', 'info', 'warn', 'error'],
      production: ['warn', 'error']
    },

    // تنظيف السجلات القديمة
    cleanup: {
      enabled: true,
      maxAgeDays: 30,
      intervalHours: 24
    }
  },

  // إعدادات معالجة الأخطاء
  errorHandling: {
    // إخفاء تفاصيل الأخطاء في الإنتاج
    hideStackTrace: process.env.NODE_ENV === 'production',

    // رسائل الخطأ العامة
    genericMessages: {
      database: 'خطأ في قاعدة البيانات',
      authentication: 'خطأ في المصادقة',
      authorization: 'غير مصرح لك بالوصول',
      validation: 'بيانات غير صحيحة',
      server: 'خطأ في الخادم'
    },

    // تسجيل الأخطاء الحساسة
    sensitiveErrors: {
      logToFile: true,
      includeStack: process.env.NODE_ENV === 'development',
      excludeFields: ['password', 'token', 'secret', 'key']
    }
  },

  // إعدادات الاستجابة الأمنية
  response: {
    // رؤوس أمان إضافية
    securityHeaders: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
      'Strict-Transport-Security': process.env.NODE_ENV === 'production'
        ? 'max-age=31536000; includeSubDomains'
        : null
    },

    // إخفاء معلومات الخادم
    hideServerInfo: {
      'X-Powered-By': false,
      'Server': false,
      'X-AspNet-Version': false
    }
  },

  // إعدادات المراقبة
  monitoring: {
    // تتبع الأخطاء
    errorTracking: {
      enabled: process.env.NODE_ENV === 'production',
      sampleRate: 1.0, // 100% في الإنتاج
      excludePatterns: [
        /favicon\.ico/,
        /robots\.txt/,
        /healthcheck/
      ]
    },

    // مقاييس الأداء
    performance: {
      enabled: true,
      slowQueryThreshold: 1000, // ms
      memoryThreshold: 512 * 1024 * 1024, // 512MB
      cpuThreshold: 80 // 80%
    }
  }
};

// دالة للتحقق من صحة البيئة الأمنية
export function validateSecurityEnvironment() {
  const issues: string[] = [];

  // التحقق من وجود متغيرات البيئة الحساسة
  const requiredEnvVars = [
    'JWT_SECRET',
    'DATABASE_URL'
  ];

  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      issues.push(`Missing required environment variable: ${envVar}`);
    }
  }

  // التحقق من قوة JWT_SECRET
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    issues.push('JWT_SECRET is too short. Minimum 32 characters required.');
  }

  // التحقق من كلمات المرور الافتراضية
  if (process.env.DEFAULT_ADMIN_PASSWORD === 'CHANGE_THIS_DEFAULT_PASSWORD') {
    issues.push('DEFAULT_ADMIN_PASSWORD is still set to default value.');
  }

  if (process.env.ROOT_ADMIN_PASSWORD === 'CHANGE_THIS_DEFAULT_PASSWORD') {
    issues.push('ROOT_ADMIN_PASSWORD is still set to default value.');
  }

  // التحقق من إعدادات HTTPS في الإنتاج
  if (process.env.NODE_ENV === 'production' && !process.env.FORCE_HTTPS) {
    issues.push('HTTPS should be enforced in production environment.');
  }

  return {
    isValid: issues.length === 0,
    issues
  };
}

// دالة لتنظيف رسائل الخطأ
export function sanitizeErrorMessage(error: any, context: string = 'general'): string {
  const genericMessages = PRODUCTION_SECURITY.errorHandling.genericMessages;

  if (process.env.NODE_ENV === 'development') {
    return error?.message || error?.toString() || 'Unknown error';
  }

  // في الإنتاج، استخدم رسائل عامة
  switch (context) {
    case 'database':
      return genericMessages.database;
    case 'auth':
      return genericMessages.authentication;
    case 'validation':
      return genericMessages.validation;
    default:
      return genericMessages.server;
  }
}

// تشغيل التحقق عند بدء التطبيق
if (typeof window === 'undefined') {
  const securityCheck = validateSecurityEnvironment();
  if (!securityCheck.isValid) {
    console.warn('🚨 Security validation failed:');
    securityCheck.issues.forEach(issue => console.warn(`  - ${issue}`));
  }
}
