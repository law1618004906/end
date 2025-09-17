import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { UserCheck, Users, Shield, Settings } from 'lucide-react';
import { verifyToken, getUserById } from '@/lib/auth';
import UsersManager from '@/components/users/UsersManager';
import { isRootAdmin } from '@/lib/root-admin-protection';

export default async function UsersPage() {
  // قراءة التوكن من الكوكيز من جهة الخادم
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('__Host-session') || cookieStore.get('session');
  const token = sessionCookie?.value;

  if (!token) {
    redirect('/login');
  }

  const payload = verifyToken(token as string);
  if (!payload || !payload.userId) {
    redirect('/login');
  }

  const user = await getUserById(payload.userId);
  if (!user) {
    redirect('/login');
  }

  if (!isRootAdmin(user)) {
    // إعادة التوجيه لمنع الوصول للصفحة بالكامل
    redirect('/');
  }

  // إذا وصلنا حتى هنا فالمستخدم مصرح له (root admin)
  return (
    <div className="space-y-6">
      <div className="text-right">
        <h1 className="text-3xl font-bold tracking-tight">المستخدمين</h1>
        <p className="text-muted-foreground">إدارة المستخدمين والصلاحيات</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>قائمة المستخدمين</CardTitle>
          <CardDescription>جميع المستخدمين المسجلين في النظام</CardDescription>
        </CardHeader>
          <CardContent>
          {/* Client-side users manager for role assignment */}
          <div>
            <UsersManager />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

