(function(root){
'use strict';
function make(tag,attrs={},label=''){
 const element=document.createElement(tag);
 for(const [name,value] of Object.entries(attrs))element.setAttribute(name,value);
 element.textContent=label;
 return element;
}
function entry(container,run,onAccepted){
 const section=make('section',{class:'record-entry','aria-label':'Ranked score'});
 const form=make('form'), initial=make('input',{id:'ranked-initials',class:'record-initials',type:'text',maxlength:'3',pattern:'[A-Za-z]{3}',required:'',
  autocomplete:'off',autocapitalize:'characters',spellcheck:'false','aria-describedby':'ranked-initials-hint'});
 const label=make('label',{for:'ranked-initials'},'Arcade initials');
 const hint=make('p',{id:'ranked-initials-hint'},'Enter three A–Z letters. Your initials, score and run stats will be public on the game leaderboard and GitHub.');
 const submit=make('button',{type:'submit'},'Submit public score');
 const output=make('p',{class:'record-submit-state',role:'status','aria-live':'polite'});
 const controls=make('div',{class:'record-entry-controls'});
 controls.append(initial,submit);
 form.append(label,controls,hint,output);
 initial.addEventListener('input',()=>{
  const clean=initial.value.replace(/[^a-z]/gi,'').toUpperCase();
  if(clean!==initial.value){
   const caret=initial.value.slice(0,initial.selectionStart??initial.value.length).replace(/[^a-z]/gi,'').length;
   initial.value=clean;initial.setSelectionRange(caret,caret);
  }
 });
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(submit.disabled||!initial.reportValidity())return;
  submit.disabled=true;
  initial.readOnly=true;
  output.textContent='Checking replay…';
  try{
   const receipt=await run.submit(initial.value.toUpperCase());
   output.textContent=receipt.placement?`Verified score ${receipt.score.toLocaleString()} · #${receipt.placement}`:`Verified score ${receipt.score.toLocaleString()} · outside the top 20`;
   submit.textContent='Score posted';
   if(typeof onAccepted==='function')onAccepted(receipt);
  }catch(error){
   output.textContent=error.message||'Score service unavailable';
   initial.readOnly=false;
   submit.disabled=false;
  }
 });
 section.append(form);container.append(section);
 return section;
}
const pending=new WeakMap();
const validStat=(n,maximum=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=maximum;
function stat(label,n,suffix='',maximum){
 const cell=make('span',{class:'records-stat'});
 cell.append(make('span',{class:'records-stat-label'},label),
  make('strong',{},validStat(n,maximum)?n.toLocaleString()+suffix:'—'));
 return cell;
}
function recordRow(record,index){
 const row=make('li',{class:'records-row'+(index===0?' records-leader':'')});
 const place=make('span',{class:'records-place','aria-label':'Rank '+(index+1)},'#'+(index+1));
 const identity=make('span',{class:'records-identity'},record.initials);
 const score=stat('Points',record.score);
 const metrics=make('span',{class:'records-metrics'});
 metrics.append(stat('Wave',record.wave),stat('Accuracy',record.accuracy,'%',100),
  stat('Intercepted',record.interceptions),stat('Best streak',record.bestStreak));
 row.append(place,identity,score,metrics);
 return row;
}
const difficulties={cadet:'Cadet',arcade:'Arcade',ace:'Ace'};
function clear(container){pending.delete(container);container.replaceChildren();}

async function display(container,client,mode){
 const token={};pending.set(container,token);
 const heading=make('h3',{class:'records-mode'},'World records · '+(difficulties[mode]||'Unknown difficulty'));
 const status=make('p',{role:'status'},'Loading records…');
 container.replaceChildren(heading,status);
 try{
  const result=await client.leaderboard(mode);
  if(pending.get(container)!==token||!container.contains(status))return;
  if(result.mode!==mode||!Array.isArray(result.records))throw new Error('Invalid leaderboard response');
  const scores=result.records.slice(0,20).filter(row=>typeof row.initials==='string'&&/^[A-Z]{3}$/.test(row.initials)&&Number.isSafeInteger(row.score)&&row.score>0&&Number.isSafeInteger(row.wave)&&row.wave>0);
  if(!scores.length){status.textContent='No published records for this difficulty yet.';return;}
  const list=make('ol',{class:'records-list','aria-label':'Top twenty ranked records'});
  scores.forEach((record,index)=>list.append(recordRow(record,index)));
  const caption=make('p',{class:'records-caption'},'Replay-verified stats · — not recorded');
  container.replaceChildren(heading,list,caption);
 }catch{if(pending.get(container)!==token||!container.contains(status))return;status.textContent='Leaderboard unavailable. Local play is still available.';}
}
root.GlyphRankedUI={entry,display,clear};
})(window);
