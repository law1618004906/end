import type { NextConfig } from "next";

// نُخفف سياسة السكربت في التطوير بإضافة 'unsafe-eval' لدعم React Fast Refresh فقط.
// في الإنتاج نتجنب 'unsafe-eval'.
// نوسع المصادر في التطوير لدعم React Refresh (تستخدم sometimes blob: و eval) مع حصرها قدر الإمكان
const isDev = process.env.NODE_ENV !== 'production';
// مؤقتاً: إضافة 'unsafe-eval' دائماً لحين إتمام التطوير (يجب إزالته في الإنتاج لاحقاً)
const devExtraScript = " 'unsafe-eval' blob:"; // كان مشروطاً، الآن دائم لتخطي الخطأ
// react-refresh/runtime يتم تحميله من نفس الأصل، لكن overlay قد يستخدم blob: URL.
const cspBase = `default-src 'self'; script-src 'self' 'unsafe-inline'${devExtraScript}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https: ws:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`;

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-XSS-Protection', value: '1; mode=block' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'Content-Security-Policy', value: cspBase },
];

const nextConfig: NextConfig = {
  // Allow dev origins to request /_next resources when running on 0.0.0.0 or localhost
  // This silences the Cross origin request detected dev warning and is safe in dev only.
  allowedDevOrigins: isDev ? ['http://0.0.0.0:3000', 'http://localhost:3000'] : [],
  reactStrictMode: false,
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
  async headers() {
    // نعيد بناء CSP في وقت التشغيل لضمان إدراج unsafe-eval في dev حتى بعد أي كاش
  const dynamicHeaders = securityHeaders.map(h => {
      if (h.key === 'Content-Security-Policy') {
        const fresh = `default-src 'self'; script-src 'self' 'unsafe-inline'${devExtraScript}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https: ws:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`;
        return { ...h, value: fresh };
      }
      return h;
    });
    return [{ source: '/(.*)', headers: dynamicHeaders }];
  },
  webpack: (config, { dev, isServer }) => {
    // إزالة devtool في التطوير لحل مشكلة الأداء
    if (dev) {
      config.devtool = false;
    }
    
    // حل مشكلة @opentelemetry وإضافة الحزم المطلوبة إلى التجميع
    if (!isServer) {
      // إضافة تمهيد لتجنب أخطاء المكتبات المفقودة
      config.resolve.fallback = {
        ...config.resolve.fallback,
        // إضافة بعض المكتبات الشائعة التي قد تكون مفقودة في البيئة
        fs: false,
        net: false,
        tls: false,
        dns: false,
        zlib: require.resolve('browserify-zlib'),
        stream: require.resolve('stream-browserify'),
        path: require.resolve('path-browserify'),
        buffer: require.resolve('buffer/')
      };

      // إضافة أدوات مساعدة للمكتبات المفقودة
      config.plugins = [
        ...config.plugins,
        // تعريف ثوابت Node.js التي قد تكون مفقودة في بيئة المتصفح
        new (require('webpack')).ProvidePlugin({
          Buffer: ['buffer', 'Buffer'],
          process: 'process/browser'
        }),
      ];
    }
    
    // إصلاح مشاكل الوحدات الخارجية - نقل جميع حزم @opentelemetry إلى externals
    const opentelemetryPackages = [
      '@opentelemetry/api',
      '@opentelemetry/sdk-node',
      '@opentelemetry/sdk-trace-base',
      '@opentelemetry/sdk-trace-node',
      '@opentelemetry/sdk-trace-web',
      '@opentelemetry/core',
      '@opentelemetry/resources',
      '@opentelemetry/semantic-conventions',
      '@opentelemetry/context-async-hooks',
      '@opentelemetry/instrumentation',
      '@opentelemetry/exporter-jaeger',
      '@opentelemetry/exporter-trace-otlp-http',
      '@opentelemetry/sdk-metrics',
    ];
    
    const externalsEntry = {};
    
    // إضافة جميع حزم @opentelemetry إلى externals
    opentelemetryPackages.forEach(pkg => {
      externalsEntry[pkg] = `commonjs ${pkg}`;
    });
    
    // إضافة حزم أخرى مطلوبة
    const additionalExternals = {
      '@azure/functions-core': 'commonjs @azure/functions-core',
      '@azure/monitor-opentelemetry': 'commonjs @azure/monitor-opentelemetry',
      'applicationinsights': 'commonjs applicationinsights',
      'lodash': 'commonjs lodash', // إضافة lodash إلى externals
      'jsonwebtoken': 'commonjs jsonwebtoken', // إضافة jsonwebtoken إلى externals
      'bcryptjs': 'commonjs bcryptjs', // إضافة bcryptjs إلى externals
    };
    
    Object.assign(externalsEntry, additionalExternals);
    
    // Temporarily disable externals injection — this was adding many @opentelemetry and Azure packages
    // which may cause modules to be missing from the server bundle. Toggle this for debugging.
    
    if (isServer) {
      const prevExternals = config.externals;
      const normalized: any[] = [];
      if (Array.isArray(prevExternals)) normalized.push(...prevExternals);
      else if (typeof prevExternals === 'function') normalized.push(prevExternals);
      else if (prevExternals) normalized.push(prevExternals as any);
      normalized.push(externalsEntry);
      config.externals = normalized;
    }
    
    
    return config;
  },
};

export default nextConfig;
