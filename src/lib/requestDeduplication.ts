// src/lib/requestDeduplication.ts
// مكتبة لمنع تكرار الطلبات - خاصة بالطلب التابع لعنصر معين

// تخزين مؤقت للطلبات المعلقة
type PendingRequestCache = {
  [key: string]: {
    promise: Promise<any>;
    timestamp: number;
  };
};

// محدد زمن انتهاء صلاحية الطلب المخزن (30 ثانية)
const EXPIRY_TIME_MS = 30 * 1000;

// ذاكرة مؤقتة عامة للطلبات
export const pendingRequests: PendingRequestCache = {};

/**
 * دالة لتنفيذ طلب مع منع التكرار
 * 
 * @param key المفتاح الفريد للطلب
 * @param fetchFn الدالة التي تنفذ الطلب
 * @param timeoutMs وقت انتهاء الصلاحية بالمللي ثانية
 * @returns وعد بنتيجة الطلب
 */
export async function deduplicatedRequest<T>(
  key: string, 
  fetchFn: () => Promise<T>, 
  timeoutMs: number = EXPIRY_TIME_MS
): Promise<T> {
  // تنظيف الطلبات القديمة
  cleanExpiredRequests();
  
  // إذا كان هناك طلب معلق، نعيد استخدامه
  if (pendingRequests[key]) {
  // reusing pending request
    return pendingRequests[key].promise as Promise<T>;
  }
  
  // إنشاء طلب جديد
  // creating new request
  const requestPromise = (async () => {
    try {
      return await fetchFn();
    } finally {
      // تنفيذ متأخر لإزالة الطلب من القائمة
      setTimeout(() => {
        if (pendingRequests[key]) {
          delete pendingRequests[key];
        }
      }, 500);
    }
  })();
  
  // تخزين الطلب في القائمة
  pendingRequests[key] = {
    promise: requestPromise,
    timestamp: Date.now()
  };
  
  return requestPromise;
}

/**
 * تنظيف الطلبات منتهية الصلاحية من الذاكرة
 */
function cleanExpiredRequests(): void {
  const now = Date.now();
  Object.keys(pendingRequests).forEach(key => {
    if (now - pendingRequests[key].timestamp > EXPIRY_TIME_MS) {
      delete pendingRequests[key];
    }
  });
}

// تنظيف تلقائي كل دقيقة
if (typeof window !== 'undefined') {
  setInterval(cleanExpiredRequests, 60 * 1000);
}

export default deduplicatedRequest;
