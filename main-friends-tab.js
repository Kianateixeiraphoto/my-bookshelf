(() => {
 const panel=document.getElementById('friendsPanel'),host=document.getElementById('mainFriendsInline'),template=document.getElementById('mainFriendsTemplate');
 const notice=document.getElementById('mainFriendsNotice'),login=document.getElementById('mainFriendsLogin');
 if(!panel||!host||!template||!notice||!login)return;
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
 let mountedFor=null;
 function refresh(){
  const active=visible()&&!!session?.access_token;
  notice.hidden=!visible()||active;
  host.hidden=!active;
  if(!active){
   if(host.firstChild)host.replaceChildren();
   mountedFor=null;return;
  }
  const ownerId=session.user?.id??null;
  if(host.firstChild&&mountedFor===ownerId)return;
  mountedFor=ownerId;
  const view=document.createElement('div');
  const root=view.attachShadow({mode:'open'});
  root.append(template.content.cloneNode(true));
  host.replaceChildren(view);
  const load=async()=>{
   try{
    const {mountFriends}=await import('./personal-shelf-test/friends/friends.js?v=20261208-page-scroll');
    if(view.isConnected)await mountFriends(root,window.standaloneBookshelfApi,{readOnly:true});
   }catch{
    if(view.isConnected)root.getElementById('empty').textContent='Could not load Friends’ Libraries. Reopen the tab to try again.';
   }
  };
  void load();
 }
 login.addEventListener('click',()=>openAuth('login'));
 const nav=document.getElementById('nav');
 new MutationObserver(refresh).observe(panel,{attributes:true,attributeFilter:['style']});
 document.addEventListener('bookshelf-session-change',()=>queueMicrotask(refresh));
 if(location.hash==='#friends')nav.querySelector('button[data-tab="friends"]')?.click();
 refresh();
})();
