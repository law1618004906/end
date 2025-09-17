import React from 'react';
type Area = { name: string; value: number };

export default function TopAreaCards({ data, onOpen }:{ data: Area[]; onOpen?: (name:string)=>void }) {
  const top = (data || []).slice(0, 3);
  const total = data.reduce((s, d) => s + (d.value || 0), 0) || 0;

  return (
    <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
      {top.map((a, i) => {
        const percent = total > 0 ? Math.round((a.value / total) * 100) : 0;
        return (
          <button
            key={a.name || i}
            onClick={() => onOpen ? onOpen(a.name) : undefined}
            className="group w-full text-left block bg-card/40 border border-border rounded-lg p-3 hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label={`عرض الأفراد في ${a.name}`}
            type="button"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="text-sm text-muted-foreground">المنطقة</div>
                <div className="text-sm md:text-base font-semibold text-foreground mt-1">{a.name || 'غير معلوم'}</div>
              </div>
              <div className="text-right">
                <div className="text-sm text-muted-foreground">النسبة</div>
                <div className="text-sm md:text-base font-semibold text-foreground mt-1">{percent}%</div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <div className="text-xs text-muted-foreground">عدد الأفراد</div>
              <div className="text-sm font-medium text-foreground">{a.value}</div>
            </div>
            <div className="mt-3 h-2 bg-muted/20 rounded overflow-hidden">
              <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
            </div>
          </button>
        );
      })}
      {top.length === 0 && (
        <div className="col-span-3 text-center text-sm text-muted-foreground">لا توجد بيانات مناطق</div>
      )}
    </div>
  );
}
