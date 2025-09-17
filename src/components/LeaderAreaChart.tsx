import React, { useEffect, useRef, useState } from 'react';

interface LeaderAreaChartProps {
  data: { name: string; value: number; __percent?: number }[];
}

const COLORS = ['#1E40AF', '#047857', '#B45309'];
const GRADIENTS: [string,string][] = [
  ['#1E3A8A', '#1E40AF'],
  ['#065F46', '#047857'],
  ['#92400E', '#B45309'],
];

export default function LeaderAreaChart({ data }: LeaderAreaChartProps) {
  const roleLabel = (name: string) => {
    const map: Record<string,string> = {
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
  const rows = (data && data.length) ? data.slice().sort((a,b)=> (b.value||0)-(a.value||0)).slice(0,3) : [];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number>(0);
  const [variant, setVariant] = useState<'sm'|'md'|'lg'>('lg');
  const [hover, setHover] = useState<{ idx: number; x: number; y: number } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        setWidth(w);
        if (w < 480) setVariant('sm');
        else if (w < 900) setVariant('md');
        else setVariant('lg');
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    // trigger mount animation after first paint
    const t = setTimeout(() => setMounted(true), 40);
    return () => clearTimeout(t);
  }, []);

  if (!rows.length) {
    const emptyH = variant === 'sm' ? 140 : variant === 'md' ? 200 : 320;
    return (
      <div className="w-full flex items-center justify-center" style={{ height: emptyH }}>
        <div className="text-sm text-muted-foreground">لا توجد بيانات كافية لعرض المخطط</div>
      </div>
    );
  }

  const total = rows.reduce((s, r) => s + (r.value || 0), 0);
  const top = rows[0];

  const topPct = total > 0 ? Math.round((top.value / total) * 100) : 0;

  const barHeight = variant === 'sm' ? Math.round(56 * 1.3) : variant === 'md' ? Math.round(92 * 1.3) : Math.round(140 * 1.3);
  const labelThreshold = variant === 'lg' ? 8 : variant === 'md' ? 10 : 14; // pct threshold to show label inside

  return (
    <div ref={containerRef} className="w-full relative bg-transparent rounded-md">
      {/* Responsive container: allow controlled height */}
      <div className="w-full overflow-visible">
        {/* Stacked horizontal bar that fills the area */}
        <div style={{ height: barHeight }} className="w-full rounded-md overflow-hidden border border-border bg-muted/10 flex relative">
          {/* Colored background bars (absolute) */}
          <div className="absolute inset-0 flex">
            {rows.map((r, i) => {
              const pct = total > 0 ? (r.value / total) * 100 : (100 / rows.length);
              const [c1,c2] = GRADIENTS[i % GRADIENTS.length];
              const styleBg: React.CSSProperties = {
                width: `${pct}%`,
                height: '100%',
                background: `linear-gradient(90deg, ${c1}, ${c2})`,
                boxShadow: 'inset -20px 0 40px rgba(0,0,0,0.05)',
                borderRight: '1px solid rgba(255,255,255,0.08)',
                transition: 'width 600ms ease, opacity 400ms ease, transform 450ms ease',
                opacity: mounted ? 1 : 0,
                transform: mounted ? 'translateX(0)' : 'translateX(-8px)'
              };
              return <div key={i} style={styleBg} />;
            })}
          </div>

          {/* Foreground labels container to center text and manage legibility */}
          <div className="relative z-10 flex w-full">
            {rows.map((r, i) => {
              const pct = total > 0 ? (r.value / total) * 100 : (100 / rows.length);
              const style: React.CSSProperties = { width: `${pct}%`, transition: 'width 600ms ease', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', height: '100%' };
              const showLabelInside = pct >= labelThreshold;
              return (
                <div
                  key={r.name}
                  style={style}
                  className={`text-white ${variant === 'lg' ? 'text-sm' : variant === 'md' ? 'text-xs' : 'text-xs'} font-semibold px-2 h-full cursor-pointer`}
                  onMouseEnter={(e) => setHover({ idx: i, x: (e.nativeEvent as MouseEvent).clientX, y: (e.nativeEvent as MouseEvent).clientY })}
                  onMouseMove={(e) => setHover(prev => prev && prev.idx === i ? { ...prev, x: (e.nativeEvent as MouseEvent).clientX, y: (e.nativeEvent as MouseEvent).clientY } : prev)}
                  onMouseLeave={() => setHover(null)}
                  onTouchStart={(e:any) => {
                    // toggle tooltip on touch: first touch shows, second hides
                    try {
                      const t = (e.touches && e.touches[0]) || (e.nativeEvent && (e.nativeEvent as any).touches && (e.nativeEvent as any).touches[0]);
                      const cx = t ? t.clientX : (e.nativeEvent as MouseEvent).clientX;
                      const cy = t ? t.clientY : (e.nativeEvent as MouseEvent).clientY;
                      if (hover && hover.idx === i) {
                        setHover(null);
                      } else {
                        setHover({ idx: i, x: cx, y: cy });
                      }
                    } catch (err) {
                      // ignore
                    }
                    // prevent synthetic mouse events following touch
                    if (e && e.preventDefault) e.preventDefault();
                  }}
                >
                  {showLabelInside ? (
                    <span className="truncate block text-center h-full flex items-center justify-center" title={`${r.name}: ${r.value}`}>
                      {roleLabel(r.name)} {Math.round(pct)}%
                    </span>
                  ) : (
                    <span aria-hidden className="sr-only">{r.name} {Math.round(pct)}%</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* بطاقة المركز - تظهر مباشرة تحت شريط الـ top-3 */}
      <div className="w-full flex justify-center mt-3">
        <div className="bg-black/30 backdrop-blur-sm rounded-md px-3 py-2 text-center flex flex-col items-center gap-1 max-w-[92%]">
          <div className="text-xs md:text-sm text-muted-foreground w-full truncate">المرتبة الأولى</div>
          <div className="flex items-baseline justify-center gap-3 w-full">
            <div className="text-xl md:text-4xl font-extrabold text-white leading-tight truncate" style={{ whiteSpace: 'nowrap' }}>{top.name}</div>
            <div className="text-base md:text-xl text-white/90">{topPct}%</div>
          </div>
          <div className="text-sm text-muted-foreground w-full truncate">{total > 0 ? `${top.value} فرد` : '0 فرد'}</div>
        </div>
      </div>
      {/* Legend below: show color chip + name + count for each of the top 3 */}
      <div className="mt-3 w-full flex flex-wrap gap-3 items-center justify-center">
        {rows.map((r, i) => {
          const pct = total > 0 ? Math.round((r.value / total) * 100) : Math.round(100 / rows.length);
          const [c1, c2] = GRADIENTS[i % GRADIENTS.length];
          // original chip was 28x28 with borderRadius 6; increase by ~30% -> 36x36 and radius ~8
          return (
            <div key={r.name} className="flex items-center gap-2 px-2 py-1 rounded-md bg-muted/50">
              <div style={{ width: 36, height: 36, background: `linear-gradient(90deg, ${c1}, ${c2})`, borderRadius: 8, boxShadow: 'inset -6px 0 16px rgba(0,0,0,0.08)', border: '1px solid rgba(255,255,255,0.06)' }} />
              <div className="text-sm">
                <div className="font-semibold text-sm truncate max-w-[180px]">{r.name}</div>
                <div className="text-xs text-muted-foreground">{r.value} فرد · {pct}%</div>
              </div>
            </div>
          );
        })}
      </div>
      {/* Tooltip */}
      {hover && rows[hover.idx] && (
        <div style={{ position: 'fixed', left: hover.x + 12, top: hover.y + 12, zIndex: 60 }} className="bg-black/80 text-white text-xs px-2 py-1 rounded-md pointer-events-none">
          <div className="font-semibold">{rows[hover.idx].name}</div>
          <div className="text-xs text-white/80">{rows[hover.idx].value} فرد · {Math.round((rows[hover.idx].value/total)*100)}%</div>
        </div>
      )}
    </div>
  );
}
