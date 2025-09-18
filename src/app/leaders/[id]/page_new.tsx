'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { toPlainNumber } from '@/lib/serialize';
import { getLeaderByIdWithAggregates } from '@/lib/leaderRepo';
import { Edit2, Trash2, Plus, Save, X, Check, Minus, Search, Eye, MoreHorizontal } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import DetailClient from './DetailClient';

type Params = { params: Promise<{ id: string }> };

// Individual component for editing
interface Individual {
  id?: number;
  full_name: string;
  residence: string | null;
  phone: string | null;
  workplace: string | null;
  center_info: string | null;
  station_number: string | null;
  votes_count: number;
}

// Interactive Individuals Table Component
function IndividualsTable({ 
  individuals: initialIndividuals, 
  leaderId, 
  onUpdateCount 
}: { 
  individuals: Individual[], 
  leaderId: string,
  onUpdateCount: (newCount: number) => void 
}) {
  const [individuals, setIndividuals] = useState<Individual[]>(initialIndividuals);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Individual | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIndividuals, setSelectedIndividuals] = useState<number[]>([]);
  const [showDetails, setShowDetails] = useState(true);
  const [isSmall, setIsSmall] = useState<boolean>(false);

  const [newIndividual, setNewIndividual] = useState<Individual>({
    full_name: '',
    residence: null,
    phone: null,
    workplace: null,
    center_info: null,
    station_number: null,
    votes_count: 0
  });

  // Multiple individuals state
  const [isAddingMultiple, setIsAddingMultiple] = useState(false);
  const [numberOfFields, setNumberOfFields] = useState(5);
  const [multipleIndividuals, setMultipleIndividuals] = useState<Individual[]>([]);

  // وظائف التحديد والبحث
  const filteredIndividuals = individuals.filter(individual =>
    individual.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    individual.residence?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    individual.phone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    individual.workplace?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Map a filtered list index to the original individuals index
  const filteredIndexToOriginal = (filteredIndex: number) => {
    const item = filteredIndividuals[filteredIndex];
    return individuals.findIndex(i => i.id === item?.id);
  };

  const toggleSelectIndividual = (index: number) => {
    setSelectedIndividuals(prev => 
      prev.includes(index) 
        ? prev.filter(i => i !== index)
        : [...prev, index]
    );
  };

  const selectAllIndividuals = () => {
    if (selectedIndividuals.length === filteredIndividuals.length) {
      setSelectedIndividuals([]);
    } else {
      setSelectedIndividuals(filteredIndividuals.map((_, index) => index));
    }
  };

  const deleteSelectedIndividuals = async () => {
    if (selectedIndividuals.length === 0 || isProcessing) return;
    
    if (!confirm(`هل أنت متأكد من حذف ${selectedIndividuals.length} فرد؟`)) return;

    setIsProcessing(true);
    try {
      const promises = selectedIndividuals.map(index => {
        const individual = filteredIndividuals[index];
        return fetch(`/api/individuals/${individual.id}`, {
          method: 'DELETE',
          credentials: 'include'
        });
      });

      await Promise.all(promises);
      
      // Map selected (filtered) indices to original indices and remove those
      const originalIndices = selectedIndividuals
        .map(i => filteredIndexToOriginal(i))
        .filter(i => i !== -1);

      const remainingIndividuals = individuals.filter((_, idx) => !originalIndices.includes(idx));

      setIndividuals(remainingIndividuals);
      onUpdateCount(remainingIndividuals.length);
      setSelectedIndividuals([]);
      
      toast({
        title: 'تم الحذف',
        description: `تم حذف ${selectedIndividuals.length} فرد بنجاح`
      });
    } catch (error) {
      toast({
        title: 'خطأ',
        description: 'فشل في حذف الأفراد المحددين',
        variant: 'destructive'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const deleteAllIndividuals = async () => {
    if (isProcessing) return;
    if (!individuals || individuals.length === 0) return;
    if (!confirm(`هل أنت متأكد من حذف جميع الأفراد (${individuals.length}) لهذا القائد؟`)) return;

    setIsProcessing(true);
    try {
      const response = await fetch(`/api/leaders/${leaderId}/individuals`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (!response.ok) throw new Error('فشل الحذف');

      const data = await response.json();
      const deletedCount = data?.deletedCount ?? individuals.length;

      setIndividuals([]);
      onUpdateCount(0);
      setSelectedIndividuals([]);

      toast({
        title: 'تم الحذف',
        description: `تم حذف ${deletedCount} فرد/أفراد بنجاح`
      });
    } catch (error) {
      toast({
        title: 'خطأ',
        description: 'فشل في حذف جميع الأفراد',
        variant: 'destructive'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Initialize multiple individuals
  const initializeMultipleFields = (count: number) => {
    const fields = Array.from({ length: count }, (_, index) => ({
      full_name: '',
      residence: null,
      phone: null,
      workplace: null,
      center_info: null,
      station_number: null,
      votes_count: 0
    }));
    setMultipleIndividuals(fields);
  };

  // Remove a field from multiple individuals
  const removeMultipleField = (index: number) => {
    setMultipleIndividuals(prev => prev.filter((_, i) => i !== index));
  };

  // Update a field in multiple individuals
  const updateMultipleField = (index: number, field: keyof Individual, value: any) => {
    setMultipleIndividuals(prev => 
      prev.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const startEdit = (index: number) => {
    // index is the filtered list index shown in the table
    setEditingIndex(index);
    setEditForm({ ...(filteredIndividuals[index] || {} as Individual) });
  };

  const cancelEdit = () => {
    setEditingIndex(null);
    setEditForm(null);
  };

  const saveEdit = async () => {
    if (!editForm || editingIndex === null) return;
    if (isProcessing) return;

    setIsProcessing(true);
    try {
      const response = await fetch(`/api/individuals/${editForm.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(editForm)
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 409 && errorData.isDuplicate) {
          toast({
            title: 'فرد مكرر',
            description: 'هذا الفرد مضاف مسبقاً تحت نفس القائد',
            variant: 'destructive'
          });
          return;
        }
        throw new Error('فشل التحديث');
      }

      const updatedIndividuals = [...individuals];
      // Map editingIndex (filtered) to original index in individuals
      const originalIdx = filteredIndexToOriginal(editingIndex);
      if (originalIdx !== -1) {
        updatedIndividuals[originalIdx] = editForm;
      }
      setIndividuals(updatedIndividuals);
      setEditingIndex(null);
      setEditForm(null);
      
      toast({
        title: 'تم التحديث',
        description: 'تم تحديث بيانات الفرد بنجاح'
      });
    } catch (error) {
      toast({
        title: 'خطأ',
        description: 'فشل في تحديث الفرد',
        variant: 'destructive'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const deleteIndividual = async (index: number) => {
    if (isProcessing) return;
    // index is a filtered list index; map to original
    const originalIdx = filteredIndexToOriginal(index);
    if (originalIdx === -1) return;

    const individual = individuals[originalIdx];
    if (!individual?.id) return;

    if (!confirm('هل أنت متأكد من حذف هذا الفرد؟')) return;

    setIsProcessing(true);
    try {
      const response = await fetch(`/api/individuals/${individual.id}`, {
        method: 'DELETE',
        credentials: 'include'
      });

      if (!response.ok) throw new Error('فشل الحذف');

      const updatedIndividuals = individuals.filter((_, i) => i !== originalIdx);
      setIndividuals(updatedIndividuals);
      onUpdateCount(updatedIndividuals.length);
      
      toast({
        title: 'تم الحذف',
        description: 'تم حذف الفرد بنجاح'
      });
    } catch (error) {
      toast({
        title: 'خطأ',
        description: 'فشل في حذف الفرد',
        variant: 'destructive'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const addIndividual = async () => {
    if (isProcessing) return;
    
    if (!newIndividual.full_name.trim()) {
      toast({
        title: 'خطأ',
        description: 'يجب إدخال اسم الفرد',
        variant: 'destructive'
      });
      return;
    }

    try {
      const leaderName = document.querySelector('h1')?.textContent?.replace('تفاصيل القائد: ', '') || '';
      
      const response = await fetch('/api/individuals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...newIndividual,
          notes: (newIndividual as any).notes ?? '',
          leader_name: leaderName,
          leader_id: leaderId ? Number(leaderId) : undefined
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 409 && errorData.isDuplicate) {
          toast({
            title: 'فرد مكرر',
            description: 'هذا الفرد مضاف مسبقاً تحت نفس القائد',
            variant: 'destructive'
          });
          return;
        }
        throw new Error('فشل إضافة الفرد');
      }

      const result = await response.json();
      const updatedIndividuals = [...individuals, result.data];
      setIndividuals(updatedIndividuals);
      onUpdateCount(updatedIndividuals.length);
      
      // Reset form
      setNewIndividual({
        full_name: '',
        residence: null,
        phone: null,
        workplace: null,
        center_info: null,
        station_number: null,
        votes_count: 0
      });
      setIsAdding(false);
      
      toast({
        title: 'تم الإضافة',
        description: 'تم إضافة الفرد بنجاح'
      });
    } catch (error) {
      toast({
        title: 'خطأ',
        description: 'فشل في إضافة الفرد',
        variant: 'destructive'
      });
    }
  };

  useEffect(() => {
    const onResize = () => setIsSmall(typeof window !== 'undefined' ? window.innerWidth < 768 : false);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div className="space-y-4">
      {/* شريط الأدوات */}
      <div className="bg-gradient-to-r from-gray-50 to-blue-50 p-4 rounded-lg border border-gray-300 shadow-md">
        <div className="flex flex-wrap gap-4 items-center justify-between">
          {/* حقل البحث */}
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                type="text"
                placeholder="البحث في الأفراد (الاسم، السكن، الهاتف، العمل...)"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-10 text-center text-lg bg-white border-2 border-gray-300 focus:border-blue-500"
              />
            </div>
          </div>
          
          {/* أزرار الإجراءات */}
          <div className="flex gap-2 flex-wrap">
            <Button
              onClick={() => setIsAdding(!isAdding)}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 font-bold text-lg shadow-md"
              disabled={isProcessing}
            >
              <Plus className="w-5 h-5 ml-2" />
              إضافة فرد
            </Button>
            
            <Button
              onClick={() => setIsAddingMultiple(!isAddingMultiple)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 font-bold text-lg shadow-md"
              disabled={isProcessing}
            >
              <MoreHorizontal className="w-5 h-5 ml-2" />
              إجراءات متعددة
            </Button>
            
            <Button
              onClick={deleteAllIndividuals}
              variant="destructive"
              className="px-6 py-2 font-bold text-lg shadow-md"
              disabled={isProcessing || individuals.length === 0}
            >
              <Trash2 className="w-5 h-5 ml-2" />
              حذف كل الأفراد
            </Button>
            
            <Button
              onClick={() => setShowDetails(!showDetails)}
              variant="outline"
              className="px-6 py-2 font-bold text-lg border-2 border-gray-400 hover:bg-gray-100 shadow-md"
            >
              <Eye className="w-5 h-5 ml-2" />
              {showDetails ? 'إخفاء التفاصيل' : 'عرض التفاصيل'}
            </Button>
            
            {selectedIndividuals.length > 0 && (
              <Button
                onClick={deleteSelectedIndividuals}
                variant="destructive"
                className="px-6 py-2 font-bold text-lg shadow-md"
                disabled={isProcessing}
              >
                <Trash2 className="w-5 h-5 ml-2" />
                حذف المحدد ({selectedIndividuals.length})
              </Button>
            )}
          </div>
        </div>
        
        {/* معلومات الإحصائيات */}
        <div className="mt-4 flex gap-6 text-base font-medium text-gray-700 bg-white p-3 rounded-lg border">
          <span className="text-blue-600">📊 إجمالي الأفراد: <strong>{individuals.length}</strong></span>
          <span className="text-green-600">🔍 النتائج المعروضة: <strong>{filteredIndividuals.length}</strong></span>
          {selectedIndividuals.length > 0 && (
            <span className="text-orange-600">✅ محدد: <strong>{selectedIndividuals.length}</strong></span>
          )}
        </div>
      </div>

      {/* الجدول */}
      <div className="overflow-hidden rounded-lg shadow-lg border-2 border-gray-400">
        {isSmall ? (
          <div className="divide-y bg-white">
            {filteredIndividuals.map((individual, index) => (
              <div key={individual.id || index} className="p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selectedIndividuals.includes(index)}
                      onChange={() => toggleSelectIndividual(index)}
                      className="w-5 h-5 mt-1"
                    />
                    <div>
                      <div className="font-medium text-base">{individual.full_name}</div>
                      {showDetails && (
                        <div className="text-sm text-muted-foreground mt-1">
                          {individual.residence ? <span className="block">السكن: {individual.residence}</span> : null}
                          {individual.phone ? <span className="block">الهاتف: {individual.phone}</span> : null}
                          {individual.workplace ? <span className="block">العمل: {individual.workplace}</span> : null}
                          {individual.center_info ? <span className="block">المركز: {individual.center_info}</span> : null}
                          {individual.station_number ? <span className="block">المحطة: {individual.station_number}</span> : null}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <div className="text-sm font-semibold">أصوات: {individual.votes_count}</div>
                    <div className="flex gap-2">
                      <button onClick={() => startEdit(index)} className="px-2 py-1 bg-blue-600 text-white rounded text-sm flex items-center gap-1"><Edit2 className="w-4 h-4" /> تعديل</button>
                      <button onClick={() => deleteIndividual(index)} className="px-2 py-1 bg-red-600 text-white rounded text-sm flex items-center gap-1"><Trash2 className="w-4 h-4" /> حذف</button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <table className="w-full border-collapse border border-gray-400">
            <thead>
              <tr className="bg-red-500 text-white">
                <th className="px-6 py-4 text-center font-bold text-lg border border-red-400">
                  <input 
                    type="checkbox" 
                    checked={selectedIndividuals.length === filteredIndividuals.length && filteredIndividuals.length > 0}
                    onChange={selectAllIndividuals}
                    className="w-5 h-5"
                  />
                </th>
                <th className="px-6 py-4 text-center font-bold text-lg border border-red-400">الاسم الكامل</th>
                {showDetails && (
                  <>
                    <th className="px-6 py-4 text-center font-bold text-lg border border-red-400">السكن</th>
                    <th className="px-6 py-4 text-center font-bold text-lg border border-red-400">الهاتف</th>
                    <th className="px-6 py-4 text-center font-bold text-lg border border-red-400">موقع العمل</th>
                    <th className="px-6 py-4 text-center font-bold text-lg border border-red-400">معلومات المركز</th>
                    <th className="px-6 py-4 text-center font-bold text-lg border border-red-400">رقم المحطة</th>
                  </>
                )}
                <th className="px-6 py-4 text-center font-bold text-lg border border-red-400">عدد الأصوات</th>
                <th className="px-6 py-4 text-center font-bold text-lg border border-red-400">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {filteredIndividuals.map((individual, index) => (
                <tr key={individual.id || index} className="hover:bg-gray-50 transition-colors border border-gray-300">
                  {editingIndex === index ? (
                    // Edit Mode (reuse existing inputs)
                    <>
                      <td className="px-4 py-3 border border-gray-400 bg-blue-50 text-center">
                        <input 
                          type="checkbox" 
                          checked={selectedIndividuals.includes(index)}
                          onChange={() => toggleSelectIndividual(index)}
                          className="w-5 h-5"
                        />
                      </td>
                      <td className="px-4 py-3 border border-gray-400 bg-blue-50 text-center">
                        <Input
                          value={editForm?.full_name || ''}
                          onChange={(e) => setEditForm(prev => prev ? {...prev, full_name: e.target.value} : null)}
                          className="w-full bg-white border-gray-300 text-center text-gray-800 font-medium"
                        />
                      </td>
                      {showDetails && (
                        <>
                          <td className="px-4 py-3 border border-gray-400 bg-blue-50 text-center">
                            <Input
                              value={editForm?.residence || ''}
                              onChange={(e) => setEditForm(prev => prev ? {...prev, residence: e.target.value} : null)}
                              className="w-full bg-white border-gray-300 text-center text-gray-800"
                            />
                          </td>
                          <td className="px-4 py-3 border border-gray-400 bg-blue-50 text-center">
                            <Input
                              value={editForm?.phone || ''}
                              onChange={(e) => setEditForm(prev => prev ? {...prev, phone: e.target.value} : null)}
                              className="w-full bg-white border-gray-300 text-center text-gray-800 font-mono"
                            />
                          </td>
                          <td className="px-4 py-3 border border-gray-400 bg-blue-50 text-center">
                            <Input
                              value={editForm?.workplace || ''}
                              onChange={(e) => setEditForm(prev => prev ? {...prev, workplace: e.target.value} : null)}
                              className="w-full bg-white border-gray-300 text-center text-gray-800"
                            />
                          </td>
                        <td className="px-4 py-3 border border-gray-400 bg-blue-50 text-center">
                          <Input
                            value={editForm?.center_info || ''}
                            onChange={(e) => setEditForm(prev => prev ? {...prev, center_info: e.target.value} : null)}
                            className="w-full bg-white border-gray-300 text-center text-gray-800"
                          />
                        </td>
                        <td className="px-4 py-3 border border-gray-400 bg-blue-50 text-center">
                          <Input
                            value={editForm?.station_number || ''}
                            onChange={(e) => setEditForm(prev => prev ? {...prev, station_number: e.target.value} : null)}
                            className="w-full bg-white border-gray-300 text-center text-gray-800 font-mono"
                          />
                        </td>
                      </>
                    )}
                    <td className="px-4 py-3 border border-gray-400 bg-blue-50 text-center">
                      <Input
                        type="number"
                        value={editForm?.votes_count || 0}
                        onChange={(e) => setEditForm(prev => prev ? {...prev, votes_count: Number(e.target.value)} : null)}
                        className="w-full bg-white border-gray-300 text-center text-gray-800 font-bold"
                      />
                    </td>
                    <td className="px-4 py-3 border border-gray-400 bg-blue-50 text-center">
                      <div className="flex gap-2 justify-center">
                        <Button onClick={saveEdit} size="sm" className="bg-green-600 hover:bg-green-700">
                          <Check className="w-4 h-4" />
                        </Button>
                        <Button onClick={cancelEdit} size="sm" variant="outline">
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </>
                ) : (
                  // View Mode
                  <>
                    <td className="px-4 py-3 border border-gray-400 text-center">
                      <input 
                        type="checkbox" 
                        checked={selectedIndividuals.includes(index)}
                        onChange={() => toggleSelectIndividual(index)}
                        className="w-5 h-5"
                      />
                    </td>
                    <td className="px-4 py-3 border border-gray-400 text-center text-lg font-bold text-gray-800">{individual.full_name}</td>
                    {showDetails && (
                      <>
                        <td className="px-4 py-3 border border-gray-400 text-center text-lg">{individual.residence || '—'}</td>
                        <td className="px-4 py-3 border border-gray-400 text-center text-lg font-mono">{individual.phone || '—'}</td>
                        <td className="px-4 py-3 border border-gray-400 text-center text-lg">{individual.workplace || '—'}</td>
                        <td className="px-4 py-3 border border-gray-400 text-center text-lg">{individual.center_info || '—'}</td>
                        <td className="px-4 py-3 border border-gray-400 text-center text-lg font-mono">{individual.station_number || '—'}</td>
                      </>
                    )}
                    <td className="px-4 py-3 border border-gray-400 text-center">
                      <Badge variant="secondary" className="text-lg font-bold px-3 py-1 bg-blue-100 text-blue-800">
                        {individual.votes_count}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 border border-gray-400 text-center">
                      <div className="flex gap-2 justify-center">
                        <Button onClick={() => startEdit(index)} size="sm" variant="outline" className="border-blue-400 text-blue-600 hover:bg-blue-50">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button onClick={() => deleteIndividual(index)} size="sm" variant="outline" className="border-red-400 text-red-600 hover:bg-red-50">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </>
                )}
              </tr>
            ))}

            {/* Add New Individual Row */}
            {isAdding && (
              <tr className="bg-green-50 border-t-4 border-green-400">
                <td className="px-4 py-3 border border-gray-400 bg-green-50 text-center">✨</td>
                <td className="px-4 py-3 border border-gray-400 bg-green-50 text-center">
                  <Input
                    value={newIndividual.full_name}
                    onChange={(e) => setNewIndividual(prev => ({...prev, full_name: e.target.value}))}
                    placeholder="اسم الفرد"
                    className="w-full bg-white border-gray-300 text-center text-gray-800 placeholder-gray-500 font-medium"
                  />
                </td>
                {showDetails && (
                  <>
                    <td className="px-4 py-3 border border-gray-400 bg-green-50 text-center">
                      <Input
                        value={newIndividual.residence || ''}
                        onChange={(e) => setNewIndividual(prev => ({...prev, residence: e.target.value}))}
                        placeholder="السكن"
                        className="w-full bg-white border-gray-300 text-center text-gray-800 placeholder-gray-500"
                      />
                    </td>
                    <td className="px-4 py-3 border border-gray-400 bg-green-50 text-center">
                      <Input
                        value={newIndividual.phone || ''}
                        onChange={(e) => setNewIndividual(prev => ({...prev, phone: e.target.value}))}
                        placeholder="الهاتف"
                        className="w-full bg-white border-gray-300 text-center text-gray-800 placeholder-gray-500 font-mono"
                      />
                    </td>
                    <td className="px-4 py-3 border border-gray-400 bg-green-50 text-center">
                      <Input
                        value={newIndividual.workplace || ''}
                        onChange={(e) => setNewIndividual(prev => ({...prev, workplace: e.target.value}))}
                        placeholder="موقع العمل"
                        className="w-full bg-white border-gray-300 text-center text-gray-800 placeholder-gray-500"
                      />
                    </td>
                    <td className="px-4 py-3 border border-gray-400 bg-green-50 text-center">
                      <Input
                        value={newIndividual.center_info || ''}
                        onChange={(e) => setNewIndividual(prev => ({...prev, center_info: e.target.value}))}
                        placeholder="معلومات المركز"
                        className="w-full bg-white border-gray-300 text-center text-gray-800 placeholder-gray-500"
                      />
                    </td>
                    <td className="px-4 py-3 border border-gray-400 bg-green-50 text-center">
                      <Input
                        value={newIndividual.station_number || ''}
                        onChange={(e) => setNewIndividual(prev => ({...prev, station_number: e.target.value}))}
                        placeholder="رقم المحطة"
                        className="w-full bg-white border-gray-300 text-center text-gray-800 placeholder-gray-500 font-mono"
                      />
                    </td>
                  </>
                )}
                <td className="px-4 py-3 border border-gray-400 bg-green-50 text-center">
                  <Input
                    type="number"
                    value={newIndividual.votes_count}
                    onChange={(e) => setNewIndividual(prev => ({...prev, votes_count: Number(e.target.value)}))}
                    placeholder="عدد الأصوات"
                    className="w-full bg-white border-gray-300 text-center text-gray-800 font-bold"
                  />
                </td>
                <td className="px-4 py-3 border border-gray-400 bg-green-50 text-center">
                  <div className="flex gap-2 justify-center">
                    <Button onClick={addIndividual} size="sm" className="bg-green-600 hover:bg-green-700 font-bold">
                      <Plus className="w-4 h-4" />
                    </Button>
                    <Button onClick={() => setIsAdding(false)} size="sm" variant="outline">
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        )}
        {/* Empty State (temporarily removed for syntax isolation) */}
      </div>
    </div>
  );
}

// جلب بيانات القائد من الخادم
async function fetchLeader(id: string) {
  try {
    const lid = Number(id);
    if (!Number.isFinite(lid)) return null;
    
    const response = await fetch(`/api/leaders/${lid}`, {
      headers: {
        'Cache-Control': 'no-cache'
      },
      next: { revalidate: 0 }
    });
    
    if (!response.ok) return null;
    
    const result = await response.json();
    return result.success ? result.data : null;
  } catch (e) {
    console.error('[leader-detail] fetchLeader error', e);
    return null;
  }
}

export default function LeaderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [leader, setLeader] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [individualsCount, setIndividualsCount] = useState(0);

  // تحميل بيانات القائد
  const loadLeaderData = async (id: string) => {
    try {
      setLoading(true);
      const data = await fetchLeader(id);
      setLeader(data);
      setIndividualsCount(data?.individuals?.length || 0);
    } catch (error) {
      console.error('Error loading leader:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    
    const loadData = async () => {
      try {
        const resolvedParams = await params;
        if (mounted && resolvedParams?.id) {
          await loadLeaderData(resolvedParams.id);
        }
      } catch (error) {
        console.error('Error resolving params:', error);
        if (mounted) {
          setLoading(false);
        }
      }
    };
    
    loadData();
    
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto py-8 px-6 text-center">
        <div className="text-lg">جاري التحميل...</div>
      </div>
    );
  }

  if (!leader) {
    return (
      <div className="max-w-6xl mx-auto py-12">
        <h2 className="text-lg font-semibold">القائد غير موجود</h2>
      </div>
    );
  }

  // Handler at page level to delete all individuals for this leader
  const handleDeleteAllIndividualsForLeader = async () => {
    if (!leader?.id) return;
    if (!confirm(`هل أنت متأكد من حذف جميع الأفراد (${individualsCount}) لهذا القائد؟`)) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/leaders/${leader.id}/individuals`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (!res.ok) throw new Error('فشل الحذف');
      const data = await res.json();
      const deletedCount = data?.deletedCount ?? individualsCount;

      // Update UI
      setLeader((prev: any) => ({ ...(prev || {}), individuals: [] }));
      setIndividualsCount(0);

      toast({ title: 'تم الحذف', description: `تم حذف ${deletedCount} فرد/أفراد بنجاح` });
    } catch (e) {
      toast({ title: 'خطأ', description: 'فشل في حذف جميع الأفراد', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-6" dir="rtl">
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-3">
          <h1 className="text-3xl font-bold break-words">تفاصيل القائد: {leader.full_name}</h1>
          <div className="w-full sm:w-auto flex sm:justify-end">
            <Button
              onClick={handleDeleteAllIndividualsForLeader}
              variant="destructive"
              disabled={individualsCount === 0 || loading}
              className="w-full sm:w-auto px-4 py-2"
            >
              <Trash2 className="w-4 h-4 ml-2" />
              حذف كل الأفراد
            </Button>
          </div>
        </div>

        {/* جدول معلومات القائد */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-6 text-center">معلومات القائد</h2>
          <div className="overflow-hidden rounded-lg shadow-lg">
            <table className="w-full border-collapse border-2 border-gray-400">
              <tbody>
                <tr>
                  <td className="border border-gray-400 px-6 py-4 font-bold bg-red-500 text-white text-center text-lg">الاسم الكامل</td>
                  <td className="border border-gray-400 px-6 py-4 bg-gray-100 text-center text-lg font-medium">{leader.full_name}</td>
                </tr>
                <tr>
                  <td className="border border-gray-400 px-6 py-4 font-bold bg-red-500 text-white text-center text-lg">السكن</td>
                  <td className="border border-gray-400 px-6 py-4 bg-gray-50 text-center text-lg">{leader.residence || '—'}</td>
                </tr>
                <tr>
                  <td className="border border-gray-400 px-6 py-4 font-bold bg-red-500 text-white text-center text-lg">الهاتف</td>
                  <td className="border border-gray-400 px-6 py-4 bg-gray-50 text-center text-lg font-mono">{leader.phone || '—'}</td>
                </tr>
                <tr>
                  <td className="border border-gray-400 px-6 py-4 font-bold bg-red-500 text-white text-center text-lg">موقع العمل</td>
                  <td className="border border-gray-400 px-6 py-4 bg-gray-50 text-center text-lg">{leader.workplace || '—'}</td>
                </tr>
                <tr>
                  <td className="border border-gray-400 px-6 py-4 font-bold bg-red-500 text-white text-center text-lg">معلومات المركز</td>
                  <td className="border border-gray-400 px-6 py-4 bg-gray-50 text-center text-lg">{leader.center_info || '—'}</td>
                </tr>
                <tr>
                  <td className="border border-gray-400 px-6 py-4 font-bold bg-red-500 text-white text-center text-lg">رقم المحطة</td>
                  <td className="border border-gray-400 px-6 py-4 bg-gray-50 text-center text-lg font-mono">{leader.station_number || '—'}</td>
                </tr>
                <tr>
                  <td className="border border-gray-400 px-6 py-4 font-bold bg-red-500 text-white text-center text-lg">عدد الأصوات</td>
                  <td className="border border-gray-400 px-6 py-4 bg-yellow-100 text-center">
                    <Badge className="text-lg font-bold px-4 py-2 bg-yellow-500 text-white">
                      {leader.votes_count || 0}
                    </Badge>
                  </td>
                </tr>
                <tr>
                  <td className="border border-gray-400 px-6 py-4 font-bold bg-red-500 text-white text-center text-lg">عدد الأفراد</td>
                  <td className="border border-gray-400 px-6 py-4 bg-blue-100 text-center">
                    <Badge className="text-lg font-bold px-4 py-2 bg-blue-500 text-white">
                      {individualsCount}
                    </Badge>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* قسم جدول الأفراد */}
        <div>
          <h2 className="text-2xl font-bold mb-6 text-center">قائمة الأفراد التابعين</h2>
          <IndividualsTable 
            individuals={leader.individuals || []} 
            leaderId={leader.id?.toString() || ''} 
            onUpdateCount={setIndividualsCount}
          />
        </div>
      </div>
    </div>
  );
}