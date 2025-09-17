const Module = require('module');
const path = require('path');
const origLoad = Module._load;

Module._load = function(request, parent, isMain) {
  const exported = origLoad.apply(this, arguments);
  try {
    const filename = Module._resolveFilename(request, parent, isMain);
  if (filename && filename.includes(path.join('.next', 'server', 'webpack-runtime.js'))) {
      try {
    if (exported && typeof exported === 'function') {
          // wrap the require function so we can log missing module ids
          const origRequire = exported;
          // create a proxy for the module map
          try {
            if (origRequire.m && typeof origRequire.m === 'object') {
              const origM = origRequire.m;
              const proxyM = new Proxy(origM, {
                get(target, prop, receiver) {
                  const val = Reflect.get(target, prop, receiver);
                  if (val === undefined) {
                    try {
                      console.error('[debug_patch] MISSING_MODULE id=', String(prop));
                      console.error('[debug_patch] __webpack_modules__ size=', Object.keys(target).length);
                    } catch (e) {}
                  }
                  return val;
                }
              });
              // overwrite references
              origRequire.m = proxyM;
              try { exported.m = proxyM; } catch (e) {}
            }
          } catch (e) {
            // ignore
          }

          function wrappedRequire(moduleId) {
            try {
              if (!origRequire.m || origRequire.m[moduleId] === undefined) {
                try {
                  console.error('[debug_patch] PRE_CALL MISSING_MODULE id=', String(moduleId));
                  console.error('[debug_patch] __webpack_modules__ size=', origRequire.m ? Object.keys(origRequire.m).length : 0);
                  try { console.error('[debug_patch] origRequire.m[moduleId]=', origRequire.m ? origRequire.m[moduleId] : '<no-m>'); } catch(e){}
                } catch (e) {}
              }
            } catch (e) {}
            try {
              return origRequire.apply(this, arguments);
            } catch (err) {
              try {
                console.error('[debug_patch] RUNTIME_REQUIRE_THROW id=', String(moduleId));
                console.error('[debug_patch] error:', err && err.stack ? err.stack : err);
                try { console.error('[debug_patch] __webpack_modules__ keys=', origRequire.m ? Object.keys(origRequire.m).slice(0,200) : '<no-m>'); } catch(e){}
                try { console.error('[debug_patch] origRequire.m[moduleId]=', origRequire.m ? origRequire.m[moduleId] : '<no-m>'); } catch(e){}
              } catch (e) {}
              throw err;
            }
          }
          // copy properties
          Object.keys(origRequire).forEach(k => { wrappedRequire[k] = origRequire[k]; });
          // ensure .m is same reference
          try { wrappedRequire.m = origRequire.m; } catch (e) {}
          console.error('[debug_patch] wrapped webpack runtime require');
          try{
            // wrap chunk loader if present
            if (wrappedRequire && wrappedRequire.f && typeof wrappedRequire.f === 'object' && wrappedRequire.f.require) {
              const origChunkLoader = wrappedRequire.f.require;
              wrappedRequire.f.require = function(chunkId, promises){
                try{ console.error('[debug_patch] chunk load attempt id=', chunkId); }catch(e){}
                try{
                  return origChunkLoader.apply(this, arguments);
                }catch(err){
                  console.error('[debug_patch] chunk load error id=', chunkId, err && err.code ? err.code : err && err.message ? err.message : err);
                  throw err;
                }
              }
            }
          }catch(e){}
          return wrappedRequire;
        }
      } catch (e) {
        console.error('[debug_patch] patch failed', e && e.stack ? e.stack : e);
      }
    }
    // if someone requires the runtime file path directly, return the debug wrapper instead
    try{
      if (request === './webpack-runtime.js' || request.endsWith('/webpack-runtime.js')){
        const alt = require(path.join(process.cwd(), '.next', 'server', 'webpack-runtime.debug.js'));
        return alt;
      }
    }catch(e){}
  } catch (e) {
    // ignore resolution errors
  }
  return exported;
};
