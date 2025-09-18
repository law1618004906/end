// Client-side chunk recovery: on ChunkLoadError or similar, unregister service workers,
// clear caches, and force a reload so the client fetches newest assets from server.
export function initChunkRecovery() {
  if (typeof window === 'undefined') return;
  try {
    let handled = false;

    const doRecovery = async () => {
      if (handled) return;
      handled = true;
      try {
        console.warn('[chunkRecovery] Starting recovery: clearing caches and unregistering service workers');

        // Clear caches
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
          console.info('[chunkRecovery] Cleared caches:', keys);
        }

        // Unregister service workers
        if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.unregister()));
          console.info('[chunkRecovery] Unregistered service workers');
        }

        // Force reload bypassing the HTTP cache by appending a cache-busting query parameter
        const url = new URL(window.location.href);
        url.searchParams.set('_sw_reloaded', String(Date.now()));
        window.location.replace(url.toString());
      } catch (e) {
        console.error('[chunkRecovery] Recovery failed', e);
        // fallback to simple reload
        window.location.reload();
      }
    };

    const errorHandler = (ev: ErrorEvent) => {
      try {
        const msg = (ev && ev.message) || '';
        if (msg && (msg.includes('ChunkLoadError') || msg.includes('Loading chunk') || msg.includes('Failed to fetch'))) {
          console.warn('[chunkRecovery] Caught chunk error:', msg);
          void doRecovery();
        }
      } catch (e) {
        // ignore
      }
    };

    const rejectionHandler = (ev: PromiseRejectionEvent) => {
      try {
        const reason = ev && (ev.reason) || '';
        const text = typeof reason === 'string' ? reason : (reason && (reason as any).message) || '';
        if (text && (text.includes('ChunkLoadError') || text.includes('Loading chunk') || text.includes('Failed to fetch'))) {
          console.warn('[chunkRecovery] Unhandled rejection detected:', text);
          void doRecovery();
        }
      } catch (e) {
        // ignore
      }
    };

    window.addEventListener('error', errorHandler, true);
    window.addEventListener('unhandledrejection', rejectionHandler);

    // Also expose a manual trigger for debugging
    (window as any).__triggerChunkRecovery = doRecovery;
  } catch (e) {
    // no-op
  }
}

export default initChunkRecovery;
