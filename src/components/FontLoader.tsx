/**
 * مكون تحميل الخطوط
 * يوفر طريقة فعالة لتحميل الخطوط المخصصة بدون وميض
 */
'use client';

import { useEffect, useRef } from 'react';

interface FontLoaderProps {
  fontUrls?: string[];
  fontDisplay?: 'auto' | 'block' | 'swap' | 'fallback' | 'optional';
  timeout?: number;
}

export default function FontLoader({
  fontUrls = [
    '/_next/static/media/2dc625304a276794-s.p.woff2'
  ],
  fontDisplay = 'swap',
  timeout = 2000
}: FontLoaderProps) {
  const fontLoaded = useRef(false);
  
  // إدارة تحميل الخطوط
  useEffect(() => {
    if (fontLoaded.current) return;
    
    // تحديد عنصر HTML الجذر
    const html = document.documentElement;
    html.classList.add('fonts-loading');
    
  // لا نقوم بإنشاء روابط preload هنا على الـ client لأن Next/server
  // أو build-time قد يكونان قد أضافا preload بالفعل (avoid duplication).
  // نعتمد على إضافة/إزالة الفئات CSS فقط لمعالجة إظهار المحتوى عند تحميل الخطوط.
    
    // تتبع حالة تحميل الخطوط
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        html.classList.remove('fonts-loading');
        html.classList.add('fonts-loaded');
        // لا نغيّر style مباشرة لتجنّب forced layout؛ نعتمد على CSS
        fontLoaded.current = true;
      });
    }
    
    // إظهار المحتوى بعد انتهاء المهلة حتى لو لم يتم تحميل الخطوط
    const timer = setTimeout(() => {
      html.classList.remove('fonts-loading');
      html.classList.add('fonts-timeout');
      html.classList.add('fonts-loaded'); // نضيف هذا الصف أيضاً للتأكد من ظهور المحتوى
      // لا نعيّن visibility مباشرة هنا
    }, timeout);
    
    return () => clearTimeout(timer);
  }, [fontUrls, timeout]);
  
  // لا يتم عرض أي عناصر مرئية من هذا المكون
  return null;
}
