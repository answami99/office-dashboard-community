// Annual folders are resolved inside the configured dispatch root.
function dispatchRange17_(value,filename=false){
 const m=String(value).trim().match(filename?/^(\d{1,6})(?:\s*(?:[-–—]|to)\s*(\d{1,6}))?(?!\d)/i:/^(\d{1,6})(?:\s*(?:[-–—]|to)\s*(\d{1,6}))?$/i);
 if(!m||!+m[1])return null;
 const from=+m[1],to=+(m[2]||m[1]);
 return to>=from?{from,to}:null
}
function dispatchRows17_(rows,files){
 const key=s=>String(s).toLowerCase().replace(/\s+/g,' ').trim();
 const items=files.map(f=>({id:f.id,name:f.name,...dispatchRange17_(f.name,true)})),used=new Set(),entries=[];
 let last=0;
 for(const row of rows){
  if(!row.some(Boolean))continue;
  const [no,address,purpose,remark,label,url]=row;
  // A few old number pairs were automatically converted to dates by Sheets.
  const dates=typeof no==='object'&&no?.getTime||Number(no)>40000&&Number(no)<50000;
  const range=dates?dispatchRange17_(label,true):dispatchRange17_(no);
  const id=String(url||label).match(/(?:\/d\/|[?&]id=)([\w-]{15,})/)?.[1];
  const direct=items.find(f=>f.id===id)||items.find(f=>key(f.name)===key(label));
  const candidates=range?items.filter(f=>f.from===range.from&&!used.has(f.id)):[];
  const file=direct||candidates.find(f=>f.to===range.to)||(candidates.length===1?candidates[0]:null);
  if(file)used.add(file.id);
  const record={...file,...range,address:String(address),purpose:String(purpose),remark:String(remark),registered:true};
  if(!file||!range)record.issue=!file?'PDF missing':'Check number';
  entries.push(record);last=Math.max(last,range?.to||file?.to||0)
 }
 const count=entries.length;
 for(const f of items){
  if(used.has(f.id))continue;
  const overlaps=entries.some(r=>r.from<=f.to&&r.to>=f.from);
  entries.push({...f,issue:overlaps?'Overlapping PDF':'No register entry'});
  last=Math.max(last,f.to||0)
 }
 entries.sort((a,b)=>(b.to||0)-(a.to||0));
 return {entries,count,pdfs:files.length,next:last+1}
}
function registerHeaders23_(headers){
 const [number,address,purpose,remark,file]=headers.map(v=>String(v).toLowerCase().replace(/&/g,'and').replace(/[\s.:\-_/()]+/g,''));
 return /^(?:dispatch|despatch)(?:no|number|numer|num|#)$/.test(number)&&address==='nameandaddress'&&purpose==='purpose'&&['remark','remarks'].includes(remark)&&file==='file'
}
// Annual register · Aditya Narayan Swami
function years27_(){
 const now=Number(Utilities.formatDate(new Date(),'Asia/Kolkata','yyyy'));
 const first=Number(PropertiesService.getScriptProperties().getProperty('FIRST_YEAR')||now);
 return Array.from({length:Math.max(1,now-first+2)},(_,i)=>first+i)
}
function folder27_(year,create){
 guard_(Number.isInteger(year)&&years27_().includes(year),'Choose a dispatch year.');

 const root=DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('DISPATCH_ROOT'));
 guard_(!root.isTrashed(),'Check the dispatch folder.');
 const it=root.getFoldersByName(String(year));
 if(!it.hasNext())return create?root.createFolder(String(year)).getId():'';
 const folder=it.next();
 guard_(!it.hasNext()&&!folder.isTrashed(),'Use one folder for this dispatch year.');
 return folder.getId()
}
function dispatchYear17_(year,create=false){
 const folder=folder27_(year,create),title='Dispatch Entry - '+year,years=years27_();
 if(!folder)return {sheet:null,end:0,title,view:{year,years,folder,book:'',...dispatchRows17_([],[])}};
 let all=[];
 try{
  let page='';
  do{
   const q=encodeURIComponent("'"+folder+"' in parents and trashed=false");
   const data=JSON.parse(driveFetch_('?supportsAllDrives=true&includeItemsFromAllDrives=true&pageSize=1000&fields=nextPageToken,files(id,name,mimeType)&q='+q+(page?'&pageToken='+encodeURIComponent(page):'')).getContentText());
   all.push(...data.files);page=data.nextPageToken
  }while(page)
 }catch(e){
  const iter=DriveApp.getFolderById(folder).getFiles();
  while(iter.hasNext()){const f=iter.next();if(!f.isTrashed())all.push({id:f.getId(),name:f.getName(),mimeType:f.getMimeType()})}
 }
 const books=all.filter(f=>f.name.trim()===title);
 guard_(books.length<=1&&(!books.length||books[0].mimeType==='application/vnd.google-apps.spreadsheet'),'Check the dispatch register in the year folder.');
 const book=books[0]?.id||'',sheet=book?SpreadsheetApp.openById(book).getSheets()[0]:null;
 let rows=[],end=0;
 if(sheet){
  end=sheet.getLastRow();
  const area=sheet.getRange(1,1,Math.max(1,end),5),values=area.getValues(),headers=values.shift();
  guard_(registerHeaders23_(headers),'Check columns A–E: Dispatch Number, Name & Address, Purpose, Remark, File.');
  const links=sheet.getRange(1,5,Math.max(1,end),1).getRichTextValues();
  rows=values.map((r,i)=>[...r,links[i+1][0]?.getLinkUrl()||''])
 }
 const files=all.filter(f=>f.mimeType==='application/pdf'||/\.pdf$/i.test(f.name)&&!f.mimeType.startsWith('application/vnd.google-apps.'));
 return {sheet,end,title,view:{year,years,folder,book,...dispatchRows17_(rows,files)}}
}
function dispatchForm17_(a){
 const {from,to}=a;
 guard_(Number.isInteger(from)&&Number.isInteger(to)&&from>=1&&to>=from&&to<=999999,'Enter a valid dispatch number or range.');
 const purpose=clean_(a.purpose,220),remark=clean_(a.remark,1500);
 guard_(purpose&&!/[\u0000-\u001f]/.test(purpose),'Enter a purpose on one line.');
 guard_(Array.isArray(a.addresses)&&a.addresses.length&&a.addresses.length<=150,'Enter the name and address.');
 const address=a.addresses.map(x=>clean_(x,1000));
 guard_(address.every(Boolean)&&address.join('\n').length<=40000,'Check each name and address.');
 const number=from===to?String(from):from+'-'+to;
 guard_(typeof a.pdf==='string'&&a.pdf.length<=16777216&&a.pdf.startsWith('JVBERi0'),'Select a signed PDF up to 12 MB.');
 const bytes=Utilities.base64Decode(a.pdf);
 guard_(bytes.length<=12582912&&String.fromCharCode(...bytes.slice(-2048)).includes('%%EOF'),'The PDF appears incomplete. Choose the signed file again.');
 return {number,purpose,remark,address:address.join('\n'),bytes,title:number+' - '+purpose+'.pdf'}
}
function dispatch17_(op,a){
 const year=op==='dispatchNext'?(a.year??Number(Utilities.formatDate(new Date(),'Asia/Kolkata','yyyy'))):a.year;
 const form=op==='dispatchPut'?dispatchForm17_(a):null;
 // api() holds the script lock through the live reread, upload and register write.
 let {sheet,end,title,view}=dispatchYear17_(year,!!form&&a.from===1);
 if(!form)return op==='dispatchNext'?{year,next:view.next}:view;
 guard_(a.from===view.next,'The next available number is '+view.next+'. Refresh the register and check your signed PDF.');
 guard_(!view.entries.some(e=>!e.from),'Check unnumbered entries in Drive before uploading.');
 const folder=DriveApp.getFolderById(view.folder);
 guard_(!folder.isTrashed(),'The dispatch folder is unavailable.');
 if(!sheet){

  const created=SpreadsheetApp.create(title);
  sheet=created.getSheets()[0];
  sheet.getRange(1,1,1,5).setValues([['Dispatch Number','Name & Address','Purpose','Remark','File']]).setFontWeight('bold').setBackground('#d8ebe4');
  sheet.setFrozenRows(1);
  [135,330,350,200,330].forEach((w,i)=>sheet.setColumnWidth(i+1,w));
  SpreadsheetApp.flush();
  DriveApp.getFileById(created.getId()).moveTo(folder);end=1
 }
 const row=end+1;
 if(row>sheet.getMaxRows())sheet.insertRowsAfter(end,50);
 const target=sheet.getRange(row,1,1,5);
 guard_(sheet.getLastRow()===end&&target.isBlank(),'The register changed. Refresh and try again.');
 const file=folder.createFile(Utilities.newBlob(form.bytes,'application/pdf',form.title));
 let writing=false;
 try{
  const rich=[form.number,form.address,form.purpose,form.remark,form.title].map((s,i)=>{
   const cell=SpreadsheetApp.newRichTextValue().setText(s);
   if(i===4)cell.setLinkUrl('https://drive.google.com/file/d/'+file.getId()+'/view');
   return cell.build()
  });
  guard_(sheet.getLastRow()===end&&target.isBlank(),'Register changed.');
  sheet.getRange(row,1).setNumberFormat('@');target.setWrap(true);
  writing=true;target.setRichTextValues([rich]);SpreadsheetApp.flush();
  return {id:file.getId(),number:form.number}
 }catch(e){
  try{
   if(!writing||target.isBlank()){file.setTrashed(true);guard_(false,'Register write failed. The new upload was rolled back. Refresh before retrying.')}
  }catch(err){if(String(err.message).startsWith('Office: '))throw err}
  guard_(false,'The PDF may already be saved. Check the folder and register before retrying.')
 }
}
function verifyDispatch17_(){
 const summary=years27_().map(year=>{const {view:v}=dispatchYear17_(year);return [v.year,v.pdfs,v.count,v.next,v.entries.filter(e=>e.issue).length]});
 console.log('Dispatch check '+JSON.stringify(summary))
}

// All report operations are behind the same activated-browser check as the office.
