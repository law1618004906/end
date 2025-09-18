'use client';

export const dynamic = 'force-dynamic';
import React, { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import nextDynamic from 'next/dynamic';
const LeaderPieChart = nextDynamic(() => import('@/components/LeaderPieChart'), { ssr: false });
const LeaderAreaChart = nextDynamic(() => import('@/components/LeaderAreaChart'), { ssr: false });
import TopAreaCards from '@/components/TopAreaCards';
import { useAuth } from '@/hooks/use-auth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, ShieldAlert, Users, BarChart3, Zap, Clock } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

function PageWithHeader({ children }: { children: React.ReactNode }) {
  // no-op wrapper: header is now in normal flow and doesn't require body padding
  return <>{children}</>;
}

// نوع إحصائيات اللوحة
type DashboardStats = {
  totalLeaders: number;
  totalPersons: number;
  totalVotes: number;
  leadersDistribution?: { leaderId: number | null; leaderName: string; count: number }[];
  topAreas?: { name: string; count: number }[];
};

// Hook لجلب بيانات اللوحة عبر React Query مع تحسين الأمان والإلغاء
function useDashboardStats(enabled: boolean) {
  return useQuery<DashboardStats & { topAreas?: { name: string; count: number }[] } , Error>({
    queryKey: ['dashboard','stats'],
    enabled,
    staleTime: 1000 * 60, // دقيقة
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const controller = new AbortController();
      const t = setTimeout(()=>controller.abort(), 15000); // مهلة 15 ثانية
      try {
        const res = await fetch('/api/dashboard/stats', { cache: 'no-store', credentials: 'include', signal: controller.signal });
        if (!res.ok) {
          if (res.status === 401) {
            // يُفترض إعادة توجيه أعلى في التطبيق (AuthCheck)
            throw new Error('غير مصرح');
          }
            throw new Error('HTTP ' + res.status);
        }
        return await res.json();
      } finally { clearTimeout(t); }
    }
  });
}

