// Bind to the private workbook and deploy as the owner.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Office Dashboard')
    .addItem('Set up new office', 'initializeOffice_')
    .addItem('Configure daily reminders', 'configureReminders_')
    .addItem('Generate host key', 'issueHeadKey_')
    .addItem('Manage host keys', 'manageHosts18_').addToUi();
}
// Reusable host credentials are administered from the private spreadsheet.
// Access rows store digests. New keys can be reproduced from private script properties.
function hostAdd18_(p,label,key){
 const name=clean_(label,60);
 guard_(name&&!/[\r\n]/.test(name)&&hex_(key),'Enter a host name.');
 const mapping=JSON.parse(p.getProperty('MAPPING')||'null');
 unique29_(name,mapping?rows_(SpreadsheetApp.openById(mapping.id).getSheetByName('Access'),6):[],p);
 const hash=hash_(key),id=Utilities.getUuid();
 guard_(!p.getProperty('HOST18_'+hash),'Choose another key.');
 const record={id,name,created:new Date().toISOString()};
 p.setProperty('HOST18_'+hash,JSON.stringify(record));
 return record
}
function hosts18_(p,recovery=false,props=p.getProperties()){
 const sessions={};
 for(const key of Object.keys(props))if(key.startsWith('SESSION18_'))sessions[props[key]]=(sessions[props[key]]||0)+1;
 const list=Object.keys(props).filter(k=>k.startsWith('HOST18_')).map(k=>({...JSON.parse(props[k]),count:sessions[k.slice(7)]||0}));
 if(recovery&&props.HEAD_DEVICE)list.push({name:'Original head browser',id:'legacy-active-'+hash_(props.HEAD_DEVICE),count:1});
 if(recovery&&props.HEAD_KEY_HASH)list.push({name:'Pending one-time head key',id:'legacy-pending-'+hash_(props.HEAD_KEY_HASH),count:0});
 return list
}
function hostDelete18_(p,id){
 const props=p.getProperties();
 for(const [key,part] of [['HEAD_DEVICE','active'],['HEAD_KEY_HASH','pending']]){
  if(props[key]&&id==='legacy-'+part+'-'+hash_(props[key])){p.deleteProperty(key);return true}
 }
 const found=Object.keys(props).find(k=>k.startsWith('HOST18_')&&JSON.parse(props[k]).id===id);
 guard_(found,'This key has already been deleted.');
 p.deleteProperty(found);p.deleteProperty('ISSUE29_'+found.slice(7));p.deleteProperty('BLOCK29_'+found.slice(7));
 for(const key of Object.keys(props))if(key.startsWith('SESSION18_')&&props[key]===found.slice(7)){p.deleteProperty(key);p.deleteProperty('BROWSER29_'+key.slice(10))}
 return true
}
function hostLock18_(work){
 const book=SpreadsheetApp.getActiveSpreadsheet(),p=PropertiesService.getScriptProperties();
 private_(book);
 const lock=LockService.getScriptLock();lock.waitLock(12000);
 try{
  const current=JSON.parse(p.getProperty('MAPPING')||'null');
  guard_(!current||current.id===book.getId(),'Use the connected My-Office workbook.');
  if(!current)connect_(String(book.getSheetByName('Office').getRange('B13').getValue()),p,book);
  return work(p)
 }finally{lock.releaseLock()}
}
function issueHeadKey_(){
 const ui=SpreadsheetApp.getUi();
 private_(SpreadsheetApp.getActiveSpreadsheet());
 const answer=ui.prompt('Generate host key','Enter this host’s unique full name. It grants full head access until you delete it. Existing keys stay active.',ui.ButtonSet.OK_CANCEL);
 if(answer.getSelectedButton()!==ui.Button.OK)return;
 const key=hostLock18_(p=>{const k=makeKey29_(p);hostAdd18_(p,answer.getResponseText(),k);return k});
 const html=HtmlService.createHtmlOutput('<style>body{font:15px/1.5 system-ui;color:#173d36}textarea{border:1px solid #bccfc9;padding:12px;width:100%;border-radius:8px;resize:none}button{background:#136050;color:white;padding:9px 18px;border:0;border-radius:8px}</style><p>Save this key securely. You can use it again until you delete it. Host Controls can reveal the key later.</p><textarea readonly rows="3" onclick="this.select()">'+key+'</textarea><p><button onclick="document.querySelector(\'textarea\').select();if(document.execCommand(\'copy\'))this.innerText=\'Copied\'">Copy key</button></p>').setHeight(230);
 ui.showModalDialog(html,'Your host key')
}
function manageHosts18_(){
 const ui=SpreadsheetApp.getUi(),list=hostLock18_(p=>hosts18_(p,true));
 if(!list.length){ui.alert('No host keys. Select Generate host key to add one.');return}
 const menu=list.map((v,i)=>(i+1)+'. '+v.name+' · '+v.count+' device(s)'+(v.created?' · '+v.created.slice(0,10):'')).join('\n');
 const answer=ui.prompt('Manage host keys',menu+'\n\nTo delete a key, enter its list number. Cancel to keep all keys.',ui.ButtonSet.OK_CANCEL);
 if(answer.getSelectedButton()!==ui.Button.OK)return;
 const target=list[Number(answer.getResponseText().trim())-1];
 if(!target){ui.alert('No matching number. Nothing changed.');return}
 if(ui.alert('Delete '+target.name+'?', 'All devices signed in with this key will lose access. Other keys will stay active.',ui.ButtonSet.YES_NO)!==ui.Button.YES)return;
 hostLock18_(p=>hostDelete18_(p,target.id));ui.alert('Host key deleted.')
}
function doGet(e) {
  const props=PropertiesService.getScriptProperties(),origin=props.getProperty('SITE_ORIGIN')||'';
  const embed=e?.parameter?.embed==='1'&&/^https:\/\/[a-z0-9-]+\.github\.io$/.test(origin);
  const slot=props.getProperty('OFFICE_SLOT');
  if(!slot)return HtmlService.createHtmlOutput('Complete office setup in the private workbook.');
  const page=HtmlService.createHtmlOutput(HtmlService.createHtmlOutputFromFile('Entry').getContent().replace('EMBED20',String(embed)).replace('SITE27',embed?origin:'').replace('SLOT27',slot))
    .setTitle('Office Dashboard').addMetaTag('viewport','width=device-width, initial-scale=1');
  if(embed)page.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  return page;
}
const FIELDS_ = 'state name address email phone officer post unit prefix intro logo'.split(' ');
const EXTRA_=['logoLeft','logoCenter','languages'];
const HEADER_ = {
  Office:['Field','Value','Use'], Recipients:['Recipient'],
  Orders:['ID','Title','Dispatch','Date','Author ID','Updated UTC','Version','Copies',...Array.from({length:8},(_,i)=>'Data '+(i+1))],
  Access:['ID','Name','Status','Key hash','Device hash','Created UTC']
};
function guard_(ok,message) { if (!ok) throw new Error('Office: '+message); }
function hash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s,Utilities.Charset.UTF_8)
    .map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');
}
function hex_(s) { return typeof s==='string' && /^[0-9a-f]{64}$/.test(s); }
function clean_(s,max) {
  guard_(typeof s==='string' && s.length<=max,'Check the length of your entry.');
  return s.trim();
}
function literal_(s) { return typeof s==='string' && /^[\s]*[=+\-@']/.test(s) ? "'"+s : s; }
function write_(sheet,row,col,values) {
  const extra=row+values.length-1-sheet.getMaxRows();
  if(extra>0) sheet.insertRowsAfter(sheet.getMaxRows(),Math.max(50,extra));
  sheet.getRange(row,col,values.length,values[0].length).setValues(values.map(r=>r.map(literal_)));
}
function rows_(sheet,n) {
  const len=sheet.getLastRow()-1;
  return len>0 ? sheet.getRange(2,1,len,n).getValues():[];
}
// The owner binds the open
// spreadsheet from its private menu. A folder link never selects an arbitrary book.
function private_(book) {
  guard_(book && DriveApp.getFileById(book.getId()).getSharingAccess()===DriveApp.Access.PRIVATE && book.getOwner()?.getEmail()===Session.getEffectiveUser().getEmail(),'Use the private My-Office workbook.');
  const owner=book.getOwner(),email=owner && owner.getEmail().trim().toLowerCase();
  // Sheets can include the owner in both lists. Reject every other or unidentified user.
  guard_(email && [...book.getEditors(),...book.getViewers()].every(u=>u.getEmail().trim().toLowerCase()===email),
    'Use the private My-Office workbook.');
}
function connect_(input,props,book) {
  const raw=clean_(input,500);
  const m=raw.match(/^(?:https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/)?([A-Za-z0-9_-]{10,})(?:[?#/].*)?$/);
  guard_(m,'Paste the My Office folder URL or ID.');
  private_(book);
  for(const name of Object.keys(HEADER_)){
    const sheet=book.getSheetByName(name),h=HEADER_[name];
    guard_(sheet && JSON.stringify(sheet.getRange(1,1,1,h.length).getValues()[0])===JSON.stringify(h),'Check the '+name+' tab and its headers.');
  }
  office_(book);
  write_(book.getSheetByName('Office'),13,1,[['folder','https://drive.google.com/drive/folders/'+m[1]]]);
  props.setProperty('MAPPING',JSON.stringify({folder:m[1],id:book.getId()}));
}
function office_(book){
  const fields=book.getSheetByName('Office').getRange(2,1,FIELDS_.length,2).getValues();
  guard_(fields.every((r,i)=>r[0]===FIELDS_[i]),'Restore the field names and sequence in Office.');
  const office={};
  fields.forEach(([k,v])=>office[k]=String(v));
  const sheet=book.getSheetByName('Office');
  const extra=rows_(sheet,2).slice(FIELDS_.length+1);
  EXTRA_.forEach((key,i)=>{
    const row=extra[i]||['',''];
    guard_(row[0]===key||(!row[0]&&!row[1]),'Check Office rows 14–16 before saving.');
    office[key]=String(row[1]);
  });
  const directory=rows_(book.getSheetByName('Recipients'),2).filter(r=>r[0]);
  return {office,recipients:directory.map(r=>String(r[0])),recipientModes:directory.map(r=>r[1]==='HI'?'H':'E')};
}
// Shared subject directory for activated users.
const FILE_REGISTER24_='File Register',FILE_HEADER24_=['Subject','File number prefix'];
function fileList24_(book){
 const sheet=book.getSheetByName(FILE_REGISTER24_);
 if(!sheet)return [];
 guard_(JSON.stringify(sheet.getRange(1,1,1,2).getValues()[0])===JSON.stringify(FILE_HEADER24_),'Check the File Register headers.');
 return rows_(sheet,2).filter(r=>r.some(v=>v!=='')).map(([subject,prefix])=>({subject:String(subject),prefix:String(prefix)}));
}
function fileSave24_(book,a){
 const before=fileList24_(book);
 guard_(a.revision===fileRevision24_(before),'The file register changed. Reopen File and Pratilipi Suchi before saving.');
 guard_(Array.isArray(a.files)&&a.files.length<=1000,'Check the file register.');
 const subjects=new Set(),prefixes=new Set();
 const next=a.files.map(f=>{
  const subject=clean_(f?.subject,100),raw=clean_(f?.prefix,180);
  guard_(subject&&raw&&!/[\u0000-\u001f\u007f]/.test(subject+raw),'Enter a subject and full file number on one line.');
  const stem=raw.replace(/(?:\s*\/)+\s*$/,'').trim();
  guard_(stem&&stem.length<=179,'Enter the full file number without the dispatch number.');
  const prefix=stem+'/',s=subject.toLowerCase(),p=prefix.toLowerCase();
  guard_(!subjects.has(s)&&!prefixes.has(p),'Each subject and file number must be unique.');
  subjects.add(s);prefixes.add(p);
  return {subject,prefix};
 });
 let sheet=book.getSheetByName(FILE_REGISTER24_);
 if(!sheet&&!next.length)return {files:next,revision:fileRevision24_(next)};
 if(!sheet){
  private_(book);sheet=book.insertSheet(FILE_REGISTER24_);
  write_(sheet,1,1,[FILE_HEADER24_]);
  sheet.setFrozenRows(1);
  sheet.setColumnWidth(1,230);sheet.setColumnWidth(2,420);
 }
 const values=next.map(f=>[f.subject,f.prefix]);
 while(values.length<sheet.getLastRow()-1)values.push(['','']);
 if(values.length)write_(sheet,2,1,values);
 return {files:next,revision:fileRevision24_(next)}
}
function fileRevision24_(files){return hash_(JSON.stringify(files))}
function fileInfo24_(book){const files=fileList24_(book);return {files,revision:fileRevision24_(files)}}
function allowed_(user,row){return !!user.id;} // Shared office drafts; route_ authenticates first.
function api(op,a,device) {
  // Read-only requests never queue behind a Drive operation. Writes remain serialized.
  let held=null;
  try{
    guard_(hex_(device),'Sign in with an access key.');
    const p=PropertiesService.getScriptProperties();
    if(op==='activate'&&hex_(a?.key)){
      const k=hash_(a.key),session='SESSION18_'+hash_('device:'+device);
      if(p.getProperty('BLOCK29_'+k))return {error:'This key has been revoked.'};
      if(p.getProperty('HOST18_'+k)){
        p.setProperty(session,k);
        if(!p.getProperty('HOST18_'+k)||p.getProperty('BLOCK29_'+k)){
          p.deleteProperty(session);
          return {error:'This host key was deleted.'}
        }
        browser29_(p,session.slice(10),a.ua);return {value:true}
      }
    }
    const read=['vc46','calPage46','access29','board','tgView','hostList25','emitraList25','fileList24','workspace20','load','font','dispatchList','dispatchNext','sweepPrint','contractList','sweeperDetails','staffIndex','staffList','staffOpen','aiAsk','aiHistory','aiRecord','aiReader','aiExtract'].includes(op);
    if(!read){
      const lock=LockService.getScriptLock();
      if(!lock.tryLock(op==='activate'?25000:12000))return {error:'Another update is in progress. Please try again.',retry:op==='activate'};
      held=lock
    }
    const result=route_(op,a||{},device,p);
    return {value:typeof result==='function'?result():result};
  } catch(e) {
    return {error:String(e.message).startsWith('Office: ')?e.message.slice(8):'Could not access the office workbook. Check permissions and the deployment.'};
  } finally {if(held)try{SpreadsheetApp.flush()}finally{held.releaseLock()}}
}
// Each person owns a single reusable key. Browser sign-out leaves it intact.
function members22_(users){
 const people=new Map();
 for(const [id,name,status,key,device] of users){
  if(!id)continue;
  if(!people.has(id))people.set(id,{id,name,count:0,key:'',pending:false});
  const m=people.get(id);
  if(status==='Personal')m.key=key;
  if(status==='Invited')m.pending=true;
  if(status==='Active'&&device)m.count++
 }
 return [...people.values()].map(m=>[m.id,m.name,m.key?'Reusable':m.pending?'Pending':m.count?'Legacy':'Revoked',m.count,
  hash_('revision:'+m.id+':'+users.filter(r=>r[0]===m.id&&['Personal','Invited','Active'].includes(r[2])).map(r=>r[3]||r[4]).join(':'))])
}
function route_(op,a,device,p) {
  guard_(hex_(device),'Sign in with an access key.');
  const digest=hash_('device:'+device),head=p.getProperty('HEAD_DEVICE');
  const mapping=JSON.parse(p.getProperty('MAPPING')||'null');
  if(op==='activate'){
    guard_(hex_(a.key),'Invalid or used key.');
    const k=hash_(a.key);guard_(!p.getProperty('BLOCK29_'+k),'This key has been revoked.');
    if(k===p.getProperty('HEAD_KEY_HASH')){
      p.setProperty('HEAD_DEVICE',digest);
      p.deleteProperty('HEAD_KEY_HASH');
      return true;
    }
    guard_(mapping,'Invalid or used key.');
    const sheet=SpreadsheetApp.openById(mapping.id).getSheetByName('Access');
    const rows=rows_(sheet,6);
    const i=rows.findIndex(r=>['Personal','Invited'].includes(r[2])&&r[3]===k);
    guard_(i>=0,'Invalid or deleted key.');
    const [uid,name,status]=rows[i];
    if(status==='Invited'){
      guard_(!rows.some(r=>r[0]===uid&&r[2]==='Personal'),'Use your current personal key.');
      write_(sheet,i+2,3,[['Personal']])
    }
    const prior=rows.find(r=>r[2]==='Active'&&r[4]===digest);
    guard_(!prior||prior[0]===uid,'Sign out of this browser first.');
    browser29_(p,digest,a.ua);
    if(!prior){
      const free=rows.findIndex(r=>r[0]===uid&&r[2]==='Revoked');
      write_(sheet,free<0?sheet.getLastRow()+1:free+2,1,[[uid,name,'Active','',digest,new Date().toISOString()]])
    }
    return true;
  }
  const hostHash=p.getProperty('SESSION18_'+digest);
  const viaHost=!!(hostHash&&p.getProperty('HOST18_'+hostHash)&&!p.getProperty('BLOCK29_'+hostHash));
  const named=viaHost?JSON.parse(p.getProperty('HOST18_'+hostHash)):null;
  const user=named?{head:true,id:'host-'+named.id,name:named.name,named:true}:{head:digest===head,id:'head',name:'Office head'};
  if(op==='switch30'){
    guard_(digest===head&&!viaHost&&hex_(a.key),'Enter your named host key.');
    const k=hash_(a.key);
    guard_(p.getProperty('HOST18_'+k)&&!p.getProperty('BLOCK29_'+k),'Enter an active named host key.');
    p.setProperty('SESSION18_'+digest,k);
    p.deleteProperty('HEAD_DEVICE');
    return true
  }
  if(op==='map'){
    guard_(user.head,'Head access required.');
    guard_(mapping,'Issue a head key from the workbook first.');
    connect_(a.folder,p,SpreadsheetApp.openById(mapping.id));
    return true;
  }
  if(!mapping){
    guard_(user.head,'Sign in with an access key.');
    return {user,setup:true};
  }
  if(user.head&&op==='workspace20'){private_(SpreadsheetApp.openById(mapping.id));return ()=>HtmlService.createHtmlOutputFromFile('Index').getContent().replace('SLOT27',p.getProperty('OFFICE_SLOT')).replace('PORTAL_ORIGIN',p.getProperty('SITE_ORIGIN')||'');}
  const control=SpreadsheetApp.openById(mapping.id),access=control.getSheetByName('Access');
  private_(control);
  const users=rows_(access,6);
  if(!user.head){
    const row=users.find(r=>r[2]==='Active' && r[4]===digest);
    guard_(row,'Sign in with an access key.');
    const activeKey=users.find(r=>r[0]===row[0]&&r[2]==='Personal')?.[3];
    guard_(!activeKey||!p.getProperty('BLOCK29_'+activeKey),'Sign in with an access key.');
    user.id=row[0];user.name=row[1];
  }
  if(op==='workspace20')return ()=>HtmlService.createHtmlOutputFromFile('Index').getContent().replace('SLOT27',p.getProperty('OFFICE_SLOT')).replace('PORTAL_ORIGIN',p.getProperty('SITE_ORIGIN')||'');
  if(op==='connections'||op==='saveConnections')return connections_(op,a,p,control,user);
  const book=recordsBook_(control,p);
  if(op==='vc46')return vcSchedule46_();
  if(op==='calPage46'){
   
   return calendarSource_(a.month,p)
  }
  if(['access29','issue29','pause29','restore29','delete29','reveal29','drop29','removeHost30'].includes(op)){
    guard_(user.head,'Host access required.');private_(book);
    return access29_(op,a,p,book,access,users,digest)
  }
  if(op==='removePerson'){
    guard_(user.head,'Host access required.');
    const person=members22_(users).find(x=>x[0]===a.id);
    guard_(person&&person[4]===a.revision,'Refresh employee access before removing this person.');
    clearAccess29_(users,a.id,p);
    write_(access,2,1,users.map(r=>r[0]===a.id?['','','','','','']:r));
    p.setProperty('TG_LINKS26',JSON.stringify(links26_(p).filter(l=>l.key!==a.id)));
    return true
  }
  if(['board','taskSave','taskDelete28','retryTask27','remind32','tgView','tgSync','tgConnect','tgLink'].includes(op)){
    return board26_(op,a,book,p,user,users,{key:user.id,label:user.name})
  }
  if(['dispatchList','dispatchNext','dispatchPut'].includes(op))return dispatch17_(op,a);
  if(op==='sweepPrint'){private_(book);return contractProfiles_(book,null,true)}
  if(['contractList','contractSave','sweeperDetails'].includes(op))return contractRoute_(op,a,user,book);
  if(['staffIndex','staffList','staffSave','staffOpen','staffPut','staffTrash','staffRestore'].includes(op))return atRoute_(op,a,user,book);
  if(['aiAsk','aiHistory','aiRecord','aiReader','aiExtract'].includes(op)){
    private_(book);
    // Do not hold the workbook lock during external requests.
    return ()=>officeGPT_(op,a,user.head?{...user,id:'head'}:user,book,p);
  }
  if(op==='font'){
    const fonts=['Kruti Dev 010','DevLys 010','Noto Sans Devanagari','Arimo','Tinos','Carlito'];
    guard_(fonts.includes(a.name) && typeof officeFont_==='function','Office font unavailable.');
    return officeFont_(a.name);
  }
  if(op==='logout'){
    p.deleteProperty('BROWSER29_'+digest);
    if(viaHost)p.deleteProperty('SESSION18_'+digest);
    else if(user.head)p.deleteProperty('HEAD_DEVICE');
    else write_(access,users.findIndex(r=>r[4]===digest)+2,3,[['Revoked','','']]);
    return true;
  }
  if(op==='fileList24')return fileInfo24_(book);
  if(op==='fileSave24')return fileSave24_(book,a);
  if(['emitraList25','emitraUpload25','emitraSettings25'].includes(op))return emRoute25_(op,a,user,book,p);
  if(['hostList25','hostCreate25','hostDelete25'].includes(op)){
    guard_(user.head,'Host access required.');
    if(op==='hostList25')return hosts18_(p);
    if(op==='hostDelete25'){guard_(!String(a.id).startsWith('legacy-'),'Use the private workbook.');return hostDelete18_(p,clean_(a.id,100))}
    unique29_(a.name,users,p);const key=makeKey29_(p);
    const item=hostAdd18_(p,a.name,key);
    return {item,key}
  }
  if(op==='load'){
    if(a.ua)browser29_(p,digest,a.ua);
    const data={...office_(book),atlas:p.getProperty('ATLAS_URL')||'',calendarSource:!!p.getProperty('CALENDAR_ROOT'),vcReady:!!p.getProperty('VC_SHEET'),files:fileList24_(book),attendanceTo:p.getProperty('ATTENDANCE_TO')||'',block:p.getProperty('BLOCK')||'',district:p.getProperty('DISTRICT')||''};
    if(user.head&&!named)user.name=data.office.officer || user.name;
    if(book.getSheetByName(AT_SHEET_)){
      private_(book);
      data.people=atRead_(book).staff.filter(e=>!e.archived).map(({uid,name,post,hiName,hiPost,head})=>({uid,name,post,hiName,hiPost,head}))
    }
    return {...data,user,...(user.head?{folder:mapping.folder,users:members22_(users)}:{})};
  }
  if(['profile','directory','invite','revoke'].includes(op)){
    if(['invite','revoke'].includes(op))guard_(user.head,'Host access required.');
    if(op==='profile'){
      const values=FIELDS_.map(k=>[clean_(a.office[k],k==='logo'?44000:450)]);
      guard_(values[1][0]&&values[5][0]&&values[6][0]&&values[7][0],'Complete the heading and signature.');
      const extras=EXTRA_.map((k,i)=>[k,clean_(a.office[k]??'',i===2?10:44000)]);
      guard_(!extras[2][1]||/^[HE]{10}$/.test(extras[2][1]),'Check language selections.');
      for(const [,src] of extras.slice(0,2))guard_(!src||/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(src),'Use a PNG or JPEG logo.');
      office_(book);
      guard_(!values[10][0]||/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(values[10][0]),'Use a PNG or JPEG logo.');
      write_(book.getSheetByName('Office'),2,2,values);
      write_(book.getSheetByName('Office'),14,1,extras);
    }else if(op==='directory'){
      guard_(Array.isArray(a.recipients)&&a.recipients.length<=1000,'Check recipient list.');
      const unique=new Map();
      a.recipients.forEach((entry,i)=>{
        const v=clean_(entry,800);
        if(v&&!unique.has(v))unique.set(v,a.recipientModes?.[i]==='H'?'HI':'EN');
      });
      const list=Array.from(unique);
      const sheet=book.getSheetByName('Recipients');
      while(list.length<sheet.getLastRow()-1)list.push(['','']);
      if(list.length)write_(sheet,2,1,list);
    }else if(op==='invite'){
      const name=clean_(a.name,100);
      if(!a.id)unique29_(name,users,p);
      const issued=a.newKey===true?makeKey29_(p):'';
      if(issued)a.hash=hash_(issued);
      guard_(name&&hex_(a.hash)&&!users.some(r=>r[3]===a.hash),'Enter a name and generate a fresh key.');
      const existing=a.id&&users.find(r=>r[0]===a.id);
      guard_(!a.id||existing,'Unknown colleague.');
      guard_(existing||!users.some(r=>String(r[1]).trim().toLowerCase()===name.toLowerCase()),'Choose the existing person or enter a distinct full name.');
      guard_(!existing||!users.some(r=>r[0]===a.id&&['Personal','Invited'].includes(r[2])),'Delete the existing key before creating another.');
      write_(access,access.getLastRow()+1,1,[[existing?existing[0]:Utilities.getUuid(),existing?existing[1]:name,'Personal',a.hash,'',new Date().toISOString()]]);
      if(issued)return {key:issued};
    }else{
      const person=members22_(users).find(r=>r[0]===a.id);
      guard_(person&&person[4]===a.revision,'Refresh the employee list before deleting this key.');
      clearAccess29_(users,a.id,p);
      const changes=users.map(r=>r[0]===a.id?['Revoked','','']:r.slice(2,5));
      write_(access,2,3,changes);
    }
    return true;
  }
  const orders=book.getSheetByName('Orders'),list=rows_(orders,8);
  // Keep the original author ID for ownership. Store the last saver separately.
  const headers=['Saved by','In trash'];
  const columns=orders.getMaxColumns();
  if(columns<18)orders.insertColumnsAfter(columns,18-columns);
  const oldHeaders=orders.getRange(1,17,1,2).getValues()[0];
  if(oldHeaders.every(v=>!v)){
    guard_(!list.length||orders.getRange(2,17,list.length,2).getValues().every(row=>row.every(v=>v==='')),'Keep columns Q and R in Orders clear for draft details.');
    write_(orders,1,17,[headers])
  }else guard_(headers.every((key,n)=>oldHeaders[n]===key),'Check the draft headers in Orders columns Q and R.');
  const meta=list.length?orders.getRange(2,17,list.length,2).getValues():[];
  if(op==='list'){
    const names=new Map(users.map(r=>[r[0],r[1]]));
    names.set('head','Office head');
    return list.flatMap((r,n)=>r[0]&&allowed_(user,r)&&!!meta[n][1]===(a.trash===true)
      ?[[...r.map(String),String(meta[n][0]||names.get(r[4])||'Unknown author'),!!meta[n][0]]]:[]
    ).sort((x,y)=>y[5].localeCompare(x[5]))
  }
  const i=list.findIndex(r=>r[0]===a.id),prev=list[i];
  guard_(!a.id || (prev&&allowed_(user,prev)),'Draft unavailable.');
  if(op==='trashDraft'||op==='restoreDraft'){
    const restore=op==='restoreDraft';
    guard_(a.id&&prev&&allowed_(user,prev)&&!!meta[i][1]===restore,'Draft unavailable.');
    guard_(Number(prev[6])===a.version,'This draft has changed. Refresh Drafts before continuing.');
    // One write also invalidates any still-open editor on another device.
    const row=orders.getRange(i+2,7,1,12).getValues()[0];
    row[0]=a.version+1;row[11]=restore?'':new Date().toISOString();
    write_(orders,i+2,7,[row]);
    return true
  }
  guard_(!prev||!meta[i][1],'This draft is in Trash. Restore it before editing.');
  if(op==='open'&&prev){
    const data=orders.getRange(i+2,9,1,8).getValues()[0].join('');
    const order=JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(data),'application/gzip')).getDataAsString());
    return {order,id:a.id,version:Number(prev[6])};
  }
  guard_(op==='save','Unknown operation.');
  guard_(!prev||Number(prev[6])===a.version,'A newer version exists. Reopen the draft before editing.');
  const d=a.order;
  guard_(d&&Array.isArray(d.copies)&&typeof d.body==='string'&&typeof d.annex==='string','Invalid draft.');
  guard_(d.copies.every(x=>typeof x==='string'&&x.length<=800) && [2,3].includes(d.lines),'Check the recipients and signature gap.');
  for(const field of ['copyDispatch','copyDate','kind'])clean_(d[field],250);
  for(const field of ['include','auto','sync','second','hasAnnex'])guard_(typeof d[field]==='boolean','Invalid draft setting.');
  // Letterhead and signature come from the office profile, never from a submitted role.
  const current=office_(book).office;
  if(prev){
    const old=orders.getRange(i+2,9,1,8).getValues()[0].join('');
    d.office=JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(old),'application/gzip')).getDataAsString()).office;
  }else d.office=current;
  const raw=JSON.stringify(d);
  guard_(raw.length<1000000,'Split this draft into smaller documents.');
  const encoded=Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(raw,'application/json')).getBytes());
  guard_(encoded.length<=320000,'Draft is too large. Reduce the table or logo size.');
  const id=prev?prev[0]:Utilities.getUuid(),version=prev?Number(prev[6])+1:1;
  const data=Array.from({length:8},(_,n)=>encoded.slice(40000*n,40000*(n+1)));
  const author=user.head&&!named?(atRead_(book).staff.find(x=>x.head&&!x.archived)?.name||'Office head'):user.name;
  write_(orders,prev?i+2:orders.getLastRow()+1,1,[[id,clean_(d.title,180),clean_(d.dispatch,200),clean_(d.date,60),prev?prev[4]:user.id,new Date().toISOString(),version,d.include?d.copies.length:0,...data,author,'']]);
  return {id,version,office:d.office};
}


