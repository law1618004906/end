import fs from 'fs';
import path from 'path';
import { format } from 'date-fns';

// Azure Application Insights للخادم
const appInsights: any = null;
// ملاحظة: لتفادي أخطاء الحِزم أثناء التطوير، نفعل التهيئة فقط في الإنتاج
// ونستخدم import ديناميكي عبر eval لمنع التتبّع الساكن للموديولات الاختيارية.
/*
// TODO: إصلاح مشكلة ansi-color legacy octal escape في applicationinsights
// الحل المؤقت: تعطيل applicationinsights حتى يتم حل مشكلة المكتبة
if (
  typeof window === 'undefined' &&
  process.env.NODE_ENV === 'production' &&
  process.env.APPINSIGHTS_INSTRUMENTATIONKEY
) {
    try {
      // استخدام import ديناميكي آمن بدلاً من Function constructor
      const appInsightsModule = await import('applicationinsights');
      appInsights = appInsightsModule;
      appInsights.setup(process.env.APPINSIGHTS_INSTRUMENTATIONKEY).start();
      console.log('✅ Azure Application Insights (Server) initialized');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.warn('⚠️ Azure Application Insights (Server) dynamic import failed, using console logging:', errorMessage);
      // Fallback to console logging
      appInsights = {
        trackTrace: (message: string) => console.log(`[AppInsights] ${message}`),
        trackException: (error: any) => console.error(`[AppInsights Error]`, error),
        trackEvent: (name: string, properties?: any) => console.log(`[AppInsights Event] ${name}`, properties)
      };
    }
} else {
  console.log('ℹ️ Azure Application Insights (Server) not configured or not in production');
}
*/
console.log('ℹ️ Azure Application Insights (Server) disabled temporarily due to ansi-color compatibility issue');

export interface LogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  data?: any;
  userId?: string;
  ip?: string;
  userAgent?: string;
}

class Logger {
  private logDir: string;
  private currentLogFile: string;

  constructor() {
    // إنشاء مجلد logs إذا لم يكن موجوداً
    this.logDir = path.join(process.cwd(), 'logs');
    this.ensureLogDirectory();
    
    // ملف log حسب التاريخ
    const today = format(new Date(), 'yyyy-MM-dd');
    this.currentLogFile = path.join(this.logDir, `app-${today}.log`);
  }

  private ensureLogDirectory() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  private formatLogEntry(entry: LogEntry): string {
    const baseLog = `[${entry.timestamp}] [${entry.level.toUpperCase()}] ${entry.message}`;
    
    if (entry.data) {
      return `${baseLog} | Data: ${JSON.stringify(entry.data)}`;
    }
    
    if (entry.userId || entry.ip) {
      const metadata: string[] = [];
      if (entry.userId) metadata.push(`User: ${entry.userId}`);
      if (entry.ip) metadata.push(`IP: ${entry.ip}`);
      return `${baseLog} | ${metadata.join(' | ')}`;
    }
    
    return baseLog;
  }

  // دالة لتنظيف البيانات الحساسة
  private sanitizeSensitiveData(data: any): any {
    if (!data) return data;
    
    const sensitiveKeys = ['password', 'token', 'secret', 'key', 'api_key', 'apikey', 'jwt', 'session'];
    
    if (typeof data === 'object') {
      const sanitized = { ...data };
      for (const key of sensitiveKeys) {
        if (key in sanitized) {
          sanitized[key] = '[REDACTED]';
        }
      }
      return sanitized;
    }
    
    return data;
  }

  private writeToFile(entry: LogEntry) {
    try {
      const logLine = this.formatLogEntry(entry) + '\n';
      fs.appendFileSync(this.currentLogFile, logLine);
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  private createLogEntry(
    level: LogEntry['level'], 
    message: string, 
    data?: any,
    metadata?: { userId?: string; ip?: string; userAgent?: string }
  ): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      data,
      ...metadata
    };
  }

  // الدوال العامة للـ logging
  info(message: string, data?: any, metadata?: { userId?: string; ip?: string }) {
    const entry = this.createLogEntry('info', message, data, metadata);
    this.writeToFile(entry);
    
    // Console log في التطوير
    if (process.env.NODE_ENV === 'development') {
      console.log(`ℹ️ ${message}`, data || '');
    }
  }

