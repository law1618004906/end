"use client";
import React from 'react';
import initChunkRecovery from '@/lib/chunkRecovery';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { QueryClient, QueryClientProvider, QueryCache, MutationCache } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider } from '@/hooks/use-auth';
import AuthCheck from '@/components/AuthCheck';
import TopBar from '@/components/custom/top-bar';
import Breadcrumbs from '@/components/custom/breadcrumbs';
import GlobalProgress from '@/components/custom/global-progress';
import FontLoader from '@/components/FontLoader';
import { toast } from '@/hooks/use-toast';
import { useDeviceDetection } from '@/hooks/use-device-detection';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  useSidebar,
} from '@/components/ui/sidebar';
import { Home, Users, UserCircle, BarChart3, MessageSquare, FileText, UserCheck, Bell } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import confirmToast from '@/lib/confirm'

function AppSidebar() {
  const { type, isMobile, isTablet } = useDeviceDetection();
  const { user, logout } = useAuth();
  const sidebar = useSidebar();
  const [profileOpen, setProfileOpen] = React.useState(false);
  const profileButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const profilePopupRef = React.useRef<HTMLDivElement | null>(null);
  const [showTooltip, setShowTooltip] = React.useState(false);
  const [profileMounted, setProfileMounted] = React.useState(false);
  const [profileActive, setProfileActive] = React.useState(false);
  const [profilePopupCoords, setProfilePopupCoords] = React.useState<{ left: number; top: number } | null>(null);
  // notifications state for header
  const [showNotifications, setShowNotifications] = React.useState(false);
  const [notifications, setNotifications] = React.useState<any[]>([]);
    // client pagination state
    const [notifLimit] = React.useState<number>(50);
    const [notifOffset, setNotifOffset] = React.useState<number>(0);
    const [hasMoreNotifs, setHasMoreNotifs] = React.useState<boolean>(false);
  const [loadingNotifs, setLoadingNotifs] = React.useState(false);
  const bellButtonRef = React.useRef<HTMLButtonElement | null>(null);
  const notifPopupRef = React.useRef<HTMLDivElement | null>(null);
  // mounted/active states for smooth enter/exit transitions
  const [notifMounted, setNotifMounted] = React.useState(false);
  const [notifActive, setNotifActive] = React.useState(false);
  // caret offset: number in px or 'auto'
  const [caretOffset, setCaretOffset] = React.useState<number | 'auto'>('auto');
  const [caretLeft, setCaretLeft] = React.useState<number | null>(null);
  const [isDarkTheme, setIsDarkTheme] = React.useState<boolean>(false);
  const [popupCoords, setPopupCoords] = React.useState<{ left: number; top: number } | null>(null);

  const fetchNotifications = React.useCallback(async (opts?: { limit?: number; offset?: number; append?: boolean }) => {
    try {
      setLoadingNotifs(true);
      const q = new URLSearchParams();
      if (opts?.limit) q.set('limit', String(opts.limit));
      if (typeof opts?.offset === 'number') q.set('offset', String(opts.offset));
      const res = await fetch(`/api/notifications?${q.toString()}`, { credentials: 'include' });
      if (!res.ok) {
        if (!opts?.append) setNotifications([]);
        setHasMoreNotifs(false);
        return;
      }
      const data = await res.json().catch(() => []);
  const arr = data || [];
  if (opts?.append) setNotifications((s) => [...s, ...arr]);
  else setNotifications(arr);
      if (typeof opts?.limit === 'number') setHasMoreNotifs(arr.length === opts.limit);
      else setHasMoreNotifs(false);
      return arr;
    } catch (err) {
      console.error('fetch notifications', err);
      setNotifications([]);
      setHasMoreNotifs(false);
      return [];
    } finally {
      setLoadingNotifs(false);
    }
  }, [notifLimit]);

  // mark unread notifications as read on the server and update local state
  const markUnreadAsRead = React.useCallback(async (items?: any[]) => {
    try {
      const list = items ?? notifications;
      const unread = (list || []).filter((i: any) => !i.isRead).map((i: any) => i.id);
      if (!unread.length) return;
      const res = await fetch('/api/notifications/mark-many', { method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: unread, isRead: true }) });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => (unread.includes(n.id) ? { ...n, isRead: true } : n)));
      }
    } catch (e) {
      console.error('markUnreadAsRead error', e);
    }
  }, [notifications]);

  // listen for external refresh requests (other components can dispatch 'notifs:refresh')
  React.useEffect(() => {
    // Initialize global chunk recovery handler to catch ChunkLoadError and recover
    try {
      initChunkRecovery();
    } catch (e) {
      console.error('initChunkRecovery failed', e);
    }

    function handler() {
      // reset paging and fetch newest
      setNotifOffset(0);
      void fetchNotifications({ limit: notifLimit, offset: 0, append: false });
    }
    window.addEventListener('notifs:refresh', handler as EventListener);
    return () => window.removeEventListener('notifs:refresh', handler as EventListener);
  }, [fetchNotifications, notifLimit]);

  // Fetch notifications on initial mount and whenever the pathname changes
  const pathname = usePathname();
  React.useEffect(() => {
    setNotifOffset(0);
    void fetchNotifications({ limit: notifLimit, offset: 0, append: false });
  }, [fetchNotifications, notifLimit, pathname]);

  // compute popup fixed coords and caret position when mounted/visible
  React.useEffect(() => {
    if (!notifMounted) return;
    const compute = () => {
      const btn = bellButtonRef.current;
      const popup = notifPopupRef.current;
      if (!btn || !popup) return;
      const btnRect = btn.getBoundingClientRect();
  // ensure popup is in DOM and has layout
  const popupRect = popup.getBoundingClientRect();
  // sometimes the popup hasn't been laid out yet; fallback to an estimated width
  const measuredWidth = (popupRect && popupRect.width) ? popupRect.width : 240;
      // mobile: position popup above floating button at bottom-right
      if (isMobile) {
        const rightOffset = 14;
        const bottomOffset = 18;
        const left = Math.max(8, window.innerWidth - measuredWidth - (rightOffset + 4));
        const top = Math.round(window.innerHeight - popupRect.height - (bottomOffset + 12));
        setPopupCoords({ left, top });
        // caret not shown on mobile floating layout
        setCaretLeft(null);
        return;
      }

      let btnCenterX = btnRect.left + btnRect.width / 2;
      try {
        const style = window.getComputedStyle(btn);
        const outline = parseFloat(style.outlineWidth || '0') || 0;
        btnCenterX += outline / 2;
      } catch (e) {
        // ignore
      }

      // position popup so its center aligns with button center, clamped within viewport
  const desiredLeft = Math.round(btnCenterX - measuredWidth / 2);
      const minLeft = 8;
  const maxLeft = Math.max(minLeft, window.innerWidth - measuredWidth - 8);
      const left = Math.min(maxLeft, Math.max(minLeft, desiredLeft));
      const top = Math.round(btnRect.bottom + 8);
      setPopupCoords({ left, top });

      // caret position relative to popup left
      let caretCenter = Math.round(btnCenterX - left);
      if (typeof caretOffset === 'number') {
        caretCenter = Math.round(popupRect.width - caretOffset);
      }
  const clamped = Math.max(8, Math.min(Math.round(caretCenter - 9), Math.round(measuredWidth - 9)));
      setCaretLeft(clamped);
    };
    // compute after a frame to ensure popup DOM measured
    const raf = requestAnimationFrame(() => compute());
    window.addEventListener('resize', compute);
    window.addEventListener('scroll', compute, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', compute);
      window.removeEventListener('scroll', compute, true);
    };
  }, [notifMounted, notifications]);

  // close notifications popup when clicking outside
  React.useEffect(() => {
    if (!notifMounted) return;
    function onDocClick(e: MouseEvent) {
      if (!(e.target instanceof Node)) return;
      const insidePopup = notifPopupRef.current && notifPopupRef.current.contains(e.target);
      const onBell = bellButtonRef.current && bellButtonRef.current.contains(e.target);
      if (!insidePopup && !onBell) {
        setNotifActive(false);
        window.setTimeout(() => setNotifMounted(false), 200);
        setShowNotifications(false);
      }
    }
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, [notifMounted]);

  // handle profile open -> mount/active states for smooth animation
  React.useEffect(() => {
    if (profileOpen) {
      setProfileMounted(true);
      window.setTimeout(() => setProfileActive(true), 10);
    } else {
      setProfileActive(false);
      window.setTimeout(() => setProfileMounted(false), 240);
    }
  }, [profileOpen]);

  // compute fixed coords for profile popup when mounted
  React.useEffect(() => {
    if (!profileMounted) return;
    const compute = () => {
      const btn = profileButtonRef.current;
      const popup = profilePopupRef.current;
      if (!btn || !popup) return;
      const btnRect = btn.getBoundingClientRect();
      const popupRect = popup.getBoundingClientRect();
      const measuredWidth = (popupRect && popupRect.width) ? popupRect.width : 160;
      const desiredLeft = Math.round(btnRect.left + btnRect.width / 2 - measuredWidth / 2);
      const minLeft = 8;
      const maxLeft = Math.max(minLeft, window.innerWidth - measuredWidth - 8);
      const left = Math.min(maxLeft, Math.max(minLeft, desiredLeft));
      const top = Math.round(btnRect.bottom + 8);
      setProfilePopupCoords({ left, top });
    };
    const raf = requestAnimationFrame(() => compute());
    window.addEventListener('resize', compute);
    window.addEventListener('scroll', compute, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', compute);
      window.removeEventListener('scroll', compute, true);
    };
  }, [profileMounted]);

  // close profile popup when clicking outside
  React.useEffect(() => {
    if (!profileMounted) return;
    function onDocClick(e: MouseEvent) {
      if (!(e.target instanceof Node)) return;
      const insidePopup = profilePopupRef.current && profilePopupRef.current.contains(e.target);
      const onBtn = profileButtonRef.current && profileButtonRef.current.contains(e.target);
      if (!insidePopup && !onBtn) {
        setProfileActive(false);
        window.setTimeout(() => { setProfileMounted(false); setProfileOpen(false); }, 200);
      }
    }
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, [profileMounted]);

  // detect dark mode on client to set solid background colors
  React.useEffect(() => {
    const detect = () => {
      const darkClass = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
      const prefers = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      setIsDarkTheme(Boolean(darkClass || prefers));
    };
    detect();
    try {
      const m = window.matchMedia('(prefers-color-scheme: dark)');
      const listener = () => detect();
      if (m?.addEventListener) m.addEventListener('change', listener);
      else if (m?.addListener) m.addListener(listener as any);
      return () => {
        if (m?.removeEventListener) m.removeEventListener('change', listener);
        else if (m?.removeListener) m.removeListener(listener as any);
      };
    } catch (e) {
      // ignore
    }
  }, []);

  return (
    <Sidebar 
      variant="inset" 
      collapsible={isMobile ? "offcanvas" : "icon"} 
      side="right" 
      suppressHydrationWarning
    >
      <SidebarHeader className="border-b relative">
        {/* empty header row for spacing; profile button is absolutely positioned to the right edge */}
        <div className={`h-[52px] ${isMobile ? 'px-2' : 'px-3'}`} />

        <div style={{ position: 'absolute', right: isMobile ? 6 : 12, top: '50%', transform: 'translateY(-50%)' }} className="flex items-center gap-2 pr-1">
          <div className="relative">
            <button
              ref={bellButtonRef}
              aria-label="الإشعارات"
              className="p-1 rounded-md hover:bg-sidebar-accent/40"
              style={{ display: isMobile ? 'none' : undefined }}
              onClick={async (e) => {
                e.stopPropagation();
                const next = !showNotifications;
                if (next) {
                  setShowNotifications(true);
                  setNotifMounted(true);
                  setNotifOffset(0);
                  await fetchNotifications({ limit: notifLimit, offset: 0, append: false });
                  // animate in
                  window.setTimeout(() => setNotifActive(true), 10);
                  // mark unread as read after a short delay so user can glance at them
                  window.setTimeout(() => { void markUnreadAsRead(); }, 3000);
                } else {
                  // animate out then unmount
                  setNotifActive(false);
                  window.setTimeout(() => {
                    setNotifMounted(false);
                    setShowNotifications(false);
                  }, 240);
                }
              }}
            >
              <Bell className="h-5 w-5 text-sidebar-foreground" />
            </button>
            {notifications.filter(n => !n.isRead).length > 0 && (
              <span className="absolute -top-1 -right-1 inline-flex items-center justify-center px-1 py-0.5 text-[10px] font-medium leading-none text-white bg-red-600 rounded-full">{notifications.filter(n => !n.isRead).length}</span>
            )}
            {/* render only when mounted to support exit animation */}
            {notifMounted && createPortal(
              <div ref={notifPopupRef} style={{ position: 'fixed', left: popupCoords ? popupCoords.left : -9999, top: popupCoords ? popupCoords.top : -9999, zIndex: 2147483647, isolation: 'isolate' }} className="relative">
                {/* shadow triangle behind the main caret (positioned using caretLeft) */}
                {!isMobile && caretLeft !== null && (
                  <svg width="20" height="10" viewBox="0 0 20 10" xmlns="http://www.w3.org/2000/svg" style={{ position: 'absolute', left: `${caretLeft - 10}px`, top: -8, zIndex: 59, transition: 'left 240ms cubic-bezier(.2,.9,.3,1)' }}>
                    <path d="M0 0 L10 10 L20 0 Z" fill={isDarkTheme ? '#0b1220' : '#ffffff'} />
                  </svg>
                )}
                {/* main caret triangle, color adapts via currentColor */}
                {!isMobile && caretLeft !== null && (
                  <svg width="18" height="9" viewBox="0 0 18 9" xmlns="http://www.w3.org/2000/svg" style={{ position: 'absolute', left: `${caretLeft - 9}px`, top: -7, zIndex: 60, transition: 'left 240ms cubic-bezier(.2,.9,.3,1)' }}>
                    <path d="M0 0 L9 9 L18 0 Z" fill={isDarkTheme ? '#0b1220' : '#ffffff'} />
                  </svg>
                )}

                <div className="border border-border rounded-md shadow-[0_16px_48px_rgba(2,6,23,0.9)] min-w-[200px] py-1 transition-[opacity,transform] duration-240 ease-out" style={{ backgroundColor: isDarkTheme ? '#0b1220' : '#ffffff', opacity: notifActive ? 1 : 0, transform: notifActive ? 'translateY(0) scale(1)' : 'translateY(-8px) scale(0.98)', pointerEvents: notifActive ? 'auto' : 'none', transitionTimingFunction: 'cubic-bezier(.2,.9,.3,1)', transitionDuration: '240ms', backdropFilter: 'none', WebkitBackdropFilter: 'none', mixBlendMode: 'normal', backgroundClip: 'padding-box' }}>
                  <div className="px-3 py-2 border-b flex items-center justify-between">
                    <div className="font-medium">الإشعارات</div>
                    <button className="text-sm text-muted-foreground" onClick={() => { setNotifActive(false); window.setTimeout(() => { setNotifMounted(false); setShowNotifications(false); }, 240); }}>إغلاق</button>
                  </div>
                  <div className="max-h-60 overflow-auto">
                    {loadingNotifs && <div className="p-3 text-sm text-muted-foreground">جارٍ التحميل...</div>}
                    {!loadingNotifs && notifications.length === 0 && <div className="p-3 text-sm text-muted-foreground">لا توجد إشعارات</div>}
                    {!loadingNotifs && notifications.slice(0, notifLimit + notifOffset).map((n:any) => (
                      <div key={n.id} className="px-3 py-2 border-b text-sm">
                        <div className="font-medium">{n.title}</div>
                        {n.body && <div className="text-xs text-muted-foreground">{n.body}</div>}
                        {n.actor && <div className="text-[10px] text-muted-foreground mt-1">تم بواسطة: {n.actor}</div>}
                      </div>
                    ))}
                    {!loadingNotifs && hasMoreNotifs && (
                      <div className="p-2 text-center">
                        <button className="text-sm text-primary underline" onClick={async () => {
                          const nextOffset = notifOffset + notifLimit;
                          setNotifOffset(nextOffset);
                          await fetchNotifications({ limit: notifLimit, offset: nextOffset, append: true });
                        }}>عرض المزيد</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>, document.body
            )}
            {/* Mobile: floating bell (fixed position) rendered via portal so it stays visible across page navigation */}
            {isMobile && createPortal(
              <div style={{ position: 'fixed', right: 14, bottom: 18, zIndex: 2147483647 }}>
                <div className="relative">
                  <button
                    ref={bellButtonRef}
                    aria-label="الإشعارات"
                    className="p-2 rounded-full bg-primary text-white shadow-lg"
                    onClick={async (e) => {
                      e.stopPropagation();
                      const next = !showNotifications;
                      if (next) {
                        setShowNotifications(true);
                        setNotifMounted(true);
                        setNotifOffset(0);
                        await fetchNotifications({ limit: notifLimit, offset: 0, append: false });
                        window.setTimeout(() => setNotifActive(true), 10);
                        window.setTimeout(() => { void markUnreadAsRead(); }, 3000);
                      } else {
                        setNotifActive(false);
                        window.setTimeout(() => {
                          setNotifMounted(false);
                          setShowNotifications(false);
                        }, 240);
                      }
                    }}
                  >
                    <Bell className="h-5 w-5" />
                  </button>
                  {notifications.filter(n => !n.isRead).length > 0 && (
                    <span className="absolute -top-1 -right-1 inline-flex items-center justify-center px-1 py-0.5 text-[10px] font-medium leading-none text-white bg-red-600 rounded-full">{notifications.filter(n => !n.isRead).length}</span>
                  )}
                </div>
              </div>, document.body
            )}
            
            {/* notifications click-outside handler is registered in component-level useEffect */}
          </div>

          <div className="relative flex items-center">
            <button
              ref={profileButtonRef}
              aria-describedby={isMobile ? 'profile-tooltip' : undefined}
              onClick={(e) => { e.stopPropagation(); setProfileOpen(v => !v); }}
              onMouseEnter={() => { if (isMobile) setShowTooltip(true); }}
              onMouseLeave={() => { if (isMobile) setShowTooltip(false); }}
              onFocus={() => { if (isMobile) setShowTooltip(true); }}
              onBlur={() => { if (isMobile) setShowTooltip(false); }}
              className="flex items-center gap-2 rounded-full px-2 py-1 hover:bg-sidebar-accent/50 transition"
            >
              <div className="w-8 h-8 rounded-full overflow-hidden">
                <img src={(user as any)?.avatar || '/default-avatar.svg'} alt="avatar" className="w-full h-full object-cover" />
              </div>
              <span className={`${isMobile ? 'hidden' : 'inline-block'} text-sidebar-foreground font-medium opacity-90 ${isMobile ? 'text-xs' : 'text-sm'}`} style={{ whiteSpace: 'nowrap' }}>{(user as any)?.username} _{(user as any)?.role}</span>
            </button>

            {isMobile && typeof showTooltip !== 'undefined' && showTooltip && (
              <div id="profile-tooltip" role="tooltip" className="absolute -right-0 -top-10 bg-slate-900 text-white text-xs px-2 py-1 rounded shadow-sm whitespace-nowrap">
                {(user as any)?.username} _{(user as any)?.role}
              </div>
            )}
          </div>

          {profileMounted && createPortal(
            <div ref={profilePopupRef} style={{ position: 'fixed', left: profilePopupCoords ? profilePopupCoords.left : -9999, top: profilePopupCoords ? profilePopupCoords.top : -9999, zIndex: 2147483647, isolation: 'isolate' }} className="relative">
              <div className="border border-border rounded-md shadow-xl min-w-[160px] py-1 transition-[opacity,transform] duration-240 ease-out" style={{ backgroundColor: isDarkTheme ? '#0b1220' : '#ffffff', opacity: profileActive ? 1 : 0, transform: profileActive ? 'translateY(0) scale(1)' : 'translateY(-6px) scale(0.98)', pointerEvents: profileActive ? 'auto' : 'none', transitionTimingFunction: 'cubic-bezier(.2,.9,.3,1)' }}>
                <div className="px-3 py-2 border-b">
                  <div className="text-sm font-medium">{(user as any)?.username} _{(user as any)?.role}</div>
                </div>
                <div className="p-2">
                  <button className="w-full text-sm text-left px-2 py-2 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2" onClick={async () => {
                    const ok = await confirmToast('هل ترغب فعلاً بتسجيل الخروج؟', { title: 'تسجيل خروج', confirmLabel: 'تأكيد' });
                    if (!ok) return;
                    await logout();
                  }}>
                    تسجيل الخروج
                  </button>
                </div>
              </div>
            </div>, document.body
          )}
        </div>
      </SidebarHeader>
      <SidebarContent className="gap-0">
        <SidebarGroup>
          <SidebarGroupLabel className={`font-bold mb-4 ${isMobile ? 'text-base' : 'text-lg'}`}>
            القائمة الرئيسية
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild size={isMobile ? "default" : "lg"} onClick={() => { if (sidebar?.isMobile) sidebar.setOpenMobile(false); }}>
                  <Link href="/" className={`flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-sidebar-accent ${isMobile ? 'text-sm' : ''}`}>
                    <Home className={`${isMobile ? 'h-4 w-4' : 'h-5 w-5'}`} suppressHydrationWarning />
                    <span>الرئيسية</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild size={isMobile ? "default" : "lg"} onClick={() => { if (sidebar?.isMobile) sidebar.setOpenMobile(false); }}>
                  <Link href="/individuals" className={`flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-sidebar-accent ${isMobile ? 'text-sm' : ''}`}>
                    <Users className={`${isMobile ? 'h-4 w-4' : 'h-5 w-5'}`} suppressHydrationWarning />
                    <span>الأفراد</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild size={isMobile ? "default" : "lg"} onClick={() => { if (sidebar?.isMobile) sidebar.setOpenMobile(false); }}>
                  <Link href="/leaders" className={`flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-sidebar-accent ${isMobile ? 'text-sm' : ''}`}>
                    <UserCircle className={`${isMobile ? 'h-4 w-4' : 'h-5 w-5'}`} suppressHydrationWarning />
                    <span>القادة</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild size={isMobile ? "default" : "lg"} onClick={() => { if (sidebar?.isMobile) sidebar.setOpenMobile(false); }}>
                  <Link href="/users" className={`flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-sidebar-accent ${isMobile ? 'text-sm' : ''}`}>
                    <UserCheck className={`${isMobile ? 'h-4 w-4' : 'h-5 w-5'}`} suppressHydrationWarning />
                    <span>المستخدمين</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild size={isMobile ? "default" : "lg"} onClick={() => { if (sidebar?.isMobile) sidebar.setOpenMobile(false); }}>
                  <Link href="/profile" className={`flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-sidebar-accent ${isMobile ? 'text-sm' : ''}`}>
                    <UserCircle className={`${isMobile ? 'h-4 w-4' : 'h-5 w-5'}`} suppressHydrationWarning />
                    <span>الملف الشخصي</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild size={isMobile ? "default" : "lg"} onClick={() => { if (sidebar?.isMobile) sidebar.setOpenMobile(false); }}>
                  <Link href="/messages" className={`flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-sidebar-accent ${isMobile ? 'text-sm' : ''}`}>
                    <MessageSquare className={`${isMobile ? 'h-4 w-4' : 'h-5 w-5'}`} suppressHydrationWarning />
                    <span>الرسائل</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild size={isMobile ? "default" : "lg"} onClick={() => { if (sidebar?.isMobile) sidebar.setOpenMobile(false); }}>
                  <Link href="/reports" className={`flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-sidebar-accent ${isMobile ? 'text-sm' : ''}`}>
                    <BarChart3 className={`${isMobile ? 'h-4 w-4' : 'h-5 w-5'}`} suppressHydrationWarning />
                    <span>التقارير</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className={`border-t ${isMobile ? 'p-2' : 'p-4'}`}>
        <div className={`text-muted-foreground text-center ${isMobile ? 'text-xs' : 'text-xs'}`}>
          نظام إدارة البيانات الانتخابية
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

export default function ProvidersClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isMobile, isTablet, type } = useDeviceDetection();
  
  const [queryClient] = React.useState(() => new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        toast({ title: 'خطأ في تحميل البيانات', description: error instanceof Error ? error.message : 'حدث خطأ غير متوقع', variant: 'destructive' });
        console.error('Query error:', error, 'Query key:', query.queryKey);
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        toast({ title: 'خطأ في العملية', description: error instanceof Error ? error.message : 'فشلت العملية', variant: 'destructive' });
        console.error('Mutation error:', error, 'Mutation key:', mutation.options.mutationKey);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5,
        refetchOnWindowFocus: false,
        retry: (failureCount, error: any) => {
          if (error?.status === 401 || error?.status === 403) return false;
          return failureCount < 2;
        },
      },
      mutations: { retry: 1 },
    },
  }));

  // Ensure Service Worker updates are applied promptly: register sw and signal SKIP_WAITING
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator)) return;

    let refreshing = false;

    async function ensureSw() {
      try {
        // Try to get an existing registration
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          if (reg.waiting) {
            // If there's an already-waiting worker, ask it to skipWaiting
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            return;
          }
          // Listen for updates that reach waiting state
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && reg.waiting) {
                reg.waiting.postMessage({ type: 'SKIP_WAITING' });
              }
            });
          });
        } else {
          // Register the SW if not registered yet
          const newReg = await navigator.serviceWorker.register('/sw.js');
          if (newReg.waiting) {
            newReg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
          newReg.addEventListener('updatefound', () => {
            const installing = newReg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && newReg.waiting) {
                newReg.waiting.postMessage({ type: 'SKIP_WAITING' });
              }
            });
          });
        }
      } catch (e) {
        // ignore registration errors in environments where SW can't be registered
        console.debug('SW register/ensure failed', e);
      }
    }

    // When a new service worker becomes controlling, reload once to ensure clients use updated assets
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload(true);
    });

    void ensureSw();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AuthCheck>
          <SidebarProvider>
            {!(pathname?.startsWith('/login')) && <AppSidebar />}
            <SidebarInset>
              <main className="flex-1 overflow-auto">
                {!(pathname?.startsWith('/login')) && <TopBar />}
                <div className={`container mx-auto ${
                  isMobile ? 'px-2 py-2' : 
                  isTablet ? 'px-3 py-4' : 
                  'px-4 py-6'
                }`}>
                  {!(pathname?.startsWith('/login')) && <Breadcrumbs />}
                  {!(pathname?.startsWith('/login')) && <div className={isMobile ? 'mb-2' : 'mb-4'} />}
                  {children}
                </div>
              </main>
            </SidebarInset>
          </SidebarProvider>
        </AuthCheck>
      </AuthProvider>
      <ReactQueryDevtools initialIsOpen={false} />
      <Toaster />
      <GlobalProgress />
      {/* تحميل الخطوط بشكل محسن */}
      <FontLoader fontUrls={[
        '/_next/static/media/2dc625304a276794-s.p.woff2' // الخط الرئيسي
      ]} />
    </QueryClientProvider>
  );
}
