(function(){
  const path = require('path');
  const MATCH = path.join(process.cwd(), '.next', 'server', 'webpack-runtime.js');
  function wrapRuntime(mod) {
    try {
      const orig = mod.exports;
      if (orig && typeof orig === 'function' && !orig.__wrappedByDebug) {
        function wrapped() {
          try {
            return orig.apply(this, arguments);
          } catch (err) {
            try {
              const moduleId = arguments[0];
              console.error('[debug_wrap] caught runtime error, moduleId=', moduleId);
              try { console.error('[debug_wrap] runtime.m keys sample=', orig.m ? Object.keys(orig.m).slice(0,200) : '<no-m>'); } catch(e){}
              try { console.error('[debug_wrap] orig.m[moduleId]=', orig.m ? orig.m[moduleId] : '<no-m>'); } catch(e){}
            } catch(e){}
            throw err;
          }
        }
        // copy properties
        Object.keys(orig).forEach(k => { try { wrapped[k] = orig[k]; } catch(e){} });
        wrapped.m = orig.m;
        wrapped.__wrappedByDebug = true;
        mod.exports = wrapped;
        console.error('[debug_wrap] wrapped webpack runtime at', mod.id || mod.filename);
        // Eagerly require all chunk files to ensure runtime modules are installed.
        try {
          const fs = require('fs');
          const chunksDir = path.join(process.cwd(), '.next', 'server', 'chunks');
          if (fs.existsSync(chunksDir)) {
            const files = fs.readdirSync(chunksDir).filter(f => f.endsWith('.js'));
            for (const f of files) {
              try {
                const p = path.join(chunksDir, f);
                console.error('[debug_wrap] preloading chunk', p);
                require(p);
              } catch (e) {
                try { console.error('[debug_wrap] preload chunk failed', f, e && e.message ? e.message : e); } catch(e){}
              }
            }
          }
        } catch(e) { try{ console.error('[debug_wrap] eager preload failed', e && e.stack ? e.stack : e); }catch(e){} }
      }
    } catch(e) {
      try{ console.error('[debug_wrap] wrapRuntime failed', e && e.stack ? e.stack : e); }catch(e){}
    }
  }

  const check = () => {
    try {
      for (const k of Object.keys(require.cache)) {
        if (k && k.indexOf(MATCH) !== -1) {
          wrapRuntime(require.cache[k]);
          return true;
        }
      }
    } catch(e) {}
    return false;
  };

  if (!check()) {
    const iv = setInterval(()=>{ if (check()) clearInterval(iv); }, 50);
    setTimeout(()=>{ clearInterval(iv); }, 30_000);
  }
})();
