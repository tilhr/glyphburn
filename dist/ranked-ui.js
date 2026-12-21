(function(root){
'use strict';
function make(tag,attrs={},label=''){
 const element=document.createElement(tag);
 for(const [name,value] of Object.entries(attrs))element.setAttribute(name,value);
 element.textContent=label;
 return element;
}
function entry(container,run,onAccepted){
 const section=make('section',{'aria-label':'Ranked score'});
 const form=make('form'), initial=make('input',{type:'text',maxlength:'3',pattern:'[A-Za-z]{3}',required:'',
  autocomplete:'off',autocapitalize:'characters',spellcheck:'false','aria-describedby':'ranked-initials-hint'});
 const label=make('label',{},'Arcade initials ');
 label.append(initial);
 const hint=make('p',{id:'ranked-initials-hint'},'Choose three A–Z letters. Initials and scores will be public, including on GitHub. Do not use private information.');
 const submit=make('button',{type:'submit'},'Submit public score');
 const output=make('p',{role:'status','aria-live':'polite'});
 form.append(label,hint,submit,output);
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(submit.disabled)return;
  submit.disabled=true;
  output.textContent='Checking replay…';
  try{
   const receipt=await run.submit(initial.value.toUpperCase());
   output.textContent=receipt.placement?`Verified score ${receipt.score.toLocaleString()} · #${receipt.placement}`:`Verified score ${receipt.score.toLocaleString()} · outside the top 20`;
   initial.disabled=true;
   if(typeof onAccepted==='function')onAccepted(receipt);
  }catch(error){
   output.textContent=error.message||'Score service unavailable';
   submit.disabled=false;
  }
 });
 section.append(form);container.append(section);
 return section;
}
const pending=new WeakMap();
async function display(container,client,mode){
 const token={};pending.set(container,token);
 const status=make('p',{role:'status'},'Loading records…');
 container.replaceChildren(status);
 try{
  const result=await client.leaderboard(mode);
  if(pending.get(container)!==token||!container.contains(status))return;
  if(!Array.isArray(result.records))throw new Error('Invalid leaderboard response');
  const scores=result.records.slice(0,20).filter(row=>typeof row.initials==='string'&&/^[A-Z]{3}$/.test(row.initials)&&Number.isSafeInteger(row.score)&&row.score>0&&Number.isSafeInteger(row.wave)&&row.wave>0);
  if(!scores.length){status.textContent='No published records for this difficulty yet.';return;}
  const list=make('ol',{'aria-label':'Top twenty ranked records'});
  for(const record of scores)list.append(make('li',{},`${record.initials} · ${record.score.toLocaleString()} points · Wave ${record.wave}`));
  container.replaceChildren(list);
 }catch{if(pending.get(container)!==token||!container.contains(status))return;status.textContent='Leaderboard unavailable. Local play is still available.';}
}
root.GlyphRankedUI={entry,display};
})(window);