  warn(message: string, data?: any, metadata?: { userId?: string; ip?: string }) {
    const entry = this.createLogEntry('warn', message, data, metadata);
    this.writeToFile(entry);
    
    console.warn(`⚠️ ${message}`, data || '');
  }

  error(message: string, error?: Error | any, metadata?: { userId?: string; ip?: string }) {
    const errorData = error instanceof Error ? {
      message: error.message,
      stack: error.stack,
      name: error.name
    } : error;
    
    // تنظيف البيانات الحساسة قبل التسجيل
    const sanitizedData = this.sanitizeSensitiveData(errorData);
    const entry = this.createLogEntry('error', message, sanitizedData, metadata);
    this.writeToFile(entry);
    
    console.error(`❌ ${message}`, sanitizedData || '');
  }

  debug(message: string, data?: any, metadata?: { userId?: string; ip?: string }) {
    // فقط في التطوير
    if (process.env.NODE_ENV === 'development') {
      const entry = this.createLogEntry('debug', message, data, metadata);
      this.writeToFile(entry);
      console.debug(`🐛 ${message}`, data || '');
    }
  }

  // دوال خاصة للأنشطة
  userActivity(action: string, userId: string, details?: any, ip?: string) {
    this.info(`User Activity: ${action}`, details, { userId, ip });
  }

  apiCall(method: string, endpoint: string, userId?: string, ip?: string) {
    this.info(`API Call: ${method} ${endpoint}`, null, { userId, ip });
  }

  dbQuery(query: string, duration?: number) {
    this.debug(`Database Query: ${query}`, duration ? { duration: `${duration}ms` } : undefined);
  }

  // تنظيف الـ logs القديمة (أكبر من 30 يوم)
  cleanOldLogs() {
    try {
      const files = fs.readdirSync(this.logDir);
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      files.forEach(file => {
        if (file.startsWith('app-') && file.endsWith('.log')) {
          const filePath = path.join(this.logDir, file);
          const stats = fs.statSync(filePath);
          
          if (stats.mtime < thirtyDaysAgo) {
            fs.unlinkSync(filePath);
            this.info(`Cleaned old log file: ${file}`);
          }
        }
      });
    } catch (error) {
      this.error('Failed to clean old logs', error);
    }
  }

  // قراءة آخر N سطر من الـ logs
  getRecentLogs(lines: number = 100): string[] {
    try {
      if (!fs.existsSync(this.currentLogFile)) {
        return [];
      }

      const content = fs.readFileSync(this.currentLogFile, 'utf8');
      const allLines = content.split('\n').filter(line => line.trim());
      
      return allLines.slice(-lines);
    } catch (error) {
      this.error('Failed to read recent logs', error);
      return [];
    }
  }

  // إحصائيات الـ logs
  getLogStats(): { totalLines: number; errorCount: number; warnCount: number } {
    try {
      if (!fs.existsSync(this.currentLogFile)) {
        return { totalLines: 0, errorCount: 0, warnCount: 0 };
      }

      const content = fs.readFileSync(this.currentLogFile, 'utf8');
      const lines = content.split('\n').filter(line => line.trim());
      
      const errorCount = lines.filter(line => line.includes('[ERROR]')).length;
      const warnCount = lines.filter(line => line.includes('[WARN]')).length;
      
      return {
        totalLines: lines.length,
        errorCount,
        warnCount
      };
    } catch (error) {
      this.error('Failed to get log stats', error);
      return { totalLines: 0, errorCount: 0, warnCount: 0 };
    }
  }
}

// Singleton instance
const logger = new Logger();

// تصدير logger آمن للاستخدام في جميع أنحاء التطبيق
export const safeLogger = {
  info: (message: string, ...args: any[]) => {
    logger.info(message, args.length > 0 ? logger['sanitizeSensitiveData'](args[0]) : undefined);
  },
  warn: (message: string, ...args: any[]) => {
    logger.warn(message, args.length > 0 ? logger['sanitizeSensitiveData'](args[0]) : undefined);
  },
  error: (message: string, error?: any) => {
    logger.error(message, error);
  },
  debug: (message: string, ...args: any[]) => {
    logger.debug(message, args.length > 0 ? logger['sanitizeSensitiveData'](args[0]) : undefined);
  }
};

export default logger;

// Expose a function to start periodic maintenance so importing this module
// does not create background timers during build/prerender.
export function startLoggerMaintenance() {
  setInterval(() => {
    logger.cleanOldLogs();
  }, 24 * 60 * 60 * 1000);
}
