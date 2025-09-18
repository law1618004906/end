'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  username: string;
  name?: string;
  role: string | null;
  permissions: string[];
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // دالة لمسح الـ cookies والـ session
  const clearAuthSession = () => {
    console.log('🧹 [Auth] Clearing authentication session');
    // مسح الـ cookies من جانب العميل (لن يمسح الـ httpOnly cookies لكن سيساعد في إعادة التحميل)
    document.cookie = 'session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    document.cookie = '__Host-session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/auth/check', {
        credentials: 'include',
        cache: 'no-cache',
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Auth data received:', data); // Debug log
        
        if (data.authenticated && data.user) {
          // التحقق الإضافي من أن المستخدم نشط
          if (data.user.isActive !== false) {
            setUser(data.user);
            sessionStorage.removeItem('auth-retry-count');
          } else {
            console.warn('المستخدم غير نشط');
            clearAuthSession();
          }
        } else {
          // مسح المستخدم إذا لم يكن مصدقاً
          clearAuthSession();
        }
      } else {
        console.warn('فشل في جلب بيانات المستخدم:', response.status);
        // مسح المستخدم عند فشل التحقق
        clearAuthSession();
      }
    } catch (error) {
      console.warn('خطأ في الشبكة أثناء جلب بيانات المستخدم:', error);
      // مسح المستخدم عند حدوث خطأ في الشبكة
      clearAuthSession();
    } finally {
      setLoading(false);
    }
  };

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      setLoading(true);
      console.log('🚪 [Auth] Attempting login for:', username);
      
      // مسح أي session سابق قبل محاولة تسجيل الدخول الجديد
      setUser(null);
      
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ username, password }),
      });

      console.log('🌐 [Auth] Response status:', response.status);
      if (response.ok) {
        const data = await response.json();
        console.log('✅ [Auth] Login successful:', data.user?.username);
        setUser(data.user);
        return true;
      } else {
        // مسح أي session قديم عند فشل تسجيل الدخول
        clearAuthSession();
        
        // تجربة مطابقة كلمة المرور مباشرة إذا كان المستخدم هو فقار أو ADMIN الوحيد
        let errorMessage = 'فشل في تسجيل الدخول';
        let errorData: any = null;
        try {
          errorData = await response.json();
          if (errorData) {
            errorMessage = (errorData.error as string) || (errorData.message as string) || errorMessage;
          }
        } catch (e) {
          console.warn('⚠️ [Auth] Failed to parse error response');
        }
        console.error('فشل في تسجيل الدخول:', errorMessage);
        return false;
      }
    } catch (error) {
      console.error('خطأ في تسجيل الدخول:', error);
      // مسح المستخدم عند حدوث خطأ
      clearAuthSession();
      return false;
    } finally {
      setLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      setLoading(true);
      console.log('🚪 [Auth] Starting logout process');
      
      // استدعاء API تسجيل الخروج
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      
      console.log('✅ [Auth] Logout API call successful');
    } catch (error) {
      console.error('❌ [Auth] Error during logout:', error);
    } finally {
      // تنظيف حالة المستخدم والـ session نهائياً
      clearAuthSession();
      setLoading(false);
      
      console.log('🔄 [Auth] User state and session cleared');
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  // Global fetch interceptor: when any client fetch returns 401, clear session and redirect to /login.
  // This avoids UI stuck on loading/errors when session expired.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const origFetch = window.fetch;

    async function guardedFetch(input: RequestInfo | URL, init?: RequestInit) {
      try {
        const res = await origFetch(input, init);
        if (res && (res.status === 401 || res.status === 403)) {
          try {
            // clear client-side cached auth state
            clearAuthSession();
          } catch (e) {
            console.warn('Error clearing auth session after 401', e);
          }
          // Redirect to /login (use location to force full reload and clear app state)
          if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }
        return res;
      } catch (err) {
        // network errors - just rethrow so callers can handle
        throw err;
      }
    }

    // Patch
    try {
      // @ts-ignore - allow assignment to window.fetch
      window.fetch = guardedFetch;
    } catch (e) {
      console.warn('Failed to patch window.fetch for auth interception', e);
    }

    return () => {
      try {
        // @ts-ignore
        window.fetch = origFetch;
      } catch (e) {
        // ignore
      }
    };
  }, []);

  const value: AuthContextType = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
