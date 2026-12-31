function home31(){
 dirty=false;nav(10);enable13();
 const now=new Date(),date=now.toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'}),hr=now.getHours();
 const name=state.user.name?.trim().split(/\s+/)[0];
 const actions=[['Create order','create',()=>create()],['Attendance','cal',pickAttendance],['Dispatch','mail',()=>dispatchHome17()],['Drafts','drafts',()=>drafts()],['My Office','office',profile],['File and Pratilipi Suchi','file',directory],['eMitra','office',emitraHome25],['To-Do','list',()=>$('todo26').click()],['Permanent employees','people',()=>$('permanent16').click()],['Contractual employees','people',()=>$('contract16').click()]];
 actions.push(['Kruti Dev/Unicode ⇄','type37',converter37,'Tools · Hindi · Mangal']);
 actions.push(['Calendar','cal',calendar46,'राजस्थान अवकाश'],['VC','vc46',vc46,'VC schedule']);if(state.atlas)actions.push(['Panchayat Atlas','atlas35',atlas35,'Villages · Gram panchayats · Map · पंचायत']);
 if($('ogOpen'))actions.push(['OfficeGPT','spark',()=>$('ogOpen').click()]);
 if(state.user.head)actions.push(['Host Controls','settings31',hostControls25]);
 $('main').innerHTML=`<section class="home31">
 <header><label>${icon('search31')}<input type="search" autocomplete="off" placeholder="Search tools, drafts and tasks" aria-label="Search tools, drafts and tasks" id="find31"></label><time>${date}</time><button id="theme31"></button></header>
 <div id="hits31" hidden></div>
 <div class="welcome31"><div><small>${hr<12?'Good morning':hr<17?'Good afternoon':'Good evening'}${name&&!['Office','Host'].includes(name)&&!(state.user.head&&!state.user.named)?', '+esc(name):''}</small><h1>Today at <br>the office</h1><button id="new31">Create order ${icon('arrow')}</button></div>
 ${['My office','Attendance','Dispatch'].map((t,i)=>`<button id="tile31${i}" class="tile31"><span>0${i+1}${icon('arrow')}</span><strong>${t}</strong>${art31(i)}</button>`).join('')}</div>
 <button id="atlas35"><span>${icon('atlas35')}</span><div><strong>Panchayat Atlas</strong><small>Explore the office area</small></div><svg class="terrain35" viewBox="0 0 310 88" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.2">${Array.from({length:10},(_,i)=>`<path style="--i43:${i}" transform="translate(${i*6},${i*5})" d="M0 28C45 -19 83 95 132 36S218 59 248 -12S307 43 315 41"/>`).join('')}</g><path fill="#ffbc19" stroke="#38252b" stroke-width="2" d="M180 68Q146 32 169 19A20 20 0 0 1 199 37Q196 50 180 68Z"/><circle cx="180" cy="34" r="6" fill="#38252b"/></svg><b>Explore map ${icon('arrow')}</b></button>
 <div class="streams31">${['Recent drafts','My open tasks'].map((t,i)=>`<section><header><h2>${t}</h2><button id="all31${i}">View all ${icon('arrow')}</button></header><div id="list31${i}" aria-live="polite"><p>Loading…</p></div></section>`).join('')}<div id="mini46" lang="hi"></div></div></section>`;
 month46($('mini46'),true);bindAppearance31();
 if(!state.atlas)$('atlas35').remove();on('atlas35',atlas35);on('new31',()=>create());on('all310',()=>drafts());on('all311',()=>$('todo26').click());
 [4,1,2].forEach((idx,i)=>on('tile31'+i,()=>actions[idx][2]()));
 const finder=$('find31'),hit=$('hits31'),sets=[[],[]];
 function rows(target,data,empty){
  if(!data.length){target.innerHTML='<p>'+empty+'</p>';return}
  target.innerHTML=data.map(([title,ic,fn,detail],i)=>`<button class="item31" id="${target.id}-${i}"><span>${icon(ic)}</span><div><strong>${esc(title)}</strong><small>${esc(detail||'Office tool')}</small></div>${icon('arrow')}</button>`).join('');
  data.forEach((item,i)=>on(target.id+'-'+i,item[2]))
 }
 function search(){
  const term=finder.value.trim().toLowerCase();
  hit.hidden=!term;
  if(term)rows(hit,actions.concat(...sets).filter(([title,,,detail])=>(title+' '+(detail||'')).toLowerCase().includes(term)),'No matching tools, drafts or tasks.')
 }
 on('find31',search,'input');on('find31',e=>{if(e.key==='Escape'){finder.value='';search()}if(e.key==='Enter'&&!hit.hidden)hit.querySelector('button')?.click()},'keydown');
 async function load(i){
  const dest=$('list31'+i);
  try{
   const data=await request15(i?'board':'list',i?{home:true}:{trash:false});
   if(dest!==$('list31'+i))return;
   
   sets[i]=i?data.tasks.filter(t=>!t.archived&&t.status!=='Completed').sort((a,b)=>b.updated.localeCompare(a.updated)).map(t=>[t.title,t.status==='Pending'?'clock31':'pen',async()=>{archive26=false;query26=filter26='';await boardHome26();const task=boardData26.tasks.find(x=>x.id===t.id);if(task&&currentView===9)edit26(task)},[t.status,t.list,data.staff.find(e=>e.uid===t.assignee)?.name].filter(Boolean).join(' · ')]):
   data.map(([key,title,dispatch,date,author,at,v,count,who])=>[title||'Untitled draft','file',async()=>{const d=await api('open',{id:key});if(finder===$('find31'))create(d)},[dispatch,who,date].filter(Boolean).join(' · ')]);
   rows(dest,sets[i].slice(0,4),i?'No open tasks assigned to you.':'No drafts saved yet.');search()
  }catch{dest.textContent='';dest.innerHTML=btn('retry31'+i,'Retry loading');on('retry31'+i,()=>load(i))}
 }
 load(0);load(1)
}

