(() => {
 const panel=document.getElementById('friendsPanel'),frame=document.getElementById('mainFriendsFrame');
 const notice=document.getElementById('mainFriendsNotice'),login=document.getElementById('mainFriendsLogin');
 if(!panel||!frame||!notice||!login)return;
 const origin='https://swgddcnyikzacxgvilvj.supabase.co';
 const routes=new Map([['/api/friends','list'],['/api/friends/wendy','wendy'],['/api/friends/sydney','sydney']]);
 const visible=()=>panel.style.display!=='none';
 const localStatus=(error,status)=>Response.json({error},{status});
 Object.defineProperty(window,'mainFriendsReadOnly',{value:true});
 Object.defineProperty(window,'standaloneBookshelfApi',{value:async(path,init)=>{
  if(!routes.has(path)||(init?.method&&init.method!=='GET'))return localStatus('This view is read-only.',405);
  try{
   const {data,error}=await bookshelfSupabase.auth.getSession();
   if(error||!data?.session?.access_token)return localStatus('Sign in to My Bookshelf first.',401);
   return await fetch(origin+'/functions/v1/main-bookshelf-friends/'+routes.get(path),{
    headers:{Authorization:'Bearer '+data.session.access_token},cache:'no-store',redirect:'error'});
  }catch{return localStatus('Could not load Friends’ Libraries. Try opening the tab again.',503);}
 }});
 function refresh(){
  if(!visible()||!session?.access_token){
   frame.hidden=true;
   if(frame.hasAttribute('src'))frame.removeAttribute('src');
   notice.hidden=!visible()||!!session?.access_token;
   return;
  }
  notice.hidden=true;frame.hidden=false;
  if(!frame.hasAttribute('src'))frame.src='./personal-shelf-test/friends/index.html?v=20261208-forest';
 }
 login.addEventListener('click',()=>openAuth('login'));
 const nav=document.getElementById('nav');
 new MutationObserver(refresh).observe(panel,{attributes:true,attributeFilter:['style']});
 document.addEventListener('bookshelf-session-change',()=>queueMicrotask(refresh));
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==frame.contentWindow||event.data?.kind!=='bookshelf-friends-height')return;
  const h=Number(event.data.height);if(Number.isFinite(h)&&h>0)frame.style.height=Math.min(100000,Math.max(32,Math.ceil(h)+2))+'px';
 });
 if(location.hash==='#friends')nav.querySelector('button[data-tab="friends"]')?.click();
 refresh();
})();
