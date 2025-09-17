'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';

interface AuthCheckProps {
  children: React.ReactNode;
}

export default function AuthCheck({ children }: AuthCheckProps) {
  const { user, loading, isAuthenticated, refreshUser } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // الصفحات التي لا تتطلب التحقق من المصادقة
  const publicPages = ['/login', '/register', '/forgot-password', '/reset-password', '/verify'];
  const isPublicPage = publicPages.includes(pathname || '') || (pathname || '').startsWith('/public/');

  useEffect(() => {
    if (loading) return;

    if (isPublicPage) {
      // إذا كان المستخدم مصادقًا عليه ويحاول الوصول إلى صفحة عامة، أعد توجيهه إلى الصفحة الرئيسية
      if (isAuthenticated) {
        router.push('/');
      }
      return;
    }

    // إذا لم يكن المستخدم مصادقًا عليه ويحاول الوصول إلى صفحة خاصة، أعد توجيهه إلى صفحة تسجيل الدخول
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [loading, isAuthenticated, isPublicPage, router, refreshUser]);

  // إذا كان في صفحة تسجيل الدخول، اعرض المحتوى مباشرة
  if (isPublicPage) {
    return <>{children}</>;
  }

  // إذا كان يحمل، اعرض شاشة تحميل
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-amber-400/30 border-t-amber-400 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white/70">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  // إذا كان مصادق عليه، اعرض المحتوى
  if (isAuthenticated) {
    return <>{children}</>;
  }

  // خلاف ذلك، لا تعرض شيء (سيتم التوجه لصفحة الدخول)
  return null;
}
