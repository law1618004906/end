const fs = require('fs');
const path = require('path');
const runtimePath = path.join(process.cwd(), '.next', 'server', 'webpack-runtime.js');
const chunksDir = path.join(process.cwd(), '.next', 'server', 'chunks');
const pagesDir = path.join(process.cwd(), '.next', 'server', 'pages');

function loadRuntime() {
  const runtime = require(runtimePath);
  return runtime;
}

function listRuntimeKeys(runtime){
  try{ return runtime.m ? Object.keys(runtime.m) : []; }catch(e){return []}
}

function listChunkFiles(){
  return fs.readdirSync(chunksDir).filter(f=>f.endsWith('.js'));
}

function extractModuleIdsFromChunk(chunkFile){
  const txt = fs.readFileSync(path.join(chunksDir, chunkFile), 'utf8');
  // find patterns like exports.modules={6370:(e,t)=>{...},7113:(e,t,r)=>{...}}
  const m = txt.match(/exports\.modules=\{([\s\S]*?)\}\;?/);
  if(!m) return [];
  const inside = m[1];
  const ids = Array.from(inside.matchAll(/(\d+):/g)).map(a=>a[1]);
  return ids;
}

function main(){
  const runtime = loadRuntime();
  const runtimeKeys = new Set(listRuntimeKeys(runtime));
  console.error('runtime keys count=', runtimeKeys.size);
  const chunks = listChunkFiles();
  for(const c of chunks){
    const ids = extractModuleIdsFromChunk(c);
    for(const id of ids){
      if(!runtimeKeys.has(id)){
        console.error('MISSING id referenced in chunk', c, id);
      }
    }
  }
  // also check pages
  const pages = fs.readdirSync(pagesDir).filter(f=>f.endsWith('.js'));
  for(const p of pages){
    const txt = fs.readFileSync(path.join(pagesDir, p), 'utf8');
    const ids = Array.from(txt.matchAll(/\[([0-9,\s]+)\]/g)).flatMap(m=>m[1].split(',').map(x=>x.trim())).filter(Boolean);
    for(const id of ids){ if(!runtimeKeys.has(id)) console.error('MISSING id referenced in page', p, id); }
  }
}

main();
