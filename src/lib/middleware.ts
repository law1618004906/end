import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, getUserById } from './auth';
import { ensureRootAdminPermissions } from './root-admin-protection';

export async function getAuthenticatedUser(request: NextRequest) {
  // حاول أولاً قراءة التوكن من الكوكي HttpOnly الذي نضبطه عند تسجيل الدخول
  const cookieToken =
    request.cookies.get('__Host-session')?.value ||
    request.cookies.get('session')?.value;
  // في بيئة الإنتاج: نعتمد فقط على الكوكي HttpOnly ولا نسمح بهيدر Authorization
  const token = cookieToken;
  // auth token presence logged via logger when needed
  if (!token) {
    return null;
  }

  const payload = verifyToken(token);
  // token payload debug removed
  
  if (!payload || !payload.userId) {
  // invalid payload
    return null;
  }

  try {
    const user = await getUserById(payload.userId);
    
    // التحقق من أن المستخدم نشط
    if (!user || user.isActive === false) {
      return null;
    }
    
    // تطبيق حماية المستخدم الآدمن الرئيسي
    return ensureRootAdminPermissions(user);
  } catch (error) {
    // لا تكشف تفاصيل الخطأ للعميل - فقط سجلها بدون معلومات حساسة
    if (process.env.NODE_ENV === 'development') {
      console.error("Authentication middleware error occurred:", error);
    } else {
      console.error("Authentication middleware error occurred");
    }
    return null;
  }
}

export function requireAuth(handler: (request: NextRequest, user: any) => Promise<NextResponse>) {
  return async (request: NextRequest): Promise<NextResponse> => {
    // debug logs removed
    const user = await getAuthenticatedUser(request);
    
    if (!user) {
  // debug logs removed
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // التحقق الإضافي من أن المستخدم نشط
    if (user.isActive === false) {
      return NextResponse.json({ error: 'Account is deactivated' }, { status: 403 });
    }

  // debug logs removed
    return handler(request, user);
  };
}

// Helper: get permissions from user object
function getUserPermissions(user: any): string[] {
  // المستخدم الذي تم جلبه من getUserById سيحتوي بالفعل على حقل الأذونات
  return user?.permissions || [];
}

// Support two usages:
// 1) Wrapper: requirePermission('perm')(handler) -> returns a handler protected by auth+permission
// 2) Predicate: requirePermission('perm')(request, user) -> returns boolean for inline checks
export function requirePermission(permission: string) {
  return function (
    arg1: ((request: NextRequest, user: any) => Promise<NextResponse>) | NextRequest,
    arg2?: any
  ): any {
    // Predicate style: (request, user) => boolean
    if (arg1 && typeof arg1 !== 'function' && arg2 !== undefined) {
      const user = arg2;
      if (!user) return false;
  if (user.role === 'مدير') return true;
      const perms = getUserPermissions(user);
      return perms.includes(permission); // لا نحتاج إلى 'all' هنا لأن ADMIN يغطيها
    }

    // Wrapper style: (handler) => protectedHandler
    const handler = arg1 as (request: NextRequest, user: any) => Promise<NextResponse>;
    return requireAuth(async (request: NextRequest, user: any): Promise<NextResponse> => {
    if (user.role === 'مدير') {
        return handler(request, user);
      }
      const perms = getUserPermissions(user);
      if (perms.includes(permission)) {
        return handler(request, user);
      }
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    });
  };
}

export function requireRole(roleName: string) {
  return function(handler: (request: NextRequest, user: any) => Promise<NextResponse>) {
    return requireAuth(async (request: NextRequest, user: any): Promise<NextResponse> => {
  if (user.role === roleName || user.role === 'مدير') {
        return handler(request, user);
      }
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    });
  };
}

export function middleware(request: NextRequest) {
  // Example: Redirect to /login if not authenticated
  const token =
    request.cookies.get('__Host-session')?.value ||
    request.cookies.get('session')?.value;

  if (!token) {
    // Check if already on login page to prevent redirect loop
    if (request.nextUrl.pathname === '/login') {
      return NextResponse.next(); // Avoid redirect loop if already on /login
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

// Require that the authenticated user is the root admin (username 'فقار')
export function requireRootAdmin(handler: (request: NextRequest, user: any) => Promise<NextResponse>) {
  return async (request: NextRequest): Promise<NextResponse> => {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    // import helper to check root admin
    const { isRootAdmin } = await import('./root-admin-protection');
    // Allow if user explicitly has role 'الجذر' or matches root username
    if (!(isRootAdmin(user) || user.role === 'الجذر' || user.username === 'فقار')) {
      return NextResponse.redirect(new URL('/', request.url));
    }

    return handler(request, user);
  };
}
