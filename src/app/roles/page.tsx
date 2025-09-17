"use client";
import RolesManager from '@/components/roles/RolesManager';
import { useAuth } from '@/hooks/use-auth';

export default function RolesPage() {
  const { user, loading } = useAuth();

  const isMainAdmin = !!user && ((user.name || '').toLowerCase() === 'فقار' || (user.username || '').toLowerCase() === 'فقار');

  if (loading) return <div className="p-4">جاري التحقق...</div>;

  if (!isMainAdmin) {
    return (
      <div className="p-4">
        <h1 className="text-2xl font-bold mb-4">إدارة الأدوار</h1>
        <p className="text-muted-foreground">غير مسموح - الوصول مقتصر على المسؤول الرئيسي.</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">إدارة الأدوار</h1>
      <RolesManager />
    </div>
  );
}
