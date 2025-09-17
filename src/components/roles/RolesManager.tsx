"use client";
import React, { useEffect, useState } from 'react';

type Permission = { id: number; name: string; description?: string };
type Role = { id: number; name: string; description?: string; permissions: Permission[] };

export default function RolesManager() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  async function fetchRoles() {
    setLoading(true);
    try {
      const res = await fetch('/api/roles');
      if (!res.ok) throw new Error('Failed to fetch roles');
      const data = await res.json();
      setRoles(data.roles || []);
    } catch (e) {
      console.error(e);
      alert('فشل في جلب الأدوار');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchRoles();
  }, []);

  async function createRole(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch('/api/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, permissionIds: [] }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'فشل في إنشاء الدور');
        return;
      }
      setName('');
      setDescription('');
      fetchRoles();
    } catch (err) {
      console.error(err);
      alert('فشل في إنشاء الدور');
    }
  }

  async function deleteRole(id: number) {
    if (!confirm('هل تريد حذف هذا الدور؟')) return;
    try {
      const res = await fetch(`/api/roles/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'فشل في حذف الدور');
        return;
      }
      fetchRoles();
    } catch (err) {
      console.error(err);
      alert('فشل في حذف الدور');
    }
  }

  return (
    <div>
      <section className="mb-6">
        <h2 className="text-lg font-semibold">إنشاء دور جديد</h2>
        <form onSubmit={createRole} className="mt-2 flex gap-2">
          <input className="border p-2" placeholder="اسم الدور (مثل مدير أو محرر)" value={name} onChange={e => setName(e.target.value)} />
          <input className="border p-2" placeholder="الوصف" value={description} onChange={e => setDescription(e.target.value)} />
          <button className="bg-blue-600 text-white px-3 py-2" type="submit">إنشاء</button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">القائمة</h2>
        {loading ? (
          <div>جاري التحميل...</div>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="border p-2 text-right">الاسم</th>
                <th className="border p-2 text-right">الوصف</th>
                <th className="border p-2 text-right">الأذونات</th>
                <th className="border p-2">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {roles.map(r => (
                <tr key={r.id}>
                  <td className="border p-2 text-right">{(function(){
                    const map: Record<string,string> = { ADMIN: 'مدير', مدير: 'مدير', ROOT: 'الجذر', الجذر: 'الجذر', EDITOR: 'محرر', محرر: 'محرر', VIEWER: 'قارئ', قارئ: 'قارئ' };
                    return map[r.name] ?? r.name;
                  })()}</td>
                  <td className="border p-2 text-right">{r.description}</td>
                  <td className="border p-2 text-right">{r.permissions?.map(p => p.name).join(', ')}</td>
                  <td className="border p-2">
                    <button className="text-red-600" onClick={() => deleteRole(r.id)}>حذف</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