function nav(tab){
 if(life46){clearTimeout(tick46);document.removeEventListener('visibilitychange',life46);life46=null}
 
 detach19();
 if(tab!==0)delete $('main').dataset.view;
 flowObserver?.disconnect();
 currentView=tab;const u=state.user;
 const labels=['Create Order','Drafts','My Office','File and Pratilipi Suchi'];
 const links=labels.map((t,i)=>btn('nav'+i,t,['create','drafts','office','people'][i],i===tab?'on':'')).join('');
 const who=u.head&&!u.named?officeText(state.office,'officer',u.name):esc(u.name);
 $('nav').classList.toggle('rail31',tab===10);
 $('nav').innerHTML=`${brand}<button id="homeNav31" ${tab===10?'aria-current="page"':''}>${icon('home31')}Dashboard</button><div class="module"><button id="orderMenu" aria-controls="orderOptions" aria-expanded="false" aria-label="Orders">Orders ${icon('down')}</button><div class="popover" id="orderOptions" hidden>${links}</div></div>${teamMenu16(tab)}<button id="emitra25" ${tab===7?'aria-current="page"':''}>eMitra</button><button id="todo26" ${tab===9?'aria-current="page"':''}>To-Do</button><button id="vc46" ${tab===13?'aria-current="page"':''}>VC</button><div class="grow"></div><div class="module" id="toolsGroup37"><button id="tools37" aria-expanded="false" aria-label="Tools" ${tab===12||tab===14?'aria-current="page"':''}>Tools ${icon('down')}</button><div id="options37" class="popover" hidden>${btn('convert37','Kruti Dev/Unicode ⇄','type37')}${btn('calendar46','Calendar','cal')}</div></div>${demo?'<span id="demoLabel" class="badge">Preview</span>':btn('ogOpen','<span>OfficeGPT</span>','spark')}${u.head?`<button id="host25" aria-label="Host Controls" title="Host Controls" ${tab===8?'aria-current="page"':''}>Host Controls</button>`:''}<div class="identity"><button id="accountBtn" aria-label="Account" aria-expanded="false"><span class="avatar">${u.head&&!u.named&&state.office.languages&&mode(state.office,'officer')==='H'?officeText(state.office,'officer',u.name.slice(0,2)):esc(u.name.trim()[0]?.toUpperCase()||'O')}</span>${icon('down')}</button><div class="popover" id="profileDrop" hidden><div>${who}<small>${u.head?'Host':'Colleague'}</small></div><button id="switchTheme31"></button>${!demo&&u.head&&!u.named?btn('useNamed30','Use named host key'):''}${demo?'':btn('out','Sign out','logout')}</div></div>`;
 $('ogOpen')?.setAttribute('aria-label','OfficeGPT');
 const logo=$('nav').querySelector('.brand');
 logo.tabIndex=0;logo.setAttribute('role','button');logo.setAttribute('aria-label','Office Dashboard home');
 logo.onclick=()=>{if(canLeave())home31()};
 logo.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();logo.click()}};
 on('homeNav31',()=>logo.click());
 for(const [k,n] of Object.entries({tools37:'tool37',orderMenu:'drafts',staffNav:'people',dispatch16:'mail',emitra25:'office',todo26:'cal',vc46:'vc46',host25:'settings31'}))$(k)?.insertAdjacentHTML('afterbegin',icon(n).replace('<svg ','<svg class="railIcon31" '));
 bindAppearance31();
 $('nav'+tab)?.setAttribute('aria-current','page');
 on('ogOpen',()=>{closeMenus();officeChat()});
 if(tab>=0&&tab<=3)$('orderMenu').classList.add('on');
 on('todo26',()=>{closeMenus();if(canLeave()){archive26=false;query26=filter26='';return boardHome26()}});
 on('emitra25',()=>{closeMenus();if(canLeave())return emitraHome25()});
 on('host25',()=>{closeMenus();if(canLeave())return hostControls25()});
 on('vc46',()=>{closeMenus();if(canLeave())return vc46()});on('calendar46',()=>{closeMenus();if(canLeave())calendar46()});wireDrop('tools37','options37');on('convert37',()=>{closeMenus();if(canLeave())converter37()});
 on('orderMenu',()=>{const open=$('orderOptions').hidden;closeMenus();$('orderOptions').hidden=!open;$('orderMenu').setAttribute('aria-expanded',String(open))});
 wireDrop('accountBtn','profileDrop');
 on('attOpen',pickAttendance);
 wireTeam16();
 const go=[()=>create(),drafts,profile,directory];
 go.forEach((fn,i)=>on('nav'+i,()=>{closeMenus();if((i!==currentView||i===0)&&canLeave())return fn()}));
 on('useNamed30',()=>{
  if(!canLeave())return;
  closeMenus();
  modal('Use named host key',`<p>Enter your existing host key to switch this browser. Your current session will end only after verification.</p><label class="label" for="named30">Host key</label><input id="named30" type="password" autocomplete="off" spellcheck="false">${btn('switch30','Switch to my key','','primary spaced')}`);
  $('dialog').addEventListener('close',()=>{if($('named30'))$('named30').value=''},{once:true});
  on('switch30',async()=>{
   const key=$('named30').value.trim();
   await api('switch30',{key});
   $('dialog').close();await start()
  })
 });
 on('out',async()=>{if(!canLeave()||!confirm('This removes this browser’s access. To return, use your personal key.'))return;await api('logout');await forget29();login()});
 window.scrollTo(0,0)
}
function closeOrderMenu(){
 if(!$('orderOptions'))return;
 $('orderOptions').hidden=true;$('orderMenu').setAttribute('aria-expanded','false')
}
function closeMenus(){
 closeOrderMenu();
 for(const [key,id] of [['tools37','options37'],['staffNav','teamOptions16'],['manage16','categories16'],['accountBtn','profileDrop'],['pageBtn','layoutDrop'],['exportBtn','exportDrop']]){
  if($(id))$(id).hidden=true;$(key)?.setAttribute('aria-expanded','false')
 }
}
function wireDrop(key,id){
 $(key).setAttribute('aria-controls',id);
 on(key,()=>{const open=$(id).hidden;closeMenus();$(id).hidden=!open;$(key).setAttribute('aria-expanded',String(open))})
}
document.addEventListener('click',e=>{if(!e.target.closest('.module,.identity,.actionDrop'))closeMenus()});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  const open=document.querySelector('#nav [aria-expanded=true],.actionDrop [aria-expanded=true]');closeMenus();open?.focus()
 }
});
function rocker(label){
 return `<span class="recToggle"><button type="button" class="rocker" role="switch" aria-label="Hindi · ${esc(label)}"><b>HI</b><b>EN</b></button></span>`
}
function wireRocker(holder,initial,update){
 const button=holder.querySelector('button');
 function draw(m){
  holder.className='recToggle '+(m==='H'?'hi':'en');holder.dataset.mode=m;
  button.setAttribute('aria-checked',String(m==='H'));update(m)
 }
 draw(initial);button.onclick=()=>draw(holder.dataset.mode==='H'?'E':'H')
}
function entryFont(el,m){
 el.style.fontFamily=family(m);el.style.fontSize=m==='H'?'12pt':'10pt';el.spellcheck=m!=='H'
}
function directory(){return fileDirectory24()}
function recipients24(){
 dirty=false;nav(3);[KRUTI,'Times New Roman','Mangal'].forEach(available);
 $('main').innerHTML=`<div class="panel directoryPage"><div class="row between"><h1>File and Pratilipi Suchi</h1></div>${directoryTabs24(false)}<div class="row between spaced"><h2>प्रतिलिपि सूची</h2>${btn('dirSave','सहेजें','save','primary')}</div><div class="card directoryCard"><div class="row between"><h2>प्राप्तकर्ता</h2><small id="dirCount"></small></div><div id="recipients"></div>${btn('plusRecipient','प्राप्तकर्ता जोड़ें','plus')}</div></div>`;
 wireDirectoryTabs24();
 const rows=()=>[...$('recipients').children];
 function renumber(){
  rows().forEach((row,i)=>{
   row.firstElementChild.textContent=String(i+1).padStart(2,'0');
   row.querySelector('textarea').setAttribute('aria-label','प्राप्तकर्ता '+(i+1));
   row.querySelector('.plain').setAttribute('aria-label','प्राप्तकर्ता '+(i+1)+' हटाएँ')
  });
  $('dirCount').textContent='कुल '+rows().length
 }
 function add(value='',focus=false,language='H'){
  const row=document.createElement('div');row.className='dirRow';
  row.innerHTML=`<small></small><textarea rows="2" maxlength="800" placeholder="नाम, पद एवं कार्यालय">${esc(value)}</textarea>${rocker("प्राप्तकर्ता")}<button class="plain" title="हटाएँ">${icon('trash')}</button>`;
  const entry=row.querySelector('textarea');entry.oninput=setDirty;
  wireRocker(row.querySelector('.recToggle'),language,m=>{
   row.className='dirRow '+(m==='H'?'hi':'en');entryFont(entry,m);
   if(row.isConnected){setDirty();entry.focus()}
  });
  row.querySelector('.plain').onclick=()=>{row.remove();setDirty();renumber()};
  $('recipients').append(row);
  if(focus){renumber();setDirty();entry.focus()}
 }
 state.recipients.forEach((v,i)=>add(v,false,state.recipientModes?.[i]||'E'));renumber();
 on('plusRecipient',()=>add('',true));
 on('dirSave',async()=>{
  const entries=rows().filter(row=>row.querySelector('textarea').value.trim());
  const recipients=entries.map(row=>row.querySelector('textarea').value.trim());
  const recipientModes=entries.map(row=>row.querySelector('.recToggle').dataset.mode);
  if(new Set(recipients).size!==recipients.length)throw Error('सूची में एक ही प्रविष्टि दो बार है।');
  $('dirSave').disabled=true;
  try{await api('directory',{recipients,recipientModes});state=await api('load');recipients24();toast('प्रतिलिपि सूची सहेजी गई।')}
  finally{if($('dirSave'))$('dirSave').disabled=false}
 })
}


