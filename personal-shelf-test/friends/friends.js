import {renderChronicles} from './chronicles.js?v=20261208-reading-dates';
export async function mountFriends(root, api, {readOnly=false, iframe=false}={}) {
const by=id=>root.getElementById(id), get=async(url,init)=>{
 const res=await api(url,init);if(!res.ok){const err=Error();err.status=res.status;throw err;}return res.json();
};
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
let sharing, loaded, stamp=0, mode='shelf';
const summary=by('empty'), reader=by('reader'), share=by('share'), content=by('content'), notice=by('notice');
function shareLabel(){share.textContent=sharing?'Stop sharing my shelf':'Share my shelf';share.disabled=false;}
function render(){
 content.replaceChildren();if(!loaded)return;
 by('shelfBtn').setAttribute('aria-pressed',String(mode==='shelf'));by('chronBtn').setAttribute('aria-pressed',String(mode==='chron'));
 const {name,books}=loaded;
 if(mode==='chron'){const panel=el('section',undefined,'panel');panel.id='chronicles';content.append(panel);renderChronicles(panel,books,name,{coverFor:b=>b.cover});return;}
 const heading=el('h2',name+'’s Bookshelf');content.append(heading);
 for(const [key,label] of [['Currently Reading','Currently Reading'],['Want to Read','Want to Read'],['Finished','Already Read'],['DNF','Did Not Finish']]){
  const rows=books.filter(b=>b.reading_state===key), section=el('section',undefined,'panel'), grid=el('div',undefined,'shelf-grid');
  section.append(el('h3',label+' ('+rows.length+')'));
  if(!rows.length)section.append(el('p','No books here yet.','muted'));
  for(const b of rows){
   const card=el('article',undefined,'book'), body=el('div',undefined,'book-body'), badge=el('span','📖','book-cover cover-placeholder');
   let art=badge;
   if(b.cover){art=el('img',undefined,'book-cover');art.src=b.cover;art.alt='Cover of '+b.title;art.loading='lazy';art.onerror=()=>art.replaceWith(badge);}
   body.append(el('h4',b.title),el('p',b.author),el('p',[b.shared_rating?'★ '+b.shared_rating+' / 5':'',b.shared_favorite?'♥ Favorite':''].filter(Boolean).join(' · ')));
   card.append(art,body);grid.append(card);
  }
  section.append(grid);content.append(section);
 }
}
async function choose(){
 const seq=++stamp;loaded=null;render();by('controls').hidden=true;
 if(!reader.value)return;
 summary.hidden=false;summary.textContent='Loading shelf…';
 try{const data=await get('/api/friends/'+encodeURIComponent(reader.value));if(seq!==stamp)return;loaded=data;summary.hidden=true;by('controls').hidden=false;render();}
 catch{if(seq===stamp)summary.textContent='This shelf is not available right now.';}
}
share.onclick=async()=>{
 share.disabled=true;notice.textContent='Saving…';
 try{({sharing}=await get('/api/me/sharing',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({sharing:!sharing})}));notice.textContent=sharing?'Your shelf is shared with invited readers.':'Your shelf is private.';}
 catch{notice.textContent='Could not confirm the change. Reopen this tab to check before trying again.';return;}
 shareLabel();
};
reader.onchange=choose;
by('shelfBtn').onclick=()=>{mode='shelf';render();};
by('chronBtn').onclick=()=>{mode='chron';render();};
if(iframe){
 const shelfRoot=root.querySelector('main');
 const report=()=>parent.postMessage({kind:'bookshelf-friends-height',height:Math.ceil(shelfRoot.getBoundingClientRect().height)},location.origin);
 new ResizeObserver(report).observe(shelfRoot);report();
}
try{
 const data=await get('/api/friends');
 if(!readOnly){by('share-settings').hidden=false;sharing=data.sharing;shareLabel();}
 for(const f of data.friends){const option=el('option',f.name);option.value=f.slot;reader.append(option);}
 if(data.friends.length){by('reader-label').hidden=false;await choose();}
 else summary.textContent='Shared shelves will appear here when a friend chooses to share their Bookshelf.';
}catch(error){summary.textContent=error.status===401?'Sign in to My Bookshelf, then reopen this tab.':error.status===403?'This account has not been invited to view these shelves.':'Could not load Friends’ Libraries. Reopen the tab to try again.';}

}
if(window!==parent)await mountFriends(document,(path,init)=>parent.standaloneBookshelfApi(path,init),{readOnly:!!parent.mainFriendsReadOnly,iframe:true});
