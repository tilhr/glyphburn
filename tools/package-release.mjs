#!/usr/bin/env node
// Exact committed bytes only. No working tree files, host configuration or Git history.
// Usage: node tools/package-release.mjs <40-or-64-character commit ID> > glyphburn-source.tar.gz
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,rmSync,writeFileSync,chmodSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

const cwd=fileURLToPath(new URL('..',import.meta.url));
const allowed=new Set(`
README.md LICENSE LICENSE.md LICENSE.txt NOTICE NOTICE.md CHANGELOG.md RELEASE.md
SECURITY.md docs/media/launch-deck.webp docs/media/refit-hangar.webp docs/media/practice-flight.gif docs/media/hull-refit.gif
armory.test.cjs debris.test.cjs dock-visual.test.cjs engine.test.cjs flight-tools.test.cjs release-package.test.cjs
ranked-integration.test.cjs reticle.test.cjs score.test.cjs sfx.test.cjs startup.test.cjs ultimate-fx.test.cjs ultimate.test.cjs
tools/package-release.mjs tools/render_title.py tools/render_score.py
dist/index.html dist/style.css dist/armory.js dist/boot.js dist/command.js dist/dock.js
dist/debris.js dist/engine.js dist/flight-tools.js dist/game.js dist/hulls.js dist/reticle.js dist/replay.js dist/ranked-client.js dist/ranked-ui.js dist/score.js dist/sfx.js
dist/ultimate-fx.js dist/voyage.js dist/font/OFL.txt dist/font/Raleway_700Bold_Italic.ttf
dist/score/coda.mp3 dist/score/dock.mp3 dist/score/flight.mp3 dist/score/gravity-well.mp3 dist/score/surge.mp3
`.trim().split(/\s+/));
const must=['README.md','dist/index.html','dist/style.css','dist/font/OFL.txt','dist/font/Raleway_700Bold_Italic.ttf'];

function command(bin,args,config={}){
 const op=spawnSync(bin,args,{cwd,maxBuffer:128*1024*1024,env:{...process.env,GIT_NO_REPLACE_OBJECTS:'1',LC_ALL:'C',TZ:'UTC',TAR_OPTIONS:'',GZIP:''},...config});
 if(op.error)throw op.error;
 if(op.status!==0)throw new Error(`${bin} failed: ${op.stderr?.toString().trim()||op.status||op.signal}`);
 return op.stdout;
}
function archive(rev){
 if(typeof rev!=='string'||!/^([0-9a-f]{40}|[0-9a-f]{64})$/i.test(rev))throw new Error('Pass a full Git commit ID, not a branch name or abbreviated hash.');
 const sha=rev.toLowerCase();
 if(command('git',['cat-file','-t',sha]).toString().trim()!=='commit')throw new Error('The supplied object must be a commit.');
 const epoch=command('git',['show','-s','--format=%ct',sha]).toString().trim();
 if(!/^\d+$/.test(epoch))throw new Error('Invalid commit timestamp.');
 const entries=command('git',['ls-tree','-rz','--full-tree',sha]).toString('utf8').split('\0').filter(Boolean);
 const files=new Map();
 for(const entry of entries){
  const m=/^(\d{6}) (\w+) ([\da-f]+)\t([^]*?)$/.exec(entry);
  if(!m)throw new Error('Unexpected Git tree record.');
  const [,mode,type,oid,path]=m;
  if(!allowed.has(path)){
   if(path.startsWith('dist/'))throw new Error(`An unreviewed distribution path is not allowlisted: ${path.replace(/[^\x20-\x7e]/g,'?')}`);
   continue;
  }
  if(type!=='blob'||!['100644','100755'].includes(mode))throw new Error(`Not a regular release file: ${path}`);
  files.set(path,{oid,mode});
 }
 for(const name of must)if(!files.has(name))throw new Error(`Required release file is missing: ${name}`);
 const tmp=mkdtempSync(join(tmpdir(),'glyphburn-release-'));
 const prefix='glyphburn-source';
 try{
  const base=join(tmp,prefix);
  const directories=new Set([base]);
  for(const path of [...files.keys()].sort()){
   const {oid,mode}=files.get(path), target=join(base,path), dir=dirname(target);
   mkdirSync(dir,{recursive:true});
   for(let parent=dir;parent!==base;parent=dirname(parent))directories.add(parent);
   writeFileSync(target,command('git',['cat-file','blob',oid]));
   chmodSync(target,mode==='100755'?0o755:0o644);
  }
  for(const dir of directories)chmodSync(dir,0o755);
  return command('tar',['--sort=name','--format=ustar','--owner=0','--group=0','--numeric-owner',
   `--mtime=@${epoch}`,'-I','gzip -n','-cf','-','-C',tmp,prefix]);
 }finally{
  rmSync(tmp,{recursive:true,force:true});
 }
}
try{
 if(process.argv.length!==3)throw new Error('Usage: node tools/package-release.mjs <full-commit-ID> > glyphburn-source.tar.gz');
 process.stdout.write(archive(process.argv[2]));
}catch(error){
 console.error(`Package not produced: ${error.message}`);
 process.exitCode=1;
}