export default function HomePage() {
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const { data, error, isLoading, refetch, isRefetching } = useDashboardStats(!!user && !authLoading);
  const [chartData, setChartData] = useState<{ name: string; value: number; __percent?: number }[]>([]);
  const [areaData, setAreaData] = useState<{ name: string; value: number }[]>([]);
  const [areaDataPrev, setAreaDataPrev] = useState<{ name: string; value: number }[]>([]);
  const [areaDataWide, setAreaDataWide] = useState<{ name: string; value: number }[]>([]);

  function normalizedSorted(arr: { name: string; value: number }[]) {
    if (!Array.isArray(arr)) return [];
    return arr.slice().sort((a,b)=> (b.value||0)-(a.value||0));
  }

  function topN(arr: { name: string; value: number }[], n:number=3) {
    return normalizedSorted(arr).slice(0,n);
  }
  const [autoRefresh, setAutoRefresh] = useState(false);
  const autoRefTimer = useRef<NodeJS.Timeout | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [useLive, setUseLive] = useState(false);
  const router = useRouter();
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const eventSourceRef = useRef<EventSource | null>(null);
  // مدة الخمول (دقائق) قابلة للتعديل من الواجهة
  const [idleLimitMinutes, setIdleLimitMinutes] = useState<number>(5);
  const CHECK_IDLE_INTERVAL_MS = 60 * 1000; // تحقق كل دقيقة
  const sliceClickTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pendingSliceRef = useRef<string | null>(null);
  const LAST_CLICK_WINDOW_MS = 260; // نافذة التمييز بين single/double click
  // حالة نافذة تفاصيل القائد عند double-click
  const [leaderModalOpen, setLeaderModalOpen] = useState(false);
  const [leaderModalLoading, setLeaderModalLoading] = useState(false);
  const [leaderModalError, setLeaderModalError] = useState<string | null>(null);
  const [leaderModalData, setLeaderModalData] = useState<{ leaderName: string; leaderId: number | null; count: number; recent?: { id:number; full_name:string; votes_count:number; station_number?:string }[] } | null>(null);

  // تجهيز بيانات الرسم عند تغيّر data
  useEffect(() => {
    if (!data) return;
    const dist = Array.isArray(data.leadersDistribution) ? data.leadersDistribution : [];
  let rows = dist.map(d => ({ name: d.leaderName || 'غير معلوم', value: Number(d.count || 0) }));
  if (!rows.length) rows = [{ name: 'غير معلوم', value: 0 }];
  // ترتيب تنازلي حسب القيمة ثم الاقتصار على أعلى 10 فقط
  rows = rows.sort((a,b)=> (b.value||0) - (a.value||0)).slice(0, 10);
  const total = rows.reduce((s, r) => s + (r.value || 0), 0);
  const withPercent = rows.map(r => ({ ...r, __percent: total > 0 ? (r.value / total) * 100 : 0 }));
  setChartData(withPercent);
    const areas = Array.isArray(data.topAreas) ? data.topAreas : [];

    function normalizeAreaName(name?: string | null, mode: 'new' | 'previous' | 'wide' = 'new') {
      if (!name) return 'غير معلوم';
      let s = String(name).trim();
      // basic cleanup used across modes
      s = s.replace(/[\u0660-\u0669]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)) ); // arabic-indic digits to ascii
      s = s.replace(/\s+/g, ' ').trim();

      // previous (legacy) normalization: minimal changes, keep most tokens
      if (mode === 'previous') {
        // normalize simple ق variants: 'ق 4' -> 'ق4'
        s = s.replace(/\b[و\s]*ق\s*[:\-]?\s*(\d+)\b/gi, (m, n) => `ق${n}`);
        return s || 'غير معلوم';
      }

      // new (current) normalization: moderate mapping used by dashboard
      if (mode === 'new') {
        // unify different spellings/spacing for مدينة الصدر
        s = s.replace(/م\/?\s*صدر/gi, 'مدينة الصدر');
        s = s.replace(/مدين[ة|ه]\s*الصدر/gi, 'مدينة الصدر');
        s = s.replace(/مدينة\s+\s*الصدر/gi, 'مدينة الصدر');
        // normalize variants like ق4, ق 4, وق4, ق٤ etc. to 'ق4'
        s = s.replace(/\b[و\s]*ق\s*[:\-]?\s*(\d+)\b/gi, (m, n) => `ق${n}`);
        // any token containing 'قطاع' -> map to مدينة الصدر (moderate rule)
        if (/\bقطاع\b/gi.test(s)) {
          return 'مدينة الصدر';
        }
        return s || 'غير معلوم';
      }

      // wide normalization: broader collapsing to larger area buckets
      // map common tokens to broad names (e.g., حي/منطقة/قطعة -> root area)
      // aggressive merging: anything that contains 'قطاع' or 'حي' or 'منطقة' maps to 'مدينة الصدر' as wide example
      if (mode === 'wide') {
        // collapse many variants to broader buckets
        s = s.replace(/م\/?\s*صدر/gi, 'مدينة الصدر');
        s = s.replace(/مدين[ة|ه]\s*الصدر/gi, 'مدينة الصدر');
        if (/\b(قطاع|حي|منطقة|منطقه|قسم|مربع)\b/gi.test(s)) {
          return 'مدينة الصدر';
        }
        // normalize 'ق' sectors to their base
        s = s.replace(/\b[و\s]*ق\s*[:\-]?\s*(\d+)\b/gi, (m, n) => `ق${n}`);
        // as wide, collapse trailing specifics (street/stn numbers) by removing anything after a comma or dash
        s = s.split(/[,-]/)[0].trim();
        return s || 'غير معلوم';
      }
      return s || 'غير معلوم';
    }

    // aggregate counts by normalized name for three modes: new (default), previous (legacy), wide (aggressive)
    const mapNew = new Map<string, number>();
    const mapPrev = new Map<string, number>();
    const mapWide = new Map<string, number>();
    for (const a of areas) {
      const nNew = normalizeAreaName(a.name, 'new');
      const nPrev = normalizeAreaName(a.name, 'previous');
      const nWide = normalizeAreaName(a.name, 'wide');
      mapNew.set(nNew, (mapNew.get(nNew) ?? 0) + Number(a.count || 0));
      mapPrev.set(nPrev, (mapPrev.get(nPrev) ?? 0) + Number(a.count || 0));
      mapWide.set(nWide, (mapWide.get(nWide) ?? 0) + Number(a.count || 0));
    }
    const normalizedAreasNew = Array.from(mapNew.entries()).map(([name, value]) => ({ name, value }));
    const normalizedAreasPrev = Array.from(mapPrev.entries()).map(([name, value]) => ({ name, value }));
    const normalizedAreasWide = Array.from(mapWide.entries()).map(([name, value]) => ({ name, value }));
    // default chart uses the new (current) normalization which is NOT the wide/aggressive one
    setAreaData(normalizedAreasNew);
    setAreaDataPrev(normalizedAreasPrev);
    setAreaDataWide(normalizedAreasWide);
    setLastUpdated(new Date());
  }, [data]);

  // الاشتراك عبر SSE عند تفعيل البث المباشر
  useEffect(() => {
    if (!useLive || !user) return;
    const es = new EventSource('/api/dashboard/stream');
    eventSourceRef.current = es;
    es.addEventListener('stats', (ev: MessageEvent) => {
      try {
        const payload = JSON.parse(ev.data);
        queryClient.setQueryData(['dashboard','stats'], payload);
      } catch {}
    });
    es.addEventListener('error', (ev) => { console.warn('SSE error', ev); });
    return () => { es.close(); eventSourceRef.current = null; };
  }, [useLive, user, queryClient]);

  // تعقب النشاط للمستخدم لإيقاف SSE بعد خمول
  useEffect(() => {
    if (!useLive) return;
    const activity = () => { lastActivityRef.current = Date.now(); };
    ['mousemove','keydown','click','scroll','visibilitychange'].forEach(evt => window.addEventListener(evt, activity, { passive: true }));
    const check = () => {
      if (!useLive) return;
      const idleFor = Date.now() - lastActivityRef.current;
  if (idleFor >= idleLimitMinutes * 60 * 1000) {
        // إغلاق SSE
        eventSourceRef.current?.close();
        eventSourceRef.current = null;
        setUseLive(false);
        toast({ title: 'تم إيقاف البث المباشر', description: 'تم الإيقاف بعد فترة خمول لتقليل استهلاك الموارد.' });
      }
    };
    idleTimerRef.current = setInterval(check, CHECK_IDLE_INTERVAL_MS);
    return () => {
      ['mousemove','keydown','click','scroll','visibilitychange'].forEach(evt => window.removeEventListener(evt, activity));
      if (idleTimerRef.current) { clearInterval(idleTimerRef.current); idleTimerRef.current = null; }
    };
  }, [useLive, idleLimitMinutes]);

  // مُعالج نقر شرائح مع debounce / double-click guard
  const openLeaderModal = useCallback(async (name: string) => {
    const distItem = (data?.leadersDistribution || []).find(d => d.leaderName === name);
    setLeaderModalOpen(true);
    setLeaderModalLoading(true);
    setLeaderModalError(null);
    setLeaderModalData({ leaderName: name, leaderId: distItem?.leaderId ?? null, count: distItem?.count || 0 });
    try {
      if (name && name !== 'غير معلوم') {
        const params = new URLSearchParams({ leader_name: name, pageSize: '10', sortBy: 'id', sortDir: 'desc' });
        const res = await fetch(`/api/individuals?${params.toString()}`, { credentials:'include' });
        if (res.ok) {
          const json = await res.json();
            const list = Array.isArray(json.data) ? json.data.slice(0,10) : (Array.isArray(json) ? json.slice(0,10) : []);
            setLeaderModalData(prev => prev ? { ...prev, recent: list.map((r:any)=>({ id:r.id, full_name:r.full_name, votes_count:r.votes_count, station_number:r.station_number })) } : prev);
        } else {
          setLeaderModalError('تعذر جلب قائمة الأفراد');
        }
      }
    } catch(e:any){
      setLeaderModalError(e?.message || 'خطأ غير متوقع');
    } finally { setLeaderModalLoading(false); }
  }, [data]);

  const handleSliceClick = useCallback((name: string) => {
    if (sliceClickTimerRef.current) {
      // Double Click
      clearTimeout(sliceClickTimerRef.current);
      sliceClickTimerRef.current = null;
      pendingSliceRef.current = null;
      openLeaderModal(name);
      return;
    }
    pendingSliceRef.current = name;
    sliceClickTimerRef.current = setTimeout(() => {
      if (pendingSliceRef.current) {
        const params = new URLSearchParams({ leader_name: pendingSliceRef.current });
        router.push(`/individuals?${params.toString()}`);
      }
      sliceClickTimerRef.current = null;
      pendingSliceRef.current = null;
    }, LAST_CLICK_WINDOW_MS);
  }, [router, openLeaderModal]);

  // تفعيل/تعطيل التحديث التلقائي كل 60 ثانية
  useEffect(() => {
    if (autoRefresh) {
      autoRefTimer.current = setInterval(() => { refetch(); }, 60000);
    } else if (autoRefTimer.current) {
      clearInterval(autoRefTimer.current); autoRefTimer.current = null;
    }
    return () => { if (autoRefTimer.current) clearInterval(autoRefTimer.current); };
  }, [autoRefresh, refetch]);

  const manualRefresh = useCallback(() => { refetch(); }, [refetch]);

  // إعادة توجيه للدخول إذا لم يكن المستخدم مسجل
  useEffect(() => {
    // إضافة تأخير قصير لتجنب redirect loops أثناء تحميل auth
    const timer = setTimeout(() => {
      if (!authLoading && !user) {
        console.log('Redirecting to login - user not authenticated');
        window.location.href = '/login';
        return;
      }
    }, 100); // تأخير 100ms لتجنب race conditions

    return () => clearTimeout(timer);
  }, [authLoading, user]);

  // لم نعد نستخدم fetch اليدوي (تم استبداله بـ React Query)

  // إظهار حالة التحميل إذا كان التحقق من المصادقة قيد التحميل
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">جاري التحقق من الهوية...</p>
        </div>
      </div>
    );
  }

  // إعادة توجيه للدخول إذا لم يكن مسجل
  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4">
          <p className="text-muted-foreground">جاري التوجيه لصفحة تسجيل الدخول...</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent mx-auto"></div>
          <p className="text-muted-foreground">جاري التحميل...</p>
        </div>
      </div>
    );
  }
  if (error) {
  const errMsg = (error as any)?.message || 'خطأ غير معروف';
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4">
      <div className="text-destructive">حدث خطأ: {errMsg}</div>
          <Button onClick={() => refetch()}>إعادة المحاولة</Button>
        </div>
      </div>
    );
  }

  return (
    <PageWithHeader>
      {/* العنوان الرئيسي */}
      <div className="official-header mb-4 w-full">
        <div className="container mx-auto flex items-center justify-center">
          <img src="/logo-official.png" alt="شعار المكتب" className="official-logo" onError={(e)=>{(e.target as HTMLImageElement).src='/logo.svg';}} />
          <div>
            <h1 className="official-title text-2xl md:text-4xl text-foreground">مكتب النائب علي الحميداوي</h1>
          </div>
        </div>
      </div>

      {/* الإحصائيات */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6" aria-label="إحصاءات عامة">
        {[
          { label:'إجمالي القادة', value: data?.totalLeaders || 0, icon: Users },
          { label:'إجمالي الأفراد', value: data?.totalPersons || 0, icon: ShieldAlert },
          { label:'إجمالي الأصوات', value: data?.totalPersons || 0, icon: BarChart3, info: 'تمت مضاهاة إجمالي الأصوات بعدد الأفراد لعرض سريع' },
          { label:'أصوات مسجّلة', value: data?.totalVotes || 0, icon: BarChart3 },
          { label:'آخر تحديث', value: lastUpdated ? new Intl.DateTimeFormat('ar-EG',{ timeStyle:'short', dateStyle:'short' }).format(lastUpdated) : '—', icon: Clock },
        ].map(card => (
          <div key={card.label} className="relative overflow-hidden group bg-card/60 border border-border rounded-lg p-3 md:p-4 transition-all duration-200 backdrop-blur-sm focus-within:ring-2 focus-within:ring-primary" tabIndex={0}>
            <div className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-md bg-primary/15 text-primary mb-2">
              {React.createElement(card.icon, { className: 'w-4 h-4 md:w-5 md:h-5' })}
            </div>
            <div className="text-lg md:text-xl lg:text-2xl font-bold text-primary mb-1 tabular-nums">{card.value}</div>
            <div className="flex items-center gap-2">
              <div className="text-xs md:text-sm text-muted-foreground">{card.label}</div>
              {card.info && (
                <div className="text-muted-foreground text-[10px] md:text-xs" title={card.info} aria-hidden>
                  ⓘ
                </div>
              )}
            </div>
            <div className="absolute inset-0 opacity-0 group-hover:opacity-10 bg-gradient-to-br from-primary to-transparent transition-opacity" />
          </div>
        ))}
      </div>

      {/* شريط أدوات التحديث */}
      <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-2 sm:gap-3 border border-border rounded-lg p-3 bg-card/40" aria-label="تحكم البيانات">
        <Button size="sm" variant="outline" onClick={manualRefresh} disabled={isRefetching || useLive} className="flex items-center gap-2 w-full sm:w-auto">
          <RefreshCw className={`w-4 h-4 ${isRefetching ? 'animate-spin' : ''}`} />
          تحديث الآن
        </Button>
        <label className="flex items-center gap-2 text-xs sm:text-sm cursor-pointer select-none">
          <input type="checkbox" className="accent-primary" checked={autoRefresh} onChange={e=>setAutoRefresh(e.target.checked)} disabled={useLive} />
          تحديث تلقائي كل 60 ثانية
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
          <input type="checkbox" className="accent-primary" checked={useLive} onChange={e=>{setUseLive(e.target.checked); if(e.target.checked){setAutoRefresh(false);} }} />
          بث مباشر (SSE)
        </label>
        {error && (
          <span className="text-destructive text-sm flex items-center gap-1">
            <Zap className="w-4 h-4" /> فشل آخر تحديث
          </span>
        )}
        {isRefetching && <span className="text-muted-foreground text-xs">جارٍ التحديث...</span>}
        <div className="flex items-center gap-2 ml-auto text-xs">
          <label className="flex items-center gap-1">
            مهلة الخمول (دقيقة):
            <input
              type="number"
              min={1}
              max={60}
              value={idleLimitMinutes}
              onChange={e=>setIdleLimitMinutes(Math.max(1, Math.min(60, Number(e.target.value)||5)))}
              className="w-16 h-7 bg-background border rounded px-2 text-right"
            />
          </label>
        </div>
      </div>

      {/* الإجراءات السريعة */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        <Link href="/individuals">
          <div className="bg-card/40 hover:bg-card/70 border border-border rounded-lg p-4 cursor-pointer group transition-all duration-200 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 md:w-10 md:h-10 bg-primary/20 border border-border rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 md:w-5 md:h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                </svg>
              </div>
              <h2 className="text-base md:text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                إدارة الأفراد
              </h2>
            </div>
            <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
              عرض وإدارة بيانات الأفراد، التحرير والبحث المتقدم
            </p>
          </div>
        </Link>

        <Link href="/leaders">
          <div className="bg-card/40 hover:bg-card/70 border border-border rounded-lg p-4 cursor-pointer group transition-all duration-200 backdrop-blur-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 md:w-10 md:h-10 bg-primary/20 border border-border rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 md:w-5 md:h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h2 className="text-base md:text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                إدارة القادة
              </h2>
            </div>
            <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
              عرض وإدارة بيانات القادة والإشراف على الفرق
            </p>
          </div>
        </Link>
      </div>

      {/* الرسوم البيانية */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        {/* مخطط دائري */}
        <div className="bg-card/30 border border-border rounded-lg p-4 md:p-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-4 md:mb-6">
            <div className="w-6 h-6 md:w-8 md:h-8 bg-primary/20 border border-border rounded-lg flex items-center justify-center">
              <svg className="w-3 h-3 md:w-4 md:h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <h2 className="text-base md:text-xl font-semibold text-foreground">التوزيع الدائري للأفراد حسب القادة (أعلى 10)</h2>
          </div>
          <div className="text-center text-muted-foreground text-xs md:text-sm mb-4">اضغط على أي جزء من الرسم لعرض التفاصيل</div>
      {isLoading && !chartData.length ? (
            <div className="h-64 grid place-items-center">
              <div className="space-y-4 w-full">
                <div className="h-6 bg-muted/30 rounded w-1/3 animate-pulse mx-auto" />
                <div className="h-6 bg-muted/20 rounded w-2/3 animate-pulse mx-auto" />
                <div className="flex justify-center gap-2 flex-wrap">
                  {Array.from({length:6}).map((_,i)=>(<div key={i} className="h-4 w-16 bg-muted/25 rounded animate-pulse" />))}
                </div>
              </div>
            </div>
      ) : error ? (
            <div className="h-64 flex items-center justify-center">
              <div className="text-center">
                <div className="text-destructive mb-2">⚠️ خطأ في تحميل الرسم البياني</div>
        <div className="text-sm text-muted-foreground">{(error as any)?.message || 'خطأ'}</div>
              </div>
            </div>
          ) : (
            <div className="bg-background/50 border border-border rounded-lg p-4">
              <LeaderPieChart data={chartData} onSliceClick={handleSliceClick} />
            </div>
          )}
        </div>

        {/* مخطط مناطقي - Top 3 مناطق (حسب السكن) */}
        <div className="bg-card/30 border border-border rounded-lg p-4 md:p-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-4 md:mb-6">
            <div className="w-6 h-6 md:w-8 md:h-8 bg-primary/20 border border-border rounded-lg flex items-center justify-center">
              <svg className="w-3 h-3 md:w-4 md:h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3v18h18M6 15l4-4 3 3 5-6" />
              </svg>
            </div>
            <h2 className="text-base md:text-xl font-semibold text-foreground">أعلى 3 مناطق حسب السكن</h2>
          </div>
      {isLoading && !areaData.length ? (
            <div className="h-64 grid place-items-center">
              <div className="space-y-4 w-full">
                <div className="h-6 bg-muted/30 rounded w-1/4 animate-pulse mx-auto" />
                <div className="h-6 bg-muted/20 rounded w-1/3 animate-pulse mx-auto" />
                <div className="flex justify-center gap-2 flex-wrap">
                  {Array.from({length:4}).map((_,i)=>(<div key={i} className="h-4 w-20 bg-muted/25 rounded animate-pulse" />))}
                </div>
              </div>
            </div>
      ) : error ? (
            <div className="h-64 flex items-center justify-center">
              <div className="text-center">
                <div className="text-destructive mb-2">⚠️ خطأ في تحميل الرسم البياني</div>
        <div className="text-sm text-muted-foreground">{(error as any)?.message || 'خطأ'}</div>
              </div>
            </div>
          ) : (
            <div className="bg-background/50 border border-border rounded-lg p-4">
              <LeaderAreaChart data={areaData} />
              <div className="text-xs text-muted-foreground mt-2">يعرض أعلى 3 مناطق (حسب السكن) بعدد الأفراد.</div>
              <div className="mt-3 flex items-center gap-3 justify-center">
                <div className="text-sm">وضع التطبيع:</div>
                <div className="flex items-center gap-2">
                  <button onClick={()=>setAreaData(normalizedSorted(areaDataPrev))} className="px-2 py-1 rounded bg-muted/40">القديم</button>
                  <button onClick={()=>setAreaData(normalizedSorted(areaData))} className="px-2 py-1 rounded bg-muted/40">الحالي</button>
                  <button onClick={()=>setAreaData(normalizedSorted(areaDataWide))} className="px-2 py-1 rounded bg-muted/40">واسع</button>
                </div>
              </div>
              <div className="mt-3 flex gap-3 items-start justify-center">
                <div className="text-xs text-muted-foreground">أعلى 3 (الحالي):</div>
                <div className="flex gap-2">
                  {topN(areaData,3).map(a=> (<div key={a.name} className="text-sm bg-muted/30 px-2 py-1 rounded">{a.name} · {a.value}</div>))}
                </div>
              </div>
              {/* بطاقات القادة — أعلى 3 مناطق */}
              <div className="mt-3">
                {/* استيراد مكوّن بطاقات المناطق */}
                <TopAreaCards data={areaData} onOpen={(name:string)=>{
                  // when clicking an area card, open a modal that shows individuals in that area
                  // reuse existing openLeaderModal which fetches by leader name; for area we fetch by residence
                  (async ()=>{
                    setLeaderModalOpen(true);
                    setLeaderModalLoading(true);
                    setLeaderModalError(null);
                    setLeaderModalData({ leaderName: name, leaderId: null, count: 0 });
                    try {
                      const params = new URLSearchParams({ residence: name, pageSize: '12', sortBy: 'id', sortDir: 'desc' });
                      const res = await fetch(`/api/individuals?${params.toString()}`, { credentials:'include' });
                      if (res.ok) {
                        const json = await res.json();
                        const list = Array.isArray(json.data) ? json.data.slice(0,12) : (Array.isArray(json) ? json.slice(0,12) : []);
                        setLeaderModalData(prev => prev ? { ...prev, recent: list.map((r:any)=>({ id:r.id, full_name:r.full_name, votes_count:r.votes_count, station_number:r.station_number })) } : prev);
                        setLeaderModalData(prev => prev ? { ...prev, count: (json.total ?? list.length) } : prev);
                      } else {
                        setLeaderModalError('تعذر جلب قائمة الأفراد');
                      }
                    } catch(e:any){ setLeaderModalError(e?.message || 'خطأ غير متوقع'); }
                    finally { setLeaderModalLoading(false); }
                  })();
                }} />
              </div>
            </div>
          )}
        </div>
      </div>
      {/* نافذة تفاصيل القائد */}
      <Dialog open={leaderModalOpen} onOpenChange={setLeaderModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>تفاصيل القائد</DialogTitle>
            <DialogDescription>
              {leaderModalData?.leaderName || '—'}
              {leaderModalData && <span className="block text-xs mt-1 text-muted-foreground">عدد الأفراد: {leaderModalData.count}</span>}
            </DialogDescription>
          </DialogHeader>
          {leaderModalLoading ? (
            <div className="space-y-2">
              {Array.from({length:5}).map((_,i)=>(<div key={i} className="h-4 bg-muted/30 rounded animate-pulse" />))}
            </div>
          ) : leaderModalError ? (
            <div className="text-destructive text-sm">{leaderModalError}</div>
          ) : leaderModalData?.recent?.length ? (
            <div className="space-y-3 max-h-72 overflow-auto pr-1">
              {leaderModalData.recent.map(r => (
                <div key={r.id} className="flex items-center justify-between border-b pb-1 last:border-b-0">
                  <div className="text-sm font-medium">{r.full_name}</div>
                  <div className="text-xs text-muted-foreground flex gap-3">
                    <span>أصوات: {r.votes_count}</span>
                    {r.station_number && <span>محطة: {r.station_number}</span>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">لا توجد بيانات حديثة.</div>
          )}
          {leaderModalData?.leaderName && (
            <div className="pt-3 text-left">
              <Button size="sm" variant="outline" onClick={()=>{
                const params = new URLSearchParams({ leader_name: leaderModalData.leaderName });
                setLeaderModalOpen(false);
                router.push(`/individuals?${params.toString()}`);
              }}>عرض كافة الأفراد</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PageWithHeader>
  );
}
