function clearAccess29_(users,id,p){
 for(const row of users.filter(x=>x[0]===id)){
  if(row[4])p.deleteProperty('BROWSER29_'+row[4]);
  if(row[3]){p.deleteProperty('ISSUE29_'+row[3]);p.deleteProperty('BLOCK29_'+row[3])}
 }
}
// Credentials and browser management · Aditya Narayan Swami
function normalized29_(name){return String(name).normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()}
function unique29_(name,users,p,except=''){
 const k=normalized29_(name);
 guard_(k&&!/[\x00-\x1f\x7f]/.test(name),'Enter a full name.');
 const list=hosts18_(p).concat(members22_(users).map(([id,name])=>({id,name})),inactiveHosts29_(p));
 guard_(!list.some(x=>x.id!==except&&normalized29_(x.name)===k),'This name already exists. Select that person to manage their key.')
}
function inactiveHosts29_(p){
 return Object.entries(p.getProperties()).filter(([k])=>k.startsWith('EMPTY29_')).map(([,v])=>JSON.parse(v))
}
function makeKey29_(p){
 const nonce=Utilities.getUuid(),seed=Utilities.getUuid()+Utilities.getUuid();
 const key=derive29_(nonce,seed);
 p.setProperty('ISSUE29_'+hash_(key),JSON.stringify([nonce,seed]));
 return key
}
function derive29_(nonce,seed){
 return Utilities.computeHmacSha256Signature('Office-Dashboard/29/'+nonce,seed,Utilities.Charset.UTF_8).map(b=>('0'+(b&255).toString(16)).slice(-2)).join('')
}
function browser29_(p,digest,ua){
 const key='BROWSER29_'+digest;
 let m=JSON.parse(p.getProperty(key)||'null');
 const now=new Date().toISOString();
 if(!m)m={first:now};
 if(m.last&&Date.now()-Date.parse(m.last)<300000&&m.label)return;
 const s=String(ua||'').slice(0,600);
 if(s){
  const os=/iPhone|iPod/.test(s)?'iPhone':/iPad/.test(s)?'iPad':/Android/.test(s)?'Android':/Windows/.test(s)?'Windows':/Macintosh/.test(s)?'Mac':/Linux/.test(s)?'Linux':'Unknown device';
  const agent=/Brave/i.test(s)?'Brave':/Edg/i.test(s)?'Edge':/Firefox|FxiOS/.test(s)?'Firefox':/OPR\//.test(s)?'Opera':/Chrome|CriOS/.test(s)?'Chrome':/Safari/.test(s)?'Safari':'Browser';
  m.label=agent+' · '+os
 }
 m.last=now;p.setProperty(key,JSON.stringify(m))
}
function access29_(op,a,p,book,access,users,digest){
 const props=p.getProperties();
 const sessions=(ds)=>ds.map(d=>{
  const m=JSON.parse(props['BROWSER29_'+d]||'{}');
  return {id:hash_('browser:'+d),label:m.label||'Previously activated browser',first:m.first||'',last:m.last||'',current:d===digest}
 });
 const hosts=hosts18_(p,false,props).concat(inactiveHosts29_(p)).sort((a,b)=>a.name.localeCompare(b.name));
 const list=hosts.map(h=>{
  const hash=Object.keys(props).find(k=>k.startsWith('HOST18_')&&JSON.parse(props[k]).id===h.id)?.slice(7)||'';
  const ds=hash?Object.keys(props).filter(k=>k.startsWith('SESSION18_')&&props[k]===hash).map(k=>k.slice(10)).sort():[];
  return {kind:'host',id:h.id,name:h.name,hash,ds}
 });
 for(const [id,name] of members22_(users)){
  const rows=users.filter(r=>r[0]===id);
  const hash=rows.find(r=>['Personal','Invited'].includes(r[2]))?.[3]||'';
  list.push({kind:'employee',id,name,hash,ds:rows.filter(r=>r[2]==='Active').map(r=>r[4])})
 }
 const keyVersion=x=>hash_(JSON.stringify(['key30',x.kind,x.id,x.hash,!!props['BLOCK29_'+x.hash]]));
 const view=x=>({keyVersion:keyVersion(x),kind:x.kind,id:x.id,name:x.name,active:!!x.hash,blocked:!!props['BLOCK29_'+x.hash],revealable:!!props['ISSUE29_'+x.hash],sessions:sessions(x.ds),revision:hash_(JSON.stringify([x.kind,x.id,x.hash,x.ds,!!props['BLOCK29_'+x.hash]]))});
 if(op==='access29')return list.map(view);
 const x=list.find(x=>x.kind===a.kind&&x.id===a.id);
 guard_(x&&(view(x).revision===a.revision||(['delete29','drop29','reveal29'].includes(op)&&a.keyVersion===keyVersion(x))),'Browser access changed. Refresh Host Controls.');
 const host=x.kind==='host',hash=x.hash;
 if(op==='removeHost30'){
  guard_(host&&!hash&&!x.ds.length&&props['EMPTY29_'+x.id],'Delete the host key first.');
  p.setProperty('TG_LINKS26',JSON.stringify(links26_(p).filter(l=>l.key!=='host-'+x.id)));
  p.deleteProperty('EMPTY29_'+x.id);return {}
 }
 if(op==='reveal29'){
  const v=props['ISSUE29_'+hash];guard_(hash&&v,'This older key was saved as a hash only.');
  const key=derive29_(...JSON.parse(v));guard_(hash_(key)===hash,'Key verification failed.');return key
 }
 const disconnect=ds=>{
  if(host){
   for(const d of ds)p.deleteProperty('SESSION18_'+d)
  }else{
   for(let i=0;i<users.length;i++)if(users[i][0]===x.id&&users[i][2]==='Active'&&ds.includes(users[i][4]))write_(access,i+2,3,[['Revoked','','']])
  }
  for(const d of ds)p.deleteProperty('BROWSER29_'+d)
 };
 if(op==='drop29'){
  const d=x.ds.find(d=>hash_('browser:'+d)===a.session);
  guard_(d,'Browser already removed.');disconnect([d]);return {logout:d===digest}
 }
 if(op==='restore29'){guard_(hash&&view(x).blocked,'This key is not revoked.');p.deleteProperty('BLOCK29_'+hash);return {}}
 if(op==='pause29'||op==='delete29'){
  guard_(hash,'No active key.');
  p.setProperty('BLOCK29_'+hash,'1');disconnect(x.ds);
  if(op==='delete29'){
   if(host){
    p.setProperty('EMPTY29_'+x.id,JSON.stringify({id:x.id,name:x.name,count:0}));
    p.deleteProperty('HOST18_'+hash)
   }else{
    users.forEach((r,i)=>{if(r[0]===x.id&&['Invited','Personal'].includes(r[2]))write_(access,i+2,3,[['Revoked','','']])})
   }
   p.deleteProperty('ISSUE29_'+hash);p.deleteProperty('BLOCK29_'+hash)
  }
  return {logout:x.ds.includes(digest)}
 }
 guard_(op==='issue29'&&(!hash||(!view(x).revealable&&!view(x).blocked)),'Manage the existing key first.');
 unique29_(x.name,users,p,x.id);
 const key=makeKey29_(p),k=hash_(key);
 if(host){
  p.setProperty('HOST18_'+k,JSON.stringify({id:x.id,name:x.name,created:new Date().toISOString()}));
  if(hash){
   p.deleteProperty('HOST18_'+hash);
   for(const d of x.ds)if(p.getProperty('SESSION18_'+d)===hash)p.setProperty('SESSION18_'+d,k)
  }
  p.deleteProperty('EMPTY29_'+x.id)
 }else{
  const i=users.findIndex(r=>r[0]===x.id&&['Personal','Invited'].includes(r[2]));
  write_(access,i<0?access.getLastRow()+1:i+2,1,[[x.id,x.name,'Personal',k,'',new Date().toISOString()]])
 }
 return {key}
}
// Read only the schedule and the text of its associated notices. No subscriber fields.
