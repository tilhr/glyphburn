(function(root){
'use strict';
function contactRows(targets,lockedId,typed){
 return [...targets].sort((a,b)=>b.y-a.y||a.id-b.id).map(t=>({
  id:t.id,word:t.word,armor:t.reserve.length,locked:t.id===lockedId,typed:t.id===lockedId?typed:0,
  proximity:t.y>=.67?'Near hull':t.y>=.34?'Closing':'Distant'
 }));
}
root.GlyphFlightTools={contactRows};
})(typeof module==='object'?module.exports:window);
