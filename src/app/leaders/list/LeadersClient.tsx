"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../../components/ui/dialog';
import { Label } from '../../../components/ui/label';
import { Search, Users, BarChart3, Plus, Download, Upload, FileSpreadsheet, Info, Trash2, ArrowUp } from 'lucide-react';
import HoverTooltip from '../../../components/HoverTooltip';
import { toast } from 'sonner';
import Link from 'next/link';
import { ImportGuideToast, useImportGuide } from '../../../components/ImportGuideToast';

type Leader = any;

export default function LeadersClient({ initialLeaders, initialTotalPersons }: { initialLeaders: Leader[]; initialTotalPersons?: number | null }) {
  const formatDate = (dateStr?: string | null, showTime = false) => {
    if (!dateStr) return 'غير متوفر';
    try {
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) return 'غير متوفر';
      const opts: Intl.DateTimeFormatOptions = showTime
        ? { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }
        : { year: 'numeric', month: 'short', day: 'numeric' };
      return new Intl.DateTimeFormat('ar-EG', opts).format(d);
    } catch {
      return 'غير متوفر';
    }
  };

  const [leaders, setLeaders] = useState<Leader[]>(initialLeaders || []);
  const [totalPersons, setTotalPersons] = useState<number | null>(initialTotalPersons ?? null);
  const [filteredLeaders, setFilteredLeaders] = useState<Leader[]>(initialLeaders || []);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const { isVisible: showImportGuide, showGuide: showImportToast, hideGuide: hideImportToast } = useImportGuide();
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState({
    leaders: { total: 0, totalVotes: 0 },
    persons: { total: 0, totalVotes: 0, linked: 0, unlinked: 0 },
    summary: { totalVotes: 0, coverage: 0 }
  });
  const [statsLoading, setStatsLoading] = useState(false);
  // Leader edit dialog state
  const [editLeaderOpen, setEditLeaderOpen] = useState(false);
  const [editLeaderForm, setEditLeaderForm] = useState<any>({ id: undefined, full_name: '', phone: '', residence: '', workplace: '', center_info: '', station_number: '', votes_count: 0 });
  const [addLeaderOpen, setAddLeaderOpen] = useState(false);
  const [addLeaderForm, setAddLeaderForm] = useState<any>({ full_name: '', phone: '', residence: '', workplace: '', center_info: '', station_number: '', votes_count: 0 });
  // Delete dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [leaderToDelete, setLeaderToDelete] = useState<any>(null);
  const [deleteOption, setDeleteOption] = useState<'transfer'|'delete'>('delete');
  const [transferToId, setTransferToId] = useState<number | null>(null);
  const [otherLeaders, setOtherLeaders] = useState<any[]>([]);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [selectedLeaderIds, setSelectedLeaderIds] = useState<number[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleteOption, setBulkDeleteOption] = useState<'delete'|'transfer'>('delete');
  const [bulkTransferToId, setBulkTransferToId] = useState<number | null>(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [docDir, setDocDir] = useState<'rtl' | 'ltr'>('rtl');

  useEffect(() => {
    const onScroll = () => {
      try { setShowScrollTop(window.scrollY > 300); } catch (e) {}
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    try {
      const d = (document.documentElement?.getAttribute('dir') || document.dir || 'rtl') as 'rtl' | 'ltr';
      setDocDir(d === 'ltr' ? 'ltr' : 'rtl');
    } catch (e) {
      setDocDir('rtl');
    }
  }, []);

  const scrollToTop = () => {
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
  };

  // Toggle selection when clicking the card (but ignore clicks on internal interactive controls)
  const handleCardClick = (e: React.MouseEvent, leaderId: number) => {
    if (!selectionMode) return;
    const target = e.target as HTMLElement | null;
    if (target) {
      // ignore clicks that originate from interactive controls inside the card
      const interactive = target.closest('button, a, input, select, textarea, [role="button"]');
      if (interactive) return;
    }
    setSelectedLeaderIds((prev) => (prev.includes(leaderId) ? prev.filter((id) => id !== leaderId) : [...prev, leaderId]));
  };

  const handleCardKey = (e: React.KeyboardEvent, leaderId: number) => {
    if (!selectionMode) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedLeaderIds((prev) => (prev.includes(leaderId) ? prev.filter((id) => id !== leaderId) : [...prev, leaderId]));
    }
  };

  useEffect(() => {
    setFilteredLeaders(leaders);
  }, [leaders]);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredLeaders(leaders);
    } else {
      const filtered = leaders.filter((leader: any) =>
        leader.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (leader.residence || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (leader.phone || '').includes(searchTerm)
      );
      setFilteredLeaders(filtered);
    }
  }, [searchTerm, leaders]);

  // جلب الإحصائيات الدقيقة من الـ API
  useEffect(() => {
    const fetchStats = async () => {
      setStatsLoading(true);
      try {
        const response = await fetch('/api/leaders/stats', {
          credentials: 'include',
          headers: { 'Accept': 'application/json' }
        });
        if (response.ok) {
          const data = await response.json();
          setStats(data);
        } else {
          // إذا لم يكن مصرحًا أو ممنوعًا - نعيد التوجيه لصفحة تسجيل الدخول
          if (response.status === 401 || response.status === 403) {
            window.location.href = '/login';
            return;
          }
          // سجل التفاصيل وعرّض إشعار للمستخدم
          const bodyText = await response.text().catch(() => null);
          console.error('فشل في جلب الإحصائيات', response.status, bodyText);
          toast.error('فشل في جلب الإحصائيات. حاول إعادة التحميل.');
        }
      } catch (error) {
        console.error('خطأ في جلب الإحصائيات:', error);
      } finally {
        setStatsLoading(false);
      }
    };

    fetchStats();
  }, []);

  const totalVotes = leaders.reduce((sum, leader) => sum + (leader.votes_count || 0), 0);
  const totalIndividuals = leaders.reduce((sum, leader) => sum + (leader._count?.individuals || 0), 0);

  // وظيفة استيراد القادة
  const handleImportLeaders = async (file: File) => {
    if (!file) return;
    
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/leaders/import', {
        method: 'POST',
        body: formData,
        credentials: 'include'
      });
      
      const result = await response.json();
      
      if (response.ok) {
        toast.success(result.message || 'تم استيراد القادة بنجاح');
        
        // إعادة تحميل القادة بعد الاستيراد
        const refreshResponse = await fetch('/api/leaders', {
          credentials: 'include',
          headers: { 'Accept': 'application/json' }
        });
        
        if (refreshResponse.ok) {
          const json = await refreshResponse.json().catch(()=>null);
          setLeaders((json as any)?.data ?? (json as any) ?? []);
        }
        
        // إعادة تحميل الإحصائيات
        const statsResponse = await fetch('/api/leaders/stats', {
          credentials: 'include',
          headers: { 'Accept': 'application/json' }
        });
        
        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          setStats(statsData);
        }
      } else {
        toast.error(result.error || 'فشل في استيراد القادة');
        if (result.errors && result.errors.length > 0) {
          console.error('Import errors:', result.errors);
        }
      }
    } catch (error) {
      console.error('Error importing leaders:', error);
      toast.error('حدث خطأ أثناء استيراد القادة');
    } finally {
      setImporting(false);
      hideImportToast();
    }
  };

  // معالج تغيير ملف الاستيراد
  // معالج تغيير ملف الاستيراد
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Attempt to inspect the file client-side to ensure it's not a single-column blob
    try {
      const buffer = await file.arrayBuffer();
      // dynamic import xlsx in browser
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(buffer, { type: 'array' });
      const ws = workbook.Sheets[workbook.SheetNames[0]];
      const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) as any[][];
      if (Array.isArray(matrix) && matrix.length > 0) {
        const header = matrix[0].map((c: any) => String(c || '').trim()).join('|');
        // If first row is a single long cell (no separators) try to split heuristically
        const firstRow = matrix[0];
        if (firstRow.length === 1) {
          // Heuristic: if the single cell contains many spaces and commas, it's likely lines joined
          const txt = String(firstRow[0] || '');
          const lines = txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
          if (lines.length > 1) {
            // Create a new workbook in memory with split lines as rows
            const newRows = lines.map(l => l.split(/\s{2,}|,|;/).map(s => s.trim()));
            const newWs = XLSX.utils.aoa_to_sheet(newRows as any[]);
            const newWb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(newWb, newWs, 'Sheet1');
            const wbout = XLSX.write(newWb, { bookType: 'xlsx', type: 'array' });
            const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const newFile = new File([blob], file.name || 'converted.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            await handleImportLeaders(newFile);
            return;
          }
        }
      }
    } catch (err) {
      // ignore parse errors and fallback to direct send
      console.debug('Client-side XLSX parse failed, will send raw file:', err);
    }

    // Fallback: send the original file to the server for parsing
    handleImportLeaders(file);
  };

  if (loading || importing) return <div className="p-6">جارٍ {importing ? 'استيراد البيانات' : 'التحميل'}...</div>;

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">إدارة القادة</h1>
          <p className="text-muted-foreground">عرض وإدارة جميع القادة في النظام</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Users className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">إجمالي القادة</div>
                  <div className="text-2xl font-bold">
                    {statsLoading ? '...' : stats.leaders.total.toLocaleString()}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <BarChart3 className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">إجمالي الأصوات</div>
                  <div className="text-2xl font-bold">
                    {statsLoading ? '...' : stats.summary.totalVotes.toLocaleString()}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Users className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">إجمالي الأفراد المرتبطين</div>
                  <div className="text-2xl font-bold">
                    {statsLoading ? '...' : stats.persons.linked.toLocaleString()}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    إجمالي الأفراد: {statsLoading ? '...' : stats.persons.total.toLocaleString()}
                    {stats.persons.unlinked > 0 && (
                      <span className="text-orange-600 block">
                        غير مرتبطين: {stats.persons.unlinked.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <BarChart3 className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">نسبة التغطية</div>
                  <div className="text-2xl font-bold">
                    {statsLoading ? '...' : `${stats.summary.coverage}%`}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    الأفراد المرتبطون بالقادة
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="البحث في القادة..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pr-10"
            />
          </div>
          <div className="flex gap-2">
              <div className="flex items-center gap-2">
                <Button variant={selectionMode ? 'outline' : 'ghost'} onClick={() => {
                  // toggle edit/selection mode
                  setSelectionMode((s) => {
                    const next = !s;
                    if (!next) setSelectedLeaderIds([]); // clear when leaving
                    return next;
                  });
                }}>{selectionMode ? 'تم' : 'تعديل'}</Button>
                {selectedLeaderIds.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm">محدد: {selectedLeaderIds.length}</span>
                    <Button variant="destructive" onClick={()=> setBulkDeleteOpen(true)}>حذف المحدد</Button>
                  </div>
                )}
              </div>
            <input 
              id="leaders-file-input" 
              type="file" 
              accept=".xlsx,.xls,.csv" 
              className="hidden" 
              onChange={handleFileChange}
            />
            <Button onClick={() => showImportToast()} variant="outline" className="gap-2">
              <Upload className="h-4 w-4" />
              استيراد قائد وأفراده
            </Button>
            <Button onClick={() => {}} variant="outline" className="gap-2">
              <Download className="h-4 w-4" />
              تصدير جميع القادة
            </Button>
            <Dialog open={addLeaderOpen} onOpenChange={setAddLeaderOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 ml-2" />
                  إضافة قائد جديد
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>إضافة قائد جديد</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div><Label>الاسم الكامل *</Label><Input value={addLeaderForm.full_name} onChange={(e:any)=>setAddLeaderForm((p:any)=>({...p, full_name: e.target.value}))} placeholder="أدخل الاسم الكامل" /></div>
                  <div><Label>الهاتف</Label><Input value={addLeaderForm.phone} onChange={(e:any)=>setAddLeaderForm((p:any)=>({...p, phone: e.target.value}))} /></div>
                  <div><Label>السكن</Label><Input value={addLeaderForm.residence} onChange={(e:any)=>setAddLeaderForm((p:any)=>({...p, residence: e.target.value}))} /></div>
                  <div><Label>جهة العمل</Label><Input value={addLeaderForm.workplace} onChange={(e:any)=>setAddLeaderForm((p:any)=>({...p, workplace: e.target.value}))} /></div>
                  <div><Label>معلومات المركز</Label><Input value={addLeaderForm.center_info} onChange={(e:any)=>setAddLeaderForm((p:any)=>({...p, center_info: e.target.value}))} /></div>
                  <div><Label>رقم المحطة</Label><Input value={addLeaderForm.station_number} onChange={(e:any)=>setAddLeaderForm((p:any)=>({...p, station_number: e.target.value}))} /></div>
                  <div><Label>عدد الأصوات</Label><Input type="number" value={addLeaderForm.votes_count ?? 0} onChange={(e:any)=>setAddLeaderForm((p:any)=>({...p, votes_count: Number(e.target.value) || 0}))} /></div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={()=>setAddLeaderOpen(false)}>إلغاء</Button>
                    <Button onClick={async ()=>{
                      try {
                        if (!addLeaderForm.full_name || !addLeaderForm.full_name.trim()) { toast.error('الاسم الكامل مطلوب'); return; }
                        const payload = { full_name: addLeaderForm.full_name, phone: addLeaderForm.phone, residence: addLeaderForm.residence, workplace: addLeaderForm.workplace, center_info: addLeaderForm.center_info, station_number: addLeaderForm.station_number, votes_count: addLeaderForm.votes_count };
                        const res = await fetch('/api/leaders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(payload) });
                        if (!res.ok) {
                          const err = await res.json().catch(()=>({}));
                          if (res.status===409 && err.isDuplicate) { toast.error('يوجد قائد بنفس الاسم'); return; }
                          throw new Error('فشل الإضافة');
                        }
                        const refreshed = await fetch('/api/leaders', { credentials: 'include' });
                        if (refreshed.ok) { const json = await refreshed.json().catch(()=>null); setLeaders((json as any)?.data ?? (json as any) ?? []); }
                        setAddLeaderForm({ full_name: '', phone: '', residence: '', workplace: '', center_info: '', station_number: '', votes_count: 0 });
                        setAddLeaderOpen(false);
                        toast.success('تم إضافة القائد');
                      } catch (e) { console.error('add leader', e); toast.error('فشل إضافة القائد'); }
                    }}>إضافة</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
            <Button variant="outline" asChild>
              <Link href="/">العودة للوحة التحكم</Link>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLeaders.map((leader: any) => (
            <Card
              key={leader.id}
              tabIndex={selectionMode ? 0 : -1}
              onClick={(e) => handleCardClick(e as any, leader.id)}
              onKeyDown={(e) => handleCardKey(e as any, leader.id)}
              className={
                `hover:shadow-md transition-shadow relative ` +
                (selectionMode && selectedLeaderIds.includes(leader.id) ? 'ring-2 ring-primary bg-primary/5' : '')
              }
              role={selectionMode ? 'button' : undefined}
              aria-pressed={selectionMode ? selectedLeaderIds.includes(leader.id) : undefined}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {/* iPhone-like circular selector */}
                    {selectionMode && (
                      <button
                        aria-pressed={selectedLeaderIds.includes(leader.id)}
                        onClick={(e)=>{
                          // keep checkbox button behavior but don't let it trigger card click
                          e.stopPropagation();
                          setSelectedLeaderIds((prev)=> prev.includes(leader.id) ? prev.filter(id=>id!==leader.id) : [...prev, leader.id]);
                        }}
                        className={
                          `flex items-center justify-center h-7 w-7 rounded-full border transition-shadow duration-150 shadow-sm hover:shadow-md ` +
                          (selectedLeaderIds.includes(leader.id)
                            ? 'bg-primary text-white border-transparent ring-2 ring-offset-1 ring-primary'
                            : 'bg-white text-muted-foreground border-gray-300')
                        }
                        style={{marginRight: 6}}
                        aria-label={selectedLeaderIds.includes(leader.id) ? 'محدد' : 'غير محدد'}
                      >
                        {selectedLeaderIds.includes(leader.id) ? (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                            <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        ) : (
                          <span className="sr-only">غير محدد</span>
                        )}
                      </button>
                    )}
                    <CardTitle className="text-lg leading-tight">{leader.full_name}</CardTitle>
                    {leader.created_at && (
                      <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-md">{formatDate(leader.created_at)}</span>
                    )}
                  </div>
                  {!selectionMode && (
                    <Button size="sm" variant="ghost" onClick={() => {}}>
                      <Info className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">السكن:</span>
                    <span className="font-medium">{leader.residence || 'غير محدد'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">الهاتف:</span>
                    <span className="font-medium">{leader.phone || 'غير محدد'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">الأفراد:</span>
                    <Badge variant="secondary">{leader.counts ?? leader._count?.individuals ?? 0}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">الأصوات:</span>
                    <Badge variant="default">{leader.votes_count || 0}</Badge>
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  {!selectionMode && (
                    <>
                      <HoverTooltip content="عرض تفاصيل القائد">
                        <Button size="sm" asChild className="flex-1">
                          <a href={`/leaders/${leader.id}`} target="_blank" rel="noopener noreferrer">عرض التفاصيل</a>
                        </Button>
                      </HoverTooltip>
                      <HoverTooltip content="تعديل بيانات القائد">
                        <Button size="sm" variant="outline" onClick={() => {
                          setEditLeaderForm({ id: leader.id, full_name: leader.full_name, phone: leader.phone || '', residence: leader.residence || '', workplace: leader.workplace || '', center_info: leader.center_info || '', station_number: leader.station_number || '', votes_count: leader.votes_count ?? 0 });
                          setEditLeaderOpen(true);
                        }}>تعديل</Button>
                      </HoverTooltip>
                      <HoverTooltip content="حذف القائد">
                        <Button size="sm" variant="destructive" onClick={async ()=>{
                          // prepare delete dialog
                          setLeaderToDelete(leader);
                          setDeleteOption('delete');
                          setTransferToId(null);
                          // load other leaders for transfer options
                          try {
                            const res = await fetch('/api/leaders', { credentials: 'include' });
                            if (res.ok) {
                              const json = await res.json().catch(()=>null);
                              const all = (json as any)?.data ?? (json as any) ?? [];
                              const others = (Array.isArray(all) ? all : []).filter((l:any)=>l.id !== leader.id);
                              setOtherLeaders(others);
                            }
                          } catch (e) {
                            setOtherLeaders([]);
                          }
                          setDeleteDialogOpen(true);
                        }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </HoverTooltip>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {showImportGuide && (
          <ImportGuideToast
            isVisible={showImportGuide}
            onClose={hideImportToast}
            onProceed={() => {
              const fileInput = document.getElementById('leaders-file-input') as HTMLInputElement;
              fileInput?.click();
            }}
          />
        )}
        {/* Leader Edit Dialog */}
        <Dialog open={editLeaderOpen} onOpenChange={setEditLeaderOpen}>
          <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>تعديل بيانات القائد</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div><Label>الاسم الكامل</Label><Input value={editLeaderForm.full_name} onChange={(e:any)=>setEditLeaderForm((p:any)=>({...p, full_name: e.target.value}))} /></div>
                <div><Label>الهاتف</Label><Input value={editLeaderForm.phone} onChange={(e:any)=>setEditLeaderForm((p:any)=>({...p, phone: e.target.value}))} /></div>
                <div><Label>السكن</Label><Input value={editLeaderForm.residence} onChange={(e:any)=>setEditLeaderForm((p:any)=>({...p, residence: e.target.value}))} /></div>
                <div><Label>جهة العمل</Label><Input value={editLeaderForm.workplace} onChange={(e:any)=>setEditLeaderForm((p:any)=>({...p, workplace: e.target.value}))} /></div>
                <div><Label>معلومات المركز</Label><Input value={editLeaderForm.center_info} onChange={(e:any)=>setEditLeaderForm((p:any)=>({...p, center_info: e.target.value}))} /></div>
                <div><Label>رقم المحطة</Label><Input value={editLeaderForm.station_number} onChange={(e:any)=>setEditLeaderForm((p:any)=>({...p, station_number: e.target.value}))} /></div>
                <div><Label>عدد الأصوات</Label><Input type="number" value={editLeaderForm.votes_count ?? 0} onChange={(e:any)=>setEditLeaderForm((p:any)=>({...p, votes_count: Number(e.target.value) || 0}))} /></div>
                <div className="flex gap-2 justify-end"><Button variant="outline" onClick={()=>setEditLeaderOpen(false)}>إلغاء</Button><Button onClick={async ()=>{
                try{
                  const payload = { full_name: editLeaderForm.full_name, phone: editLeaderForm.phone, residence: editLeaderForm.residence, workplace: editLeaderForm.workplace, center_info: editLeaderForm.center_info, station_number: editLeaderForm.station_number, votes_count: editLeaderForm.votes_count };
                  const res = await fetch(`/api/leaders/${editLeaderForm.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(payload) });
                  if (!res.ok) {
                    const err = await res.json().catch(()=>({}));
                    if (res.status===409 && err.isDuplicate) { alert('يوجد قائد آخر بنفس الاسم'); return; }
                    throw new Error('فشل الحفظ');
                  }
                  // refresh list
                  const refreshed = await fetch('/api/leaders', { credentials: 'include' });
                  if (refreshed.ok) { const json = await refreshed.json().catch(()=>null); setLeaders((json as any)?.data ?? (json as any) ?? []); }
                  setEditLeaderOpen(false);
                  toast.success('تم تحديث بيانات القائد');
                }catch(e){ console.error('save leader', e); toast.error('فشل تحديث القائد'); }
              }}>حفظ</Button></div>
            </div>
          </DialogContent>
        </Dialog>
        {/* Bulk Delete Dialog */}
        <Dialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>حذف القادة المحددين</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p>هل تريد حذف <strong>{selectedLeaderIds.length}</strong> قائدًا؟</p>
              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-2"><input type="radio" name="bulkDelOpt" checked={bulkDeleteOption==='delete'} onChange={()=>setBulkDeleteOption('delete')} /> حذف القادة مع جميع أفراده</label>
                <label className="flex items-center gap-2"><input type="radio" name="bulkDelOpt" checked={bulkDeleteOption==='transfer'} onChange={()=>setBulkDeleteOption('transfer')} /> نقل الأفراد لقائد آخر ثم حذف القادة</label>
              </div>
              {bulkDeleteOption === 'transfer' && (
                <div>
                  <Label>اختر القائد المستقبل</Label>
                  <select value={bulkTransferToId ?? ''} onChange={(e)=>setBulkTransferToId(e.target.value ? Number(e.target.value) : null)} className="w-full p-2 border rounded">
                    <option value="">-- اختر قائد --</option>
                    {otherLeaders.map(l=> (<option key={l.id} value={l.id}>{l.full_name}</option>))}
                  </select>
                </div>
              )}
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={()=>setBulkDeleteOpen(false)}>إلغاء</Button>
                <Button variant="destructive" onClick={async ()=>{
                  if (bulkDeleteOption === 'transfer' && !bulkTransferToId) { toast.error('اختر قائدًا للنقل'); return; }
                  try {
                    const payload = bulkDeleteOption === 'transfer' ? { transferToLeaderId: bulkTransferToId, leaderIds: selectedLeaderIds } : { leaderIds: selectedLeaderIds };
                    const res = await fetch('/api/leaders/bulk', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(payload) });
                    const json = await res.json().catch(()=>null);
                    if (!res.ok) { toast.error((json && json.error) || 'فشل الحذف'); return; }
                    const refreshed = await fetch('/api/leaders', { credentials: 'include' });
                    if (refreshed.ok) { const j = await refreshed.json().catch(()=>null); setLeaders((j as any)?.data ?? (j as any) ?? []); }
                    setSelectedLeaderIds([]);
                    setBulkDeleteOpen(false);
                    try { window.dispatchEvent(new Event('notifs:refresh')); } catch(e) {}
                    toast.success((json && json.message) || 'تم الحذف');
                  } catch (e) { console.error('bulk delete', e); toast.error('فشل الحذف'); }
                }}>تأكيد الحذف</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        {/* Delete Leader Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>حذف القائد</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p>هل تريد حذف القائد <strong>{leaderToDelete?.full_name}</strong>؟</p>
              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-2"><input type="radio" name="delopt" checked={deleteOption==='delete'} onChange={()=>setDeleteOption('delete')} /> حذف القائد مع جميع أفراده</label>
                <label className="flex items-center gap-2"><input type="radio" name="delopt" checked={deleteOption==='transfer'} onChange={()=>setDeleteOption('transfer')} /> نقل الأفراد لقائد آخر ثم حذف القائد</label>
              </div>
              {deleteOption === 'transfer' && (
                <div>
                  <Label>اختر القائد المستقبل</Label>
                  <select value={transferToId ?? ''} onChange={(e)=>setTransferToId(e.target.value ? Number(e.target.value) : null)} className="w-full p-2 border rounded">
                    <option value="">-- اختر قائد --</option>
                    {otherLeaders.map(l=> (<option key={l.id} value={l.id}>{l.full_name}</option>))}
                  </select>
                </div>
              )}
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={()=>setDeleteDialogOpen(false)}>إلغاء</Button>
                <Button variant="destructive" onClick={async ()=>{
                  if (!leaderToDelete) return;
                  if (deleteOption === 'transfer' && !transferToId) { toast.error('اختر قائدًا للنقل'); return; }
                  setDeleteLoading(true);
                  try {
                    const payload = deleteOption === 'transfer' ? { transferToLeaderId: transferToId } : {};
                    const res = await fetch(`/api/leaders/${leaderToDelete.id}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(payload) });
                    const json = await res.json().catch(()=>null);
                    if (!res.ok) {
                      toast.error((json && json.error) || 'فشل حذف القائد');
                      return;
                    }
                    // refresh leaders and stats
                    const refreshed = await fetch('/api/leaders', { credentials: 'include' });
                    if (refreshed.ok) { const j = await refreshed.json().catch(()=>null); setLeaders((j as any)?.data ?? (j as any) ?? []); }
                    const statsResp = await fetch('/api/leaders/stats', { credentials: 'include', headers: { 'Accept': 'application/json' } });
                    if (statsResp.ok) { const s = await statsResp.json().catch(()=>null); setStats(s); }
                    setDeleteDialogOpen(false);
                    try { window.dispatchEvent(new Event('notifs:refresh')); } catch(e) {}
                    toast.success((json && json.message) || 'تم الحذف');
                  } catch (e) { console.error('delete leader', e); toast.error('فشل في تنفيذ الحذف'); }
                  finally { setDeleteLoading(false); }
                }}>{deleteLoading ? 'جاري الحذف...' : 'تأكيد الحذف'}</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      {(
        <button
          aria-label="العودة للأعلى"
          onClick={scrollToTop}
          aria-hidden={!showScrollTop}
          tabIndex={showScrollTop ? 0 : -1}
          className={`fixed bottom-6 z-50 bg-primary text-white p-3 rounded-full shadow-lg transform transition-all duration-300 ${showScrollTop ? 'opacity-100 scale-100' : 'opacity-0 scale-75'}`}
          title="العودة للأعلى"
          style={{ [docDir === 'ltr' ? 'right' : 'left']: '1.5rem', pointerEvents: showScrollTop ? 'auto' : 'none' } as any}
        >
          <ArrowUp className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
