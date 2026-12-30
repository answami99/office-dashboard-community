const atCodes_={P:'Present',HC:'P ½ CL',A:'Absent',CL:'Casual leave',ML:'Medical leave',PL:'Paid / earned leave',EOL:'Extraordinary leave',RH:'Restricted holiday',OD:'On duty / deputation',OT:'On training',T:'Travel / office tour',ED:'Election duty',WFH:'Work from home',GH:'Government holiday',SAT:'Saturday',SUN:'Sunday'};
const atOff_=['SAT','SUN','GH'],atNote_=['OD','OT','T','ED'],atOther_=['ML','PL','EOL','RH'];
function atDays_(month){
 if(!/^(19|20|21)\d\d-(0[1-9]|1[012])$/.test(month))throw Error('Office: Choose a valid attendance month.');
 const [y,m]=month.split('-').map(Number),days=[];
 for(let time=Date.UTC(y,m-2,16);time<Date.UTC(y,m-1,16);time+=86400000){
  const day=new Date(time),iso=day.toISOString().slice(0,10),week=day.getUTCDay();
  days.push({iso,week,n:day.getUTCDate(),year:day.getUTCFullYear(),base:week===6?'SAT':week===0?'SUN':'P'})
 }
 return days
}
function atGrid_(d,uid){
 const days=atDays_(d.month),marks=days.map(x=>x.base),items=d.events.filter(e=>e.uid===uid||e.uid==='*');
 for(const x of items.filter(e=>e.uid==='*'))for(let i=x.a;i<=x.b;i++)marks[i]='GH';
 for(const x of items.filter(e=>e.uid!=='*'))for(let i=x.a;i<=x.b;i++)if(!atOff_.includes(marks[i]))marks[i]=x.code;
 const fixes=d.manual[uid]||{};
 return marks.map((v,i)=>fixes[i]||v)
}
function atCount_(month,codes){
 const days=atDays_(month),t={work:0,present:0,cl:0,byYear:{},other:{},all:{}};
 codes.forEach((v,i)=>{
  const y=days[i].year;
  if(!atOff_.includes(v))t.work++;
  t.present+=v==='HC'?.5:v==='P'?1:0;
  const cl=v==='HC'?.5:v==='CL'?1:0;t.cl+=cl;t.byYear[y]=(t.byYear[y]||0)+cl;
  if(atOther_.includes(v))t.other[v]=(t.other[v]||0)+1;
  t.all[v]=(t.all[v]||0)+1
 });
 return t
}
function atYear_(emp,year,history,through='9999-12'){
 const cfg=emp.years[year]||{quota:15,opening:0};
 let used=0;const types={};
 for(const entry of history){
  if(!entry.final||entry.month>=through)continue;
  const sum=entry.usage[emp.uid]?.[year];
  if(!sum)continue;
  for(const [key,n] of Object.entries(sum))types[key]=(types[key]||0)+n;
  used+=sum.CL||0
 }
 return {...cfg,used,types,balance:cfg.quota-cfg.opening-used}
}
function atUsage_(d){
 const days=atDays_(d.month),usage={};
 for(const emp of d.staff){
  const row=usage[emp.uid]={};
  atGrid_(d,emp.uid).forEach((code,i)=>{
   const year=days[i].year,obj=row[year]||(row[year]={});
   if(code==='HC'){obj.CL=(obj.CL||0)+.5;obj.P=(obj.P||0)+.5}
   else obj[code]=(obj[code]||0)+1
  })
 }
 return usage
}
function atNotes_(d){
 const out={};
 for(const e of d.events)if(atNote_.includes(e.code)&&e.note.trim()){
  const obj=out[e.uid]||(out[e.uid]={});obj[e.code]={text:e.note,hi:e.hi,rich:e.rich||''}
 }
 return out
}
function atOverlap_(events,days){
 const seen=new Set();
 for(const e of events)for(let i=e.a;i<=e.b;i++){
  if(e.uid!=='*'&&(days[i].base!=='P'||events.some(h=>h.uid==='*'&&h.a<=i&&i<=h.b)))continue;
  const id=e.uid+':'+i;if(seen.has(id))return i;seen.add(id)
 }
 return -1
}
function atSummary_(d,emp,history){
 const t=atCount_(d.month,atGrid_(d,emp.uid));
 t.years=Object.keys(t.byYear).map(y=>{
  const bal=atYear_(emp,y,history,d.month);
  return {year:y,quota:bal.quota,left:bal.balance-t.byYear[y],cl:t.byYear[y]}
 });
 return t
}
// All attendance writes pass through the existing authenticated script lock.
// The period row is also the leave ledger. Replacing a row cannot debit twice.
const AT_SHEET_='Staff records',AT_HEADER_=['Record','Revision','Status','Updated UTC','Leave by year','Last notes',...Array.from({length:12},(_,i)=>'Data '+(i+1))];
function atEncode_(x){
 const data=Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(x),'application/json')).getBytes());
 return 'v1:'+data
}
function atDecode_(v){
 guard_(typeof v==='string'&&v.startsWith('v1:'),'Check Staff records in My-Office.');
 return JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(v.slice(3)),'application/gzip')).getDataAsString())
}
function atRead_(book){
 const s=book.getSheetByName(AT_SHEET_);
 if(!s)return {s:null,rows:[],staff:[],history:[],revision:0};
 guard_(s.getRange(1,1,1,18).getValues()[0].join('|')===AT_HEADER_.join('|'),'The Staff records sheet has a different format.');
 const rows=rows_(s,6),seen=new Set(),history=[];
 let revision=0;
 for(const [key,v,status,at,u,m] of rows){
  guard_(!seen.has(key)&&Number.isInteger(v)&&v>0&&(key==='register'||(status==='Trash'&&/^trash-\d{4}-\d\d-\d+$/.test(key))||/^period-\d{4}-\d\d$/.test(key)),'Check the register and attendance rows.');
  seen.add(key);revision=Math.max(revision,v);
  if(key.startsWith('period-'))history.push({month:key.slice(7),final:status==='Final',at:String(at),usage:atDecode_(u),notes:atDecode_(m)})
 }
 const i=rows.findIndex(r=>r[0]==='register');
 const staff=i<0?[]:atDecode_(s.getRange(i+2,7,1,12).getValues()[0].join(''));
 return {s,rows,staff,history,revision}
}
function atPerson_(e){
 guard_(e&&/^[a-f0-9]{32,64}$/.test(e.uid),'Invalid employee reference.');
 const v={uid:e.uid,head:e.head===true,archived:e.archived===true,years:{}};
 for(const key of ['name','post','hiName','hiPost','number']){
  v[key]=clean_(e[key],120);guard_(v[key],'Enter both names, both posts and an employee ID.')
 }
 guard_(!/[\u0900-\u097f]/.test(v.hiName+v.hiPost),'Type Hindi using the Kruti Dev keyboard layout.');
 for(const [year,r] of Object.entries(e.years)){
  guard_(/^(19|20|21)\d\d$/.test(year)&&[r.quota,r.opening].every(n=>Number.isFinite(n)&&Number.isInteger(n*2)&&Math.abs(n)<=366)&&r.quota>=0,'Use whole or half days for leave balances.');
  v.years[year]={quota:r.quota,opening:r.opening}
 }
 guard_(!(v.archived&&v.head),'Select an active head.');
 return v
}
function atValidate_(data,staff,office,final){
 guard_(data&&typeof data.month==='string','Choose a month.');
 const days=atDays_(data.month),ids=new Set(staff.map(x=>x.uid));
 guard_(staff.length&&Array.isArray(data.staff)&&data.staff.length===staff.length&&staff.every((e,i)=>data.staff[i]?.uid===e.uid),'Employee list changed. Reopen this period.');
 const d={month:data.month,events:[],manual:{},staff,office,edits:{}};
 guard_(Array.isArray(data.events)&&data.events.length<=1200,'Check attendance ranges.');
 for(const v of data.events){
  guard_(v&&[v.a,v.b].every(x=>Number.isInteger(x)&&x>=0&&x<days.length)&&v.a<=v.b,'Check selected dates.');
  guard_(v.uid==='*'?v.code==='GH':ids.has(v.uid)&&[...atNote_,...atOther_,'CL','HC','WFH','A'].includes(v.code),'Invalid leave or duty type.');
  const note=clean_(v.note||'',1600);
  if(final&&atNote_.includes(v.code))guard_(note,'Add a note for each duty, training and travel entry.');
  d.events.push({a:v.a,b:v.b,uid:v.uid,code:v.code,note,hi:!!v.hi,rich:clean_(v.rich||'',24000)})
 }
 guard_(atOverlap_(d.events,days)<0,'Resolve overlapping date ranges.');
 for(const [uid,row] of Object.entries(data.manual)){
  guard_(ids.has(uid),'Unknown employee.');
  d.manual[uid]={};
  for(const [i,code] of Object.entries(row)){
   guard_(/^(0|[1-9]\d?)$/.test(i)&&+i<days.length&&typeof code==='string'&&Object.prototype.hasOwnProperty.call(atCodes_,code),'Invalid day status.');
   d.manual[uid][i]=code
  }
 }
 d.rich={};d.align={};
 for(const [k,v] of Object.entries(data.rich||{})){
  guard_(/^[a-zA-Z0-9_-]{1,85}$/.test(k)&&!['__proto__','constructor','prototype'].includes(k),'Invalid formatting key.');
  d.rich[k]=clean_(v,120000)
 }
 for(const [k,v] of Object.entries(data.align||{})){
  if(Object.prototype.hasOwnProperty.call(d.rich,k)&&['left','right','center','justify','start','end'].includes(v))d.align[k]=v
 }
 for(const [k,v] of Object.entries(data.edits)){
  guard_(/^[a-zA-Z0-9_-]{1,85}$/.test(k)&&!['__proto__','constructor','prototype'].includes(k),'Invalid letter field.');
  d.edits[k]=clean_(v,k==='bodyText14'?30000:3200)
 }
 for(const key of ['dispatch','date','to','subject','endNote'])d[key]=clean_(data[key],key==='endNote'?2500:600);
 if(final){
  guard_(d.date&&d.dispatch&&d.dispatch!==office.prefix&&d.to&&d.subject,'Complete the dispatch number, date, recipient and subject.');
  for(const e of staff){
   const codes=atGrid_(d,e.uid);
   codes.forEach((c,i)=>{
    if(atNote_.includes(c))guard_(d.events.some(v=>v.uid===e.uid&&v.code===c&&v.a<=i&&i<=v.b&&v.note)||d.edits['dayNote'+e.uid+'_'+i+'_'+c],'Add a note for '+e.name+' on '+days[i].iso+'.')
   })
  }
 }
 return d
}
function atRoute_(op,a,user,book){
 guard_(['staffIndex','staffList','staffOpen','staffSave','staffPut','staffTrash','staffRestore'].includes(op),'Unknown staff operation.');
 private_(book);
 const b=atRead_(book),{rows,staff,history,revision}=b;
 function visible(list){return list}
 function view(){return {staff:visible(staff),history,revision}}
 if(op==='staffIndex')return {revision,history:history.filter(h=>!h.final).map(({month,at})=>({month,at})),trash:rows.filter(r=>r[2]==='Trash').map(([id,,,at])=>({id,month:id.slice(6,13),at}))};
 if(op==='staffList')return {...view(),profiles:contractProfiles_(book)};
 if(op==='staffTrash'||op==='staffRestore'){
  atDays_(a.month);
  const restore=op==='staffRestore',key='period-'+a.month;
  const i=rows.findIndex(r=>r[0]===(restore?a.id:key));
  guard_(revision===a.revision&&i>=0,'Attendance changed. Refresh and try again.');
  guard_(restore?rows[i][2]==='Trash'&&a.id.startsWith('trash-'+a.month+'-'):rows[i][2]==='Draft','Only drafts can be moved.');
  guard_(!restore||!rows.some(r=>r[0]===key),'There is already an attendance record for this month.');
  const n=revision+1;
  write_(b.s,i+2,1,[[restore?key:'trash-'+a.month+'-'+n,n,restore?'Draft':'Trash',new Date().toISOString()]]);
  return {revision:n}
 }
 const key=op==='staffSave'?'register':'period-'+a.month;
 if(key!=='register')atDays_(a.month);
 const i=rows.findIndex(r=>r[0]===key);
 const old=i===-1?null:atDecode_(b.s.getRange(i+2,7,1,12).getValues()[0].join(''));
 if(op==='staffOpen'){
  const office=office_(book).office;
  if(old&&rows[i][2]==='Draft'){
   // Earlier versions cached every rendered field, including untouched defaults.
   for(const k of ['state','name','address','email','phone','officer','post','unit']){
    const field=(['officer','post','unit'].includes(k)?'sig':'hd')+k;
    if(old.edits?.[field]===old.office[k]&&old.office[k]!==office[k]){
     for(const map of [old.edits,old.rich,old.align])if(map)delete map[field]
    }
   }
   old.office=office
  }
  return {...view(),office,record:old}
 }
 guard_(a.revision===revision,'This register changed on another device. Reopen it before saving.');
 let payload,status,usage={},notes={};
 if(op==='staffSave'){
  guard_(Array.isArray(a.staff)&&a.staff.length<=200,'Check staff list.');
  payload=a.staff.map(e=>atPerson_(e));
  guard_(payload.filter(e=>e.head).length===1,'Choose one head of office.');
  guard_(new Set(payload.map(e=>e.uid)).size===payload.length&&new Set(payload.map(e=>e.number.toUpperCase())).size===payload.length,'Each employee must have a unique ID.');
  guard_(staff.every(x=>payload.some(e=>e.uid===x.uid)),'Archive former employees to preserve their history.');
  status='Employees';
 }else{
  guard_(op==='staffPut'&&a.record?.month===a.month&&typeof a.final==='boolean','Check attendance period.');
  guard_(rows[i]?.[2]!=='Final'||a.final&&a.revise===true,'A final period can only be replaced by a confirmed correction.');
  const roster=old?old.staff.map(x=>({...x,years:staff.find(e=>e.uid===x.uid).years})):staff.filter(e=>!e.archived);
  const office=rows[i]?.[2]==='Final'?old.office:office_(book).office;
  guard_(!a.record.office||Object.keys(office).every(k=>a.record.office[k]===office[k]),'My Office has changed. Reopen the attendance before saving.');
  payload=atValidate_(a.record,roster,office,a.final);
  payload.layout33=rows[i]?.[2]!=='Final'||!!old.layout33;status=a.final?'Final':'Draft';notes=atNotes_(payload);
  if(a.final)usage=atUsage_(payload)
 }
 const packed=atEncode_(payload),u=atEncode_(usage),m=atEncode_(notes);
 guard_(packed.length<=480000&&u.length<49000&&m.length<49000,'Shorten the notes or reduce logo sizes before saving.');
 if(!b.s){
  b.s=book.insertSheet(AT_SHEET_);write_(b.s,1,1,[AT_HEADER_])
 }
 write_(b.s,i<0?rows.length+2:i+2,1,[[key,revision+1,status,new Date().toISOString(),u,m,...Array.from({length:12},(_,n)=>packed.slice(n*40000,n*40000+40000))]]);
 if(op==='staffSave'){
  const h=payload.find(e=>e.head),prior=staff.find(e=>e.head),o=office_(book).office;
  if(!prior||prior.uid!==h.uid||[prior.name,prior.hiName].includes(o.officer)&&['name','hiName','post','hiPost'].some(k=>h[k]!==prior[k])){
   const modes=o.languages?o.languages.split(''):FIELDS_.slice(0,10).map(k=>['email','phone'].includes(k)||/[a-z]/i.test(o[k])&&!/[\u0900-\u097f]/.test(o[k])?'E':'H');
   if(!prior||prior.uid!==h.uid){modes[5]='H';modes[6]='H'}
   const officeSheet=book.getSheetByName('Office');
   write_(officeSheet,7,2,[[modes[5]==='H'?h.hiName:h.name],[modes[6]==='H'?h.hiPost:h.post]]);
   write_(officeSheet,16,1,[['languages',modes.join('')]])
  }
 }
 return {revision:revision+1,usage,notes}
}

