/**
 * خدمة تحميل الخطوط المُحسنة
 * تتعامل مع تحميل الخطوط وتسجيل الأحداث وتجنب FOUC
 */

// تنفيذ فوري لتسريع التحميل
(function() {
  // تعريف تابع تسجيل حالة تحميل الخطوط
  function registerFontLoadingState() {
    const html = document.documentElement;
    
    // تسجيل الحالة الأولية
    if (document.fonts && document.fonts.ready) {
      html.classList.add('fonts-loading');
      
      // إنشاء وعد لتحميل الخطوط
      document.fonts.ready.then(() => {
        html.classList.remove('fonts-loading');
        html.classList.add('fonts-loaded');
        
        // إزالة وضع منع FOUC بعد تحميل الخطوط باستخدام الفئات فقط
          setTimeout(() => {
            // نعتمد على CSS للتحكم بالظهور بدل تعيين style مباشر
            html.classList.add('fonts-visibility-visible');
          
            // تسجيل حدث اكتمال تحميل الخطوط
            const fontLoadedEvent = new CustomEvent('fontsLoaded');
            document.dispatchEvent(fontLoadedEvent);
          }, 0);
      });
    }
    
    // في حالة الفشل، إظهار المحتوى بعد 3 ثوانٍ باستخدام الفئات
    setTimeout(() => {
      html.classList.add('fonts-fallback-loaded');
      html.classList.add('fonts-visibility-visible');
      
      // تسجيل حدث الفشل الآمن
      const fontTimeoutEvent = new CustomEvent('fontsFallbackLoaded');
      document.dispatchEvent(fontTimeoutEvent);
    }, 3000);
  }

  // تسجيل حالة تحميل الصفحة
  function registerPageLoadingState() {
    const html = document.documentElement;
    
    // تسجيل حدث DOMContentLoaded
    document.addEventListener('DOMContentLoaded', () => {
      html.classList.add('dom-loaded');
    });
    
    // تسجيل حدث اكتمال تحميل الصفحة
    window.addEventListener('load', () => {
      html.classList.add('page-loaded');
      
      // تأكيد إظهار الصفحة بعد اكتمال التحميل عن طريق الفئات
      setTimeout(() => {
        html.classList.add('fonts-visibility-visible');
        html.classList.remove('no-transitions');
      }, 0);
    });
  }
  
  // تجهيز تحميل الخطوط المسبق للخطوط الأساسية
  function preloadCriticalFonts() {
    // تعطيل الإنشاء الديناميكي لروابط preload على الـ client لتجنب
    // التكرار مع preloads التي يُنشئها Next/server.
    // إذا كنت تحتاج لإضافة preload يدوياً ضعها داخل <head> على مستوى
    // server-side (مثلاً في src/app/layout.tsx).
    return;
  }
  
  // تنفيذ التوابع
  // نترك preloadCriticalFonts كـ no-op لأن Next قد يولّد preload من قبل.
  // preloadCriticalFonts();
  registerFontLoadingState();
  registerPageLoadingState();
})();