function directoryTabs24(files){
 return `<div class="directoryTabs24" role="group" aria-label="Directory">${btn('fileTab24','File register','file',files?'on':'')}${btn('recipientTab24','Pratilipi Suchi','people',files?'':'on')}</div>`
}
function wireDirectoryTabs24(){
 on('fileTab24',()=>{if(!document.querySelector('#fileTab24.on')&&canLeave())return fileDirectory24()});
 on('recipientTab24',()=>{if(!document.querySelector('#recipientTab24.on')&&canLeave())recipients24()})
}
async function fileDirectory24(){
 dirty=false;nav(3);
 $('main').innerHTML=`<div class="panel directoryPage"><div class="row between"><h1>File and Pratilipi Suchi</h1></div>${directoryTabs24(true)}
 <div class="card fileCard24"><div class="row between"><h2>File register</h2>${btn('saveFiles24','Save files','save','primary')}</div>
 <p>Map each subject to its full file number, without the dispatch number. The file number stays as entered, including its year. The next dispatch number comes from the current register.</p>
 <div class="fileGrid24 fileHeaders24"><span>Subject</span><span>Full file number / prefix</span><span></span></div>
 <div id="fileRows24" aria-live="polite">Loading…</div>${btn('plusFile24','Add file','plus')}</div></div>`;
 wireDirectoryTabs24();
 const rows=$('fileRows24');$('saveFiles24').disabled=true;$('plusFile24').disabled=true;
 const data=await api('fileList24');
 if(rows!==$('fileRows24'))return;
 state.files=data.files;
 rows.innerHTML='';
 const empty=()=>{if(!rows.children.length)rows.innerHTML='<p class="fileEmpty24">No files added yet.</p>'};
 function add(entry={},focus=false){
  rows.querySelector('.fileEmpty24')?.remove();
  const row=document.createElement('div');row.className='fileGrid24 fileRow24';
  row.innerHTML=`<input class="fileSubject24" aria-label="Subject" maxlength="100" placeholder="e.g. RajNET" value="${esc(entry.subject||'')}"><input class="filePrefix24" aria-label="Full file number" maxlength="180" spellcheck="false" autocapitalize="off" placeholder="F.1(1)/Department/Office/${officeYear25()}/" value="${esc(entry.prefix||'')}"><button class="plain" type="button" aria-label="Remove file" title="Remove file">${icon('trash')}</button>`;
  row.addEventListener('input',setDirty);
  row.querySelector('button').onclick=()=>{row.remove();setDirty();empty()};
  rows.append(row);
  if(focus){setDirty();row.querySelector('input').focus()}
 }
 data.files.forEach(f=>add(f));empty();
 $('saveFiles24').disabled=false;$('plusFile24').disabled=false;
 on('plusFile24',()=>add({},true));
 on('saveFiles24',async()=>{
  const files=[...rows.querySelectorAll('.fileRow24')].map(row=>({subject:row.querySelector('.fileSubject24').value.trim(),prefix:row.querySelector('.filePrefix24').value.trim()})).filter(f=>f.subject||f.prefix);
  if(files.some(f=>!f.subject||!f.prefix))throw Error('Complete the subject and full file number for each file.');
  saving=true;
  try{
   const result=await api('fileSave24',{files,revision:data.revision});state.files=result.files;
   dirty=false;toast('File register saved');await fileDirectory24()
  }finally{saving=false}
 })
}
function dispatchSuffix24(value){
 return String(value||'').match(/(?:^|\/)\s*(\d+(?:\s*[-–—]\s*\d+)?)\s*$/)?.[1]||''
}
function chosenFile24(value,files=state?.files||[]){
 return [...files].sort((a,b)=>b.prefix.length-a.prefix.length).find(f=>String(value||'').startsWith(f.prefix)&&/^\s*(?:\d+(?:\s*[-–—]\s*\d+)?)?\s*$/.test(String(value).slice(f.prefix.length)))
}
function fileDispatch24(prefix,number){
 return String(prefix||'').trim().replace(/\/+$/,'')+'/'+String(number||'').trim()
}
function fileOptions24(files){
 return '<option value="">Select subject</option>'+files.map(f=>`<option value="${esc(f.prefix)}">${esc(f.subject)}</option>`).join('')
}
function fileNumberLanguage24(no){
 return /^F\.[^/]+\//i.test(String(no))||chosenFile24(no)?'E':undefined
}
function fileYear25(value){
 const years=[...String(value||'').matchAll(/(?:^|\/)(20\d{2})(?=\/)/g)].map(m=>Number(m[1]));
 return years.at(-1)||null
}
// Office calendar · Aditya Narayan Swami
function officeYear25(){return year13()}
function dispatchPageYear25(){return officeYear25()}
function wireFileNumber24(d,fresh){
 const selector=$('subject24'),input=$('dispatch'),hint=$('fileHint24');
 let files=state.files||[],next='',nextYear=0,lastAuto=d.dispatch,serial=0;
 const active=()=>order===d&&currentView===0&&$('subject24')===selector;
 const selected=()=>chosenFile24(d.dispatch,files);
 const year=officeYear25;
 function draw(){
  selector.innerHTML=fileOptions24(files);selector.value=selected()?.prefix||'';
  if(!files.length)hint.textContent='No files configured. Add them in File and Pratilipi Suchi.';
  else if(fresh&&next&&nextYear===year()&&!selector.value&&!d.dispatch)hint.textContent='Next dispatch ('+nextYear+'): '+next;
  else if(selector.value)hint.textContent='Dispatch register · '+year();
  else hint.textContent='';
  selector.disabled=!files.length;
  input.classList.toggle('fileNumber24',!!fileNumberLanguage24(d.dispatch));
  $('copyDispatch').classList.toggle('fileNumber24',!!fileNumberLanguage24(d.copyDispatch))
 }
 function update(value){lastAuto=value;d.dispatch=input.value=value;paint();draw()}
 async function nextFor(y,apply=true){
  const run=++serial;
  try{
   const result=await api('dispatchNext',{year:y});
   if(!active()||run!==serial)return;
   next=String(result.next);nextYear=y;
   if(apply&&d.dispatch===lastAuto&&year()===y){
    const file=selected();
    if(file&&!dispatchSuffix24(d.dispatch))update(fileDispatch24(file.prefix,next));
    else if(!files.length&&d.dispatch===d.office.prefix)update(nextText17(d.office.prefix,next))
   }
   draw()
  }catch(e){if(active()&&run===serial)toast('Dispatch number unavailable for '+y+'. Check the register and enter it manually.')}
 }
 draw();input.addEventListener('input',draw);
 selector.addEventListener('change',()=>{
  const prefix=selector.value;
  if(!prefix){draw();return}
  const targetYear=year(),suffix=dispatchSuffix24(d.dispatch);
  update(fileDispatch24(prefix,suffix||(targetYear===nextYear?next:'')));setDirty();
  if(!suffix&&!dispatchSuffix24(d.dispatch))nextFor(targetYear)
 });
 const refresh=api('fileList24').then(r=>{
  if(!active())return;
  state.files=r.files;files=r.files;
  if(fresh&&d.dispatch===lastAuto&&!selected()){
   if(files.length&&d.dispatch.startsWith(d.office.prefix))update('');
   else if(!files.length&&!d.dispatch)update(d.office.prefix)
  }
  draw()
 }).catch(()=>{if(active())draw()});
 if(fresh)refresh.then(()=>{if(active())nextFor(year())})
}

