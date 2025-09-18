// Simple in-memory cache with TTL
interface CacheEntry<T> {
  data: T;
  expires: number;
}

class SimpleCache {
  private cache = new Map<string, CacheEntry<any>>();

  set<T>(key: string, data: T, ttlMs: number = 60000): void {
    this.cache.set(key, {
      data,
      expires: Date.now() + ttlMs,
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    
    if (Date.now() > entry.expires) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.data;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  // تنظيف الذاكرة من البيانات المنتهية الصلاحية
  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expires) {
        this.cache.delete(key);
      }
    }
  }
}

export const cache = new SimpleCache();

// تنظيف كل 5 دقائق
setInterval(() => {
  cache.cleanup();
}, 5 * 60 * 1000);

// دالة مساعدة للطلبات المخزنة مؤقتًا مع حماية من الطلبات المتكررة
const pendingRequests: Record<string, Promise<any>> = {};

export async function cachedFetch<T>(
  url: string, 
  options?: RequestInit, 
  ttlMs: number = 5000
): Promise<T> {
  const cacheKey = `fetch:${url}`;
  
  // أولاً: التحقق من وجود نتيجة في الذاكرة المؤقتة
  const cached = cache.get<T>(cacheKey);
  if (cached !== null) {
  // cache hit
    return cached;
  }
  
  // ثانياً: التحقق من وجود طلب معلق بنفس المفتاح
  if (cacheKey in pendingRequests) {
  // reusing pending request
    return pendingRequests[cacheKey] as Promise<T>;
  }
  
  // إنشاء طلب جديد واحتفاظ به في قائمة الطلبات المعلقة
  // making new request
  const fetchPromise = (async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000); // مهلة 8 ثواني لمنع التعليق
      
      const response = await fetch(url, { 
        ...options, 
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json() as T;
      cache.set(cacheKey, data, ttlMs);
      return data;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error(`[cache] Error fetching ${url}:`, error);
      } else {
        console.error(`[cache] Error fetching ${url}`);
      }
      throw error;
    } finally {
      // إزالة الطلب من قائمة الطلبات المعلقة بعد الانتهاء
      delete pendingRequests[cacheKey];
    }
  })();
  
  // تخزين وعد الطلب في القائمة
  pendingRequests[cacheKey] = fetchPromise;
  
  return fetchPromise;
}
