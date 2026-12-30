const EMITRA25_SHEET_='Emitra Report',EMITRA25_SETTING_='EMITRA25_COLUMNS';
function emKey25_(s){return String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')}
function emDecode25_(v){
 return String(v||'').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(whole,entity)=>{
  if(entity.startsWith('#')){
   const n=entity[1].toLowerCase()==='x'?parseInt(entity.slice(2),16):Number(entity.slice(1));
   return Number.isInteger(n)&&n>=0&&n<=0x10ffff?String.fromCodePoint(n):whole
  }
  return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[entity.toLowerCase()]??whole
 })
}
function emAttr25_(tag,key){return emDecode25_(tag.match(new RegExp('(?:^|\\s)'+key+'=(?:"([^"]*)"|\'([^\']*)\')'))?.slice(1).find(x=>x!==undefined)||'')}
function emText25_(xml){
 return [...String(xml||'').matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map(m=>emDecode25_(m[1])).join('')
}
function emStyles25_(xml){
 const custom=new Map();
 for(const m of xml.matchAll(/<(?:\w+:)?numFmt\b([^>]*)\/?\s*>/g))custom.set(Number(emAttr25_(m[1],'numFmtId')),emAttr25_(m[1],'formatCode'));
 const xfs=xml.match(/<(?:\w+:)?cellXfs\b[^>]*>([\s\S]*?)<\/(?:\w+:)?cellXfs>/)?.[1]||'';
 return [...xfs.matchAll(/<(?:\w+:)?xf\b([^>]*)>/g)].map(m=>{
  const id=Number(emAttr25_(m[1],'numFmtId')),format=custom.get(id)||'';
  const simple=format.replace(/"[^"]*"|\\.|\[[^\]]*\]/g,'');
  return {date:(id>=14&&id<=22)||[45,46,47].includes(id)||/[dy]/i.test(simple),time:[18,19,20,21,22,45,46,47].includes(id)||/[hs]/i.test(simple),zero:/^0{2,30}$/.test(format)?format.length:0,percent:[9,10].includes(id)||/%/.test(simple)}
 })
}
function emNumber25_(raw,style,epoch1904){
 const num=Number(raw);
 if(!style||!raw||!Number.isFinite(num))return raw;
 if(style.date&&num>=0&&num<2958466){
  const epoch=epoch1904?Date.UTC(1904,0,1):Date.UTC(1899,11,30);
  const dt=new Date(epoch+Math.round(num*86400000));
  const iso=dt.toISOString();return iso.slice(0,10).split('-').reverse().join('-')+(style.time?' '+iso.slice(11,19):'')
 }
 if(style.time&&!style.date&&num>=0&&num<1)return new Date(Math.round(num*86400000)).toISOString().slice(11,19);
 if(style.zero&&/^\d+$/.test(raw))return raw.padStart(style.zero,'0');
 if(style.percent)return String(Math.round(num*1000000)/10000)+'%';
 return raw
}
function emSheet25_(xml,shared,styles,epoch1904){
 const data=[];let cells=0;
 for(const match of xml.matchAll(/<(?:\w+:)?row\b[^>]*>([\s\S]*?)<\/(?:\w+:)?row>/g)){
  const row=[];let cursor=0;
  for(const c of match[1].matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)){
   const ref=emAttr25_(c[1],'r'),col=ref.match(/^([A-Z]+)\d+$/i)?.[1].toUpperCase();
   const index=col?[...col].reduce((n,k)=>n*26+k.charCodeAt(0)-64,0)-1:cursor;
   cursor=index+1;
   if(!c[2])continue;
   const value=emDecode25_(c[2].match(/<(?:\w+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/)?.[1]||'');
   const kind=emAttr25_(c[1],'t'),style=styles[Number(emAttr25_(c[1],'s'))];
   const str=kind==='s'?(shared[Number(value)]??''):kind==='inlineStr'?emText25_(c[2]):kind==='b'?(value==='1'?'TRUE':'FALSE'):kind==='n'||!kind?emNumber25_(value,style,epoch1904):value;
   if(str==='')continue;
   guard_(index>=0&&index<180&&str.length<=12000,'The workbook has too many columns or a cell is too large.');
   row[index]=str;
   guard_(++cells<=700000,'The workbook is too large for the office report.')
  }
  if(row.some(v=>v!==''&&v!==undefined))data.push(row);
  guard_(data.length<=15000,'Report exceeds 15,000 non-empty rows.')
 }
 return data
}
function emHeaderScore25_(row){
 const cells=row.filter(v=>v!==undefined&&String(v).trim()),keys=cells.map(emKey25_);
 const known=keys.filter(k=>/^(?:s(?:r|l)?no|serialnumber|sno|kiosk(?:code|id|name|status|type|address|owner|operator|mobile|location|category)?|emitra(?:code|id|name|status)?|lsp(?:name|code|id)?|district(?:name)?|block(?:name)?|tehsil(?:name)?|panchayat(?:name|samiti)?|grampanchayat(?:name)?|gp(?:name)?|village(?:name)?|ward(?:no|number|name)?|(?:operator|owner|person|contact)(?:name|number|mobile|details)?|mobile(?:no|number)?|email(?:id|address)?|status|address|transaction(?:s|count|amount)?|lasttransactiondate|activationdate|registrationdate|sso(?:id)?|latitude|longitude|pin(?:code)?|urbanrural)$/.test(k)).length;
 const unique=new Set(keys.filter(Boolean)).size;
 const text=cells.filter(v=>/[\p{L}]/u.test(v)).length;
 return {known,score:known*12+Math.min(unique,80)+text/cells.length*3,cells:cells.length,text}
}
function emTable25_(data){
 let candidate=null;
 for(let i=0;i<Math.min(40,data.length-1);i++){
  const m=emHeaderScore25_(data[i]);
  if(m.cells<3||m.text<2)continue;
  const after=data.slice(i+1,i+7);
  if(!after.some(r=>r.filter(x=>x!==undefined&&x!=='').length>=2))continue;
  const rank=m.score-i*.35;
  if(m.known>=2&&(!candidate||rank>candidate.rank))candidate={i,rank,known:m.known};
 }
 if(!candidate){
  const i=data.findIndex((row,i)=>i<30&&i<data.length-1&&emHeaderScore25_(row).cells>=3&&emHeaderScore25_(row).text>=2);
  if(i<0)return null;
  candidate={i,rank:1,known:0}
 }
 const header=data[candidate.i],rawRows=data.slice(candidate.i+1);
 const width=Math.max(header.length,...rawRows.map(r=>r.length));
 const fields=[],seen=new Map();
 for(let c=0;c<width;c++){
  if(!header[c]&&!rawRows.some(r=>r[c]!==undefined&&r[c]!==''))continue;
  const name=String(header[c]||'Column '+(c+1)).trim().slice(0,160)||'Column '+(c+1);
  const base=emKey25_(name)||'column'+(c+1),n=(seen.get(base)||0)+1;seen.set(base,n);
  fields.push({key:base+(n>1?'_'+n:''),label:name,index:c})
 }
 // Remove repeated headings but keep every actual record, including sparse rows.
 const records=rawRows.map(r=>fields.map(f=>String(r[f.index]??''))).filter(r=>r.some(x=>x!=='')&&!r.every((x,i)=>emKey25_(x)===emKey25_(fields[i].label)));
 if(!records.length)return null;
 return {headers:fields.map(({index,...f})=>f),rows:records,rank:candidate.rank+Math.min(records.length,500)*.01,headerRow:candidate.i+1}
}
function emParse25_(parts){
 const byName=new Map(parts.map(p=>[p.getName().replace(/^\//,''),p]));
 const xml=name=>byName.get(name)?.getDataAsString()||'';
 const sst=xml('xl/sharedStrings.xml'),styles=emStyles25_(xml('xl/styles.xml'));
 guard_(sst.length<=16000000,'Shared strings exceed the report size limit.');
 const shared=[...sst.matchAll(/<(?:\w+:)?si(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?si>/g)].map(m=>emText25_(m[1]));
 const wb=xml('xl/workbook.xml'),rels=xml('xl/_rels/workbook.xml.rels');
 const ids=new Map();
 for(const m of rels.matchAll(/<(?:\w+:)?Relationship\b([^>]*?)\/?\s*>/g)){
  const id=emAttr25_(m[1],'Id'),target=emAttr25_(m[1],'Target');
  const path=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'');
  if(/^xl\/worksheets\/[^/]+\.xml$/.test(path))ids.set(id,path)
 }
 let sheets=[...wb.matchAll(/<(?:\w+:)?sheet\b([^>]*?)\/?\s*>/g)].flatMap(m=>{
  const name=emAttr25_(m[1],'name'),state=emAttr25_(m[1],'state'),path=ids.get(emAttr25_(m[1],'r:id'));
  return path&&!['hidden','veryHidden'].includes(state)?[{name,path}]:[]
 });
 if(!sheets.length)sheets=[...byName.keys()].filter(n=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n)).map((path,i)=>({name:'Sheet '+(i+1),path}));
 guard_(sheets.length>0,'No worksheet was found. Choose an XLSX report.');
 const epoch1904=/date1904=["'](?:1|true)["']/.test(wb);let best=null,total=0;
 for(const sheet of sheets.slice(0,12)){
  const raw=xml(sheet.path);total+=raw.length;
  guard_(total<=36000000,'The expanded workbook is too large.');
  const table=emTable25_(emSheet25_(raw,shared,styles,epoch1904));
  if(table&&(!best||table.rank>best.rank))best={...table,sheet:sheet.name}
 }
 guard_(best&&best.headers.length&&best.rows.length,'Could not identify the report table. Use an XLSX with a header row and kiosk records.');
 return {headers:best.headers,rows:best.rows,sheet:best.sheet,headerRow:best.headerRow}
}
function emRead25_(book){
 const sheet=book.getSheetByName(EMITRA25_SHEET_);
 if(!sheet||!sheet.getLastRow())return null;
 const rows=sheet.getRange(1,1,sheet.getLastRow(),1).getValues().flat();
 guard_(rows[0]==='Office eMitra report v1','Check the eMitra Report sheet in My-Office.');
 return atDecode_(rows.slice(1).join(''))
}
function emDefaults25_(headers){
 const wanted=[/^(?:kiosk|emitra)(?:code|id|no|number)$/, /^(?:kiosk|emitra)(?:name|ownername)$/, /^(?:operator|owner|person)(?:name)?$/, /^(?:grampanchayat|panchayat|gp|village)(?:name)?$/, /^(?:kiosk|emitra)?status$/, /^(?:lsp)(?:name)?$/];
 const keys=[];
 for(const regex of wanted){const found=headers.find(h=>regex.test(h.key)&&!keys.includes(h.key));if(found)keys.push(found.key);if(keys.length===5)break}
 for(const h of headers)if(keys.length<Math.min(5,headers.length)&&!keys.includes(h.key)&&!/^(?:sno|srno|serialnumber|slno)$/.test(h.key))keys.push(h.key);
 return keys.length?keys:headers.slice(0,5).map(h=>h.key)
}
function emColumns25_(p,headers){
 let settings=null;try{settings=JSON.parse(p.getProperty(EMITRA25_SETTING_)||'null')}catch(e){}
 const selected=Array.isArray(settings)?settings.filter(key=>headers.some(h=>h.key===key)):[];
 return selected.length?selected:emDefaults25_(headers)
}
function emView25_(book,p){
 const report=emRead25_(book);
 return report?{...report,columns:emColumns25_(p,report.headers)}:{headers:[],rows:[],columns:[],rev:''}
}
function emRoute25_(op,a,user,book,p){
 private_(book);
 if(op==='emitraList25')return emView25_(book,p);
 const old=emRead25_(book);
 if(op==='emitraSettings25'){
  guard_(user.head,'Host access required.');
  guard_(old&&a.rev===old.rev,'The report changed. Reopen Emitra Report Setting.');
  guard_(Array.isArray(a.columns)&&a.columns.length>=1&&a.columns.length<=Math.min(12,old.headers.length)&&new Set(a.columns).size===a.columns.length&&a.columns.every(k=>old.headers.some(h=>h.key===k)),'Choose 1–12 available headings.');
  p.setProperty(EMITRA25_SETTING_,JSON.stringify(a.columns));return true
 }
 guard_(op==='emitraUpload25','Unknown report operation.');
 guard_((old?.rev||'')===a.rev,'Another person uploaded a newer report. Refresh before replacing it.');
 const name=clean_(a.name,220);
 guard_(/\.xlsx$/i.test(name)&&typeof a.data==='string'&&a.data.length<=11184812&&a.data.startsWith('UEs'),'Choose a valid XLSX file up to 8 MB.');
 let table;
 try{table=emParse25_(Utilities.unzip(Utilities.newBlob(Utilities.base64Decode(a.data),'application/zip')))}
 catch(e){if(String(e.message).startsWith('Office: '))throw e;guard_(false,'Could not read this XLSX. Save it as an unprotected Excel workbook and try again.')}
 const report={...table,rev:Utilities.getUuid(),name,updated:new Date().toISOString(),uploadedBy:user.name};
 guard_(JSON.stringify(report).length<=5200000,'Report exceeds the 5 MB data limit. Remove unrelated sheets or extra columns and try again.');
 const packed=atEncode_(report),chunks=Array.from({length:Math.ceil(packed.length/40000)},(_,i)=>[packed.slice(i*40000,(i+1)*40000)]);
 let sheet=book.getSheetByName(EMITRA25_SHEET_);
 if(!sheet)sheet=book.insertSheet(EMITRA25_SHEET_);
 const values=[['Office eMitra report v1'],...chunks];
 while(values.length<sheet.getLastRow())values.push(['']);
 // A single range write replaces the report; failed validation leaves the previous report untouched.
 write_(sheet,1,1,values);
 return {...report,columns:emColumns25_(p,report.headers)}
}