// Contract profiles only. No monthly marks or leave ledger are stored.
function contractProfile_(role,v){
 guard_(['rajnet','rswan','sweeper'].includes(role)&&v,'Choose a contract position.');
 const name=clean_(v.name,100),hiName=clean_(v.hiName||'',140);
 guard_(name&&(!/[\r\n]/.test(name+hiName)),'Enter the employee name.');
 if(role==='sweeper'){
  guard_(hiName,'Enter the name in Kruti Dev.');
  return {name,hiName,agency:clean_(v.agency||'',180)}
 }
 const block=clean_(v.block,80),district=clean_(v.district,80);
 guard_(block&&district,'Enter the Panchayat Samiti and district.');
 return {name,hiName,block,district}
}
// Only the explicit head-only editor request returns the private fields.
function sweepDetails16_(source){
 const details={};
 for(const [key,max] of Object.entries({bank:100,branch:220,account:40,ifsc:11,mobile:24,agencyAddress:220})){
  details[key]=clean_(source?.[key]??'',max)
 }
 details.ifsc=details.ifsc.toUpperCase();
 guard_(!details.ifsc||/^[A-Z]{4}0[A-Z0-9]{6}$/.test(details.ifsc),'Enter an 11-character IFSC or leave it blank.');
 guard_(!details.account||/^[0-9A-Za-z-]+$/.test(details.account),'Check the account number and remove spaces.');
 guard_(!details.mobile||/^\+?[\d ()-]+$/.test(details.mobile),'Check the mobile number.');
 return details
}
function contractProfiles_(book,change,privateView=false){
 const title='Contract profiles',header=['Position','Revision','Profile'];
 let sheet=book.getSheetByName(title);
 if(sheet)guard_(sheet.getRange(1,1,1,3).getValues()[0].join('|')===header.join('|'),'Check the Contract profiles sheet.');
 const profiles={},rows=sheet?rows_(sheet,3):[];
 let details=sweepDetails16_({});
 for(const [role,rev,data] of rows){
  guard_(['rajnet','rswan','sweeper'].includes(role)&&!profiles[role]&&Number.isInteger(rev)&&rev>0,'Check contract profile rows.');
  const decoded=atDecode_(data);
  if(role==='sweeper'&&(privateView||change?.role==='sweeper'))details=sweepDetails16_(decoded.details);
  profiles[role]={...contractProfile_(role,decoded),rev}
 }
 if(privateView)return {details,rev:profiles.sweeper?.rev||0};
 if(change){
  const role=change.role,v=contractProfile_(role,change.profile),rev=profiles[role]?.rev||0;
  guard_(rev===change.rev,'This profile changed. Reopen Employees before saving.');
  if(role==='sweeper'&&change.details!==undefined)details=sweepDetails16_(change.details);
  if(!sheet){sheet=book.insertSheet(title);write_(sheet,1,1,[header])}
  const i=rows.findIndex(row=>row[0]===role);
  write_(sheet,(i<0?rows.length:i)+2,1,[[role,rev+1,atEncode_(role==='sweeper'?{...v,details}:v)]]);
  profiles[role]={...v,rev:rev+1}
 }
 return profiles
}
function contractRoute_(op,a,user,book){
 private_(book);
 guard_(['contractList','contractSave','sweeperDetails'].includes(op),'Unknown contract operation.');
 if(op==='sweeperDetails')return contractProfiles_(book,null,true);
 const profiles=contractProfiles_(book,op==='contractSave'?a:null);
 const h=atRead_(book).staff.find(e=>e.head&&!e.archived);
 return {profiles,office:office_(book).office,verifier:h?{name:h.name,post:h.post,hiName:h.hiName,hiPost:h.hiPost}:null}
}

// Dispatch is scoped to these two year folders. No folder, book or file ID comes from the form.
