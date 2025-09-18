'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { toast } from '@/hooks/use-toast';
import { Edit2, Trash2, Plus, Check, X, Search, Eye, MoreHorizontal } from 'lucide-react';
import DetailClient from './DetailClient';
import ClientActions from './ClientActions';

// Minimal Individual type for this file
interface Individual {
  id?: number;
  full_name: string;
  residence?: string | null;
  phone?: string | null;
  workplace?: string | null;
  center_info?: string | null;
  station_number?: string | null;
  votes_count?: number;
}

async function fetchLeader(id: string) {
  try {
    const lid = Number(id);
    if (!Number.isFinite(lid)) return null;
    const response = await fetch(`/api/leaders/${lid}`, { headers: { 'Cache-Control': 'no-cache' }, next: { revalidate: 0 } });
    if (!response.ok) return null;
    const result = await response.json();
    return result.success ? result.data : result;
  } catch (e) {
    console.error('[leader-detail] fetchLeader error', e);
    return null;
  }
}

export default function LeaderPage() {
  const params = useParams() as { id?: string };
  const id = params?.id;
  const [leader, setLeader] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [individualsCount, setIndividualsCount] = useState(0);
  const detailRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);
  const [selectedAvatarPreview, setSelectedAvatarPreview] = useState<string | null>(null);

  const loadLeaderData = async (leaderId?: string) => {
    if (!leaderId) return;
    setLoading(true);
    try {
      const data = await fetchLeader(leaderId);
      setLeader(data);
      setIndividualsCount(data?.individuals?.length || 0);
    } catch (e) {
      console.error('Error loading leader:', e);
    } finally {
      setLoading(false);
    }
  };

  const convertIndicDigits = (val?: string | null) => {
    if (!val) return val ?? null;
    const map: Record<string, string> = {
      '\u0660': '0','\u0661':'1','\u0662':'2','\u0663':'3','\u0664':'4','\u0665':'5','\u0666':'6','\u0667':'7','\u0668':'8','\u0669':'9',
      '\u06F0': '0','\u06F1':'1','\u06F2':'2','\u06F3':'3','\u06F4':'4','\u06F5':'5','\u06F6':'6','\u06F7':'7','\u06F8':'8','\u06F9':'9',
    };
    return String(val).split('').map(ch => map[ch] ?? ch).join('');
  };

  const handleSelectAvatar = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    const MAX_BYTES = 3 * 1024 * 1024; // 3MB client-side limit
    if (!allowed.includes(file.type.toLowerCase())) {
      toast({ title: 'خطأ', description: 'نوع الملف غير مدعوم. استخدم jpg/png/webp', variant: 'destructive' });
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_BYTES) {
      toast({ title: 'خطأ', description: 'حجم الملف أكبر من 3MB', variant: 'destructive' });
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    // create preview URL
    const url = URL.createObjectURL(file);
    // revoke previous preview if any
    if (selectedAvatarPreview) URL.revokeObjectURL(selectedAvatarPreview);
    setSelectedAvatarFile(file);
    setSelectedAvatarPreview(url);
    // clear native input value remains for reselect
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCancelAvatarSelection = () => {
    if (selectedAvatarPreview) URL.revokeObjectURL(selectedAvatarPreview);
    setSelectedAvatarFile(null);
    setSelectedAvatarPreview(null);
  };

  const handleUploadAvatarConfirm = async () => {
    const file = selectedAvatarFile;
    if (!file || !leader?.id) return;
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`/api/leaders/${leader.id}/avatar`, { method: 'POST', body: fd, credentials: 'include' });
      if (!res.ok) throw new Error('فشل رفع الصورة');
      const data = await res.json().catch(() => null);
      const updated = data?.leader || data?.data || null;
      if (updated) {
        setLeader(updated);
        toast({ title: 'تم', description: 'تم تحديث صورة القائد بنجاح' });
      } else if (data?.avatar) {
        setLeader((prev: any) => ({ ...(prev || {}), avatar: data.avatar }));
        toast({ title: 'تم', description: 'تم تحديث الصورة' });
      } else {
        toast({ title: 'خطأ', description: 'تعذّر تحديث الصورة', variant: 'destructive' });
      }
      // cleanup preview
      handleCancelAvatarSelection();
    } catch (err) {
      console.error('avatar upload error', err);
      toast({ title: 'خطأ', description: 'فشل رفع الصورة', variant: 'destructive' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  useEffect(() => {
    if (id) loadLeaderData(id);
  }, [id]);

  const handleDeleteAllIndividualsForLeader = async () => {
    if (!leader?.id) return;
    if (!confirm(`هل أنت متأكد من حذف جميع الأفراد (${individualsCount}) لهذا القائد؟`)) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/leaders/${leader.id}/individuals`, { method: 'DELETE', credentials: 'include' });
      if (!res.ok) throw new Error('فشل الحذف');
      const data = await res.json().catch(() => null);
      const deletedCount = data?.deletedCount ?? individualsCount;
      setLeader((prev: any) => ({ ...(prev || {}), individuals: [] }));
      setIndividualsCount(0);
      toast({ title: 'تم الحذف', description: `تم حذف ${deletedCount} فرد/أفراد بنجاح` });
    } catch (e) {
      toast({ title: 'خطأ', description: 'فشل في حذف جميع الأفراد', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const exportIndividuals = () => {
    const inds = leader?.individuals || [];
    const headers = [
      'اسم القائد',
      'الاسم الكامل',
      'رقم الهاتف',
      'السكن',
      'العمل',
      'اسم وعنوان المركز',
      'رقم المحطه',
      'عدد الاصوات',
      'الملاحظات'
    ];

    const rows: string[] = [];
    rows.push(headers.join(','));

    // helpers
    const arabicIndicMap: Record<string, string> = {
      '٠': '0','١': '1','٢': '2','٣': '3','٤': '4','٥': '5','٦': '6','٧': '7','٨': '8','٩': '9'
    };
    const normalizeDigits = (s: string) => s.replace(/[\u0660-\u0669]/g, (d) => arabicIndicMap[d] || d).replace(/\u06F0-\u06F9/g, (d) => arabicIndicMap[d] || d);

    const clean = (v: any) => (v === null || v === undefined ? '' : String(v).trim());

    const extractFirstPhone = (text: string) => {
      if (!text) return '';
      const t = normalizeDigits(text.replace(/\s|\(|\)|\-|\//g, ''));
      // look for international or local patterns of 7-13 digits
      const m = t.match(/(?:\+?964|00964)?0?7\d{8}|\d{7,13}/);
      return m ? m[0] : '';
    };

    const extractTrailingSmallNumber = (text: string) => {
      if (!text) return '';
      const t = normalizeDigits(text);
      const m = t.match(/(\d{1,4})\s*$/);
      return m ? m[1] : '';
    };

    const extractStation = (text: string) => {
      if (!text) return '';
      const t = normalizeDigits(text);
      // common phrasing: "محطه 123" or "رقم المحطه 12" or standalone 3-5 digit token
      const m = t.match(/(?:محط(?:ة)?|محطة|محطه|رقم\s*المحط(?:ة)?|رقم\s*المحطة)?\s*(\d{2,6})/i);
      if (m && m[1]) return m[1];
      const fallback = t.match(/\b(\d{3,6})\b/);
      return fallback ? fallback[1] : '';
    };

    const splitSep = /[-—,؛;،|\/]+|\s{2,}|\t+/;

    const jobKeywords = ['كاسب', 'موظف', 'عقد', 'طالب', 'متقاعد', 'ربة', 'ربة بيت', 'بدون', 'ممرضة', 'سائق', 'محاسب', 'طبيب', 'مهندس'];
    const centerKeywords = ['مدينة', 'مدينه', 'حي', 'مركز', 'محطة', 'مكتب', 'مركز انتخابي', 'المدرسة', 'مستشفى', 'مجمع'];
    const containsAny = (s: string, list: string[]) => list.some(k => s.indexOf(k) !== -1);

    inds.forEach((p: any) => {
      let raw = clean(p.full_name || '');
      if (!raw) return;
      if (raw.trim().startsWith('#')) return;

      // remove leading index like "1 - "
      raw = raw.replace(/^\s*\d+\s*[-\.\)]?\s*/, '').trim();

      // proactively normalize digits for parsing
      const rawNorm = normalizeDigits(raw);

      // start with known fields from DB if available
      let phone = clean(p.phone) || '';
      let residence = clean(p.residence) || '';
      let workplace = clean(p.workplace) || '';
      let center_info = clean(p.center_info) || '';
      let station_number = clean(p.station_number) || '';
      let votes = (p.votes_count ?? '').toString() || '';
      let notes = clean((p as any).notes || '');

      // If phone not provided, try extract from text
      if (!phone) {
        phone = extractFirstPhone(raw);
      }

      // remove extracted phone from working text
      let working = raw.replace(/\+?\d[\d\s\-\/()]{5,}\d/g, ' ').replace(/\(0\)\s*/g, ' ');
      working = working.replace(phone, '').trim();

      // attempt to extract station and votes from working text
      if (!station_number) station_number = extractStation(working);
      if ((!votes || votes === '0') && !notes) {
        const v = extractTrailingSmallNumber(working);
        if (v) {
          votes = v;
          // strip votes token
          working = working.replace(new RegExp(v + '\\s*$'), '').trim();
        }
      }

      // split remaining into parts
      const parts = working.split(splitSep).map(s => s.trim()).filter(Boolean);

      // allocate parts: prefer name first, then residence, then workplace/center
      const nameParts: string[] = [];
      for (const partRaw of parts) {
        const part = partRaw.trim();
        const lower = part.toLowerCase();

        // skip if looks like phone/station/votes tokens
        if (!phone && extractFirstPhone(part)) { phone = extractFirstPhone(part); continue; }
        if (!station_number && extractStation(part)) { station_number = extractStation(part); continue; }
        if ((!votes || votes === '0') && /\d{1,4}$/.test(normalizeDigits(part))) {
          const maybe = extractTrailingSmallNumber(part);
          if (maybe) { votes = maybe; continue; }
        }

        if (!workplace && containsAny(lower, jobKeywords)) {
          workplace = part; continue;
        }

        if (!center_info && containsAny(lower, centerKeywords)) {
          center_info = part; continue;
        }

        // if looks like an address/residence (contains شارع|حي|منطقة|محور)
        if (!residence && /(شارع|حي|منطقة|شارع|جادة|عمارة|بناية)/i.test(part)) {
          residence = part; continue;
        }

        // otherwise assume part belongs to name until we have a reasonable name
        if (nameParts.length < 3) {
          nameParts.push(part);
        } else {
          notes = notes ? `${notes} | ${part}` : part;
        }
      }

      const nameCandidate = nameParts.join(' ').trim() || raw.split(splitSep)[0] || raw;

      // final normalization and fallbacks
      const out = {
        leader: clean(leader?.full_name) || 'لايوجد',
        name: nameCandidate || 'لايوجد',
        phone: phone || 'لايوجد',
        residence: residence || 'لايوجد',
        workplace: workplace || 'لايوجد',
        center_info: center_info || 'لايوجد',
        station_number: station_number || 'لايوجد',
        votes: votes || '0',
        notes: notes || 'لايوجد'
      };

      const cols = [out.leader, out.name, out.phone, out.residence, out.workplace, out.center_info, out.station_number, out.votes, out.notes];
      const escaped = cols.map((c) => `"${String(c).replace(/"/g, '""')}"`);
      rows.push(escaped.join(','));
    });

    const csv = rows.join('\n');
    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (leader?.full_name || 'leader').replace(/[^a-zA-Z0-9\u0600-\u06FF\s_-]/g, '').replace(/\s+/g, '_');
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    a.download = `${safeName}_individuals_cleaned_${ts}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    // Best-effort: create a notification for the current user about the export
    try {
      fetch('/api/notifications', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: `تصدير أفراد ${leader?.full_name || ''}`, body: `تم تصدير ${rows.length} فرد/أفراد من القائد ${leader?.full_name || ''}` })
      }).catch(() => {});
    } catch (e) {}
  };

  if (loading) return <div className="max-w-6xl mx-auto py-8 px-6 text-center"><div className="text-lg">جاري التحميل...</div></div>;
  if (!leader) return <div className="max-w-6xl mx-auto py-12"><h2 className="text-lg font-semibold">القائد غير موجود</h2></div>;

  return (
    <div className="max-w-7xl mx-auto py-8 px-6" dir="rtl">
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-3">
          <h1 className="text-3xl font-bold break-words">تفاصيل القائد: {leader.full_name}</h1>
          <div className="w-full sm:w-auto flex sm:justify-end">
            <Button onClick={handleDeleteAllIndividualsForLeader} variant="destructive" disabled={individualsCount === 0 || loading} className="w-full sm:w-auto px-4 py-2">
              <Trash2 className="w-4 h-4 ml-2" />
              حذف كل الأفراد
            </Button>
          </div>
        </div>

  <div className="mb-8">
          <div className="max-w-3xl mx-auto">
            <div className="flex flex-col md:flex-row items-start md:items-stretch gap-4 justify-center">
              <div className="flex-shrink-0">
                {selectedAvatarPreview ? (
                  <div className="flex flex-col items-center">
                    <img src={selectedAvatarPreview} alt="معاينة الصورة" className="w-28 h-28 md:w-40 md:h-40 object-cover rounded-2xl" />
                    <div className="mt-2 flex items-center gap-2">
                      <Button size="sm" onClick={handleUploadAvatarConfirm} disabled={uploadingAvatar}>{uploadingAvatar ? '...جاري الرفع' : 'رفع الصورة'}</Button>
                      <Button size="sm" variant="ghost" onClick={handleCancelAvatarSelection} disabled={uploadingAvatar}>إلغاء</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <img
                      src={leader.avatar || leader.photo || '/default-avatar.svg'}
                      alt="صورة القائد"
                      className="w-28 h-28 md:w-40 md:h-40 object-cover rounded-2xl"
                    />
                    <div className="mt-2 flex items-center justify-center gap-2">
                      <input ref={fileInputRef} onChange={handleAvatarChange} type="file" accept="image/*" className="hidden" />
                      <Button size="sm" variant="ghost" onClick={handleSelectAvatar} disabled={uploadingAvatar}>
                        {uploadingAvatar ? '...جاري الرفع' : 'تغيير الصورة'}
                      </Button>
                    </div>
                  </>
                )}
              </div>
                  <div className="flex flex-col flex-1">
                    <div className="relative pt-6">
                  <h2 className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xl font-semibold">معلومات القائد</h2>
                  <Card className="rounded-2xl overflow-hidden shadow h-28 md:h-40">
                  <div className="flex items-stretch h-full">
                    <div className="md:w-40 bg-red-800/60 text-white flex flex-col items-center justify-center p-4 h-full">
                      <div className="font-bold text-base text-center">الاسم</div>
                      <div className="text-xs opacity-90 text-center">معلومات عامة</div>
                    </div>

                    <div className="flex-1 bg-red-800/60 pt-0 pb-3 text-white">
                      <div className="mt-0 grid items-start grid-cols-2 gap-0 text-xs text-white/80 divide-y divide-white/5">
                        <div className="flex flex-col p-1">
                          <span className="text-xs text-white/60">السكن</span>
                          <span className="font-medium">{leader.residence || '—'}</span>
                        </div>
                        <div className="flex flex-col p-1 border-l border-white/5 pl-3">
                          <span className="text-xs text-white/60">الهاتف</span>
                          <span className="font-medium font-mono"><span dir="ltr" className="inline-block text-left">{convertIndicDigits(leader.phone) || '—'}</span></span>
                        </div>
                        <div className="flex flex-col p-1">
                          <span className="text-xs text-white/60">موقع العمل</span>
                          <span className="font-medium">{leader.workplace || '—'}</span>
                        </div>
                        <div className="flex flex-col p-1 border-l border-white/5 pl-3">
                          <span className="text-xs text-white/60">المركز</span>
                          <span className="font-medium">{leader.center_info || '—'}</span>
                        </div>
                        <div className="flex flex-col p-1">
                          <span className="text-xs text-white/60">رقم المحطة</span>
                          <span className="font-medium font-mono"><span dir="ltr" className="inline-block text-left">{convertIndicDigits(leader.station_number) || '—'}</span></span>
                        </div>
                        <div className="flex flex-col p-1 border-l border-white/5 pl-3">
                          <span className="text-xs text-white/60">تاريخ الإنشاء</span>
                          <span className="font-medium">{leader.createdAt ? new Date(leader.createdAt).toLocaleDateString('ar-EG') : '—'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  </Card>
                </div>

                <div className="mt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 justify-center sm:justify-start">
                  <div className="flex gap-2 items-center sm:items-stretch">
                    <span className="inline-block bg-primary/20 text-primary-foreground text-sm font-semibold px-3 py-1 rounded-md">{leader.votes_count || 0} أصوات</span>
                    <span className="inline-block bg-muted/20 text-muted-foreground text-sm font-semibold px-3 py-1 rounded-md">{individualsCount} أفراد</span>
                  </div>
                  <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    <Button variant="outline" size="sm" onClick={() => detailRef.current?.openEditLeader?.()} className="w-full sm:w-auto">تعديل القائد</Button>
                    <Button className="bg-red-600 text-white w-full sm:w-auto" size="sm" onClick={() => detailRef.current?.openAddPerson?.(leader.id)}>إضافة فرد</Button>
                    <Button variant="ghost" size="sm" onClick={() => { if (detailRef.current?.openAddPerson) return detailRef.current.openAddPerson(leader.id); window.location.href = `/leaders?addPerson=${leader.id}`; }} className="w-full sm:w-auto">استيراد Excel</Button>
                    <Button variant="ghost" size="sm" onClick={() => exportIndividuals()} className="w-full sm:w-auto">تصدير الأفراد</Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <DetailClient ref={detailRef} leader={leader} />
        </div>

        <div className="mt-4">
          <ClientActions
            leader={leader}
            onAddPerson={() => detailRef.current?.openAddPerson?.(leader.id)}
            onEditLeader={() => detailRef.current?.openEditLeader?.()}
          />
        </div>
      </div>
    </div>
  );
}
