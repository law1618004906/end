"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

type Props = { leader: any; onAddPerson?: () => void; onEditLeader?: (id?: number) => void };

export default function ClientActions({ leader, onAddPerson, onEditLeader }: Props) {
  const router = useRouter();

  const openAddPerson = () => {
    if (typeof onAddPerson === 'function') return onAddPerson();
    // fallback: navigate to leaders page which will open the modal there
    router.push(`/leaders?addPerson=${leader.id}`);
  };

  const openEditPerson = (personId?: number) => {
    if (!personId) return;
    // prefer query param pattern used in the app
    router.push(`/leaders?openPerson=${personId}`);
  };

  const handleDelete = async (personId?: number) => {
    if (!personId) return;
    if (!confirm('هل أنت متأكد من حذف هذا الفرد؟')) return;
    try {
      const res = await fetch(`/api/individuals/${personId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('فشل الحذف');
      router.refresh();
    } catch (err) {
      alert('فشل حذف الفرد');
    }
  };

  return (
    <div>
      

      

      {/* استعيض عن معاينة الأفراد المحدودة بزر للانتقال إلى القائمة الكاملة أدناه */}
      
    </div>
  );
}
