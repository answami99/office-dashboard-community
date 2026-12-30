// Runtime configuration is private to this installation. Never return the property store.
function resourceId_(value,type){
 const raw=clean_(value,500);
 const pattern=type==='sheet'?/^(?:https:\/\/docs\.google\.com\/spreadsheets\/d\/)?([\w-]{10,150})(?:[\/#?].*)?$/:/^(?:https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/)?([\w-]{10,150})(?:[\/#?].*)?$/;
 const match=raw.match(pattern);
 guard_(match,'Use a Google '+type+' link or ID.');
 return match[1]
}
function recordsBook_(control,p){
 const id=p.getProperty('RECORDS_ID');
 if(!id)return control;
 const data=SpreadsheetApp.openById(id);
 private_(data);
 return data
}
// Keep the bound Access sheet authoritative. A new records store is opt-in at installation.
function initializeRecords_(id,control,p){
 guard_(!p.getProperty('RECORDS_ID')&&id!==control.getId(),'A separate workbook can only be connected once.');
 guard_(control.getSheets().length===4&&['Orders','Recipients','Access'].every(k=>control.getSheetByName(k).getLastRow()===1),'Connect before adding employees, recipients or records.');
 const target=SpreadsheetApp.openById(id),tabs=target.getSheets();
 private_(target);
 guard_(target.getOwner().getEmail()===control.getOwner().getEmail()&&tabs.length===1&&tabs[0].getLastRow()===0,'Choose an empty private workbook owned by the dashboard owner.');
 target.setSpreadsheetTimeZone('Asia/Kolkata');
 for(const name of ['Office','Orders','Recipients']){
  const src=control.getSheetByName(name);
  const dest=name==='Office'?tabs[0].setName(name):target.insertSheet(name);
  write_(dest,1,1,src.getRange(1,1,src.getLastRow(),HEADER_[name].length).getValues());
  dest.setFrozenRows(1)
 }
 SpreadsheetApp.flush();office_(target);
 p.setProperty('RECORDS_ID',id)
}
function connections_(op,a,p,control,user){
 guard_(user.head,'Host access required.');
 const keys=['OFFICE_ROOT','DISPATCH_ROOT','FONT_ROOT','FIRST_YEAR','VC_SHEET','VC_LOCATION','ATLAS_URL','SITE_ORIGIN','OFFICE_MODEL','BLOCK','DISTRICT','ATTENDANCE_TO','CALENDAR_ROOT'];
 const get=k=>p.getProperty(k)||'';
 if(op==='saveConnections'){
  const next={};
  for(const k of keys){
   if(!Object.prototype.hasOwnProperty.call(a,k))continue;
   const v=clean_(a[k],500);
   if(k.endsWith('_ROOT')){
    if(k==='CALENDAR_ROOT'&&!v){next[k]='';continue}
    const id=resourceId_(v,'folder');
    guard_(!DriveApp.getFolderById(id).isTrashed(),'Check the selected folder.');
    next[k]=id;continue
   }
   if(k==='VC_SHEET'&&v){
    const id=resourceId_(v,'sheet');
    guard_(id!==control.getId()&&id!==get('RECORDS_ID')&&SpreadsheetApp.openById(id).getSheetByName('RajVC Auto'),'Select the VC workbook with a RajVC Auto tab.');
    next[k]=id;continue
   }
   if(k==='FIRST_YEAR')guard_(/^20\d\d$/.test(v)&&Number(v)<=Number(Utilities.formatDate(new Date(),'Asia/Kolkata','yyyy')),'Check the first dispatch year.');
   if(k==='SITE_ORIGIN')guard_(!v||/^https:\/\/[a-z0-9-]+\.github\.io$/.test(v),'Enter your GitHub Pages origin without a path.');
   if(k==='ATLAS_URL')guard_(!v||/^https:\/\/[a-zA-Z0-9.-]+(?:\/[\w./%?#=&+-]*)?$/.test(v),'Enter a trusted HTTPS atlas URL.');
   if(k==='OFFICE_MODEL')guard_(!v||/^gemini-[\w.-]{1,70}$/.test(v),'Enter a Gemini model ID.');
   next[k]=v
  }
  const folders=['OFFICE_ROOT','DISPATCH_ROOT','FONT_ROOT','CALENDAR_ROOT'].map(k=>next[k]??get(k)).filter(Boolean);
  guard_(new Set(folders).size===folders.length&&!folders.includes(JSON.parse(get('MAPPING')).folder),'Use separate subfolders for each service.');
  if(a.secret){
   const key=clean_(a.secret,180);
   guard_(/^[\w-]{20,180}$/.test(key)&&!a.clearKey,'Check the Gemini key.');
   next.GEMINI_API_KEY=key
  }
  if(a.records)initializeRecords_(resourceId_(a.records,'sheet'),control,p);
  if(a.clearKey===true)p.deleteProperty('GEMINI_API_KEY');
  if(a.disconnectBot===true)for(const k of ['TG_TOKEN26','TG_NAME26','TG_LINKS26','TG_OFFSET26','TG_DONE26'])p.deleteProperty(k);
  if(Object.keys(next).length)p.setProperties(next)
 }
 return {settings:Object.fromEntries(keys.map(k=>[k,get(k)])),control:control.getId(),records:get('RECORDS_ID')||control.getId(),gemini:!!get('GEMINI_API_KEY'),bot:get('TG_NAME26')}
}
function calendarSource_(month,p){
 const id=p.getProperty('CALENDAR_ROOT');
 guard_(id&&/^\d{4}-(0[1-9]|1[012])$/.test(month),'Calendar unavailable.');
 const it=DriveApp.getFolderById(id).getFilesByName(month+'.webp');
 guard_(it.hasNext(),'Calendar page unavailable.');
 const f=it.next();guard_(f.getSize()<3000000&&!it.hasNext(),'Use one WebP per month under 3 MB.');
 return Utilities.base64Encode(f.getBlob().getBytes())
}
