"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Person = {
  id: number;
  full_name: string;
  phone?: string | null;
  votes_count?: number;
  station_number?: string | null;
  residence?: string | null;
  workplace?: string | null;
  leader_name?: string | null;
  center_info?: string | null;
  notes?: string | null; // Added notes property
};

type Props = {
  leaderName?: string;
  leaderId?: number | string;
  onAddPerson?: (leaderIdOrName: number | string | undefined) => void;
  // parent can pass a timestamp that updates when a person was saved; child reloads on change
  personSavedAt?: number;
  onOpenPerson?: (person: Person) => void;
  showAll?: boolean;
  tableDir?: 'rtl' | 'ltr';
};

export default function IndividualsTable({ leaderName, leaderId, onAddPerson, personSavedAt, onOpenPerson, showAll, tableDir }: Props) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [persons, setPersons] = useState<Person[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasNext, setHasNext] = useState(false);
  const [total, setTotal] = useState<number | null>(null);

  const pageSize = 200;

  // Convert Arabic-Indic and Eastern Arabic-Indic digits to ASCII, preserving other characters (including spaces)
  const convertIndicDigits = (val?: string | null) => {
    if (!val) return val ?? null;
    const map: Record<string, string> = {
      '\u0660': '0','\u0661':'1','\u0662':'2','\u0663':'3','\u0664':'4','\u0665':'5','\u0666':'6','\u0667':'7','\u0668':'8','\u0669':'9',
      '\u06F0': '0','\u06F1':'1','\u06F2':'2','\u06F3':'3','\u06F4':'4','\u06F5':'5','\u06F6':'6','\u06F7':'7','\u06F8':'8','\u06F9':'9',
    };
    return String(val).split('').map(ch => map[ch] ?? ch).join('');
  };

  async function load(cursor?: string | null, append = false) {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (leaderName) params.set('leader_name', leaderName);
  if (!showAll && cursor) params.set('cursor', cursor);
  params.set('pageSize', String(pageSize));
  if (showAll) params.set('showAll', '1');

      const res = await fetch(`/api/individuals?${params.toString()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Fetch failed');
      const json = await res.json();
  const data = json?.data || [];
      if (append) setPersons((s) => [...s, ...data]);
      else setPersons(data);
  setNextCursor(showAll ? null : (json?.page?.nextCursor ?? null));
  setHasNext(showAll ? false : Boolean(json?.page?.hasNext));
  setTotal(typeof json?.total === 'number' ? json.total : null);
    } catch (err) {
      console.error('Failed to load individuals', err);
      alert('فشل تحميل الأفراد');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // load first page when leaderName or query changes
    const abort = { v: false } as any;
    (async () => {
      if (!leaderName) return;
    await load(null, false);
    })();
    return () => { abort.v = true; };
  }, [leaderName, q, showAll]);

  async function handleDelete(id?: number) {
    if (!id) return;
    if (!confirm('هل أنت متأكد من حذف هذا الفرد؟')) return;
    try {
      const res = await fetch(`/api/individuals/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('delete failed');
      // reload list
      await load(null, false);
    } catch (err) {
      console.error('Delete failed', err);
      alert('فشل حذف الفرد');
    }
  }

  // expose onPersonSaved hook support - parent can pass a callback to be called after save
  React.useEffect(() => {
    if (personSavedAt) {
      // reload when parent signals a save event
      load(null, false);
    }
  }, [personSavedAt]);

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4 text-center">قائمة الأفراد التابعين</h2>
      <div className="flex items-center gap-3 mb-4 bg-transparent">
        <div className="flex-1">
          <Input placeholder="بحث بالاسم/الهاتف/المركز" value={q} onChange={(e: any) => setQ(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => load(null, false)} disabled={loading} className="bg-red-600 text-white">بحث</Button>
        </div>
      </div>

  <div className="border rounded overflow-hidden">
        <div className="px-4 py-3 bg-[#0f1724] text-white flex items-center">
          <div className="flex-1 text-sm font-medium">بحث بالاسم/الهاتف/المركز</div>
          <div className="text-sm text-white/60">عرض {persons.length}{total !== null ? ` من ${total}` : ''} سجل</div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm table-fixed">
            <thead>
              <tr className="bg-[#111827] text-white/80">
                <th className="p-3 text-right">الاسم</th>
                <th className="p-3 text-right">الهاتف</th>
                <th className="p-3 text-right">السكن</th>
                <th className="p-3 text-right">اسم المركز</th>
                <th className="p-3 text-right">المحطة</th>
                <th className="p-3 text-right">أصوات</th>
                <th className="p-3 text-right">ملاحظات</th>
                <th className="p-3 text-right">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {persons.length === 0 && (
                <tr><td colSpan={8} className="p-6 text-center text-sm text-white/60">لا توجد سجلات</td></tr>
              )}
              {persons.map((p) => (
                <tr key={p.id} className="border-t border-white/5">
                  <td className="p-4 align-middle">{p.full_name}</td>
                  <td className="p-4 align-middle">
                    <PhoneCell phone={p.phone} dirProp={tableDir} />
                  </td>
                  <td className="p-4 align-middle">{p.residence || '—'}</td>
                  <td className="p-4 align-middle">{p.center_info || p.workplace || '—'}</td>
                  <td className="p-4 align-middle"><span dir="ltr" className="inline-block text-left">{convertIndicDigits(p.station_number) || '—'}</span></td>
                  <td className="p-4 align-middle">{p.votes_count ?? 0}</td>
                  <td className="p-4 align-middle">{p.notes || '—'}</td>
                  <td className="p-4 align-middle">
                    <div className="flex items-center gap-2 justify-end">
                      <Button size="sm" variant="ghost" onClick={() => { if (onOpenPerson) return onOpenPerson(p); router.push(`/leaders?openPerson=${p.id}`); }} className="bg-slate-700 text-white">تعديل</Button>
                      <Button size="sm" variant="destructive" onClick={() => handleDelete(p.id)} className="bg-red-600 text-white">حذف</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

  {!showAll && (
  <div className="flex items-center justify-between mt-4">
  <div className="text-sm text-white/60">عرض {persons.length}{total !== null ? ` من ${total}` : ''} سجل</div>
        <div className="flex items-center gap-2">
          <Button onClick={() => { load(null, false); }}>الأول</Button>
          <Button onClick={() => { if (!hasNext || !nextCursor) return; load(nextCursor, true); }} disabled={!hasNext}>تحميل المزيد</Button>
        </div>
      </div>
  )}
    </div>
  );
}

function PhoneCell({ phone, dirProp }: { phone?: string | null; dirProp?: 'rtl' | 'ltr' }) {
  React.useEffect(() => {
    try { console.log('IndividualsTable.PhoneCell dirProp=', dirProp, 'phone=', phone); } catch (e) {}
  }, [dirProp, phone]);
  const convertIndicDigits = (val?: string | null) => {
    if (!val) return val ?? null;
    const map: Record<string, string> = {
      '\u0660': '0','\u0661':'1','\u0662':'2','\u0663':'3','\u0664':'4','\u0665':'5','\u0666':'6','\u0667':'7','\u0668':'8','\u0669':'9',
      '\u06F0': '0','\u06F1':'1','\u06F2':'2','\u06F3':'3','\u06F4':'4','\u06F5':'5','\u06F6':'6','\u06F7':'7','\u06F8':'8','\u06F9':'9',
    };
    return String(val).split('').map(ch => map[ch] ?? ch).join('');
  };

  const display = convertIndicDigits(phone) || '—';
  const dir = dirProp ?? 'ltr';
  return (
    <span
      dir={dir}
      style={{ direction: dir, textAlign: dir === 'ltr' ? 'left' : 'right' }}
      className={`block w-full`}>
      <span className="inline-block">{display}</span>
      <span className="text-xs text-white/40 mr-2 inline-block">[{dir}]</span>
    </span>
  );
}
