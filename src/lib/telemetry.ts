/**
 * ملف استدعاء لمكتبة @opentelemetry
 * هذا الملف يستخدم كملف مرجعي وسيط لتجنب أخطاء vendor chunks
 */

// استدعاء المكتبات بشكل متأخر عند الحاجة فقط
export async function getOpenTelemetry() {
  try {
    // استدعاء ديناميكي لمكتبة opentelemetry فقط عند الحاجة
    const mod = await import('@opentelemetry/api');
    return { api: mod } as any;
  } catch (error) {
    console.warn('OpenTelemetry API not available:', error);
    // إرجاع نسخة مقلدة من المكتبة في حالة الفشل
    return {
      api: {
        trace: {
          getTracer: () => ({
            startSpan: () => ({
              end: () => {},
              setAttribute: () => {},
              setAttributes: () => {},
            }),
          }),
        },
      },
    } as any;
  }
}

// تصدير وظائف مساعدة لتبسيط الاستخدام
export async function createTracer(name = 'default-tracer') {
  try {
    const { api } = await getOpenTelemetry();
    return api.trace.getTracer(name);
  } catch (error) {
    console.warn(`Failed to create tracer '${name}':`, error);
    // إرجاع كائن مقلد للتتبع
    return {
      startSpan: () => ({
        end: () => {},
        setAttribute: () => {},
        setAttributes: () => {},
      }),
    } as any;
  }
}

// تصدير كائن مقلد لاستخدامه كبديل آمن
export const mockOpenTelemetry = {
  api: {
    trace: {
      getTracer: () => ({
        startSpan: () => ({
          end: () => {},
          setAttribute: () => {},
          setAttributes: () => {},
        }),
      }),
    },
  },
};

const telemetryExports = {
  getOpenTelemetry,
  createTracer,
  mockOpenTelemetry,
};

export default telemetryExports;
