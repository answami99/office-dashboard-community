function emNorm25(s){return String(s??'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim()}
function emTerms25(q){return emNorm25(q).split(/\s+/).filter(Boolean)}
function emSearch25(report,q){
 const terms=emTerms25(q);
 if(!terms.length)return report.rows.map((r,i)=>({i,matched:[],score:0}));
 const list=[];
 for(let i=0;i<report.rows.length;i++){
  const row=report.rows[i],values=row.map(emNorm25),found=terms.every(term=>values.some(v=>v.includes(term)));
  if(!found)continue;
  const matched=values.flatMap((v,j)=>terms.some(term=>v.includes(term))?[j]:[]);
  const full=emNorm25(q),score=matched.reduce((sum,j)=>sum+(values[j]===full?8:values[j].includes(full)?4:1),0);
  list.push({i,matched,score})
 }
 return list.sort((a,b)=>b.score-a.score||a.i-b.i)
}
function emMark25(value,q){
 const s=String(value??''),terms=emTerms25(q).sort((a,b)=>b.length-a.length);
 if(!terms.length)return esc(s);
 const regex=new RegExp(terms.map(t=>t.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&')).join('|'),'giu');
 let html='',last=0;
 for(const m of s.matchAll(regex)){html+=esc(s.slice(last,m.index))+'<mark>'+esc(m[0])+'</mark>';last=m.index+m[0].length}
 return html+esc(s.slice(last))
}
function emIdentity25(report,row){
 const keys=report.headers.map(h=>h.key);
 const index=patterns=>patterns.map(re=>keys.findIndex(k=>re.test(k))).find(i=>i>=0&&row[i])??-1;
 const name=index([/^(?:kiosk|emitra)(?:name|ownername)$/, /^(?:owner|operator|person)name$/, /^name$/]);
 const code=index([/^(?:kiosk|emitra)(?:id|code|number|no)$/, /^ssoid$/]);
 const status=index([/^(?:kiosk|emitra)?status$/]);
 const place=index([/^(?:village|grampanchayat|gp|panchayat)(?:name)?$/, /^block(?:name)?$/]);
 const title=row[name]||row[code]||row.find((v,i)=>v&&i!==0)||'Kiosk';
 return {title,code:code>=0?row[code]:'',status:status>=0?row[status]:'',place:place>=0?row[place]:'',nameIndex:name,codeIndex:code,statusIndex:status,placeIndex:place}
}
function emBadge25(value){
 const s=String(value??''),key=emNorm25(s);
 const tone=/^(?:active|approved|working|registered|enabled|operational|yes)$/.test(key)?'good':/^(?:inactive|disabled|suspended|blocked|closed|rejected|not active|no)$/.test(key)?'bad':'neutral';
 return '<span class="emBadge25 '+tone+'">'+esc(s||'—')+'</span>'
}
function emDate25(value){try{return new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(value))}catch{return '—'}}
async function emitraHome25(){
 const ticket=++emSerial25;
 dirty=false;nav(7);enable13();
 $('main').innerHTML='<section class="emWrap25"><div class="emLoading25" role="status">Loading eMitra report…</div></section>';
 try{
  const data=await api('emitraList25');
  if(ticket!==emSerial25||currentView!==7)return;
  emitra25=data;emQ25='';emSort25={key:'',dir:1};drawEmitra25()
 }catch(e){if(ticket===emSerial25&&currentView===7){$('main').innerHTML='<section class="emWrap25"><div class="card"><h1>eMitra</h1><p>'+esc(e.message)+'</p>'+btn('emRetry25','Retry')+'</div></section>';on('emRetry25',emitraHome25)}}
}
function drawEmitra25(){
 const r=emitra25,has=!!r.rev;
 $('main').innerHTML=`<section class="emWrap25">
  <div class="emTop25"><div><h1>eMitra directory</h1><p>${has?'Latest uploaded kiosk status report':'Upload the latest kiosk status report to create your directory.'}</p></div><div class="row"><button id="emReload25" title="Refresh report">Refresh</button>${btn('emUpload25',has?'Upload new report':'Upload report','plus','primary')}</div></div>
  ${has?`<div class="emSummary25"><div><small>Kiosks in report</small><strong>${r.rows.length.toLocaleString('en-IN')}</strong></div><div><small>Last updated</small><b>${esc(emDate25(r.updated))}</b><span>${esc(r.uploadedBy||'Office')}</span></div><div class="emSource25"><small>Source workbook</small><b title="${esc(r.name)}">${esc(r.name)}</b><span>${esc(r.sheet||'')} · ${r.headers.length} fields</span></div></div>
  <div class="emSearch25"><label for="emQuery25"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.7"/><path d="m16 16 5 5"/></svg><input id="emQuery25" type="search" placeholder="Search all kiosk fields" autocomplete="off" value="${esc(emQ25)}"><button id="emClear25" type="button" hidden>Clear</button></label><span id="emResult25" role="status"></span></div><div id="emBody25"></div>`:`<div class="emEmpty25"><div>${icon('file')}</div><h2>No kiosk report yet</h2><p>Upload an Excel (.xlsx) kiosk status report. Every field will be searchable and available in each kiosk's details.</p>${btn('emFirst25','Choose Excel file','plus','primary')}</div>`}
 </section>`;
 on('emUpload25',emUpload25);on('emFirst25',emUpload25);on('emReload25',emitraHome25);
 if(!has)return;
 on('emQuery25',e=>{emQ25=e.target.value;drawEmRows25()},'input');
 on('emClear25',()=>{$('emQuery25').value=emQ25='';drawEmRows25();$('emQuery25').focus()});
 drawEmRows25()
}
function drawEmRows25(){
 if(!$('emBody25'))return;
 const r=emitra25,q=emQ25.trim(),selected=r.columns.map(key=>r.headers.findIndex(h=>h.key===key)).filter(i=>i>=0),results=emSearch25(r,q);
 if(!q&&emSort25.key){
  const i=r.headers.findIndex(h=>h.key===emSort25.key);
  if(i>=0)results.sort((a,b)=>String(r.rows[a.i][i]).localeCompare(String(r.rows[b.i][i]),undefined,{numeric:true,sensitivity:'base'})*emSort25.dir)
 }
 const list=results;
 $('emClear25').hidden=!q;
 $('emResult25').textContent=q?results.length+' matching kiosk'+(results.length===1?'':'s')+' · searched all '+r.headers.length+' fields':r.rows.length+' kiosks · select a kiosk for full details';
 const root=$('emBody25');
 if(!list.length)root.innerHTML='<div class="emEmpty25"><h2>No matching kiosks</h2><p>Try a shorter name, kiosk number, location or another search term.</p></div>';
 else if(q){
  root.innerHTML='<div class="emCards25">'+list.map(hit=>{
   const row=r.rows[hit.i],who=emIdentity25(r,row),identity=new Set([who.nameIndex,who.codeIndex,who.statusIndex,who.placeIndex]),matches=hit.matched.filter(i=>!identity.has(i));
   // Search results show all matching fields, including fields hidden in the main table.
   const high=[...new Set([...matches,...selected.filter(i=>!identity.has(i)&&!matches.includes(i)).slice(0,2)])];
   return `<button type="button" class="emCard25" data-em-index="${hit.i}"><span class="emCardHead25"><span><strong>${emMark25(who.title,q)}</strong><small>${[who.code,who.place].filter(Boolean).map(v=>emMark25(v,q)).join(' · ')}</small></span>${who.status?emBadge25(who.status):''}</span><span class="emMatch25">${high.map(i=>`<span class="${hit.matched.includes(i)?'found':''}"><small>${esc(r.headers[i].label)}${hit.matched.includes(i)&&!selected.includes(i)?' · match':''}</small><b>${emMark25(row[i]||'—',q)}</b></span>`).join('')}</span><span class="emOpen25">View full details ${icon('arrow')}</span></button>`
  }).join('')+'</div>'
 }else{
  root.innerHTML=`<div class="emSort28"><label for="sort28">Sort by</label><select id="sort28"><option value="">Report order</option>${selected.map(i=>`<option value="${esc(r.headers[i].key)}" ${emSort25.key===r.headers[i].key?'selected':''}>${esc(r.headers[i].label)}</option>`).join('')}</select><button id="reverse28" aria-label="Reverse sort order" ${emSort25.key?'':'disabled'}>${emSort25.dir>0?'↑':'↓'}</button></div><div class="emTable25"><table><thead><tr>${selected.map(i=>`<th scope="col"><button data-em-sort="${esc(r.headers[i].key)}">${esc(r.headers[i].label)} ${emSort25.key===r.headers[i].key?(emSort25.dir>0?'↑':'↓'):''}</button></th>`).join('')}<th scope="col" class="emOpenCell25"><span class="emSr25">Details</span></th></tr></thead><tbody>${list.map(hit=>{
   const row=r.rows[hit.i],who=emIdentity25(r,row);
   return `<tr tabindex="0" data-em-index="${hit.i}" aria-label="View details for ${esc(who.title)}">${selected.map(i=>`<td data-label="${esc(r.headers[i].label)}">${/status/i.test(r.headers[i].label)?emBadge25(row[i]):esc(row[i]||'—')}</td>`).join('')}<td class="emOpenCell25">${icon('arrow')}</td></tr>`
  }).join('')}</tbody></table></div>`
 }
 on('sort28',e=>{emSort25={key:e.target.value,dir:1};drawEmRows25()},'change');
 on('reverse28',()=>{emSort25.dir*=-1;drawEmRows25()});
 for(const el of root.querySelectorAll('[data-em-index]')){
  el.onclick=()=>emDetail25(Number(el.dataset.emIndex));
  if(el.tagName==='TR')el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();emDetail25(Number(el.dataset.emIndex))}}
 }
 for(const el of root.querySelectorAll('[data-em-sort]'))el.onclick=()=>{const key=el.dataset.emSort;emSort25={key,dir:key===emSort25.key?-emSort25.dir:1};drawEmRows25()};
}
function emDetail25(i){
 const r=emitra25,row=r.rows[i],who=emIdentity25(r,row),groups=new Map();
 r.headers.forEach((field,j)=>{const key=emGroup25(field.label);if(!groups.has(key))groups.set(key,[]);groups.get(key).push([field.label,row[j]])});
 const sorted=['Kiosk identity','Location','Contact & operator','Service provider','Activity & status','Other information'];
 modal('Kiosk details',`<div class="emDetailHero25"><div><h3>${esc(who.title)}</h3><p>${[who.code,who.place].filter(Boolean).map(esc).join(' · ')}</p></div>${who.status?emBadge25(who.status):''}</div><div class="emDetails25">${sorted.filter(k=>groups.has(k)).map(k=>`<section><h3>${esc(k)}</h3><dl>${groups.get(k).map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${emMark25(value||'—',emQ25)}</dd></div>`).join('')}</dl></section>`).join('')}</div><div class="emDetailFoot25">${btn('emClose25','Done','','primary')}</div>`);
 $('dialog').classList.add('emDetailDialog25');$('dialog').addEventListener('close',()=>$('dialog').classList.remove('emDetailDialog25'),{once:true});on('emClose25',()=>$('dialog').close())
}
function emUpload25(){
 const r=emitra25||{rev:''};
 modal('Upload eMitra report',`<form id="emUploadForm25"><p>${r.rev?'This will replace the current report across all activated browsers.':'Import the first kiosk status report.'} The existing report remains available if the import fails.</p><label class="emDrop25" for="emFile25">${icon('file')}<strong>Choose Excel workbook</strong><span>Excel .xlsx · up to 8 MB</span><input id="emFile25" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required></label><p id="emChosen25" class="muted"></p><button type="submit" class="primary" id="emImport25">Import report</button></form>`);
 on('emFile25',e=>{$('emChosen25').textContent=e.target.files[0]?.name||''},'change');
 on('emUploadForm25',async e=>{
  e.preventDefault();const file=$('emFile25').files[0];
  if(!file||!(/\.xlsx$/i.test(file.name))||file.size>8*1024*1024)throw Error('Select an XLSX workbook up to 8 MB.');
  if(r.rev&&!confirm('Replace the shared eMitra report with '+file.name+'?'))return;
  $('emImport25').disabled=true;const end=loadingTask15('Reading Excel report…');
  try{
   const data=await new Promise((ok,bad)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=()=>bad(Error('Could not read the file.'));reader.readAsDataURL(file)});
   const result=await api('emitraUpload25',{rev:r.rev,name:file.name,data});
   emitra25=result;emQ25='';emSort25={key:'',dir:1};
   if($('dialog').open)$('dialog').close();
   if(currentView===7)drawEmitra25();toast(result.rows.length+' kiosks imported')
  }finally{end();if($('emImport25'))$('emImport25').disabled=false}
 },'submit')
}
async function emitraSettings25(){
 if(!state.user.head)return;
 const r=await api('emitraList25');if(currentView!==8)return;
 if(!r.rev){modal('Emitra Report Setting','<p>Upload a kiosk status report using eMitra first. Its actual column headings will appear here.</p>'+btn('emGo25','Open eMitra','','primary'));on('emGo25',()=>{$('dialog').close();emitraHome25()});return}
 const choice=new Set(r.columns);
 modal('Emitra Report Setting',`<p>Choose which headings appear in the main directory table. All other fields stay searchable and visible in kiosk details.</p><div class="emSetHead25"><b id="emChooseCount25"></b><button id="emClearSet25">Clear selection</button></div><div class="emOptions25" id="emOptions25"></div><div class="emDetailFoot25">${btn('emSettingsSave25','Save table columns','save','primary')}</div>`);
 const draw=()=>{
  $('emOptions25').innerHTML=r.headers.map(h=>`<label><input type="checkbox" value="${esc(h.key)}" ${choice.has(h.key)?'checked':''}><span>${esc(h.label)}</span></label>`).join('');
  $('emChooseCount25').textContent=choice.size+' selected · up to 12';
  $('emSettingsSave25').disabled=!choice.size||choice.size>12;
  for(const box of $('emOptions25').querySelectorAll('input'))box.onchange=()=>{if(box.checked)choice.add(box.value);else choice.delete(box.value);$('emChooseCount25').textContent=choice.size+' selected · up to 12';$('emSettingsSave25').disabled=!choice.size||choice.size>12}
 };
 on('emClearSet25',()=>{choice.clear();draw()});
 on('emSettingsSave25',async()=>{
  await api('emitraSettings25',{rev:r.rev,columns:[...choice]});$('dialog').close();toast('eMitra report settings saved')
 });draw()
}
function moveAttendance33(h,revision,restore,refresh){
 const run=async()=>{
  await api(restore?'staffRestore':'staffTrash',{month:h.month,id:h.id,revision});
  toast(restore?'Attendance restored':'Attendance moved to Trash');
  await refresh()
 };
 if(restore)return run();
 modal('Delete attendance draft?',`<p>Staff attendance · ${atRange13(h.month)}</p><p>Restore it from Drafts → Trash. Leave balances and dispatches stay unchanged.</p><div class="row">${btn('cancel33','Cancel')+btn('confirm33','Move to Trash','','delete20')}</div>`);
 on('cancel33',()=>$('dialog').close());
 on('confirm33',()=>{$('dialog').close();return run()})
}
async function drafts(trash=false){
 trash=trash===true;
 dirty=false;nav(1);
 $('main').innerHTML=`<div class="panel"><div class="row between"><h1>${trash?'Draft trash':'Drafts'}</h1><div class="row">${btn('bin20',trash?'Back to drafts':'Trash')}${trash?'':btn('new','Create Order','plus','primary')}</div></div>
 <div class="card spaced">${field('search','Search by title, dispatch number or name')}<div id="attendance33" class="spaced"></div><div id="records" class="spaced" aria-live="polite">Loading…</div></div></div>`;
 const records=$('records');
 on('new',()=>create());on('bin20',()=>drafts(!trash));
 const [list,staff]=await Promise.all([api('list',{trash}),api('staffIndex').catch(()=>null)]);if(records!==$('records'))return;
 function draw(){
  const q=$('search').value.trim().toLowerCase();
  const periods=(staff?.[trash?'trash':'history']||[]).filter(h=>('staff attendance '+h.month+' '+atRange13(h.month)).toLowerCase().includes(q));
  $('attendance33').innerHTML=staff?periods.map((h,i)=>`<div class="row record draft20">${icon('cal')}<div class="grow"><strong>Staff attendance</strong><small>${atRange13(h.month)} · ${esc(new Date(h.at).toLocaleString('en-IN'))}</small></div><div class="row">${trash?'':btn('read33'+i,'Open')}${btn('move33'+i,trash?'Restore':'Delete','',trash?'':'delete20')}</div></div>`).join(''):'Could not load attendance. Reopen Drafts to retry.';
  periods.forEach((h,i)=>{
   on('read33'+i,()=>open13(h.month));
   on('move33'+i,()=>moveAttendance33(h,staff.revision,trash,()=>{if(records===$('records'))return drafts(trash)}))
  });
  const items=list.filter(r=>[r[1],r[2],r[8]].join(' ').toLowerCase().includes(q));
  records.innerHTML=items.map(([key,title,dispatch,date,author,at,v,count,name,tracked],i)=>`<div class="row record draft20">${icon("file")}<div class="grow"><strong>${esc(title)||'Untitled draft'}</strong><small>${esc(dispatch)} · ${esc(date)} · Version ${esc(v)}</small><small><b>${tracked?'Saved by':'Created by'} ${esc(name||'Unknown')}</b> · ${esc(new Date(at).toLocaleString('en-IN'))}</small></div><div class="row">${trash?btn('undo20'+i,'Restore'):btn('open'+i,'Open')+btn('del20'+i,'Delete','','delete20')}</div></div>`).join('')||(periods.length?'':'<p>'+(q?'No matching drafts.':trash?'Trash is empty.':'No saved drafts yet.')+'</p>');
  items.forEach(([id,title,dispatch,date,author,at,v],i)=>{
   const move=async()=>{
    await api(trash?'restoreDraft':'trashDraft',{id,version:Number(v)});
    if(records!==$('records'))return;
    list.splice(list.findIndex(r=>r[0]===id),1);draw();toast(trash?'Draft restored':'Draft moved to Trash')
   };
   if(trash){on('undo20'+i,move);return}
   on('open'+i,async()=>{const d=await api('open',{id});if(records===$('records'))create(d)});
   on('del20'+i,()=>{
    modal('Delete draft?',`<p><strong>${esc(title||'Untitled draft')}</strong> ${esc(dispatch)}</p><p>You can restore this draft from Trash. Signed PDFs and the dispatch register will stay unchanged.</p><div class="row">${btn('cancel20','Cancel')+btn('confirm20','Move to Trash','','delete20')}</div>`);
    on('cancel20',()=>$('dialog').close());
    on('confirm20',async()=>{$('dialog').close();await move()})
   })
  })
 }
 on('search',draw,'input');draw()
}
