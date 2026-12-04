(() => {
 const root=document.getElementById('member-state');
 const initial=JSON.parse(root.textContent);
 root.remove();
 const allowed=new Set(['friends-preview-bookshelf-data-v6','friends-preview-bookshelf-books-to-buy-v1','friends-preview-bookshelf-books-to-buy-deleted-v1']);
 const data=new Map(Object.entries(initial.values??{}).filter(([k,v])=>allowed.has(k)&&typeof v==='string'));
 let version=initial.version??0, change=0, saved=0, controller=null, timer=null, conflict=false;
 const status=text=>{const node=document.getElementById('cloudStatus');if(node)node.textContent=text;};
 const recovery=(retry,download)=>{
  const retryBtn=document.getElementById('retrySaveBtn'), exportBtn=document.getElementById('downloadEditsBtn');
  if(retryBtn)retryBtn.hidden=!retry;
  if(exportBtn)exportBtn.hidden=!download;
 };
 async function flush(){
  if(controller){try{await controller;}catch{return false;}return saved===change?true:flush();}
  if(saved===change)return true;
  if(conflict){recovery(false,true);status('A newer version was saved on another tab or device. Export your unsaved edits before reloading.');return false;}
  if(initial.offline){saved=change;status('Saved in this session only. Export to keep a copy.');return true;}
  const mark=change;
  controller=(async()=>{
   status('Saving to your private shelf…');
   const response=await (window.standaloneBookshelfApi??fetch)('/api/me/workspace',{method:'PUT',cache:'no-store',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({version,values:Object.fromEntries(data)})});
   if(response.status===409){conflict=true;throw Error('A newer version was saved on another tab or device. Export your unsaved edits before reloading.');}
   const result=await response.json().catch(()=>({}));
   if(!response.ok||!Number.isSafeInteger(result.version))throw Error(result.error??'Could not save this change.');
   recovery(false,false);
   version=result.version;saved=mark;
   status(saved===change?'Saved to your private shelf':'More changes to save…');
  })();
  try{await controller;}catch(e){recovery(!conflict,true);status(e.message+' Your current edits are still in this tab.');return false;}
  finally{controller=null;}
  return saved===change?true:flush();
 }
 function changed(){
  change++;clearTimeout(timer);
  if(conflict){recovery(false,true);return;}
  status('Unsaved changes…');
  timer=setTimeout(()=>flush().catch(()=>{}),240);
 }
 const storage={
  getItem(k){return data.get(String(k))??null;},
  setItem(k,value){
   k=String(k);value=String(value);
   if(!allowed.has(k)||data.get(k)===value)return;
   data.set(k,value);changed();
  },
  removeItem(k){if(data.delete(String(k)))changed();},
  key(i){return [...data.keys()][i]??null;},
  get length(){return data.size;}
 };
 Object.defineProperty(window,'localStorage',{value:storage,configurable:false});
 Object.defineProperty(window,'privateMemberSave',{value:flush});
 Object.defineProperty(window,'privateMemberExport',{value:()=>{
  const content=JSON.parse(storage.getItem('friends-preview-bookshelf-data-v6')||'{"books":[],"fanfiction":[]}');
  for(const [field,key] of [['booksToBuy','friends-preview-bookshelf-books-to-buy-v1'],['booksToBuyDeleted','friends-preview-bookshelf-books-to-buy-deleted-v1']]){
   const raw=storage.getItem(key);if(raw!==null)content[field]=JSON.parse(raw);
  }
  return content;
 }});
 Object.defineProperty(window,'privateMemberPreview',{value:Object.freeze({name:typeof initial.name==='string'?initial.name:'Reader',offline:initial.offline===true})});
 if(!initial.offline)window.addEventListener('beforeunload',e=>{if(change!==saved){e.preventDefault();e.returnValue='';}});
})();
