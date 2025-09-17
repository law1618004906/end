 'use client'

export const dynamic = 'force-dynamic';

import React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useInfiniteQuery } from "@tanstack/react-query"
import { useAuth } from "@/hooks/use-auth"
import { usePermissions } from "@/hooks/use-permissions"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Home, Search, Eye, EyeOff, Download, ChevronDown, ShieldAlert, Users, RefreshCw, Upload, FileDown, ChevronsUpDown } from "lucide-react"
import { ImportGuideToast, useImportGuide } from "@/components/ImportGuideToast"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

// أنواع البيانات
interface LeaderOption {
  id: string;
  full_name: string;
}

// استجابة جلب القادة
interface LeadersResp {
  data: LeaderOption[];
  nextCursor: string | null;
  hasNext: boolean;
}

interface Individual {
  id: number;
  leader_name: string;
  full_name: string;
  residence?: string;
  phone?: string;
  workplace?: string;
  center_info?: string;
  station_number?: string | number;
  votes_count: number;
  created_at: string;
  updated_at: string;
  notes?: string | null;
}

interface IndividualsPageResp {
  data: Individual[];
  total: number;
  nextCursor?: string | null;
  hasNext?: boolean;
}

// حالات جلب القادة (أعيدت بعد فقدانها أثناء الدمج)
function useLeaders() {
  const [leadersQ, setLeadersQ] = React.useState('');
  const leadersQueryKey = React.useMemo(() => ['leaders', { q: leadersQ }], [leadersQ]);

  const fetchLeaders = React.useCallback(async ({ pageParam }: { pageParam?: string }) => {
    const sp = new URLSearchParams();
    if (leadersQ.trim()) sp.set('q', leadersQ.trim());
    if (pageParam) sp.set('cursor', pageParam);
    const url = `/api/leaders?${sp.toString()}`;
    try {
      const res = await fetch(url, { method: 'GET', credentials: 'include' });
      if (!res.ok) throw new Error('فشل في جلب القادة');
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        return { data: json.data as LeaderOption[], nextCursor: null, hasNext: false } as LeadersResp;
      }
      if (Array.isArray(json)) {
        return { data: json as LeaderOption[], nextCursor: null, hasNext: false } as LeadersResp;
      }
      return json as LeadersResp;
    } catch (e) {
      console.error('خطأ في جلب القادة:', e);
      throw e;
    }
  }, [leadersQ]);

  const {
    data: leadersPages,
    isLoading: isLoadingLeaders,
    isFetching: isFetchingLeaders,
    isFetchingNextPage: isFetchingNextLeaders,
    hasNextPage: leadersHasNext,
    fetchNextPage: leadersFetchNext,
  } = useInfiniteQuery<LeadersResp, Error>({
    queryKey: leadersQueryKey,
    queryFn: ({ pageParam }) => fetchLeaders({ pageParam: typeof pageParam === 'string' ? pageParam : undefined }),
    getNextPageParam: (last) => (last?.nextCursor ? last.nextCursor : undefined),
    initialPageParam: undefined,
  });

  const leadersFlat: LeaderOption[] = React.useMemo(() => {
    const flattened = (leadersPages?.pages ?? []).flatMap(p => p.data ?? []);
    return flattened;
  }, [leadersPages]);

  return { leadersQ, setLeadersQ, leadersFlat, isLoadingLeaders, isFetchingLeaders, isFetchingNextLeaders, leadersHasNext, leadersFetchNext };
}

// دالة جلب الصفحات
async function fetchPage({
  pageParam,
  q,
  leaderName,
  stationNumber,
  pageSize,
  sortBy,
  sortDir,
}: {
  pageParam?: string;
  q: string;
  leaderName: string;
  stationNumber: string;
  pageSize: number;
  sortBy: 'id' | 'votes_count';
  sortDir: 'asc' | 'desc';
}): Promise<IndividualsPageResp> {
  const sp = new URLSearchParams();

  if (q.trim()) sp.set('q', q);
  if (leaderName.trim()) sp.set('leader_name', leaderName);
  if (stationNumber.trim()) sp.set('station_number', stationNumber);
  if (pageParam) sp.set('cursor', pageParam);
  sp.set('pageSize', pageSize.toString());
  sp.set('sortBy', sortBy);
  sp.set('sortDir', sortDir);

  const url = `/api/individuals?${sp.toString()}`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (res.status === 401) {
      window.location.href = '/login';
      throw new Error('غير مصرح. يرجى تسجيل الدخول مرة أخرى.');
    }

    if (!res.ok) {
      const errorText = await res.text().catch(() => 'خطأ غير معروف');
      throw new Error(`فشل في جلب البيانات: ${res.status} - ${errorText}`);
    }

    const json = await res.json();
    
    if (json.success && json.data && json.page) {
      return {
        data: json.data,
        total: json.total || json.data.length,
        nextCursor: json.page.nextCursor,
        hasNext: json.page.hasNext
      } as IndividualsPageResp;
    }
    
    return json as IndividualsPageResp;
  } catch (error) {
    console.error('خطأ في جلب البيانات:', error);
    throw error;
  }
}

// مكون التحميل المتحرك
function LoadingSkeleton() {
  return (
    <div className="space-y-2 p-4">
      <div className="h-4 bg-muted rounded w-1/3 animate-pulse" />
      <div className="h-4 bg-muted rounded w-2/3 animate-pulse" />
      <div className="h-4 bg-muted rounded w-1/2 animate-pulse" />
      <div className="h-4 bg-muted rounded w-full animate-pulse" />
      <div className="h-4 bg-muted rounded w-5/6 animate-pulse" />
    </div>
  );
}

