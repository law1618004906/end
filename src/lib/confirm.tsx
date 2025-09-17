"use client"

import React from 'react'
import * as ReactDOM from 'react-dom/client'

// نفس الواجهة السابقة حتى لا نعدل الاستدعاءات: تعرض الآن نافذة وسط الشاشة
export async function confirmToast(
  message: string,
  opts?: { title?: string; confirmLabel?: string | null; cancelLabel?: string | null; timeoutMs?: number }
): Promise<boolean> {
  const { title = 'تأكيد', confirmLabel = 'نعم', cancelLabel = 'إلغاء', timeoutMs = 0 } = opts || {}

  return new Promise((resolve) => {
  const container = document.createElement('div')
    container.className = 'fixed inset-0 z-[2000]' // فوق التوست
    document.body.appendChild(container)

  // قفل تمرير الصفحة باستخدام فئة بدلاً من تعيين style مباشر
  const originalOverflow = document.body.style.overflow
  document.body.classList.add('modal-open')

    let settled = false
  const cleanup = (val: boolean) => {
      if (settled) return
      settled = true
      try {
    // قد يحدث ضغط سريع قبل اكتمال mount
    try { root?.unmount?.() } catch {}
    if (container.parentNode) container.parentNode.removeChild(container)
      } catch {}
      resolve(val)
  document.removeEventListener('keydown', onKey)
  if (focusTrapInterval) clearInterval(focusTrapInterval)
  // إعادة حالة التمرير الأصلية
  document.body.classList.remove('modal-open')
  document.body.style.overflow = originalOverflow
      if (timer) clearTimeout(timer)
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cleanup(false)
      if (e.key === 'Enter') cleanup(true)
    }
    document.addEventListener('keydown', onKey)

    const timer = timeoutMs > 0 ? setTimeout(() => cleanup(false), timeoutMs) : null

    // تفويض أحداث احتياطي (في حال فشل onClick داخل React لأسباب غريبة مثل hydration mismatch)
    const delegate = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el) return;
      if (el.dataset?.confirm === '1') { e.preventDefault(); cleanup(true); }
      if (el.dataset?.cancel === '1') { e.preventDefault(); cleanup(false); }
    };
    container.addEventListener('click', delegate);

    // تركيز أول زر قابل للتفاعل ثم trap بسيط
    let focusTrapInterval: any = null
    setTimeout(() => {
      const firstBtn = container.querySelector('button, [data-confirm], [data-cancel]') as HTMLElement | null
      firstBtn?.focus()
      focusTrapInterval = setInterval(() => {
        if (!container.isConnected) return
        const active = document.activeElement
        if (active && container.contains(active)) return
        firstBtn?.focus()
      }, 150)
    }, 0)

    function Dialog() {
      return (
        <div className="fixed inset-0 flex items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-desc">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => cleanup(false)} />
          <div className="relative w-[90%] max-w-sm rounded-md border bg-card text-card-foreground shadow-lg animate-in fade-in-0 zoom-in-95 p-5 focus:outline-none">
            <h2 id="confirm-title" className="font-semibold text-lg mb-2 text-center">{title}</h2>
            <p id="confirm-desc" className="text-sm text-muted-foreground mb-4 text-center leading-relaxed whitespace-pre-wrap">{message}</p>
            <div className="flex gap-2 justify-center">
        {cancelLabel && (
                <button
                  type="button"
          data-cancel="1"
          onClick={(e) => { e.preventDefault(); cleanup(false); }}
                  className="px-4 py-1.5 text-sm rounded border bg-background hover:bg-muted transition-colors"
                  autoFocus={!!cancelLabel && !confirmLabel}
                >{cancelLabel}</button>
              )}
              {confirmLabel && (
                <button
                  type="button"
          data-confirm="1"
          onClick={(e) => { e.preventDefault(); cleanup(true); }}
                  className="px-4 py-1.5 text-sm rounded bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                  autoFocus={!!confirmLabel && !cancelLabel}
                >{confirmLabel}</button>
              )}
            </div>
          </div>
        </div>
      )
    }

  const root = ReactDOM.createRoot(container)
  // حقن مرجع في container لتشخيص محتمل
  ;(container as any)._confirmRoot = root
  root.render(<Dialog />)
  })
}

export default confirmToast