function login(message=''){
 dirty=false;
 if(life46){clearTimeout(tick46);document.removeEventListener('visibilitychange',life46);life46=null}
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 $('nav').replaceChildren();$('main').replaceChildren();
 $('main').classList.remove('collapsed');delete $('main').dataset.view;
 window.officeSession29.signIn(message==='Sign in with an access key.'?'':message,async token=>{device=token;await start()})
}
function mapping(){return `<h2>Drive connection</h2><p>The private My-Office spreadsheet stores your records. If you move it, update its folder link here.</p>${field('folder','Google Drive folder URL',state.folder?'https://drive.google.com/drive/folders/'+state.folder:'')}${btn('connect',state.folder?'Update link':'Connect folder','', 'primary spaced')}`}
function wireMap(){on('connect',async()=>{if(!canLeave())return;if(state.folder&&!confirm('Update the folder link for this workbook?'))return;await api('map',{folder:$('folder').value});await start()})}
async function start(){
 setAppearance31(document.documentElement.dataset.appearance||appearance31());
 dirty=false;
 try{
  if(demo){try{preview=JSON.parse(localStorage.getItem(storage)||'{"orders":{}}')}catch{preview={orders:{}};toast('Storage is disabled. Saving needs a browser with local storage.')}}
  else if(!window.google?.script?.run){$('main').innerHTML='<div class="card signIn">Deploy Index.html with Code.gs or open the separate Office-Preview.html file.</div>';return}
  else {device=window.officeSession29?.token??localStorage.getItem(appKey);if(!device)return login()}
  state=await api('load');
  if(state.setup){$('nav').innerHTML=brand;$('main').innerHTML=`<div class="card signIn">${mapping()}</div>`;wireMap();return}
  home31()
 }catch(e){if(demo){$('main').textContent='Enable local storage to open this preview. '+e.message}else login(e.message)}
}
const sheetsMM={A4:[210,297],A3:[297,420],A5:[148,210],B5:[176,250],Letter:[215.9,279.4],Legal:[215.9,355.6],Executive:[184.15,266.7],Folio:[215.9,330.2]};
function pageSpec(d){
 const name=Object.hasOwn(sheetsMM,d.paperSize)?d.paperSize:'A4',land=d.orientation==='Landscape';
 const [w,h]=land?[...sheetsMM[name]].reverse():sheetsMM[name];
 const base=Number.isInteger(d.basePt)&&d.basePt>=8&&d.basePt<=28?d.basePt:12;
 return {name,land,w,h,base,tw:Math.round(w*1440/25.4),th:Math.round(h*1440/25.4)}
}
function scaledOffice(d){return {...d.office,documentPt:pageSpec(d).base}}
function copyMode(d,i){return d.copyModes?.[i]==='H'?'H':'E'}
const officeKeys='state name address email phone officer post unit prefix intro'.split(' ');
const slots={logoLeft:'Top-Left',logoCenter:'Top-Center',logo:'Top-Right'};
function mode(o,k){
 return o.languages?.[officeKeys.indexOf(k)]||(/[a-z]/i.test(o[k]||'')&&!/[\u0900-\u097f]/.test(o[k])||['email','phone'].includes(k)?'E':'H')
}
function family(m){return m==='H'?'"Kruti Dev 010",Mangal,sans-serif':'"Times New Roman",Mangal,serif'}
// One type scale for HTML, print and Word. Sizes are legacy points.
const fieldPoints={state:12,name:16,address:11,email:11,phone:11,prefix:12,date:12,officer:12,post:12,unit:12,intro:12};
function fieldStyle(o,k,value,forced){
 const language=forced||(o.languages?mode(o,k):'E');
 const font=language==='H'?KRUTI:/[\u0900-\u097f]/.test(value)?'Mangal':'Times New Roman';
 return {font,size:fieldPoints[k]+(o.documentPt||12)-12-(language==='H'?0:2)}
}
function officeText(o,k,v=o[k],forced){
 const {font,size}=fieldStyle(o,k,v,forced);
 return `<span style="font-family:'${font}',Mangal,serif;font-size:${size}pt">${esc(v)}</span>`
}
function dispatchLine(o,no,date){
 return `<span>${officeText(o,'prefix','Øekad & ','H')}${officeText(o,'prefix',no,fileNumberLanguage24(no))}</span><span>${officeText(o,'date','fnukad & ','H')}${officeText(o,'date',date,'E')}</span>`
}
function logo(src,pos='right'){return /^data:image\/(png|jpeg);base64,[a-z0-9+/=]+$/i.test(src)?`<img class="${pos}" alt="Office logo" src="${src}">`:''}
function profile(){
 dirty=false;nav(2);let o=state.office,logoData=Object.fromEntries(Object.keys(slots).map(k=>[k,o[k]||'']));
 const modes=Object.fromEntries(officeKeys.map(k=>[k,mode(o,k)]));
 for(const f of [KRUTI,'Times New Roman','Mangal'])available(f);
 const labels={state:'Government heading',name:'Office name',address:'Address',email:'Official email',phone:'IP phone',officer:'Officer name',post:'Designation',unit:'Office below signature',prefix:'क्रमांक का प्रारम्भिक भाग',intro:'प्रतिलिपि का प्रारम्भिक वाक्य'};
 $('main').innerHTML=`<div class="panel"><div class="row between"><h1>My Office</h1>${btn('update','Save settings','save','primary')}</div><div class="grid"><div><div class="card" id="fields"><h2>Letterhead & signature</h2><p>Changes apply to new orders. Saved drafts keep their own letterhead.</p><p>HI · Kruti Dev 010 &nbsp; / &nbsp; EN · Times New Roman. Switching changes the font and keeps your text.</p>
 ${officeKeys.map(k=>`<div id="row${k}"><div class="langLine"><label class="label" for="p${k}">${labels[k]}</label><button class="rocker" id="lang${k}" type="button" role="switch" aria-label="Hindi for ${labels[k]}"><b>HI</b><b>EN</b></button></div><input id="p${k}" value="${esc(o[k])}"></div>`).join('')}
 <h2 class="spaced">Letterhead logos</h2><p>Only a centre image adds space above the heading.</p><div class="logoGrid">${Object.entries(slots).map(([k,pos])=>`<section><strong>${pos}</strong><div id="sample${k}">${logo(logoData[k])}</div><input hidden type="file" id="upload${k}" accept="image/png,image/jpeg"><button id="pick${k}">Choose</button><button class="plain" id="remove${k}" ${logoData[k]?'':'hidden'}>Remove</button></section>`).join('')}</div></div>
 <div class="card"><h2>प्रतिलिपि सूची</h2><p>${state.recipients.length} प्राप्तकर्ता</p>${btn('editDir','सूची संपादित करें','people','spaced')}</div></div>
 </div></div>`;
 on('fields',()=>setDirty(),'input');on('editDir',()=>{if(canLeave())recipients24()});
 for(const k of officeKeys){
  function render(){
   const hi=modes[k]==='H',input=$('p'+k);
   $('row'+k).className=hi?'hi':'en';
   $('lang'+k).setAttribute('aria-checked',String(hi));
   input.style.fontFamily=family(modes[k]);input.lang=hi?'hi':'en';input.spellcheck=!hi
  }
  render();on('lang'+k,()=>{modes[k]=modes[k]==='H'?'E':'H';render();setDirty();$('p'+k).focus()})
 }
 signer13(modes);
 for(const k of Object.keys(slots)){
 const change=src=>{logoData[k]=src;$('sample'+k).innerHTML=logo(src);$('remove'+k).hidden=!src;setDirty()};
 on('remove'+k,()=>change(''));
 on('pick'+k,()=>$('upload'+k).click());
 on('upload'+k,async e=>{
  const f=e.target.files[0];if(!f)return;e.target.value="";
  const im=await createImageBitmap(f),cv=document.createElement('canvas'),scale=Math.min(1,340/im.width,180/im.height);
  cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale));
  const ctx=cv.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(im,0,0,cv.width,cv.height);
  const src=cv.toDataURL('image/jpeg',.85);if(src.length>44000)throw Error('Choose a simpler logo.');
  change(src)
 },'change');
 }
 on('update',async()=>{
  const office={...logoData,languages:officeKeys.map(k=>modes[k]).join('')};Object.keys(labels).forEach(k=>office[k]=$('p'+k).value.trim());
  if(!office.name||!office.officer||!office.post||!office.unit)throw Error('Complete the heading and signature.');
  await api('profile',{office});state=await api('load');profile();toast('Office settings saved')
 });
}
