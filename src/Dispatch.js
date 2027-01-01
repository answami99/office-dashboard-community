function nextText17(prefix,n){
 const stem=String(prefix||'Office/').trimEnd();
 return stem+(stem.endsWith('/')?'':'/')+' /'+n
}
async function suggest17(d,prefix){
 try{
  const {next}=await api('dispatchNext',{year:officeYear25()});
  if(d.dispatch!==prefix)return;
  d.dispatch=nextText17(prefix,next);
 }catch(e){toast('Dispatch number unavailable. Check the register and enter it manually.')}
}
function sweepGrid17(a,p){
 const info=a.printDetails||{},item=(label,value,latin=false)=>`<div><span class="${latin?'':'kd14'}">${label}</span><strong>${esc(value||'________________')}</strong></div>`;
 return `<section class="sweepInfo17">
 <div class="firm17"><span class="kd14">QeZ dk uke ,oa irk</span><strong><span class="kd14">${esc(p.agency||'________')}</span> <span class="${info.agencyAddressKruti?'kd14':''}">${esc(info.agencyAddress||'________________')}</span></strong></div>
 ${item('cSad dk uke',info.bank)}${item('IFSC Code',info.ifsc,true)}
 ${item('cSad dk irk',info.branch)}${item('[kkrk la[;k',info.account)}
 ${item('eks-ua-',info.mobile)}
 <div><span class="kd14">mifLFkfr ekg</span><strong><span class="kd14">${kdMonths14[Number(a.month.slice(-2))-1]}</span> ${a.month.slice(0,4)}</strong></div></section>`
}
function dispatchMatch17(e,query){
 const q=query.trim().toLowerCase();
 if(/^\d+$/.test(q))return +q>=e.from&&+q<=e.to;
 return [e.name,e.address,e.purpose,e.remark,e.from+'-'+e.to].join(' ').toLowerCase().includes(q)
}
function driveLink17(path,text,cls=''){
 return `<a class="${cls}" target="_blank" rel="noopener noreferrer" href="https://drive.google.com/${esc(path)}">${text}</a>`
}
let serial17=0;
async function dispatchHome17(year=dispatchPageYear25()){
 const ticket=++serial17,initial=$('main').firstElementChild;
 const data=await api('dispatchList',{year});
 if(ticket!==serial17||initial!==$('main').firstElementChild)return;
 dirty=false;nav(6);enable13();
 $('main').innerHTML=`<section class="reg17">
 <div class="top17"><div><div class="cap17">OUTWARD CORRESPONDENCE</div><h1>Dispatch register</h1></div>
 <div class="row"><div class="years17">${data.years.map(y=>`<button id="y${y}" aria-pressed="${y===year}">${y}</button>`).join('')}</div>${btn('send17','Upload signed PDF','plus','primary')}</div></div>
 <div class="strip17"><div class="next17"><span>Next dispatch</span><b>${data.next}</b></div>
 <div class="stat17"><strong>${data.count}</strong> register entries</div><div class="stat17"><strong>${data.pdfs}</strong> PDF files</div>
 <div class="sources17">${data.book?`<a target="_blank" rel="noopener" href="https://docs.google.com/spreadsheets/d/${esc(data.book)}/edit">Register ↗</a>`:''}
 ${data.folder?driveLink17('drive/folders/'+data.folder,'Year folder ↗'):''}</div></div>
 <section class="list17"><div class="filters17"><input id="find17" type="search" aria-label="Search dispatches" placeholder="Search number, subject, recipient or file">
 <select id="kind17" aria-label="Filter dispatches"><option value="">All dispatches</option><option value="range">Number ranges</option><option value="issue">Needs review (${data.entries.filter(e=>e.issue).length})</option></select>
 <button id="refresh17">Refresh</button></div>
 <div class="cols17 titles17"><span>NUMBER</span><span>PURPOSE &amp; SIGNED FILE</span><span>NAME &amp; ADDRESS</span><span>REMARK</span></div>
 <div id="rows17"></div><div id="result17" role="status"></div></section></section>`;
 const render=()=>{
  const q=$('find17').value,kind=$('kind17').value;
  const list=data.entries.filter(e=>(!kind||(kind==='range'?e.to>e.from:e.issue))&&dispatchMatch17(e,q));
  $('rows17').innerHTML=list.map(e=>{
   const label=e.from?(e.from===e.to?e.from:e.from+'–'+e.to):'—';
   const pdf=`<span class="doc17">${icon('file')}</span><span><b>${esc(e.purpose||e.name||'Untitled')}</b>${e.name&&e.purpose?'<small>'+esc(e.name)+'</small>':''}${e.issue?'<em>'+esc(e.issue)+'</em>':''}</span>`;
   return `<article class="cols17"><div><span class="num17">${label}</span></div>${e.id?driveLink17('file/d/'+e.id+'/view',pdf,'pdf17'):'<div class="pdf17">'+pdf+'</div>'}<div class="addr17">${esc(e.address||'—')}</div><div class="remark17">${esc(e.remark||'')}</div></article>`
  }).join('')||`<div class="nothing17">${data.entries.length?'No matching dispatches.':'No dispatches for '+year+'.'+(!data.book?' The first upload will create Dispatch Entry - '+year+'.':'')}</div>`;
  $('result17').textContent=list.length+' of '+data.entries.length+' records · Select a file to open it in Drive'
 };
 render();on('find17',render,'input');on('kind17',render,'change');
 for(const y of data.years)on('y'+y,()=>dispatchHome17(y));
 on('refresh17',()=>dispatchHome17(year));on('send17',()=>dispatchUpload17(data))
}
function dispatchUpload17({year,next,book}){
 modal('Upload signed PDF',`<form id="form17">
 <div class="row between"><strong>Dispatch · ${year}</strong><select id="mode17" aria-label="Numbering"><option value="one">Single number</option><option value="many">Number range</option></select></div>
 <div class="row"><label class="grow">First number<input id="from17" type="number" required min="${next}" max="${next}" value="${next}" readonly></label>
 <label class="grow" id="last17" hidden>Last number<input id="to17" type="number" max="999999" min="${next+1}" value="${next+1}" disabled></label></div>
 <div class="row between"><strong>Name &amp; address</strong>${btn('add17','Add recipient','plus')}</div>
 <div id="people17"></div>
 <label>Purpose / subject<input id="purpose17" maxlength="220" required></label>
 <label>Remark (optional)<textarea id="remark17" maxlength="1500" rows="2"></textarea></label>
 <label>Signed PDF · up to 12 MB<input type="file" id="file17" accept="application/pdf,.pdf" required></label>
 <div class="file17"><small>${book?'Append to':'Create'} Dispatch Entry - ${year} · Drive filename</small><b id="name17"></b></div>
 <button class="primary" id="save17" type="submit">Upload and register</button></form>`);
 const f=$('form17'),people=$('people17');
 function add(){
  const line=document.createElement('div');line.className='row';
  line.innerHTML=`<textarea required aria-label="Name and address" rows="2" maxlength="1000" class="grow" placeholder="Recipient name and address"></textarea>${people.children.length?'<button type="button" aria-label="Remove recipient">×</button>':''}`;
  people.append(line);const del=line.querySelector('button');if(del)del.onclick=()=>line.remove();
  if(del)line.firstChild.focus()
 }
 add();$('add17').type='button';on('add17',add);
 const end=()=>$('mode17').value==='many'?Number($('to17').value):next;
 const preview=()=>{
  $('last17').hidden=$('to17').disabled=$('mode17').value==='one';$('to17').required=!$('to17').disabled;
  $('name17').textContent=next+(end()===next?'':'-'+end())+' - '+($('purpose17').value.trim()||'Purpose')+'.pdf'
 };
 preview();on('form17',preview,'input');on('mode17',preview,'change');
 f.onsubmit=async e=>{
  e.preventDefault();
  const save=$('save17'),close=$('close'),dlg=$('dialog');
  if(save.disabled)return;
  const file=$('file17').files[0];
  if(!file||file.size>12582912)return report(Error('Choose a signed PDF up to 12 MB.'));
  const args={year,from:next,to:end(),addresses:[...people.querySelectorAll('textarea')].map(n=>n.value),purpose:$('purpose17').value,remark:$('remark17').value};
  const prevent=e=>e.preventDefault();dlg.addEventListener('cancel',prevent);close.disabled=true;save.disabled=true;save.textContent='Uploading…';
  try{
   args.pdf=await new Promise((ok,bad)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=()=>bad(Error('Choose the PDF again.'));r.readAsDataURL(file)});
   const result=await api('dispatchPut',args);
   dlg.close();toast('Dispatch '+result.number+' added to '+year+'.');await dispatchHome17(year)
  }catch(err){report(err)}finally{dlg.removeEventListener('cancel',prevent);close.disabled=false;save.disabled=false;save.textContent='Upload and register'}
 }
}

// Local export for embedded browsers that do not implement iframe printing.
// Paint measured glyph runs rather than rerunning layout in a remote converter.
