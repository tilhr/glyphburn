const {test}=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync,spawnSync}=require('node:child_process');
const {join}=require('node:path');

const script=join(__dirname,'tools/package-release.mjs');
const opts={cwd:__dirname,maxBuffer:128*1024*1024};
const git=(...args)=>execFileSync('git',args,opts);
const tar=(archive,...args)=>execFileSync('tar',args,{...opts,input:archive});
test('exact committed archive is reproducible, standalone, and excludes private hosting configuration',()=>{
 const sha=git('rev-parse','HEAD').toString().trim();
 const pack=()=>execFileSync(process.execPath,[script,sha],opts);
 const archive=pack();
 assert.deepEqual(pack(),archive);
 const list=tar(archive,'-tzf','-').toString().trim().split('\n');
 for(const path of list)assert.match(path,/^glyphburn-source\/(?!.*(?:^|\/)\.(?:git|openai)(?:\/|$))/);
 const dist=git('ls-tree','-r','--name-only',sha,'dist').toString().trim().split('\n');
 assert.deepEqual(list.filter(n=>n.startsWith('glyphburn-source/dist/')&&!n.endsWith('/')).sort(),
  dist.map(n=>'glyphburn-source/'+n).sort());
 assert.ok(!list.some(n=>n.includes('/.git')||n.includes('/.openai')));
 for(const name of ['README.md','dist/index.html','dist/font/OFL.txt','dist/score/gravity-well.mp3'])
  assert.deepEqual(tar(archive,'-xOzf','-','glyphburn-source/'+name),git('show',sha+':'+name));
});
test('branch names and non-commit objects do not produce output',()=>{
 for(const ref of ['HEAD','deadbeef',git('rev-parse','HEAD:README.md').toString().trim()]){
  const out=spawnSync(process.execPath,[script,ref],opts);
  assert.notEqual(out.status,0);
  assert.equal(out.stdout.length,0);
 }
});
