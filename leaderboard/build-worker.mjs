import {readFileSync,writeFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
export function bundle(){
 const iife=name=>read(name).replace("typeof module==='object'?module.exports:window","globalThis");
 const worker=read('worker.mjs').replace(/^import .*;\n/gm,'')
  .replace('Replay.GlyphReplay, engine=E.Intercept','globalThis.GlyphReplay, engine=globalThis.Intercept');
 return '// Generated from the versioned Glyphburn engine, replay and Worker.\n'+iife('engine.js')+iife('replay.js')+worker;
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
 writeFileSync(new URL('worker.bundle.mjs',import.meta.url),bundle());
}
