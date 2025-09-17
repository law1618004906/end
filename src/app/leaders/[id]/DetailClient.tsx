"use client";

import React, { useState, useImperativeHandle, forwardRef } from 'react';
import { useRouter } from 'next/navigation';
import IndividualsTable from './IndividualsTable';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

type PersonForm = {
  id?: number | undefined;
  leader_name: string;
  full_name: string;
  notes?: string;
  residence?: string;
  phone?: string;
  workplace?: string;
  center_info?: string;
  station_number?: string;
  votes_count?: number;
};

type Props = { leader: any };

function DetailClientComponent({ leader }: Props, ref: any) {
  const router = useRouter();

  const onAddPerson = (idOrName?: number | string) => {
    // open local modal instead of navigating
    const leaderIdStr = typeof idOrName === 'number' ? String(idOrName) : String(idOrName || '');
  setPersonForm({ id: undefined, leader_name: leader.full_name, full_name: '', notes: '', residence: '', phone: '', workplace: '', center_info: '', station_number: '', votes_count: 0 });
    setPersonOpen(true);
  };

  const [personOpen, setPersonOpen] = useState(false);
  const [personForm, setPersonForm] = useState<PersonForm>({ id: undefined, leader_name: leader.full_name, full_name: '', notes: '', residence: '', phone: '', workplace: '', center_info: '', station_number: '', votes_count: 0 });

  const [personSavedAt, setPersonSavedAt] = useState<number | undefined>(undefined);
  const { toast } = useToast();
  const [tableDir, setTableDir] = useState<'rtl'|'ltr'>('rtl');

  React.useEffect(() => {
    try { console.log('DetailClient: tableDir ->', tableDir); } catch (e) {}
  }, [tableDir]);

  // Leader edit dialog state
  const [editLeaderDialogOpen, setEditLeaderDialogOpen] = useState(false);
  const [editLeaderForm, setEditLeaderForm] = useState({ full_name: '', phone: '', residence: '', workplace: '', center_info: '', station_number: '', votes_count: 0 });

  const openEditLeaderDialog = () => {
    if (!leader) return;
    setEditLeaderForm({
      full_name: leader.full_name,
      phone: leader.phone || '',
      residence: leader.residence || '',
      workplace: leader.workplace || '',
      center_info: leader.center_info || '',
      station_number: leader.station_number || '',
      votes_count: leader.votes_count ?? 0
    });
    setEditLeaderDialogOpen(true);
  };

  // expose imperative handlers to parent (page) so it can open dialogs
  useImperativeHandle(ref, () => ({
    openAddPerson: (id?: number | string) => onAddPerson(id),
    openEditLeader: () => openEditLeaderDialog()
  }));

  const saveEditLeader = async () => {
    if (!leader) return;
    try {
      const res = await fetch(`/api/leaders/${leader.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(editLeaderForm) });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        if (res.status === 409 && err.isDuplicate) {
          toast({ title: 'قائد مكرر', description: 'يوجد قائد آخر بنفس الاسم', variant: 'destructive' });
          return;
        }
        throw new Error('فشل التحديث');
      }
      toast({ title: 'تم التحديث', description: 'تم تحديث بيانات القائد بنجاح' });
      setEditLeaderDialogOpen(false);
      if (typeof window !== 'undefined') window.location.reload();
    } catch (e) {
      console.error('Failed saving leader', e);
      toast({ title: 'خطأ', description: 'فشل في تحديث القائد', variant: 'destructive' });
    }
  };

  async function savePerson() {
    try {
  const payload = { ...personForm, leader_id: leader.id };
      let res;
      if (personForm.id) {
        res = await fetch(`/api/individuals/${personForm.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(payload) });
      } else {
        res = await fetch('/api/individuals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(payload) });
      }
  if (!res.ok) throw new Error('save failed');
  setPersonOpen(false);
  // success toast
  toast({ title: 'تم الحفظ', description: personForm.id ? 'تم تحديث بيانات الفرد بنجاح' : 'تم إضافة الفرد بنجاح' });
  // signal child table to reload
  setPersonSavedAt(Date.now());
    } catch (err) {
      console.error('Failed saving person', err);
  toast({ title: 'خطأ', description: 'فشل حفظ الفرد', variant: 'destructive' });
    }
  }

  return (
    <div>
      <div id="individuals" className="mt-6">
        <div className="flex items-center justify-end gap-2 mb-2">
          <div className="text-sm text-muted-foreground">اتجاه الجدول:</div>
          <div className="flex items-center gap-1">
            <Button size="sm" variant={tableDir === 'rtl' ? 'default' : 'ghost'} onClick={() => setTableDir('rtl')}>RTL</Button>
            <Button size="sm" variant={tableDir === 'ltr' ? 'default' : 'ghost'} onClick={() => setTableDir('ltr')}>LTR</Button>
          </div>
        </div>
        <IndividualsTable
          leaderId={leader.id}
          leaderName={leader.full_name}
          showAll
          tableDir={tableDir}
          onAddPerson={onAddPerson}
          personSavedAt={personSavedAt}
          onOpenPerson={(p) => {
            setPersonForm({
              id: p.id,
              leader_name: p.leader_name ?? leader.full_name,
                notes: (p as any).notes ?? '',
              full_name: p.full_name,
              residence: p.residence ?? '',
              phone: p.phone ?? '',
              workplace: p.workplace ?? '',
              center_info: (p as any).center_info ?? '',
              station_number: p.station_number ?? '',
              votes_count: p.votes_count ?? 0,
            });
            setPersonOpen(true);
          }}
        />
      </div>

      <Dialog open={personOpen} onOpenChange={(v) => setPersonOpen(v)}>
        <DialogContent className="max-w-lg" dir="rtl">
          <DialogHeader>
            <DialogTitle>{personForm.id ? 'تعديل فرد' : 'إضافة فرد'}</DialogTitle>
            <DialogDescription>أدخل بيانات الفرد المرتبط بهذا القائد</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label>الاسم الكامل</Label>
            <Input value={personForm.full_name} onChange={(e:any) => setPersonForm(p => ({ ...p, full_name: e.target.value }))} />
            <Label>مكان الإقامة</Label>
            <Input value={personForm.residence} onChange={(e:any) => setPersonForm(p => ({ ...p, residence: e.target.value }))} />
            <Label>الهاتف</Label>
            <Input value={personForm.phone} onChange={(e:any) => setPersonForm(p => ({ ...p, phone: e.target.value }))} />
            <Label>جهة العمل</Label>
            <Input value={personForm.workplace} onChange={(e:any) => setPersonForm(p => ({ ...p, workplace: e.target.value }))} />
            <Label>معلومات المركز</Label>
            <Input value={personForm.center_info} onChange={(e:any) => setPersonForm(p => ({ ...p, center_info: e.target.value }))} />
            <Label>رقم المحطة</Label>
            <Input value={personForm.station_number} onChange={(e:any) => setPersonForm(p => ({ ...p, station_number: e.target.value }))} />
            <Label>ملاحظات</Label>
            <Input value={personForm.notes || ''} onChange={(e:any) => setPersonForm(p => ({ ...p, notes: e.target.value }))} />
            <Label>عدد الأصوات</Label>
            <Input type="number" value={personForm.votes_count as any} onChange={(e:any) => setPersonForm(p => ({ ...p, votes_count: e.target.value === '' ? 0 : Number(e.target.value) }))} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPersonOpen(false)}>إلغاء</Button>
              <Button onClick={() => savePerson()}>حفظ</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
        {/* Leader Edit Dialog (opened from ClientActions) */}
        <Dialog open={editLeaderDialogOpen} onOpenChange={setEditLeaderDialogOpen}>
        <DialogContent className="max-w-lg" dir="rtl">
          <DialogHeader>
            <DialogTitle>تعديل بيانات القائد</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Label>الاسم الكامل</Label>
            <Input value={editLeaderForm.full_name} onChange={(e:any) => setEditLeaderForm(p => ({ ...p, full_name: e.target.value }))} />
            <Label>الهاتف</Label>
            <Input value={editLeaderForm.phone} onChange={(e:any) => setEditLeaderForm(p => ({ ...p, phone: e.target.value }))} />
            <Label>السكن</Label>
            <Input value={editLeaderForm.residence} onChange={(e:any) => setEditLeaderForm(p => ({ ...p, residence: e.target.value }))} />
            <Label>جهة العمل</Label>
            <Input value={editLeaderForm.workplace} onChange={(e:any) => setEditLeaderForm(p => ({ ...p, workplace: e.target.value }))} />
            <Label>معلومات المركز</Label>
            <Input value={editLeaderForm.center_info} onChange={(e:any) => setEditLeaderForm(p => ({ ...p, center_info: e.target.value }))} />
            <Label>رقم المحطة</Label>
            <Input value={editLeaderForm.station_number} onChange={(e:any) => setEditLeaderForm(p => ({ ...p, station_number: e.target.value }))} />
            <Label>عدد الأصوات</Label>
            <Input type="number" value={editLeaderForm.votes_count as any} onChange={(e:any) => setEditLeaderForm(p => ({ ...p, votes_count: e.target.value === '' ? 0 : Number(e.target.value) }))} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditLeaderDialogOpen(false)}>إلغاء</Button>
              <Button onClick={() => saveEditLeader()}>حفظ</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
export default forwardRef(DetailClientComponent);
