/* Keep the mobile book form in one scroll container, including Safari's native picker. */
(() => {
 const modal=document.getElementById('modal'), card=document.getElementById('modalCard');
 if(!modal||!card)return;
 const mobile=window.matchMedia('(max-width:700px)');
 const style=document.createElement('style');
 style.textContent=`@media (max-width:700px){
 #modal.show.book-editor-mobile{display:block!important;position:fixed;inset:0;height:100dvh;max-height:100dvh;overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior-y:contain;overflow-anchor:none;scroll-behavior:auto}
 #modal.show.book-editor-mobile>#modalCard{display:block;width:min(100%,620px)!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;margin:0 auto!important}
 #modal.show.book-editor-mobile #bookForm{height:auto;max-height:none;overflow:visible}
 #modal.show.book-editor-mobile #bookForm select,#modal.show.book-editor-mobile #bookForm input,#modal.show.book-editor-mobile #bookForm textarea{font-size:16px}
 }`;
 document.head.append(style);
 let form=null, anchor=null, revision=0;
 function reconcile(){
  const next=modal.classList.contains('show')?card.querySelector('#bookForm'):null;
  if(next===form)return;
  form=next;anchor=null;revision++;
  modal.classList.toggle('book-editor-mobile',!!form);
  if(form&&mobile.matches)modal.scrollTop=0;
 }
 const changes=new MutationObserver(reconcile);
 changes.observe(modal,{attributes:true,attributeFilter:['class']});
 changes.observe(card,{childList:true});
 reconcile();
 const dropdown=target=>mobile.matches&&target?.matches?.('#bookForm select')&&form?.contains(target);
 function remember(event){
  revision++;
  if(dropdown(event.target))anchor={field:event.target,top:modal.scrollTop};
  else anchor=null;
 }
 modal.addEventListener('pointerdown',remember,true);
 modal.addEventListener('touchstart',remember,{capture:true,passive:true});
 modal.addEventListener('touchmove',()=>{anchor=null;revision++;},{capture:true,passive:true});
 modal.addEventListener('wheel',()=>{anchor=null;revision++;},{capture:true,passive:true});
 modal.addEventListener('focusin',e=>{if(dropdown(e.target)&&anchor?.field!==e.target)remember(e);},true);
 modal.addEventListener('change',event=>{
  if(!dropdown(event.target))return;
  const top=anchor?.field===event.target?anchor.top:modal.scrollTop;
  const run=++revision, editing=form;
  const restore=()=>{
   if(run!==revision||editing!==form||!editing?.isConnected||!modal.classList.contains('show'))return;
   const target=Math.min(top,Math.max(0,modal.scrollHeight-modal.clientHeight));
   if(Math.abs(modal.scrollTop-target)>2)modal.scrollTop=target;
  };
  requestAnimationFrame(restore);
  // The iOS picker can adjust the viewport as its sheet dismisses.
  setTimeout(restore,90);
  setTimeout(restore,220);
 },true);
})();
