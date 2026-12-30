async function hostControls25(){
 if(!state.user.head)return;
 dirty=false;nav(8);enable13();
 $('main').innerHTML=`<section class="hostWrap25"><div class="row between"><div><h1>Host Controls</h1><p>Access, connections and application settings.</p></div></div>
 <div class="hostGrid25">
 <div class="card"><h2>Employee access</h2><p>One reusable key per person. Deleting a key revokes all their activated browsers.</p>
 ${field('colleague','Colleague name')}${btn('invite','Create personal key','plus','primary spaced')}
 <div id="memberList25">Loading…</div></div>
 <div class="card"><h2>Host access</h2><p>Host keys grant access to this control panel as well as all office functions. Keep them private.</p>${field('hostName25','Host full name')}${btn('hostCreate25','Generate host key','plus','primary spaced')}<div id="hostList25" class="spaced">Loading host keys…</div></div>
 <div class="card"><h2>Connections</h2><p>Google Sheets, Drive, OfficeGPT, atlas and publishing settings.</p>${btn('openConnections','Manage connections','settings31','primary spaced')}</div>
 <div class="card">${mapping()}</div>
 <div class="card"><h2>Telegram notifications</h2><p>Connect Office-Dashboard and link each employee and task creator.</p>${btn('tgSetup26','Manage Telegram','people','primary spaced')}</div>
 <div class="card"><h2>Emitra Report Setting</h2><p>Choose the report headings visible in the eMitra directory. Search will still include every field.</p>${btn('emSettings25','Choose table columns','file','primary spaced')}</div>
 <div class="card"><h2>Fonts on this device</h2><p>Check font availability or load a local font for this session.</p>${btn('fontSetup','Manage fonts','','spaced')}</div>
 </div></section>`;
 on('openConnections',connectionsPanel);on('tgSetup26',telegram26);wireMap();on('fontSetup',fontDialog);on('emSettings25',emitraSettings25);
 function keyDialog(title,key,recipient){
  modal(title,`<p>Save this key securely for ${esc(recipient)}. Use it on any trusted browser. Hosts can reveal it again here.</p><textarea readonly rows="3" class="spaced" id="issued">${esc(key)}</textarea>${btn('copyKey','Copy key','','primary spaced')}`);
  on('copyKey',async()=>{$('issued').select();if(!document.execCommand('copy'))throw Error('Copy the selected text manually.');$('copyKey').textContent='Copied'});
  $('dialog').addEventListener('close',()=>{$('dialog').innerHTML=''},{once:true})
 }
 async function refresh(){
  state=await api('load');if(currentView===8)await hostControls25()
 }
 for(const [id,input,op] of [['invite','colleague','invite'],['hostCreate25','hostName25','hostCreate25']]){
  on(id,async()=>{
   const name=$(input).value.trim();if(!name)throw Error('Enter a full name.');
   const result=await api(op,{name,newKey:true});keyDialog('Personal key',result.key,name);await refresh()
  })
 }
 const target=$('hostList25');
 try{
  const list=await api('access29');
  if(target!==$('hostList25'))return;
  for(const role of ['employee','host']){
   const parent=role==='host'?target:$('memberList25');
   parent.innerHTML='';
   for(const x of list.filter(item=>item.kind===role)){
    const card=document.createElement('section'),n=x.sessions.length,actions=[];
    card.className='person29';
    const action=(op,label,prompt='',s=null)=>{
     const id='act29_'+list.indexOf(x)+'_'+actions.length;
     const perform=async()=>{
      const result=await api(op,{id:x.id,kind:x.kind,revision:op==='removePerson'?state.users.find(u=>u[0]===x.id)?.[4]:x.revision,keyVersion:x.keyVersion,session:s?.id||''});
      if(prompt&&!result.key)$('dialog').close();
      if(op==='reveal29')return keyDialog('Personal key',result,x.name);
      if(result.logout){await forget29();return login('Browser signed out.')}
      if(result.key)keyDialog('Personal key',result.key,x.name);
      else toast(({drop29:'Browser removed',delete29:'Key deleted',pause29:'Key revoked',restore29:'Key restored',removeHost30:'Host removed',removePerson:'Person removed'})[op]||'Access updated');
      await refresh()
     };
     actions.push(()=>on(id,()=>{
      if(!prompt)return perform();
      const mine=(s?s.current:x.sessions.some(b=>b.current))&&['drop29','pause29','delete29'].includes(op);
      modal(esc(label)+'?',`<p><b>${esc(x.name)}</b></p><p>${esc(prompt)}.</p>${mine?'<p><strong>This signs you out. Make sure you have another way to sign in.</strong></p>':''}<div class="actions29">${btn('cancel30','Cancel')+btn('apply30',label,'','primary')}</div>`);
      on('cancel30',()=>$('dialog').close());on('apply30',perform)
     }));
     return btn(id,label,'',['drop29','delete29','removePerson','removeHost30'].includes(op)?'danger29':'')
    };
    const manage=!x.active?action('issue29','Create key','Create a reusable key'):(
     (x.revealable?action('reveal29','Reveal key'):x.blocked?'':action('issue29','Replace old key','The original key was stored as a hash. Replace it with a revealable key and keep linked browsers signed in'))+
     (x.blocked?action('restore29','Restore','Restore this key'):action('pause29','Revoke','Suspend this key and sign out all browsers'))+
     action('delete29','Delete key','Permanently delete this key and sign out every browser. The person will remain'));
    card.innerHTML=`<strong>${esc(x.name)}</strong>${x.sessions.some(s=>s.current)?' <b style="color:#206a59;font-size:12px"> · Signed in</b>':''}<small>${x.blocked?'Revoked':x.active?'No expiry':'No key'} · ${n} browser${n===1?'':'s'}</small>
    <div class="actions29">${manage}${role==='employee'?action('removePerson','Remove person','Remove this person from access and Telegram mapping and sign out all browsers. Tasks, employee records and drafts will remain'):!x.active?action('removeHost30','Remove host','Remove this entry and its Telegram mapping. Creating the same name again will give it a new identity and will not transfer old tasks'):''}</div>
    ${x.sessions.map(s=>`<div class="browser29"><div>${esc(s.label)} ${s.current?'<b> · This browser</b>':''}<small>#${esc(s.id.slice(0,6))}${s.last?' · Last opened '+esc(new Date(s.last).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})):''}</small></div>${action('drop29','Remove browser','Sign out '+s.label+' #'+s.id.slice(0,6)+' and keep the key',s)}</div>`).join('')}`;
    parent.append(card);actions.forEach(bind=>bind())
   }
   if(!parent.children.length)parent.textContent='No people added yet.'
  }
 }catch(e){if(target===$('hostList25'))target.textContent=$('memberList25').textContent=e.message}

}

let emitra25=null,emSerial25=0,emQ25='',emSort25={key:'',dir:1};
const emGroup25=label=>{
 const key=String(label).toLowerCase();
 if(/(?:mobile|phone|email|contact|address|owner|operator|sso|person|नाम|मोबाइल)/i.test(key))return 'Contact & operator';
 if(/(?:district|block|village|ward|panchayat|tehsil|location|latitude|longitude|urban|rural|pin code|जिला|ग्राम)/i.test(key))return 'Location';
 if(/(?:lsp|service provider|agency|franchise|company)/i.test(key))return 'Service provider';
 if(/(?:status|active|transaction|date|registration|activation|pending|service|amount|rating|last|renewal)/i.test(key))return 'Activity & status';
 if(/(?:kiosk|emitra|e-mitra|code|id|name|type|category)/i.test(key))return 'Kiosk identity';
 return 'Other information'
};
