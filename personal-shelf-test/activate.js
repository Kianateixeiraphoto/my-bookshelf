(() => {
 const secret=new URLSearchParams(location.hash.slice(1)).get('invite');
 const control=document.getElementById('activate');
 if(!secret||!/^[A-Za-z0-9_-]{16,256}$/.test(secret)){
  document.getElementById('invite-status').textContent='This link is missing its private invitation. Ask Kiana for a fresh link.';
  return;
 }
 // Never put the secret in an href or make a network request before a real click.
 control.hidden=false;
 control.addEventListener('click',()=>{
  control.disabled=true;
  const verify=new URL('https://swgddcnyikzacxgvilvj.supabase.co/auth/v1/verify');
  verify.search=new URLSearchParams({token:secret,type:'invite',redirect_to:'https://kianateixeiraphoto.github.io/my-bookshelf/personal-shelf-test/?mode=password'});
  history.replaceState(null,'',location.pathname);
  location.replace(verify.href);
 },{once:true});
})();
