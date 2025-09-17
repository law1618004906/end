/**
 * خدمة إدارة ملفات تعريف الارتباط (Cookies)
 * تعالج مشكلات SameSite وتنسيق ملفات تعريف الارتباط
 */

import * as Cookie from 'cookie';

// الإعدادات الافتراضية للكوكيز
const DEFAULT_COOKIE_OPTIONS = {
  path: '/',
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as 'lax' | 'strict' | 'none',
  maxAge: 7 * 24 * 60 * 60, // أسبوع واحد بالثواني
};

// خيارات للكوكيز التي تحتاج للعمل عبر المواقع (مثل HMR)
const CROSS_SITE_COOKIE_OPTIONS = {
  ...DEFAULT_COOKIE_OPTIONS,
  sameSite: 'none' as 'lax' | 'strict' | 'none',
  secure: true, // SameSite=None يتطلب secure=true
};

/**
 * ضبط ملف تعريف ارتباط بالخيارات المناسبة
 */
export function setCookie(
  res: any, 
  name: string, 
  value: string, 
  options: any = {}
) {
  // تحديد ما إذا كانت الكوكي للاستخدام عبر المواقع
  const isCrossSite = name.includes('next_hmr') || 
                     name.includes('__next') || 
                     options.crossSite === true;
  
  // دمج الخيارات المناسبة
  const cookieOptions = {
    ...(isCrossSite ? CROSS_SITE_COOKIE_OPTIONS : DEFAULT_COOKIE_OPTIONS),
    ...options,
  };
  
  // تعديل secure بناءً على البيئة إذا لم يتم تحديدها صراحةً
  if (options.secure === undefined) {
    cookieOptions.secure = process.env.NODE_ENV === 'production';
    
    // إذا كان SameSite=None، يجب أن يكون secure=true
    if (cookieOptions.sameSite === 'none') {
      cookieOptions.secure = true;
    }
  }
  
  // إنشاء سلسلة الكوكي
  const cookieStr = Cookie.serialize(name, value, cookieOptions);
  
  // تحديد رؤوس Set-Cookie
  const previousCookies = res.getHeader('Set-Cookie') || [];
  const cookies = Array.isArray(previousCookies) 
    ? [...previousCookies, cookieStr] 
    : [previousCookies.toString(), cookieStr];
  
  res.setHeader('Set-Cookie', cookies);
  return res;
}

/**
 * تحليل ملفات تعريف الارتباط من رأس الطلب
 */
export function parseCookies(req: any) {
  return Cookie.parse(req.headers.cookie || '');
}

/**
 * تنظيف رؤوس Set-Cookie لضمان ضبط سمة SameSite
 */
export function sanitizeCookieHeaders(res: any, isSecure: boolean = false) {
  const headers = res.getHeader('Set-Cookie');
  if (!headers) return res;
  
  const cookies = Array.isArray(headers) ? headers : [String(headers)];
  
  const sanitized = cookies.map(cookie => {
    // إزالة أي سمة SameSite موجودة
    let cleaned = cookie.replace(/;\s*SameSite=[^;]*/gi, '');
    // Development: ensure SameSite is present to avoid browser warnings
    if (process.env.NODE_ENV !== 'production') {
      if (!/;\s*SameSite=/i.test(cleaned)) {
        cleaned += '; SameSite=Lax';
      }
      // In dev avoid forcing Secure so cookies work over http
      return cleaned;
    }

    // Production: add appropriate SameSite. For HMR/refresh cookies prefer None (requires Secure)
    const namePart = String(cookie).split(';')[0] || '';
    const cookieName = (namePart.split('=')[0] || '').trim();
    const isHmr = /__next_hmr/i.test(cookieName) || /__next_refresh_/i.test(cookieName);

    if (isSecure || isHmr) {
      if (!cleaned.toLowerCase().includes('secure')) {
        cleaned += '; Secure';
      }
      cleaned += '; SameSite=None';
    } else {
      // ensure Secure is not present for non-secure cookies
      cleaned = cleaned.replace(/;\s*Secure/gi, '');
      cleaned += '; SameSite=Lax';
    }
    
    return cleaned;
  });
  
  res.setHeader('Set-Cookie', sanitized);
  return res;
}

/**
 * Sanitize a Set-Cookie header value (string or array) and return the sanitized value
 * without mutating the response object. This avoids calling `res.setHeader` from
 * inside the sanitizer and prevents recursive overrides.
 */
export function sanitizeCookieValue(headers: string | string[], isSecure: boolean = false) {
  if (!headers) return headers;
  const cookies = Array.isArray(headers) ? headers : [String(headers)];

  const sanitized = cookies.map(cookie => {
    let cleaned = cookie.replace(/;\s*SameSite=[^;]*/gi, '');
    if (process.env.NODE_ENV !== 'production') {
      if (!/;\s*SameSite=/i.test(cleaned)) {
        cleaned += '; SameSite=Lax';
      }
      return cleaned;
    }

    const namePart = String(cookie).split(';')[0] || '';
    const cookieName = (namePart.split('=')[0] || '').trim();
    const isHmr = /__next_hmr/i.test(cookieName) || /__next_refresh_/i.test(cookieName);

    if (isSecure || isHmr) {
      if (!cleaned.toLowerCase().includes('secure')) {
        cleaned += '; Secure';
      }
      cleaned += '; SameSite=None';
    } else {
      cleaned = cleaned.replace(/;\s*Secure/gi, '');
      cleaned += '; SameSite=Lax';
    }

    return cleaned;
  });

  return sanitized;
}

const cookieUtils = {
  setCookie,
  parseCookies,
  sanitizeCookieHeaders,
  DEFAULT_COOKIE_OPTIONS,
  CROSS_SITE_COOKIE_OPTIONS,
};

export default cookieUtils;
