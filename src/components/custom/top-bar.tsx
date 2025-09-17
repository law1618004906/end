'use client';

import { useAuth } from '@/hooks/use-auth';
// { Button } intentionally removed — not used in this component
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useIsMobile } from '@/hooks/use-mobile';
import React from 'react';
import confirmToast from '@/lib/confirm'
import { toast } from '@/hooks/use-toast'

export default function TopBar() {
  const { user, logout } = useAuth();
  // profile menu refs/state
  const profileButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const profilePopupRef = React.useRef<HTMLDivElement | null>(null);
  const [profileOpen, setProfileOpen] = React.useState(false);
  const [profilePopupStyle, setProfilePopupStyle] = React.useState<React.CSSProperties | undefined>(undefined);

  const isMobile = useIsMobile();

  const handleLogout = async () => {
    const ok = await confirmToast('هل ترغب فعلاً بتسجيل الخروج؟', { title: 'تسجيل خروج', confirmLabel: 'تأكيد' })
    if (!ok) {
      toast({ title: 'تم الإلغاء' })
      return
    }
    await logout()
  }

  if (!user) return null;

  React.useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!(e.target instanceof Node)) return;
      // close profile popup when clicking outside profile button and popup
      const clickedInsidePopup = profilePopupRef.current && profilePopupRef.current.contains(e.target);
      const clickedOnButton = profileButtonRef.current && profileButtonRef.current.contains(e.target);
      if (!clickedInsidePopup && !clickedOnButton) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  // (Removed notifications popup positioning — notifications moved to sidebar header)

  // compute profile popup position
  React.useEffect(() => {
    let mounted = true;
    const compute = () => {
      if (!mounted) return;
      const btn = profileButtonRef.current;
      const popup = profilePopupRef.current;
      if (!btn || !popup) return;
      const btnRect = btn.getBoundingClientRect();
      const popupRect = popup.getBoundingClientRect();
      const padding = 8;
      const viewportW = window.innerWidth;
      const viewportH = window.innerHeight;

      let left = btnRect.left + btnRect.width / 2 - popupRect.width / 2;
      let top = btnRect.bottom + 6;

      if (left + popupRect.width > viewportW - padding) left = viewportW - popupRect.width - padding;
      if (left < padding) left = padding;

      if (top + popupRect.height > viewportH - padding) {
        const alt = btnRect.top - popupRect.height - 6;
        if (alt >= padding) top = alt;
        else top = Math.max(padding, viewportH - popupRect.height - padding);
      }

      setProfilePopupStyle({ position: 'fixed', left: `${Math.round(left)}px`, top: `${Math.round(top)}px`, zIndex: 9999 });
    };

    if (profileOpen) {
      const t = window.setTimeout(() => compute(), 0);
      window.addEventListener('resize', compute);
      window.addEventListener('scroll', compute, true);
      return () => {
        mounted = false;
        window.clearTimeout(t);
        window.removeEventListener('resize', compute);
        window.removeEventListener('scroll', compute, true);
      };
    } else {
      setProfilePopupStyle(undefined);
    }
  }, [profileOpen]);

  return (
    <div className="relative flex items-center justify-between p-4 bg-card/60 border-border shadow-sm border-b">
      <div className="flex items-center gap-3">
        {isMobile && (
          <div className="mr-2">
            <SidebarTrigger />
          </div>
        )}
        {/* left side intentionally left minimal; profile moved to right */}
      </div>

      <div className="flex items-center gap-2">
        {/* notifications moved to sidebar header; placeholder kept for spacing */}
      </div>
      {/* مودالات الإضافة أُزيلت */}
    </div>
  );
}
