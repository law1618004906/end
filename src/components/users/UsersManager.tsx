"use client";

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';

type Role = { id: number; name: string; description?: string };
type User = { id: string; username: string; name?: string; role?: string; isActive?: boolean };

const roleLabel = (name?: string) => {
  if (!name) return 'غير محدد';
  const map: Record<string, string> = {
    ADMIN: 'مدير',
    مدير: 'مدير',
    ROOT: 'الجذر',
    الجذر: 'الجذر',
    EDITOR: 'محرر',
    محرر: 'محرر',
    VIEWER: 'قارئ',
    قارئ: 'قارئ',
  };
  return map[name] ?? name;
};

export default function UsersManager() {
  const { user: authUser } = useAuth();
  const isRoot = !!authUser && authUser.username === 'فقار';
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  async function fetchData() {
    setLoading(true);
    try {
      const res = await fetch('/api/users', { credentials: 'include' });
      if (!res.ok) throw new Error('فشل في جلب المستخدمين');
      const data = await res.json();
      setUsers(data.users || []);
      setRoles(data.roles || []);
    } catch (e) {
      console.error(e);
      toast({ title: 'خطأ', description: 'فشل في جلب بيانات المستخدمين', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchData(); }, []);

  const handleRoleChange = async (userId: string, newRole: string) => {
    // optimistic update
    const prev = users.map(u => ({ ...u }));
    setUsers(u => u.map(x => x.id === userId ? { ...x, role: newRole } : x));
    setSavingId(userId);
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      const data = await res.json().catch(()=>null);
      if (!res.ok) {
        throw new Error(data?.error || 'فشل في تحديث الدور');
      }
      toast({ title: 'تم', description: 'تم تحديث دور المستخدم' });
    } catch (e: any) {
      console.error(e);
      toast({ title: 'خطأ', description: e?.message || 'فشل في تحديث الدور', variant: 'destructive' });
      setUsers(prev);
    } finally {
      setSavingId(null);
    }
  };

  const handleCreateUser = async (e?: React.FormEvent) => {
    if (!isRoot) {
      toast({ title: 'ممنوع', description: 'يستطيع فقط الآدمن الرئيسي إنشاء مستخدمين', variant: 'destructive' });
      return;
    }
    if (e) e.preventDefault();
    const errors: Record<string,string> = {};
    if (!newUsername) errors.username = 'اسم المستخدم مطلوب';
    if (!newName) errors.name = 'الاسم الكامل مطلوب';
    if (!newPassword) errors.password = 'كلمة المرور مطلوبة';
    else {
      const pwd = newPassword;
      if (pwd.length < 8 || pwd.length > 20) errors.password = 'يجب أن تكون كلمة المرور بين 8 و20 حرفًا';
    }
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) {
      toast({ title: 'خطأ', description: 'تحقق من أخطاء النموذج', variant: 'destructive' });
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: newUsername, password: newPassword, name: newName, role: newRole || undefined }),
      });
      const data = await res.json().catch(()=>null);
      if (!res.ok) throw new Error(data?.error || 'فشل في إنشاء المستخدم');
      toast({ title: 'تم', description: 'تم إنشاء المستخدم' });
      setNewUsername(''); setNewPassword(''); setNewName(''); setNewRole('');
      fetchData();
    } catch (err: any) {
      console.error(err);
      toast({ title: 'خطأ', description: err?.message || 'فشل في إنشاء المستخدم', variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteUser = async (userId: string, username?: string) => {
    if (username === 'فقار') {
      toast({ title: 'محظور', description: 'لا يمكن حذف المستخدم الآدمن الرئيسي', variant: 'destructive' });
      return;
    }
    if (!confirm('هل أنت متأكد من حذف هذا المستخدم؟')) return;
    setDeletingId(userId);
    try {
      const res = await fetch(`/api/users/${userId}`, { method: 'DELETE', credentials: 'include' });
      const data = await res.json().catch(()=>null);
      if (!res.ok) throw new Error(data?.error || 'فشل في حذف المستخدم');
      toast({ title: 'تم', description: 'تم حذف المستخدم' });
      fetchData();
    } catch (err: any) {
      console.error(err);
      toast({ title: 'خطأ', description: err?.message || 'فشل في حذف المستخدم', variant: 'destructive' });
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) return <div>جاري التحميل...</div>;

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        {isRoot && (
          <div className="mb-4 p-4 border rounded">
            <form className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end" onSubmit={handleCreateUser}>
            <div className="flex flex-col">
              <input placeholder="اسم المستخدم" value={newUsername} onChange={e=>{ setNewUsername(e.target.value); setFormErrors(f=>{ const copy = { ...f }; delete copy.username; return copy; }); }} className="border p-2" />
              {formErrors.username ? <span className="text-red-600 text-sm">{formErrors.username}</span> : null}
            </div>
            <div className="flex flex-col">
              <input placeholder="كلمة المرور" type="password" value={newPassword} onChange={e=>{ setNewPassword(e.target.value); setFormErrors(f=>{ const copy = { ...f }; delete copy.password; return copy; }); }} className="border p-2" />
              {formErrors.password ? <span className="text-red-600 text-sm">{formErrors.password}</span> : null}
            </div>
            <div className="flex flex-col">
              <input placeholder="الاسم الكامل" value={newName} onChange={e=>{ setNewName(e.target.value); setFormErrors(f=>{ const copy = { ...f }; delete copy.name; return copy; }); }} className="border p-2" />
              {formErrors.name ? <span className="text-red-600 text-sm">{formErrors.name}</span> : null}
            </div>
            <select value={newRole} onChange={e=>setNewRole(e.target.value)} className="border p-2">
              <option value="">-- دور افتراضي --</option>
              {roles.map(r => <option key={r.id} value={r.name}>{roleLabel(r.name)}</option>)}
            </select>
            <div>
              <button className="bg-green-600 text-white px-3 py-2" type="submit" disabled={creating || Object.values(formErrors).some(v=>!!v)}>{creating ? 'جاري الإنشاء...' : 'إنشاء'}</button>
            </div>
            </form>
          </div>
        )}
        <table className="w-full table-auto">
          <thead>
            <tr>
              <th className="text-right p-2">المستخدم</th>
              <th className="text-right p-2">البريد/اسم المستخدم</th>
              <th className="text-right p-2">الدور الحالي</th>
              <th className="p-2">تعيين دور</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-t">
                <td className="p-2 text-right">{u.name || u.username}</td>
                <td className="p-2 text-right">{u.username}</td>
                <td className="p-2 text-right">{roleLabel(u.role)}</td>
                <td className="p-2">
                  <div className="flex items-center gap-2">
                    <select
                      value={u.role || ''}
                      onChange={e => handleRoleChange(u.id, e.target.value)}
                      className="border p-2 rounded"
                    >
                      <option value="">-- اختر دور --</option>
                      {roles.map(r => (
                        <option key={r.id} value={r.name}>{roleLabel(r.name)}</option>
                      ))}
                    </select>
                    <span className="text-sm text-muted-foreground">{savingId === u.id ? 'جارٍ الحفظ...' : ''}</span>
                    {isRoot ? (
                      <button className="text-red-600 ml-2" onClick={()=>handleDeleteUser(u.id, u.username)}>حذف</button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
