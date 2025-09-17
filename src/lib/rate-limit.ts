// Enhanced in-memory rate limiting with memory limits and better security
interface RateLimitEntry {
  attempts: number;
  lastAttempt: number;
  blockedUntil?: number;
  firstAttempt: number; // تتبع أول محاولة للكشف عن هجمات متدرجة
}

const rateLimitStore = new Map<string, RateLimitEntry>();
const MAX_STORE_SIZE = 10000; // حد أقصى للذاكرة
const CLEANUP_INTERVAL = 60 * 1000; // تنظيف كل دقيقة

// تنظيف الإدخالات القديمة تلقائياً
setInterval(() => {
  const now = Date.now();
  const toDelete: string[] = [];

  for (const [key, entry] of rateLimitStore.entries()) {
    // حذف الإدخالات القديمة جداً (أكثر من ساعة)
    if (now - entry.lastAttempt > 60 * 60 * 1000) {
      toDelete.push(key);
    }
  }

  toDelete.forEach(key => rateLimitStore.delete(key));

  // إذا تجاوز الحد الأقصى، احذف أقدم الإدخالات
  if (rateLimitStore.size > MAX_STORE_SIZE) {
    const entries = Array.from(rateLimitStore.entries());
    entries.sort((a, b) => a[1].lastAttempt - b[1].lastAttempt);

    const toRemove = entries.slice(0, rateLimitStore.size - MAX_STORE_SIZE + 100);
    toRemove.forEach(([key]) => rateLimitStore.delete(key));
  }
}, CLEANUP_INTERVAL);

export function checkRateLimit(identifier: string, maxAttempts = 5, windowMs = 15 * 60 * 1000): { allowed: boolean; timeLeft?: number; attemptsLeft?: number } {
  const now = Date.now();

  // تنظيف الإدخالات القديمة إذا لزم الأمر
  if (rateLimitStore.size > MAX_STORE_SIZE * 0.9) {
    // تشغيل تنظيف فوري
    const toDelete: string[] = [];
    for (const [key, entry] of rateLimitStore.entries()) {
      if (now - entry.lastAttempt > windowMs * 2) {
        toDelete.push(key);
      }
    }
    toDelete.forEach(key => rateLimitStore.delete(key));
  }

  const entry = rateLimitStore.get(identifier);

  if (!entry) {
    rateLimitStore.set(identifier, {
      attempts: 1,
      lastAttempt: now,
      firstAttempt: now
    });
    return { allowed: true, attemptsLeft: maxAttempts - 1 };
  }

  // إذا كان محظور، تحقق من انتهاء فترة الحظر
  if (entry.blockedUntil && entry.blockedUntil > now) {
    return {
      allowed: false,
      timeLeft: Math.ceil((entry.blockedUntil - now) / 1000),
      attemptsLeft: 0
    };
  }

  // إعادة تعيين العداد إذا انتهت النافذة الزمنية
  if (now - entry.lastAttempt > windowMs) {
    entry.attempts = 1;
    entry.lastAttempt = now;
    entry.firstAttempt = now;
    delete entry.blockedUntil;
    return { allowed: true, attemptsLeft: maxAttempts - 1 };
  }

  // كشف هجمات متدرجة (gradual attacks) - إذا كان هناك محاولات مستمرة على مدى فترة طويلة
  const attackDuration = now - entry.firstAttempt;
  const gradualAttackThreshold = windowMs * 2; // فترة مراقبة أطول
  const gradualAttackRate = entry.attempts / (attackDuration / 1000); // محاولات في الثانية
  
  if (attackDuration > gradualAttackThreshold && gradualAttackRate > 0.1) { // أكثر من محاولة كل 10 ثواني
    if (process.env.NODE_ENV === 'development') {
      console.warn(`Gradual attack detected for identifier: ${identifier}, rate: ${gradualAttackRate} attempts/sec`);
    } else {
      console.warn(`Gradual attack detected for identifier: ${identifier}`);
    }
    entry.blockedUntil = now + windowMs; // حظر لفترة إضافية
    return { allowed: false, timeLeft: windowMs / 1000 };
  }

  // زيادة عدد المحاولات
  entry.attempts++;
  entry.lastAttempt = now;

  // كشف الهجمات المتدرجة (slow brute force)
  const timeSinceFirstAttempt = now - entry.firstAttempt;
  const attemptsPerMinute = (entry.attempts / timeSinceFirstAttempt) * 60 * 1000;

  // إذا كان هناك محاولات كثيرة في وقت قصير، زد من الحظر
  if (attemptsPerMinute > maxAttempts * 2) {
    entry.blockedUntil = now + windowMs * 2; // حظر أطول
    return {
      allowed: false,
      timeLeft: Math.ceil((windowMs * 2) / 1000),
      attemptsLeft: 0
    };
  }

  // حظر إذا تم تجاوز الحد الأقصى
  if (entry.attempts > maxAttempts) {
    entry.blockedUntil = now + windowMs;
    return {
      allowed: false,
      timeLeft: Math.ceil(windowMs / 1000),
      attemptsLeft: 0
    };
  }

  return {
    allowed: true,
    attemptsLeft: maxAttempts - entry.attempts
  };
}

export function resetRateLimit(identifier: string): void {
  rateLimitStore.delete(identifier);
}

// تنظيف الذاكرة كل ساعة
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.blockedUntil && entry.blockedUntil < now) {
      rateLimitStore.delete(key);
    }
  }
}, 60 * 60 * 1000);