// كومبوبوكس القادة
function LeaderCombobox({
  value,
  onChange,
  open,
  onOpenChange,
  isFilter,
  leaders,
  loading,
  loadMore,
  hasMore,
}: {
  value: string;
  onChange: (v: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isFilter?: boolean;
  leaders: LeaderOption[];
  loading: boolean;
  loadMore: () => void;
  hasMore: boolean;
}) {
  const [query, setQuery] = React.useState('');
  const filtered = React.useMemo(() => {
    if (!query.trim()) return leaders;
    const qn = query.trim().toLowerCase();
    return leaders.filter(l => l.full_name.toLowerCase().includes(qn));
  }, [leaders, query]);
  const displayed = filtered;
  const isLoadingLeaders = loading;
  const leadersHasNext = hasMore;
  const isFetchingNextLeaders = false; // يمكن توسيعها لاحقاً
  const leadersFetchNext = loadMore;

  // استبدلنا Popover بقائمة داخلية بسبب تعارض داخل Dialog يمنع ظهور المحتوى
  const [internalOpen, setInternalOpen] = React.useState(false);

  // إغلاق عند الضغط خارج القائمة
  React.useEffect(() => {
    if (!internalOpen) return;
    function handle(e: MouseEvent) {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-leader-combobox-root]')) {
        setInternalOpen(false);
        onOpenChange(false);
      }
    }
    window.addEventListener('mousedown', handle);
    return () => window.removeEventListener('mousedown', handle);
  }, [internalOpen, onOpenChange]);

  // فتح/إغلاق متزامن مع prop الخارجي للحالات السابقة (دعم الاستعمال الحالي)
  React.useEffect(() => {
    if (open !== internalOpen) setInternalOpen(open);
  }, [open, internalOpen]);

  // displayed مُعرف أعلاه

  return (
    <div className="relative" data-leader-combobox-root>
      <Button
        type="button"
        variant="outline"
        role="combobox"
        aria-expanded={internalOpen}
        className="w-full justify-between"
        onClick={() => {
          const next = !internalOpen;
          setInternalOpen(next);
          onOpenChange(next);
        }}
      >
  {value || (isFilter ? 'كل القادة' : 'اختر القائد...')}
        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
      </Button>
      {internalOpen && (
        <div className="absolute z-[1000] mt-1 w-full rounded-md border bg-popover text-popover-foreground shadow-lg focus:outline-none max-h-72 overflow-auto">
          <div className="p-2 border-b">
            <Input
              placeholder="بحث في القادة..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-8"
              autoFocus
            />
          </div>
          <ul className="py-1 text-sm">
            {isFilter && (
              <li>
                <button
                  type="button"
                  className="w-full text-right px-3 py-1.5 hover:bg-accent hover:text-accent-foreground"
                  onClick={() => {
                    onChange('');
                    setInternalOpen(false);
                    onOpenChange(false);
                  }}
                >
                  -- كل القادة --
                </button>
              </li>
            )}
            {displayed.length === 0 && !isLoadingLeaders && (
              <li className="px-3 py-2 text-muted-foreground">لا توجد نتائج.</li>
            )}
            {isLoadingLeaders && (
              <li className="px-3 py-2 text-muted-foreground">جاري التحميل...</li>
            )}
            {displayed.map((leader) => (
              <li key={leader.id}>
                <button
                  type="button"
                  className="w-full text-right px-3 py-1.5 hover:bg-accent hover:text-accent-foreground"
                  onClick={() => {
                    onChange(leader.full_name === value ? '' : leader.full_name);
                    setInternalOpen(false);
                    onOpenChange(false);
                  }}
                >
                  {leader.full_name}
                </button>
              </li>
            ))}
            {leadersHasNext && (
              <li>
                <button
                  type="button"
                  disabled={isFetchingNextLeaders}
                  onClick={() => leadersFetchNext()}
                  className="w-full text-right px-3 py-1.5 hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
                >
                  {isFetchingNextLeaders ? 'جاري التحميل...' : 'تحميل المزيد'}
                </button>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}


export default function IndividualsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loading, isAuthenticated } = useAuth();
  const { has, loading: permsLoading } = usePermissions();
  const { leadersFlat, isLoadingLeaders, leadersHasNext, leadersFetchNext } = useLeaders();
  
  const [q, setQ] = React.useState<string>("");
  const [leaderName, setLeaderName] = React.useState<string>("");
  const [stationNumber, setStationNumber] = React.useState<string>("");
  const [pageSize, setPageSize] = React.useState<number>(50);
  const [sortBy, setSortBy] = React.useState<"id" | "votes_count">("id");
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("desc");
  const [showDebug, setShowDebug] = React.useState(false);
  const [isAddOpen, setIsAddOpen] = React.useState(false);
  const [isAddLeaderOpen, setIsAddLeaderOpen] = React.useState(false);
  const [isEditLeaderOpen, setIsEditLeaderOpen] = React.useState(false);
  const [isFilterLeaderOpen, setIsFilterLeaderOpen] = React.useState(false);
  const [new_full_name, setNewFullName] = React.useState('');
  const [new_leader_name, setNewLeaderName] = React.useState('');
  const [new_residence, setNewResidence] = React.useState('');
  const [new_phone, setNewPhone] = React.useState('');
  const [new_workplace, setNewWorkplace] = React.useState('');
  const [new_center_info, setNewCenterInfo] = React.useState('');
  const [new_station_number, setNewStationNumber] = React.useState('');
  const [new_votes_count, setNewVotesCount] = React.useState<number | ''>(0);
  const [new_notes, setNewNotes] = React.useState<string>('');
  const [isEditOpen, setIsEditOpen] = React.useState(false);
  const [editingPerson, setEditingPerson] = React.useState<Individual | null>(null);
  const [deletingIds, setDeletingIds] = React.useState<number[]>([]);
  const [edit_full_name, setEditFullName] = React.useState('');
  const [edit_leader_name, setEditLeaderName] = React.useState('');
  const [edit_residence, setEditResidence] = React.useState('');
  const [edit_phone, setEditPhone] = React.useState('');
  const [edit_workplace, setEditWorkplace] = React.useState('');
  const [edit_center_info, setEditCenterInfo] = React.useState('');
  const [edit_station_number, setEditStationNumber] = React.useState('');
  const [edit_votes_count, setEditVotesCount] = React.useState<number | ''>('');
  const [edit_notes, setEditNotes] = React.useState('');
  const { isVisible: showImportGuide, showGuide: showImportToast, hideGuide: hideImportToast } = useImportGuide();
  // فرز تفاعلي (موجود sortBy/sortDir لكن نضيف ترويسة قابلة للنقر)
  const toggleSort = (field: 'id' | 'votes_count') => {
    setSortBy(field);
    setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
  };

  // اختيار متعدد
  const [selectedIds, setSelectedIds] = React.useState<number[]>([]);
  // سيتم حساب allSelected و toggleSelectAll بعد تعريف visibleRows
  const bulkDelete = async () => {
    if(!selectedIds.length) return;
    const { confirmToast } = await import('@/lib/confirm');
    const ok = await confirmToast(`حذف ${selectedIds.length} سجل؟`, { title:'تأكيد الحذف الجماعي', confirmLabel:'حذف', timeoutMs:15000 });
    if(!ok) return;
    const { toast } = await import('@/hooks/use-toast');
    let success = 0; let fail = 0;
    for(const id of selectedIds){
      try {
        const res = await fetch(`/api/individuals/${id}`, { method:'DELETE', credentials:'include' });
        if(!res.ok) throw 0;
        success++;
      } catch { fail++; }
    }
    toast({ title:'حذف جماعي', description:`تم حذف ${success} / فشل ${fail}` });
    setSelectedIds([]);
    refetch();
  };
  const bulkExportSubset = async () => {
    if(!selectedIds.length) return;
    const subset = visibleRows.filter(r=> selectedIds.includes(r.id));
    const header = Object.keys(subset[0]||{});
    const rows = subset.map(r => header.map(h => (r as any)[h] ?? '').join(','));
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type:'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'individuals_subset.csv'; a.click();
    const { toast } = await import('@/hooks/use-toast');
    toast({ title:'تصدير جزئي', description:`${subset.length} سجل` });
    try {
      void fetch('/api/notifications', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'تصدير جزئي للأفراد', body: `تم تصدير ${subset.length} سجل` })
      });
    } catch (e) {}
  };

  // تحرير فوري داخل الصف
  const [inlineEditingId, setInlineEditingId] = React.useState<number|null>(null);
  const [inlineDraft, setInlineDraft] = React.useState<{full_name:string; leader_name:string; votes_count:number; notes?:string}>({full_name:'', leader_name:'', votes_count:0});
  const startInlineEdit = (ind: Individual) => {
  setInlineEditingId(ind.id);
  setInlineDraft({ full_name: ind.full_name, leader_name: ind.leader_name, votes_count: ind.votes_count||0, notes: ind.notes || '' });
  };
  const cancelInlineEdit = () => { setInlineEditingId(null); };
  const saveInlineEdit = async () => {
    if(inlineEditingId==null) return;
    try {
  const body = { ...inlineDraft };
      const res = await fetch(`/api/individuals/${inlineEditingId}`, { method:'PUT', credentials:'include', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
      if(!res.ok) throw 0;
      const { toast } = await import('@/hooks/use-toast');
      toast({ title:'حفظ سريع', description:'تم تحديث السجل' });
      setInlineEditingId(null);
      refetch();
    } catch {
      const { toast } = await import('@/hooks/use-toast');
      toast({ title:'فشل', description:'لم يتم الحفظ', variant:'destructive' });
    }
  };

  // إبقاء نافذة الإضافة مفتوحة + زر حفظ وإضافة آخر
  const saveAndMaybeKeepOpen = async (keep:boolean) => {
    try {
      if (!new_leader_name || new_leader_name.trim() === '') {
        const { toast } = await import('@/hooks/use-toast');
        toast({ title: 'خطأ: يجب تحديد قائد', description: 'اختر قائد', variant: 'destructive' });
        return;
      }

      // فحص التكرار قبل الإضافة
      if (new_full_name && new_full_name.trim() !== '') {
        try {
          const checkRes = await fetch('/api/individuals/check-duplicate', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ full_name: new_full_name.trim() })
          });
          
          if (checkRes.ok) {
            const checkResult = await checkRes.json();
            if (checkResult.exists) {
              const { toast } = await import('@/hooks/use-toast');
              toast({ 
                title: 'تحذير: فرد مكرر', 
                description: `الفرد "${new_full_name}" تمت إضافته بالفعل في النظام`, 
                variant: 'destructive' 
              });
              return;
            }
          }
        } catch (error) {
          console.error('خطأ في فحص التكرار:', error);
          // نكمل عملية الإضافة حتى لو فشل فحص التكرار
        }
      }

      const body: any = {
        full_name: new_full_name,
        leader_name: new_leader_name,
        residence: new_residence || undefined,
        phone: new_phone || undefined,
        workplace: new_workplace || undefined,
        center_info: new_center_info || undefined,
        station_number: new_station_number || undefined,
        votes_count: typeof new_votes_count === 'number' ? new_votes_count : 0,
  notes: new_notes || undefined,
      };
      // try to resolve leader_id from loaded leaders list when possible
      try {
        const match = leadersFlat.find(l => (l.full_name || '').trim() === (new_leader_name || '').trim());
        if (match && match.id) body.leader_id = Number(match.id);
      } catch (e) {}
      const res = await fetch('/api/individuals', { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
      if(!res.ok) throw 0;
      const { toast } = await import('@/hooks/use-toast');
      toast({ title:'تم الحفظ', description:'تم إنشاء الفرد' });
      refetch();
      // إعادة تعيين الحقول
  setNewFullName(''); setNewLeaderName(''); setNewResidence(''); setNewPhone(''); setNewWorkplace(''); setNewCenterInfo(''); setNewStationNumber(''); setNewVotesCount(0); setNewNotes('');
      if(!keep) setIsAddOpen(false);
    } catch {
      const { toast } = await import('@/hooks/use-toast');
      toast({ title:'خطأ', description:'فشل إنشاء الفرد', variant:'destructive' });
    }
  };

  // حالات الاستيراد
  const [importRawRows, setImportRawRows] = React.useState<any[]>([]);
  const [importColumnMapping, setImportColumnMapping] = React.useState<{[k:string]:string}>({});
  const [importPreviewOpen, setImportPreviewOpen] = React.useState(false);
  const [importUpdateMode, setImportUpdateMode] = React.useState(false);
  const [importDuplicates, setImportDuplicates] = React.useState<any[]>([]);
  const [importValidRows, setImportValidRows] = React.useState<any[]>([]);
  const [importErrors, setImportErrors] = React.useState<{row:number;reason:string}[]>([]);

  const buildDuplicatesPreview = React.useCallback((rows:any[]) => {
    const map = new Map<string, number>();
    const dups: any[] = [];
    rows.forEach(r => {
      const key = (r.full_name||'').toLowerCase()+"||"+(r.leader_name||'').toLowerCase();
      if (map.has(key)) dups.push(r); else map.set(key,1);
    });
    setImportDuplicates(dups);
  },[]);

  const finalizeImport = React.useCallback(async ()=>{
    try {
      const res = await fetch('/api/individuals/bulk', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ records: importValidRows, updateMode: importUpdateMode }),
        credentials:'include'
      });
      const json = await res.json();
      const { toast } = await import('@/hooks/use-toast');
      if(!res.ok){
        toast({title:'فشل الاستيراد', description: json.error||'خطأ', variant:'destructive'});
        return;
      }
      toast({title:'نتيجة الاستيراد', description:`أُنشئ: ${json.created} | مُحدّث: ${json.updated||0} | متخطى: ${json.skipped}`});
      if(json.errors?.length){
        setImportErrors(json.errors);
      }
      setImportPreviewOpen(false);
      refetch();
    } catch(e:any){
      console.error(e);
    }
  },[importValidRows, importUpdateMode]);

  const exportImportErrorsCSV = React.useCallback(()=>{
    if(!importErrors.length) return;
    const header = 'row,reason';
    const lines = importErrors.map(e=>`${e.row},${e.reason}`);
    const csv = [header,...lines].join('\n');
    const blob = new Blob([csv], { type:'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'import_errors.csv';
    a.click();
  },[importErrors]);

  // تعديل listener للاستيراد ليحفظ المعاينة بدلاً من الإرسال الفوري
  // (تم نقل useEffect الخاص بالاستيراد إلى بعد تعريف الدوال اللازمة)

  React.useEffect(() => {
    try {
      const leaderQuery = searchParams?.get('leader') || '';
      if (leaderQuery) {
        setNewLeaderName(leaderQuery);
      }
    } catch (e) {}
    if (editingPerson) {
      setEditFullName(editingPerson.full_name || '');
      setEditLeaderName(editingPerson.leader_name || '');
      setEditResidence(editingPerson.residence || '');
      setEditPhone(editingPerson.phone || '');
      setEditWorkplace(editingPerson.workplace || '');
      setEditCenterInfo(editingPerson.center_info || '');
      setEditStationNumber(editingPerson.station_number ? String(editingPerson.station_number) : '');
  setEditVotesCount(editingPerson.votes_count ?? '');
  setEditNotes(editingPerson.notes ?? '');
    } else {
      setEditFullName(''); setEditLeaderName(''); setEditResidence(''); setEditPhone(''); setEditWorkplace(''); setEditCenterInfo(''); setEditStationNumber(''); setEditVotesCount('');
  setEditNotes('');
    }
  }, [editingPerson]);

  React.useEffect(() => {
    try {
      const sp = searchParams;
      if (!sp) return;

      const editPersonId = sp.get('editPersonId');
      const leaderQuery = sp.get('leader') || sp.get('leader_name') || '';
      const editLeaderId = sp.get('editLeaderId');

      if (editPersonId) {
        (async () => {
          try {
            const res = await fetch(`/api/individuals/${encodeURIComponent(editPersonId)}`, { credentials: 'include' });
            if (!res.ok) return;
            const json = await res.json();
            const person = json.data || json;
            if (person) {
              setEditingPerson(person);
              setIsEditOpen(true);
            }
          } catch (err) {
            console.warn('Failed to fetch person for editPersonId', err);
          }
        })();
        return;
      }

      if (leaderQuery) {
        setNewLeaderName(leaderQuery);
        setIsAddOpen(true);
        return;
      }

      if (editLeaderId) {
        try {
          const id = Number(editLeaderId);
          if (!Number.isNaN(id)) window.open(`/leaders/${id}`, '_blank');
        } catch (e) {}
      }
    } catch (err) {}
  }, []);

  const queryKey = React.useMemo(
    () => ['individuals', { q, leaderName, stationNumber, pageSize, sortBy, sortDir }],
    [q, leaderName, stationNumber, pageSize, sortBy, sortDir]
  );

  const queryFnTyped = React.useCallback(
    ({ pageParam }: { pageParam?: unknown }) =>
      fetchPage({
        pageParam: typeof pageParam === 'string' ? pageParam : undefined,
        q: q ?? '',
        leaderName: leaderName ?? '',
        stationNumber: stationNumber ?? '',
        pageSize: Number(pageSize) || 50,
        sortBy: (sortBy === 'id' || sortBy === 'votes_count' ? sortBy : 'id') as 'id' | 'votes_count',
        sortDir: (sortDir === 'asc' || sortDir === 'desc' ? sortDir : 'desc') as 'asc' | 'desc',
      }),
    [q, leaderName, stationNumber, pageSize, sortBy, sortDir]
  );

  const {
    data: pagesData,
    isLoading,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery<IndividualsPageResp, Error>({
    queryKey,
    queryFn: queryFnTyped,
    getNextPageParam: (lastPage) => (lastPage?.nextCursor != null ? lastPage.nextCursor : undefined),
    initialPageParam: undefined,
  });

  const allRows = pagesData?.pages?.flatMap((page) => page.data) ?? [];
  const visibleRows = React.useMemo(() => {
    const s = new Set(deletingIds);
    return allRows.filter(r => !s.has(r.id));
  }, [allRows, deletingIds]);
  const allSelected = selectedIds.length > 0 && selectedIds.length === visibleRows.length;
  const toggleSelectAll = () => {
    if (allSelected) setSelectedIds([]); else setSelectedIds(visibleRows.map(r=>r.id));
  };
  const toggleSelectOne = (id:number) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x=>x!==id) : [...prev, id]);
  };
  const totalCount = pagesData?.pages[0]?.total ?? 0;

  const exportToExcel = React.useCallback(async () => {
    try {
      const ExcelJS = await import('exceljs');
      
      // Export using the exact column names expected by the importer
      const data = visibleRows.map(row => ({
        'عمود1': row.full_name || '',
        'عمود2': row.phone || '',
        'عمود3': row.residence || '',
        'عمود4': row.center_info || '',
        'عمود5': row.workplace || '',
        'عمود6': row.votes_count ?? 0,
        'عمود7': row.leader_name || '',
        '__EMPTY': '',
        '__EMPTY_1': '',
        '__EMPTY_2': '',
        '__EMPTY_3': '',
        '__EMPTY_4': '',
        '__EMPTY_5': '',
        '__EMPTY_6': '',
        '__EMPTY_7': '',
        '__EMPTY_8': '',
        '__EMPTY_9': '',
        '__EMPTY_10': '',
        '__EMPTY_11': '',
        '__EMPTY_12': '',
        '__EMPTY_13': ''
      }));

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('الأفراد');

  // إضافة الرؤوس (نستخدم ترتيباً ثابتاً متطابقاً مع المستورد)
  const headers = ['عمود1','عمود2','عمود3','عمود4','عمود5','عمود6','عمود7','__EMPTY','__EMPTY_1','__EMPTY_2','__EMPTY_3','__EMPTY_4','__EMPTY_5','__EMPTY_6','__EMPTY_7','__EMPTY_8','__EMPTY_9','__EMPTY_10','__EMPTY_11','__EMPTY_12','__EMPTY_13'];
  worksheet.addRow(headers);

      // إضافة البيانات
      data.forEach(row => {
        const vals = headers.map(h => (row as any)[h] ?? '');
        worksheet.addRow(vals);
      });

      // تنسيق الرأس
      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      // ضبط عرض الأعمدة
      worksheet.columns.forEach((column) => {
        column.width = 15;
      });

      // إنشاء الملف وتحميله
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
  link.download = `individuals_${new Date().toISOString().split('T')[0]}.xlsx`;
      link.click();
      window.URL.revokeObjectURL(url);
      
      const { toast } = await import('@/hooks/use-toast');
      toast({ title: 'تم التصدير', description: `تم تصدير ${data.length} فرد إلى ملف Excel` });
      try {
        void fetch('/api/notifications', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'تصدير الأفراد إلى Excel', body: `تم تصدير ${data.length} فرد` })
        });
      } catch (e) {}
    } catch (error) {
      console.error('خطأ في التصدير:', error);
      const { toast } = await import('@/hooks/use-toast');
      toast({ title: 'خطأ في التصدير', description: 'فشل في تصدير البيانات', variant: 'destructive' });
    }
  }, [visibleRows]);

  React.useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const urlQ = sp.get('q') ?? '';
      const urlLeader = sp.get('leader_name') ?? '';
      const urlStation = sp.get('station_number') ?? '';
      const urlPageSizeRaw = sp.get('pageSize');
      const urlSortByRaw = sp.get('sortBy');
      const urlSortDirRaw = sp.get('sortDir');

      const urlPageSize = urlPageSizeRaw ? Number(urlPageSizeRaw) : NaN;
      const urlSortBy = urlSortByRaw === 'id' || urlSortByRaw === 'votes_count' ? urlSortByRaw : 'id';
      const urlSortDir = urlSortDirRaw === 'asc' || urlSortDirRaw === 'desc' ? urlSortDirRaw : 'desc';

      if (urlQ !== q) setQ(urlQ);
      if (urlLeader !== leaderName) setLeaderName(urlLeader);
      if (urlStation !== stationNumber) setStationNumber(urlStation);
      if (!Number.isNaN(urlPageSize) && urlPageSize !== pageSize) setPageSize(urlPageSize);
      if (urlSortBy !== sortBy) setSortBy(urlSortBy);
      if (urlSortDir !== sortDir) setSortDir(urlSortDir);
    } catch (err) {
      console.warn('خطأ في تحليل URL params:', err);
    }
  }, []);

  const isBusy = isFetching || isLoading || isFetchingNextPage;

  // دالة تصدير CSV (استبدال useCallback لتفادي أخطاء hooks بعد returns)
  async function exportToCSV() {
    try {
      // Export CSV using importer-compatible column names and order
      const rows = visibleRows.map(row => ({
        'عمود1': row.full_name || '',
        'عمود2': row.phone || '',
        'عمود3': row.residence || '',
        'عمود4': row.center_info || '',
        'عمود5': row.workplace || '',
        'عمود6': row.votes_count ?? 0,
        'عمود7': row.leader_name || '',
        '__EMPTY': '',
        '__EMPTY_1': '',
        '__EMPTY_2': '',
        '__EMPTY_3': '',
        '__EMPTY_4': '',
        '__EMPTY_5': '',
        '__EMPTY_6': '',
        '__EMPTY_7': '',
        '__EMPTY_8': '',
        '__EMPTY_9': '',
        '__EMPTY_10': '',
        '__EMPTY_11': '',
        '__EMPTY_12': '',
        '__EMPTY_13': ''
      }));

      if (rows.length === 0) {
        const { toast } = await import('@/hooks/use-toast');
        toast({ title: 'تنبيه', description: 'لا توجد بيانات للتصدير', variant: 'destructive' });
        return;
      }

  const headerCols = ['عمود1','عمود2','عمود3','عمود4','عمود5','عمود6','عمود7','__EMPTY','__EMPTY_1','__EMPTY_2','__EMPTY_3','__EMPTY_4','__EMPTY_5','__EMPTY_6','__EMPTY_7','__EMPTY_8','__EMPTY_9','__EMPTY_10','__EMPTY_11','__EMPTY_12','__EMPTY_13'];
  const header = headerCols.map(h => `"${h}"`).join(',');
  const content = rows.map(r => headerCols.map(h => `"${String((r as any)[h] ?? '')}"`).join(',')).join('\n');
      const csv = `${header}\n${content}`;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `individuals_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      const { toast } = await import('@/hooks/use-toast');
      toast({ title: 'تم التصدير', description: `تم تصدير ${rows.length} فرد إلى CSV` });
      try {
        void fetch('/api/notifications', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'تصدير الأفراد إلى CSV', body: `تم تصدير ${rows.length} فرد` })
        });
      } catch (e) {}
    } catch (error) {
      console.error('خطأ في تصدير CSV:', error);
      const { toast } = await import('@/hooks/use-toast');
      toast({ title: 'خطأ في التصدير', description: 'فشل في تصدير CSV', variant: 'destructive' });
    }
  }

  // (تمت إزالة importFromExcel القديم لصالح سير عمل المعاينة)

  function getColumnMapping(firstRow: any) {
    const keys = Object.keys(firstRow);
    const mapping: { [key: string]: string } = {};

    // If input uses the literal importer-style columns 'عمود1'..'عمود7', map them deterministically
    const hasAmoodCols = keys.some(k => /^عمود\d+$/.test(k));
    if (hasAmoodCols) {
      // تحديد التعيين الثابت لملفات المصدر المصدّرة من النظام السابق
      const explicit: { [k: string]: string } = {
        full_name: 'عمود1',
        phone: 'عمود2',
        residence: 'عمود3',
        center_info: 'عمود4',
        workplace: 'عمود5',
        votes_count: 'عمود6',
        leader_name: 'عمود7'
      };
      // فقط نعيد التعيين إذا كانت المفاتيح موجودة
      for (const [field, col] of Object.entries(explicit)) {
        if (keys.includes(col)) mapping[field] = col;
      }
      return mapping;
    }

    // دالة لتطبيع العناوين (تزيل الرموز وتوحّد المسافات واللغات قدر الإمكان)
    const normalize = (s: string) => s
      .toLowerCase()
      .replace(/[\u064B-\u0652]/g, '') // حركات عربية
      .replace(/[_\-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // مرادفات أوسع + كلمات مفتاحية فرعية (token based)
    const fieldSynonyms: Record<string, string[]> = {
      full_name: [
        'الاسم الكامل','الاسم','اسم','full name','fullname','name','person name','full_name','full_name_ar'
      ],
      leader_name: [
        'القائد','قائد','leader','leader name','leader_name','اسم القائد','leaderFullName'
      ],
      residence: [
        'مكان الإقامة','مكان السكن','محل الاقامة','سكن','العنوان','address','residence','home','location','address_line'
      ],
      phone: [
        'الهاتف','هاتف','موبايل','جوال','رقم الهاتف','phone','mobile','telephone','tel','phone number','phone_number','mobile_number'
      ],
      workplace: [
        'مكان العمل','جهة العمل','العمل','وظيفة','company','workplace','work','job','employer','office'
      ],
      center_info: [
        'معلومات المركز','المركز','center info','center','center_info','election center','polling centre','مركز'
      ],
      station_number: [
        'رقم المحطة','محطة','station number','station','station_number','polling station','station_no','station id'
      ],
      votes_count: [
        'عدد الأصوات','أصوات','votes','vote count','vote_count','votes_count','votesNumber','votes'
      ],
      created_at: ['تاريخ الانشاء','تاريخ الإنشاء','created_at','created at','created','createdAt','createdAt'],
      updated_at: ['تاريخ التحديث','updated_at','updated at','updated','updatedAt']
    };

    // تفكيك إلى رموز للمضاهاة الجزئية
    const tokenize = (s: string) => normalize(s).split(/\s+/).filter(Boolean);

    interface CandidateScore { field: string; key: string; score: number; hitTokens: number; exact: boolean; }
    const candidates: CandidateScore[] = [];

    for (const key of keys) {
      const normKey = normalize(key);
      const keyTokens = tokenize(key);
      for (const [field, syns] of Object.entries(fieldSynonyms)) {
        for (const syn of syns) {
          const normSyn = normalize(syn);
            // exact match
          if (normKey === normSyn) {
            candidates.push({ field, key, score: 100, hitTokens: keyTokens.length, exact: true });
            continue;
          }
          // جزء من الاسم أو تقاطع الرموز
          const synTokens = normSyn.split(' ');
          const common = synTokens.filter(t => keyTokens.includes(t));
          if (common.length) {
            const score = 10 + common.length * 5 + (normKey.includes(normSyn) ? 5 : 0);
            candidates.push({ field, key, score, hitTokens: common.length, exact: false });
          }
        }
      }
    }

    // اختيار أفضل مفتاح لكل حقل بدون تضارب
    const usedKeys = new Set<string>();
    for (const field of Object.keys(fieldSynonyms)) {
      const best = candidates
        .filter(c => c.field === field && !usedKeys.has(c.key))
        .sort((a, b) => b.score - a.score || b.hitTokens - a.hitTokens)[0];
      if (best && best.score >= 10) { // حد أدنى
        mapping[field] = best.key;
        usedKeys.add(best.key);
      }
    }

    // تحسينات استدلالية بسيطة للأعمدة العددية إذا لم تُكتشف
    if (!mapping.votes_count) {
      const votesKey = keys.find(k => /\bvotes?\b|أصوات|عدد/i.test(k));
      if (votesKey) mapping.votes_count = votesKey;
    }
    if (!mapping.station_number) {
      const stationKey = keys.find(k => /station|محطة|رقم المحطة/i.test(k));
      if (stationKey) mapping.station_number = stationKey;
    }

    // إضافات: محاولات تخمين إضافية بناءً على أسماء الأعمدة أو نوع القيم
    // لا نُعيد كتابة تعيينات موجودة
    const ensure = (field: string, col?: string) => {
      if (!mapping[field] && col) mapping[field] = col;
    };

    // مباشرةً من أسماء الأعمدة الشائعة (نسخ بديلة)
  ensure('full_name', keys.find(k => /\b(الاسم الكامل|الاسم|name|full[_ ]?name|fullname)\b/i.test(k)));
  ensure('leader_name', keys.find(k => /\b(القائد|قائد|leader|leader[_ ]?name|اسم القائد)\b/i.test(k)));
  ensure('phone', keys.find(k => /\b(الهاتف|هاتف|موبايل|جوال|phone|mobile|tel|telephone)\b/i.test(k)));
  ensure('residence', keys.find(k => /\b(مكان الإقامة|مكان السكن|residence|address|العنوان|location)\b/i.test(k)));
  ensure('workplace', keys.find(k => /\b(مكان العمل|جهة العمل|workplace|company|employer|office)\b/i.test(k)));
  ensure('center_info', keys.find(k => /\b(معلومات المركز|المركز|center|centre|center[_ ]?info)\b/i.test(k)));
  ensure('created_at', keys.find(k => /\b(تاريخ الإنشاء|تاريخ الانشاء|created_at|created at|created)\b/i.test(k)));
  ensure('updated_at', keys.find(k => /\b(تاريخ التحديث|updated_at|updated at|updated)\b/i.test(k)));

    // تحليل القيم: إذا كانت القيمة رقمية ونمطها يتفق مع هاتف أو أصوات
    for (const k of keys) {
      if (!firstRow) break;
      const v = firstRow[k];
      if (v == null) continue;
      // رقم كامل (Number)
      if (typeof v === 'number' || (/^\d+[\d\s\-()+]*$/.test(String(v)))) {
        const digits = String(v).replace(/\D/g, '');
        // تخمين هاتف: طول 7-13
        if (!mapping.phone && digits.length >= 7 && digits.length <= 13) {
          mapping.phone = k;
          continue;
        }
        // تخمين أصوات: عدد معقول أقل من 1e6
        if (!mapping.votes_count) {
          const num = parseInt(digits || '0', 10);
          if (!isNaN(num) && num >= 0 && num <= 1000000) {
            mapping.votes_count = k;
            continue;
          }
        }
        // تخمين station_number أو id صغير
        if (!mapping.station_number) {
          const num2 = parseInt(digits || '0', 10);
          if (!isNaN(num2) && num2 > 0 && num2 <= 1000000 && num2 <= 10000) {
            mapping.station_number = k;
            continue;
          }
        }
        // تخمين رقم المحطة: غالباً قيمة صغيرة (<= 10000)
        if (!mapping.station_number) {
          const num2 = parseInt(digits || '0', 10);
          if (!isNaN(num2) && num2 > 0 && num2 <= 10000) {
            mapping.station_number = k;
            continue;
          }
        }
      }
    }

    // تجاهل أعمدة __EMPTY الافتراضية — لا نستخدمها لتعيين الحقول
    // إن لم يُكتشف حقل إلزامي بعد، سنحاول مطابقة أي عمود غير __EMPTY
    if (!mapping.full_name) {
      const candidate = keys.find(k => !/^__empty/i.test(k));
      if (candidate) mapping.full_name = candidate;
    }

    return mapping;
  }

  // file input handler: parse Excel or CSV and populate importRawRows + importColumnMapping
  React.useEffect(() => {
    const input = document.getElementById('individuals-file-input') as HTMLInputElement | null;
    if (!input) return;
    const onChange = async (e: Event) => {
      const target = e.target as HTMLInputElement;
      if (!target.files || target.files.length === 0) return;
      const file = target.files[0];
      try {
        const name = file.name || '';
        const ext = name.split('.').pop()?.toLowerCase() || '';
        let rows: any[] = [];
        if (ext === 'csv') {
          const text = await file.text();
          // simple CSV parse: split lines, split by comma (not full CSV robust)
          const lines = text.split(/\r?\n/).filter(Boolean);
          if (lines.length === 0) return;
          const headers = lines[0].split(',').map(h => h.replace(/^\"|\"$/g, '').trim());
          for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(',').map(c => c.replace(/^\"|\"$/g, '').trim());
            const obj: any = {};
            headers.forEach((h, idx) => obj[h] = cols[idx] ?? '');
            rows.push(obj);
          }
        } else {
          // try Excel parsing via xlsx library
          const XLSX = await import('xlsx');
          const arrayBuffer = await file.arrayBuffer();
          const wb = XLSX.read(arrayBuffer, { type: 'array' });
          const firstSheetName = wb.SheetNames[0];
          const ws = wb.Sheets[firstSheetName];
          rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
        }

        if (!rows || rows.length === 0) {
          const { toast } = await import('@/hooks/use-toast');
          toast({ title: 'خطأ', description: 'الملف فارغ أو غير قابل للقراءة', variant: 'destructive' });
          return;
        }

        // Build column mapping from first row keys
        const mapping = getColumnMapping(rows[0] || {});
        // Save raw and mapping for preview
        setImportRawRows(rows.map((r, idx) => ({ ...r, _row: idx + 1 })));
        setImportColumnMapping(mapping);
        setImportPreviewOpen(true);
        // Generate valid rows using cleanIndividualData and mapping
        const valid: any[] = [];
        const errorsLocal: { row: number; reason: string }[] = [];
        for (let i = 0; i < rows.length; i++) {
          try {
            const cleaned = cleanIndividualData(rows[i], mapping, i + 1);
            valid.push({ ...cleaned, _row: i + 1 });
          } catch (err: any) {
            errorsLocal.push({ row: i + 1, reason: err.message || 'invalid_row' });
          }
        }
        setImportValidRows(valid);
        setImportErrors(errorsLocal);
        // show duplicate preview
        buildDuplicatesPreview(valid);
      } catch (err) {
        console.error('Error reading import file', err);
        const { toast } = await import('@/hooks/use-toast');
        toast({ title: 'خطأ', description: 'فشل قراءة الملف', variant: 'destructive' });
      } finally {
        // reset input
        target.value = '';
      }
    };
    input.addEventListener('change', onChange);
    return () => input.removeEventListener('change', onChange);
  }, [getColumnMapping, cleanIndividualData, buildDuplicatesPreview]);

  function cleanIndividualData(row: any, mapping: { [key: string]: string }, rowNumber: number) {
    const getValue = (field: string) => {
      const column = mapping[field];
      return column ? row[column] : undefined;
    };

    const clean = (v: any) => (v === null || v === undefined ? '' : String(v).trim());

    const arabicIndicMap: Record<string, string> = {
      '٠': '0','١': '1','٢': '2','٣': '3','٤': '4','٥': '5','٦': '6','٧': '7','٨': '8','٩': '9'
    };
    const normalizeDigits = (s: string) => s.replace(/[\u0660-\u0669]/g, (d) => arabicIndicMap[d] || d);

    const extractFirstPhone = (text: string) => {
      if (!text) return '';
      const t = normalizeDigits(text.replace(/\s|\(|\)|\-|\//g, ''));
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
      const m = t.match(/(?:محط(?:ة)?|محطة|محطه|رقم\s*المحط(?:ة)?|رقم\s*المحطة)?\s*(\d{2,6})/i);
      if (m && m[1]) return m[1];
      const fallback = t.match(/\b(\d{3,6})\b/);
      return fallback ? fallback[1] : '';
    };

    const splitSep = /[-—,؛;،|\/]+|\s{2,}|\t+/;
    const jobKeywords = ['كاسب', 'موظف', 'عقد', 'طالب', 'متقاعد', 'ربة', 'ربة بيت', 'بدون', 'ممرضة', 'سائق', 'محاسب', 'طبيب', 'مهندس'];
    const centerKeywords = ['مدينة', 'مدينه', 'حي', 'مركز', 'محطة', 'مكتب', 'مركز انتخابي', 'المدرسة', 'مستشفى', 'مجمع'];
    const containsAny = (s: string, list: string[]) => list.some(k => s.indexOf(k) !== -1);

    // required fields
    const rawFull = clean(getValue('full_name'));
    if (!rawFull || rawFull.length < 2) {
      throw new Error(`الاسم الكامل مطلوب في الصف ${rowNumber}`);
    }
    const leader_name = clean(getValue('leader_name'));
    if (!leader_name || leader_name.length < 2) {
      throw new Error(`اسم القائد مطلوب في الصف ${rowNumber}`);
    }

    // start with existing explicit values
    let phone = clean(getValue('phone'));
    let residence = clean(getValue('residence'));
    let workplace = clean(getValue('workplace'));
    let center_info = clean(getValue('center_info'));
    let station_number = clean(getValue('station_number'));
    let votes_count_raw = getValue('votes_count');
    let votes_count = '';
    if (votes_count_raw !== undefined && votes_count_raw !== null && votes_count_raw !== '') {
      const num = parseInt(String(votes_count_raw).replace(/\D/g, '') || '0', 10);
      votes_count = isNaN(num) ? '' : String(num);
    }

    // if many fields are empty, try to parse rawFull for embedded info
    let working = rawFull.replace(/^\s*\d+\s*[-\.\)]?\s*/, '').trim();

    // extract phone if missing
    if (!phone) {
      const p = extractFirstPhone(working);
      if (p) {
        phone = p;
        working = working.replace(p, '').trim();
      }
    }

    // extract votes if missing
    if (!votes_count) {
      const v = extractTrailingSmallNumber(working);
      if (v) {
        votes_count = v;
        working = working.replace(new RegExp(v + '\\s*$'), '').trim();
      }
    }

    // extract station if missing
    if (!station_number) {
      const s = extractStation(working);
      if (s) {
        station_number = s;
        working = working.replace(s, '').trim();
      }
    }

    // split remaining into parts and heuristically allocate
    const parts = working.split(splitSep).map((s: string) => s.trim()).filter(Boolean);
    const nameParts: string[] = [];
    for (const partRaw of parts) {
      const part = partRaw.trim();
      const lower = part.toLowerCase();

      // skip obvious tokens
      if (!phone && extractFirstPhone(part)) { phone = extractFirstPhone(part); continue; }
      if (!station_number && extractStation(part)) { station_number = extractStation(part); continue; }
      if ((!votes_count || votes_count === '0') && /\d{1,4}$/.test(normalizeDigits(part))) {
        const maybe = extractTrailingSmallNumber(part);
        if (maybe) { votes_count = maybe; continue; }
      }

      if (!workplace && containsAny(lower, jobKeywords)) { workplace = part; continue; }
      if (!center_info && containsAny(lower, centerKeywords)) { center_info = part; continue; }
      if (!residence && /(شارع|حي|منطقة|جادة|عمارة|بناية)/i.test(part)) { residence = part; continue; }

      if (nameParts.length < 3) nameParts.push(part); else { 
        // extras go to notes
        if (!row.notes) row.notes = '';
        row.notes = row.notes ? `${row.notes} | ${part}` : part;
      }
    }

    const finalName = nameParts.join(' ') || rawFull;

    // final normalization and length limits
    const numVotes = votes_count ? parseInt(votes_count.replace(/\D/g, '') || '0', 10) : 0;
    const finalStation = station_number ? String(station_number).replace(/[^0-9]/g, '') : undefined;
    const finalPhone = phone ? String(phone) : undefined;

    return {
      full_name: finalName.substring(0, 255),
      leader_name: leader_name.substring(0, 255),
      residence: residence ? residence.substring(0, 255) : undefined,
      phone: finalPhone ? finalPhone.substring(0, 50) : undefined,
      workplace: workplace ? workplace.substring(0, 255) : undefined,
      center_info: center_info ? center_info.substring(0, 255) : undefined,
      station_number: finalStation || undefined,
      votes_count: isNaN(numVotes) ? 0 : numVotes,
      notes: clean(row.notes) || undefined,
    };
  }

  // بعد تعريف الدوال نضع الشروط المبكرة
  if (loading || permsLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-10 w-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // During development we allow rendering the list even without a logged-in user
  // because the backend supports public reads. This avoids hiding the page when
  // authentication cookies are not present. In production you may want to
  // restore the stricter behavior: if (!isAuthenticated) return null;

  // Allow access if the user has permission OR we're running locally for development.
  const isLocalhost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const allowed = has('individuals.read') || isLocalhost;
  if (!allowed) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <ShieldAlert className="h-5 w-5" /> غير مصرح لك
            </CardTitle>
            <CardDescription>لا تملك صلاحية عرض هذه الصفحة (individuals.read).</CardDescription>
          </CardHeader>
            <CardContent>
              <Button onClick={() => router.push('/')}>العودة للرئيسية <Home className="h-4 w-4 mr-2" /></Button>
            </CardContent>
        </Card>
      </div>
    );
  }

  // (تمت إزالة نسخة مكررة من منطق الاستيراد أعلى الملف)

  // (إزالة التكرار: الكتلة المكررة لحالات المعاينة حُذفت هنا)

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Card className="bg-card/60 border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            إدارة الأفراد
            {totalCount > 0 && (
              <Badge variant="secondary" className="mr-2">
                {totalCount.toLocaleString('ar-EG')} فرد
              </Badge>
            )}
          </CardTitle>
          <CardDescription>
            البحث والتصفية في قائمة الأفراد المسجلين
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className={`flex ${false ? 'flex-col gap-2' : 'justify-end gap-2'}`}>
            <input id="individuals-file-input" type="file" accept=".xlsx,.xls,.csv" className="hidden" />
            <Button 
              onClick={() => showImportToast()} 
              variant="outline" 
              className={`gap-2 ${false ? 'h-12 text-sm' : 'h-8 text-xs'}`}
            >
              <Upload className={false ? "w-4 h-4" : "w-3 h-3"} />
              استيراد Excel
            </Button>
            <Button 
              onClick={exportToExcel} 
              variant="outline" 
              className={`gap-2 ${false ? 'h-12 text-sm' : 'h-8 text-xs'}`}
            >
              <FileDown className={false ? "w-4 h-4" : "w-3 h-3"} />
              تصدير Excel
            </Button>
            <Button 
              onClick={exportToCSV} 
              variant="outline" 
              className={`gap-2 ${false ? 'h-12 text-sm' : 'h-8 text-xs'}`}
            >
              <Download className={false ? "w-4 h-4" : "w-3 h-3"} />
              تصدير CSV
            </Button>
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
              <DialogTrigger asChild>
                <Button 
                  variant="default" 
                  className={`${false ? 'h-12 text-sm px-4' : 'mb-2'}`}
                >
                  إضافة فرد
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>إضافة فرد جديد</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <Label>الاسم الكامل</Label>
                  <Input value={new_full_name} onChange={(e) => setNewFullName(e.target.value)} />
                  <Label>القائد</Label>
                  <LeaderCombobox
                    value={new_leader_name}
                    onChange={setNewLeaderName}
                    open={isAddLeaderOpen}
                    onOpenChange={setIsAddLeaderOpen}
                    leaders={leadersFlat}
                    loading={isLoadingLeaders}
                    loadMore={leadersFetchNext}
                    hasMore={!!leadersHasNext}
                  />
                  <Label>مكان الإقامة</Label>
                  <Input value={new_residence} onChange={(e) => setNewResidence(e.target.value)} placeholder="اختياري" />
                  <Label>الهاتف</Label>
                  <Input value={new_phone} onChange={(e) => setNewPhone(e.target.value)} placeholder="اختياري" />
                  <Label>مكان العمل</Label>
                  <Input value={new_workplace} onChange={(e) => setNewWorkplace(e.target.value)} placeholder="اختياري" />
                  <Label>معلومات المركز</Label>
                  <Input value={new_center_info} onChange={(e) => setNewCenterInfo(e.target.value)} placeholder="اختياري" />
                  <Label>رقم المحطة</Label>
                  <Input value={new_station_number} onChange={(e) => setNewStationNumber(e.target.value)} placeholder="اختياري" />
                  <Label>عدد الأصوات</Label>
                  <Input type="number" value={new_votes_count as any} onChange={(e) => setNewVotesCount(e.target.value === '' ? '' : Number(e.target.value))} />
                  <div className={`flex gap-2 ${false ? 'flex-col' : 'justify-end'}`}>
                    <Button 
                      variant="outline" 
                      className={false ? 'h-12 text-sm' : ''}
                      onClick={() => setIsAddOpen(false)}
                    >
                      إلغاء
                    </Button>
                    <Button 
                      className={false ? 'h-12 text-sm' : ''}
                      onClick={async () => {
                      try {
                        if (!new_leader_name || new_leader_name.trim() === '') {
                          const { toast } = await import('@/hooks/use-toast');
                          toast({ title: 'خطأ: يجب تحديد قائد', description: 'الرجاء اختيار قائد من القائمة', variant: 'destructive' });
                          return;
                        }

                        // فحص التكرار قبل الإضافة
                        if (new_full_name && new_full_name.trim() !== '') {
                          try {
                            const checkRes = await fetch('/api/individuals/check-duplicate', {
                              method: 'POST',
                              credentials: 'include',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ full_name: new_full_name.trim() })
                            });
                            
                            if (checkRes.ok) {
                              const checkResult = await checkRes.json();
                              if (checkResult.exists) {
                                const { toast } = await import('@/hooks/use-toast');
                                toast({ 
                                  title: 'تحذير: فرد مكرر', 
                                  description: `الفرد "${new_full_name}" تمت إضافته بالفعل في النظام`, 
                                  variant: 'destructive' 
                                });
                                return;
                              }
                            }
                          } catch (error) {
                            console.error('خطأ في فحص التكرار:', error);
                            // نكمل عملية الإضافة حتى لو فشل فحص التكرار
                          }
                        }

                        const body: any = {
                          full_name: new_full_name,
                          leader_name: new_leader_name,
                          residence: new_residence || undefined,
                          phone: new_phone || undefined,
                          workplace: new_workplace || undefined,
                          center_info: new_center_info || undefined,
                          station_number: new_station_number || undefined,
                          votes_count: typeof new_votes_count === 'number' ? new_votes_count : 0,
                          notes: new_notes || undefined,
                        };
                        try {
                          const match = leadersFlat.find(l => (l.full_name || '').trim() === (new_leader_name || '').trim());
                          if (match && match.id) body.leader_id = Number(match.id);
                        } catch (e) {}
                        const res = await fetch('/api/individuals', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
                        if (res.status === 409) {
                          const { toast } = await import('@/hooks/use-toast');
                          // Use the Arabic duplicate message from the backend
                          const data = await res.json().catch(() => null);
                          const msg = data && data.message ? data.message : 'الفرد موجود مسبقا لدى القائد';
                          toast({ title: 'مكرر', description: msg, variant: 'destructive' });
                          return;
                        }
                        if (!res.ok) throw new Error('فشل في إنشاء الفرد');
                        const { toast } = await import('@/hooks/use-toast');
                        toast({ title: 'تم الحفظ', description: 'تم إنشاء الفرد بنجاح' });
                        setIsAddOpen(false);
                        setNewFullName(''); setNewLeaderName(''); setNewResidence(''); setNewPhone(''); setNewWorkplace(''); setNewCenterInfo(''); setNewStationNumber(''); setNewVotesCount(0); setNewNotes('');
                        refetch();
                      } catch (e) {
                        console.error(e);
                        const { toast } = await import('@/hooks/use-toast');
                        toast({ title: 'حدث خطأ', description: 'حدث خطأ أثناء إنشاء الفرد', variant: 'destructive' });
                      }
                    }}>حفظ</Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          {/* Edit person dialog */}
          <Dialog open={isEditOpen} onOpenChange={(v) => { setIsEditOpen(v); if (!v) setEditingPerson(null); }}>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>تعديل الفرد</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <Label>الاسم الكامل</Label>
                <Input value={edit_full_name} onChange={(e) => setEditFullName(e.target.value)} />
                <Label>القائد</Label>
                <LeaderCombobox
                  value={edit_leader_name}
                  onChange={setEditLeaderName}
                  open={isEditLeaderOpen}
                  onOpenChange={setIsEditLeaderOpen}
                  leaders={leadersFlat}
                  loading={isLoadingLeaders}
                  loadMore={leadersFetchNext}
                  hasMore={!!leadersHasNext}
                />
                <Label>مكان الإقامة</Label>
                <Input value={edit_residence} onChange={(e) => setEditResidence(e.target.value)} />
                <Label>الهاتف</Label>
                <Input value={edit_phone} onChange={(e) => setEditPhone(e.target.value)} />
                <Label>مكان العمل</Label>
                <Input value={edit_workplace} onChange={(e) => setEditWorkplace(e.target.value)} />
                <Label>معلومات المركز</Label>
                <Input value={edit_center_info} onChange={(e) => setEditCenterInfo(e.target.value)} />
                <Label>رقم المحطة</Label>
                <Input value={edit_station_number} onChange={(e) => setEditStationNumber(e.target.value)} />
                <Label>عدد الأصوات</Label>
                <Input type="number" value={edit_votes_count as any} onChange={(e) => setEditVotesCount(e.target.value === '' ? '' : Number(e.target.value))} />
                <Label>ملاحظات</Label>
                <Input value={edit_notes} onChange={(e) => setEditNotes(e.target.value)} />
                <div className={`flex gap-2 ${false ? 'flex-col' : 'justify-end'}`}>
                  <Button 
                    variant="outline" 
                    className={false ? 'h-12 text-sm' : ''}
                    onClick={() => { setIsEditOpen(false); setEditingPerson(null); }}
                  >
                    إلغاء
                  </Button>
                  <Button 
                    className={false ? 'h-12 text-sm' : ''}
                    onClick={async () => {
                    if (!editingPerson) return;
                    try {
                      if (!edit_leader_name || edit_leader_name.trim() === '') {
                        const { toast } = await import('@/hooks/use-toast');
                        toast({ title: 'خطأ: يجب تحديد قائد', description: 'الرجاء اختيار قائد من القائمة', variant: 'destructive' });
                        return;
                      }
                      const body: any = {
                        full_name: edit_full_name,
                        leader_name: edit_leader_name,
                        residence: edit_residence || undefined,
                        phone: edit_phone || undefined,
                        workplace: edit_workplace || undefined,
                        center_info: edit_center_info || undefined,
                        station_number: edit_station_number || undefined,
                        votes_count: typeof edit_votes_count === 'number' ? edit_votes_count : 0,
                        notes: edit_notes ?? undefined,
                      };
                      const res = await fetch(`/api/individuals/${editingPerson.id}`, { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
                      if (!res.ok) throw new Error('فشل التحديث');
                      setIsEditOpen(false); setEditingPerson(null);
                      refetch();
                    } catch (e) {
                      console.error(e);
                      const { toast } = await import('@/hooks/use-toast');
                      toast({ title: 'فشل', description: 'فشل تحديث الفرد', variant: 'destructive' });
                    }
                  }}>حفظ</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          {/* شريط البحث والفلاتر */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">البحث في الأسماء</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="اكتب اسم الشخص..."
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className="pl-10"
                  disabled={isBusy}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="leader-select">اختيار القائد</Label>
              <LeaderCombobox
                value={leaderName}
                onChange={setLeaderName}
                open={isFilterLeaderOpen}
                onOpenChange={setIsFilterLeaderOpen}
                isFilter={true}
                leaders={leadersFlat}
                loading={isLoadingLeaders}
                loadMore={leadersFetchNext}
                hasMore={!!leadersHasNext}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="station">رقم المحطة</Label>
              <Input
                id="station"
                placeholder="رقم المحطة..."
                value={stationNumber}
                onChange={(e) => setStationNumber(e.target.value)}
                disabled={isBusy}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="page-size-select">عدد النتائج</Label>
              <Select value={pageSize.toString()} onValueChange={(v) => setPageSize(Number(v))} disabled={isBusy}>
                <SelectTrigger id="page-size-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                  <SelectItem value="200">200</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* ترتيب النتائج */}
          <div className="flex gap-4 items-center">
            <div className="space-y-2">
              <Label htmlFor="sort-by-select">ترتيب حسب</Label>
              <Select value={sortBy} onValueChange={(v) => setSortBy(v as "id" | "votes_count")} disabled={isBusy}>
                <SelectTrigger id="sort-by-select" className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="id">الرقم التسلسلي</SelectItem>
                  <SelectItem value="votes_count">عدد الأصوات</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sort-dir-select">الاتجاه</Label>
              <Select value={sortDir} onValueChange={(v) => setSortDir(v as "asc" | "desc")} disabled={isBusy}>
                <SelectTrigger id="sort-dir-select" className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desc">تنازلي</SelectItem>
                  <SelectItem value="asc">تصاعدي</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              variant="outline"
              onClick={() => refetch()}
              disabled={isBusy}
              className="mt-6"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isBusy ? 'animate-spin' : ''}`} />
              تحديث
            </Button>

            <Button
              variant="ghost"
              onClick={() => setShowDebug(!showDebug)}
              className="mt-6"
            >
              {showDebug ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
              {showDebug ? 'إخفاء' : 'عرض'} التفاصيل
            </Button>
          </div>

          {/* معلومات التحديث */}
          {showDebug && (
            <Card className="bg-muted/20 border-muted">
              <CardContent className="pt-4">
                <div className="text-sm space-y-1">
                  <p>الحالة: {isBusy ? 'جاري التحميل...' : 'جاهز'}</p>
                  <p>عدد الصفحات المحملة: {pagesData?.pages.length ?? 0}</p>
                  <p>إجمالي النتائج: {totalCount.toLocaleString('ar-EG')}</p>
                  <p>النتائج المعروضة: {allRows.length.toLocaleString('ar-EG')}</p>
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      {/* عرض النتائج */}
      <Card className="bg-card/60 border-border">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6"><LoadingSkeleton /></div>
          ) : (
            <div className="p-4 space-y-3">
              {selectedIds.length > 0 && (
                <div className={`flex gap-2 mb-2 ${false ? 'flex-col' : 'flex-wrap'}`}>
                  <Button 
                    size={false ? "default" : "sm"} 
                    variant="destructive" 
                    className={false ? 'h-12 text-sm' : ''}
                    onClick={bulkDelete}
                  >
                    حذف المحدد ({selectedIds.length})
                  </Button>
                  <Button 
                    size={false ? "default" : "sm"} 
                    variant="outline" 
                    className={false ? 'h-12 text-sm' : ''}
                    onClick={bulkExportSubset}
                  >
                    تصدير المحدد
                  </Button>
                  <Button 
                    size={false ? "default" : "sm"} 
                    variant="ghost" 
                    className={false ? 'h-12 text-sm' : ''}
                    onClick={()=>setSelectedIds([])}
                  >
                    إلغاء التحديد
                  </Button>
                </div>
              )}
              {visibleRows.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground">لا توجد نتائج</div>
              ) : (
                <>
                  {/* Table view for desktop */}
                  <div className="hidden md:block overflow-x-auto border rounded-md">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/40">
                        <th className="p-2 w-8 text-right"><input aria-label="تحديد الكل" type="checkbox" checked={allSelected} onChange={toggleSelectAll} /></th>
                        <th className="p-2 text-right">
                          <div className="flex items-center gap-1 cursor-pointer select-none" aria-sort={sortBy==='id'? (sortDir==='asc'?'ascending':'descending'):'none'} onClick={()=>toggleSort('id')}>
                            <span>رقم</span>{sortBy==='id' && <span aria-hidden className="text-xs">{sortDir==='asc'?'▲':'▼'}</span>}
                          </div>
                        </th>
                        <th className="p-2 text-right">الاسم الكامل</th>
                        <th className="p-2 text-right">القائد</th>
                        <th className="p-2 text-right">ملاحظات</th>
                        <th className="p-2 text-right">
                          <div className="flex items-center gap-1 cursor-pointer select-none" aria-sort={sortBy==='votes_count'? (sortDir==='asc'?'ascending':'descending'):'none'} onClick={()=>toggleSort('votes_count')}>
                            <span>الأصوات</span>{sortBy==='votes_count' && <span aria-hidden className="text-xs">{sortDir==='asc'?'▲':'▼'}</span>}
                          </div>
                        </th>
                        <th className="p-2 text-right">المحطة</th>
                        <th className="p-2 text-right">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleRows.map(individual => {
                        const editing = inlineEditingId === individual.id;
                        return (
                          <tr key={individual.id} className="border-t hover:bg-muted/20" onDoubleClick={()=>startInlineEdit(individual)}>
                            <td className="p-2 text-center"><input type="checkbox" checked={selectedIds.includes(individual.id)} onChange={()=>toggleSelectOne(individual.id)} /></td>
                            <td className="p-2">#{individual.id}</td>
                            <td className="p-2">{editing ? <Input value={inlineDraft.full_name} onChange={e=>setInlineDraft(d=>({...d, full_name:e.target.value}))} className="h-7" /> : individual.full_name}</td>
                            <td className="p-2">{editing ? <Input value={inlineDraft.leader_name} onChange={e=>setInlineDraft(d=>({...d, leader_name:e.target.value}))} className="h-7" /> : individual.leader_name}</td>
                            <td className="p-2">{editing ? <Input value={inlineDraft.notes || ''} onChange={e=>setInlineDraft(d=>({...d, notes:e.target.value}))} className="h-7" /> : individual.notes || ''}</td>
                            <td className="p-2">{editing ? <Input type="number" value={inlineDraft.votes_count} onChange={e=>setInlineDraft(d=>({...d, votes_count:Number(e.target.value)||0}))} className="h-7 w-20" /> : <Badge variant="secondary">{individual.votes_count}</Badge>}</td>
                            <td className="p-2">{individual.station_number || ''}</td>
                            <td className="p-2">
                              {editing ? (
                                <div className="flex gap-1">
                                  <Button 
                                    size={false ? "default" : "sm"} 
                                    className={false ? 'h-10 text-sm' : ''}
                                    onClick={saveInlineEdit}
                                  >
                                    حفظ
                                  </Button>
                                  <Button 
                                    size={false ? "default" : "sm"} 
                                    variant="outline" 
                                    className={false ? 'h-10 text-sm' : ''}
                                    onClick={cancelInlineEdit}
                                  >
                                    إلغاء
                                  </Button>
                                </div>
                              ) : (
                                <div className="flex gap-1">
                                  <Button 
                                    size={false ? "default" : "sm"} 
                                    variant="outline" 
                                    className={false ? 'h-10 text-sm' : ''}
                                    onClick={()=>{setEditingPerson(individual); setIsEditOpen(true);}}
                                  >
                                    تفصيلي
                                  </Button>
                                  <Button 
                                    size={false ? "default" : "sm"} 
                                    variant="destructive" 
                                    className={false ? 'h-10 text-sm' : ''}
                                    disabled={deletingIds.includes(individual.id)} 
                                    onClick={async()=>{
                                    try {
                                      const ok = await (await import('@/lib/confirm')).confirmToast(`حذف ${individual.full_name}؟`, { title:'تأكيد الحذف', confirmLabel:'حذف', timeoutMs:15000 });
                                      if(!ok) return;
                                      setDeletingIds(prev=>[...prev, individual.id]);
                                      const res = await fetch(`/api/individuals/${individual.id}`, { method:'DELETE', credentials:'include' });
                                      if(!res.ok) throw 0;
                                      const { toast } = await import('@/hooks/use-toast');
                                      toast({ title:'تم الحذف', description:`#${individual.id}` });
                                      setDeletingIds(prev=>prev.filter(id=>id!==individual.id));
                                      refetch();
                                    } catch {
                                      setDeletingIds(prev=>prev.filter(id=>id!==individual.id));
                                      const { toast } = await import('@/hooks/use-toast');
                                      toast({ title:'خطأ', description:'فشل الحذف', variant:'destructive' });
                                    }
                                  }}
                                  >
                                    حذف
                                  </Button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {hasNextPage && (
                    <div className="p-4 border-t">
                      <Button onClick={()=>fetchNextPage()} disabled={isFetchingNextPage} variant="outline" className="w-full">
                        {isFetchingNextPage ? 'جاري التحميل...' : 'تحميل المزيد'}
                      </Button>
                    </div>
                  )}
                  </div>
                  
                  {/* Cards view for mobile */}
                  <div className="md:hidden space-y-3">
                    {visibleRows.map((row, idx) => {
                      const rowSelected = selectedIds.includes(row.id);
                      return (
                        <div key={row.id} className="border rounded-lg p-3 bg-card/40">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <input 
                                type="checkbox" 
                                checked={rowSelected} 
                                onChange={() => {
                                  if (rowSelected) {
                                    setSelectedIds(prev => prev.filter(id => id !== row.id));
                                  } else {
                                    setSelectedIds(prev => [...prev, row.id]);
                                  }
                                }}
                                className="accent-primary"
                              />
                              <span className="text-xs text-muted-foreground">#{row.id}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button size="sm" variant="ghost" onClick={() => {setEditingPerson(row); setIsEditOpen(true);}}>
                                <span className="sr-only">تعديل</span>
                                ✏️
                              </Button>
                              <Button size="sm" variant="ghost" onClick={async () => {
                                try {
                                  const res = await fetch(`/api/individuals/${row.id}`, { method:'DELETE', credentials:'include' });
                                  if (res.ok) {
                                    refetch();
                                  }
                                } catch (err) {
                                  console.error('Delete error:', err);
                                }
                              }}>
                                <span className="sr-only">حذف</span>
                                🗑️
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div>
                              <div className="text-sm font-medium">{row.full_name}</div>
                              <div className="text-xs text-muted-foreground">القائد: {row.leader_name}</div>
                            </div>
                            {(row.phone || row.residence) && (
                              <div className="grid grid-cols-1 gap-1 text-xs">
                                {row.phone && <div>📞 {row.phone}</div>}
                                {row.residence && <div>🏠 {row.residence}</div>}
                              </div>
                            )}
                            {(row.workplace || row.center_info || row.station_number) && (
                              <div className="grid grid-cols-1 gap-1 text-xs text-muted-foreground">
                                {row.workplace && <div>🏢 {row.workplace}</div>}
                                {row.center_info && <div>🏛️ {row.center_info}</div>}
                                {row.station_number && <div>📍 محطة: {row.station_number}</div>}
                              </div>
                            )}
                            <div className="flex justify-between items-center pt-2 border-t">
                              <span className="text-xs text-muted-foreground">الأصوات</span>
                              <span className="font-medium">{row.votes_count}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {hasNextPage && (
                      <div className="pt-4">
                        <Button onClick={()=>fetchNextPage()} disabled={isFetchingNextPage} variant="outline" className="w-full">
                          {isFetchingNextPage ? 'جاري التحميل...' : 'تحميل المزيد'}
                        </Button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* نافذة المعاينة للاستيراد */}
  <Dialog open={importPreviewOpen} onOpenChange={setImportPreviewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>معاينة الاستيراد</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>تحديث البيانات الموجودة؟</Label>
              <Select value={importUpdateMode ? 'true' : 'false'} onValueChange={(v) => setImportUpdateMode(v === 'true')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">نعم</SelectItem>
                  <SelectItem value="false">لا</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {importDuplicates.length > 0 && (
              <div>
                <Label>تكرارات محتملة</Label>
                <p className="text-sm text-muted-foreground mb-2">
                  تم العثور على سجلات قد تكون مكررة بناءً على الاسم الكامل والقائد. راجعها أدناه.
                </p>
                <div className="bg-muted rounded-md p-4 text-sm">
                  {importDuplicates.map((row, idx) => (
                    <div key={idx} className="flex gap-2 py-1">
                      <div className="flex-1">
                        {row.full_name} - {row.leader_name}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <Label>الصفوف المستوردة</Label>
              <div className="bg-muted rounded-md p-4 text-sm">
                {importValidRows.map((row, idx) => (
                  <div key={idx} className="flex gap-2 py-1">
                    <div className="flex-1">
                      {row.full_name} - {row.leader_name}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {importErrors.length > 0 && (
              <div>
                <Label>أخطاء في الصفوف</Label>
                <div className="bg-destructive/10 rounded-md p-4 text-sm">
                  {importErrors.map((error, idx) => (
                    <div key={idx} className="flex gap-2 py-1 text-destructive">
                      <div className="flex-1">
                        الصف {error.row}: {error.reason}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setImportPreviewOpen(false)}>
                إلغاء
              </Button>
              <Button onClick={async () => {
                await finalizeImport();
              }}>
                تأكيد الاستيراد
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* تنبيه دليل الاستيراد */}
      <ImportGuideToast
        isVisible={showImportGuide}
        onClose={hideImportToast}
        onProceed={() => {
          hideImportToast();
          document.getElementById('individuals-file-input')?.click();
        }}
        title="دليل استيراد بيانات الأفراد"
        requiredColumns={[
          "الاسم الكامل (full_name) - مطلوب",
          "اسم القائد (leader_name) - مطلوب",
          "عدد الأصوات (votes_count) - اختياري",
          "مكان الإقامة (residence) - اختياري",
          "الهاتف (phone) - اختياري",
          "مكان العمل (workplace) - اختياري",
          "معلومات المركز (center_info) - اختياري",
          "رقم المحطة (station_number) - اختياري"
        ]}
        formatInfo="يجب أن يكون الملف بصيغة Excel (.xlsx) أو CSV مع الأعمدة المطلوبة"
      />
    </div>
  );
}
