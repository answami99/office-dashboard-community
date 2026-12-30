function vcSchedule46_(){
 const props=PropertiesService.getScriptProperties(),id=props.getProperty('VC_SHEET');
 if(!id)return [];
 const location=(props.getProperty('VC_LOCATION')||'').toLowerCase();
 const source=SpreadsheetApp.openById(id);
 function read(name,col,count){
  const sh=source.getSheetByName(name);
  if(!sh&&name!=='RajVC Auto')return [];
  guard_(sh,'The VC schedule is unavailable.');
  return sh.getLastRow()<2?[]:sh.getRange(2,col,sh.getLastRow()-1,count).getDisplayValues()
 }
 const iso=s=>String(s).trim().replace(/^(\d\d)[-\/](\d\d)[-\/](\d{4})$/,'$3-$2-$1');
 const records=new Map(),notices=new Map();
 for(const [kind,id,date,rev,body] of read('Telegram Messages',4,5)){
  if(!id||!body||!['NEW','CHANGED','CANCELLED'].includes(kind))continue;
  const text=body.split(/\r?\n/).filter(line=>!/^[^a-z]*automated message[^a-z]*$/i.test(line)).join('\n').trim();
  if(text)notices.set([id,iso(date),rev].join('|'),{text,kind})
 }
 function add(r,rev,status){
  const [id,ref,d,title,level,start,end,dept,host,chair,role,room,locations,people]=r.map(x=>String(x||'').trim());
  const date=iso(d);
  if(!id||!title||!/^\d{4}-\d\d-\d\d$/.test(date))return;
  const key=id+'|'+date,n=notices.get(key+'|'+rev),cancel=/cancel/i.test(status||r[14])||n?.kind==='CANCELLED';
  const fmt=t=>{const m=t.match(/^(\d{1,2}):(\d\d)$/);return m?((+m[1]%12||12)+':'+m[2]+(+m[1]<12?' AM':' PM')):t};
  const when=Utilities.formatDate(new Date(date+'T00:00:00Z'),'Asia/Kolkata','d MMM yyyy');
  const times=fmt(start)+'–'+fmt(end)+' IST';
  const fallback=cancel?'❌ VC Cancelled\n\n'+title+'\n'+when+' · '+times+'\n\nThis VC has been cancelled.':
    '📅 New VC\n\nTopic: '+title+'\nDepartment: '+(dept||host||'—')+'\nDate: '+when+'\nTime: '+times+'\nChairperson: '+(chair||'—')+'\nParticipants: '+(people||'—')+'\nVC rooms: '+(locations||'—')+'';
  const exact=n&&cancel===(n.kind==='CANCELLED');
  records.set(key,{date,title,start,end,department:dept||host,locations,cancel,exact:!!exact,message:exact?n.text:fallback})
 }
 for(const [id,date,rev,status,reason,seen,json] of read('VC History',1,7)){
  if(!/^Eligible:/i.test(reason))continue;
  let row;try{row=JSON.parse(json)}catch(e){continue}
  if(Array.isArray(row)&&(!location||/all.*bhq/i.test(row[12])||String(row[12]).toLowerCase().includes(location)))add(row,rev,status)
 }
 for(const row of read('RajVC Auto',1,15)){
  if(row[0]&&!records.has(row[0]+'|'+iso(row[2]))&&(!location||/all.*bhq/i.test(row[12])||String(row[12]).toLowerCase().includes(location)))add(row,'',row[14])
 }
 return Array.from(records.values()).sort((a,b)=>(a.date+a.start.padStart(5,'0')).localeCompare(b.date+b.start.padStart(5,'0')))
}
