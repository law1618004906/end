// Load and patch the built webpack runtime in .next/server to log missing modules during execution.
const path = require('path');
const runtimePath = path.join(process.cwd(), '.next', 'server', 'webpack-runtime.js');
const pagePath = path.join(process.cwd(), '.next', 'server', 'pages', '_document.js');
console.error('debug-runner: loading runtime from', runtimePath);
const runtime = require(runtimePath);
if (runtime && typeof runtime === 'function') {
  try {
    // Patch the internal module map access if present
    if (runtime.m && typeof runtime.m === 'object') {
      const origM = runtime.m;
      runtime.m = new Proxy(origM, {
        get(target, prop, receiver) {
          const val = Reflect.get(target, prop, receiver);
          if (val === undefined) {
            try { console.error('[debug-runner] MISSING_MODULE id=', String(prop)); } catch(e){}
          }
          return val;
        }
      });
    }
  } catch (e) {
    console.error('debug-runner patch failed', e && e.stack ? e.stack : e);
  }
}

try {
  console.error('debug-runner: requiring page', pagePath);
  require(pagePath);
  console.error('debug-runner: page executed without throwing');
} catch (e) {
  console.error('debug-runner: page require error', e && e.stack ? e.stack : e);
  process.exit(1);
}
