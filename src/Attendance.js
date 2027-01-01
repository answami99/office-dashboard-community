const atCodes_={P:'Present',HC:'Half-day casual leave',A:'Absent',CL:'Casual leave',ML:'Medical leave',PL:'Paid / earned leave',EOL:'Extraordinary leave',RH:'Restricted holiday',OD:'On duty / deputation',OT:'On training',T:'Travel / office tour',ED:'Election duty',WFH:'Work from home',GH:'Government holiday',SAT:'Saturday',SUN:'Sunday'};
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
let reg13,at13,personYear13;
// The attendance letter uses Remington text, including its fixed Hindi copy.

const kdMonths14=['tuojh','Qjojh','ekpZ','vizSy','ebZ','twu','tqykbZ','vxLr','flrEcj','vDVwcj','uoEcj','fnlEcj'];
function kdSubject14(days){
 const part=v=>v.n+' '+kdMonths14[Number(v.iso.slice(5,7))-1]+' '+v.year;
 return 'ekfld mifLFkfr '+part(days[0])+' ls '+part(days.at(-1))+' rd fHktokus ckcr~A'
}
const kdOne14=[['mifLFkfr ds fy, ','P, '],['vuqifLFkfr ds fy, ','A, '],["jktdh; vodk'k gsrq ",'GH, '],["voSrfud vodk'k gsrq ",'EOL, '],[",sfPNd vodk'k gsrq ",'RH, '],["vkdfLed vodk'k gsrq ",'CL, '],["v)Zfnolh; vkdfLed vodk'k gsrq ",'P ½ CL, '],["mikftZr vodk'k gsrq ",'PL, '],["fpfdRlk vodk'k gsrq ",'ML, Office Tour T, Election Duty ED, Work From Home WFH, On Duty OD, On Training OT.']];
const kdTwo14="mijksDr dkfeZdksa }kjk bl vof/k ds nkSjku miHkksx fd;s x;s lHkh izdkj ds vodk'k jkt&dkt ij vkWuykbu vkosnu dj fn;s x;s gSa ,oa MhMhvks Lrj ls vodk'k Lohd`fr vkns'k tkjh gks pqds gSaA";
const kdThree14='izfrfu;qDr dkfeZd }kjk viuh mifLFkfr Jheku dks izsf"kr dj nh tkosxhA';
const kdPairs14={
 'क्ष':'{k','त्र':'=','ज्ञ':'K','श्र':'J','त्त':'Ùk','द्व':'}','द्य':'|','द्ध':')','क्र':'Ø','प्र':'iz','फ्र':'Ý','द्र':'æ','हृ':'â','ह्म':'ã','ह्य':'á','श्च':'\'p','ष्ट':'"V','ष्ठ':'"B',
 'क':'d','ख':'[k','ग':'x','घ':'?k','ङ':'³','च':'p','छ':'N','ज':'t','झ':'>','ञ':'¥','ट':'V','ठ':'B','ड':'M','ढ':'<','ण':'.k','त':'r','थ':'Fk','द':'n','ध':'/k','न':'u','प':'i','फ':'Q','ब':'c','भ':'Hk','म':'e','य':';','र':'j','ल':'y','व':'o','श':"'k",'ष':'"k','स':'l','ह':'g','ळ':'G','ड़':'M+','ढ़':'<+','फ़':'Q+','ज़':'t+',
 'अ':'v','आ':'vk','इ':'b','ई':'bZ','उ':'m','ऊ':'Å','ऋ':'_','ए':',','ऐ':',s','ओ':'vks','औ':'vkS','ऑ':'vkW',
 'ा':'k','ी':'h','ु':'q','ू':'w','ृ':"`",'े':'s','ै':'S','ो':'ks','ौ':'kS','ॉ':'kW','ं':'a','ँ':'¡','ः':'%','्':'~','।':'A','ऽ':'·','रु':'#','रू':':'
};
const kdHalf14={'क':'D','ख':'[','ग':'X','घ':'?','च':'P','ज':'T','ण':'.','त':'R','थ':'F','द':'n~','ध':'/','न':'U','प':'I','फ':'¶','ब':'C','भ':'H','म':'E','य':'¸','ल':'Y','व':'O','श':"'",'ष':'"','स':'L','क्ष':'{','त्र':'«','त्त':'Ù'};
function kdWord14(word){
 const chars=word.normalize('NFD').replace(/[\u200c\u200d]/g,'').replace(/([ेै])ा/g,'ा$1');
 return chars.replace(/(?:र्)?(?:[क-ह]़?्)*[क-ह]़?[ािीुूृेैोौॉंँः्]*|./gu,unit=>{
  if(kdPairs14[unit])return kdPairs14[unit];
  let s=unit,pre='',post='',out='';
  if(s.startsWith('र्')&&s.length>2){post='Z';s=s.slice(2)}
  if(s.includes('ि')){pre='f';s=s.replace('ि','')}
  while(s){
   const k=[s.slice(0,3),s.slice(0,2),s[0]].find(p=>kdPairs14[p])||s[0];s=s.slice(k.length);
   if(s.startsWith('्')&&s.length>1&&kdHalf14[k]){out+=kdHalf14[k];s=s.slice(1)}
   else if(s.startsWith('्र')){out+=(kdPairs14[k]||k)+'z';s=s.slice(2)}
   else out+=kdPairs14[k]||k
  }
  return pre+out+post
 })
}
function kd14(v){return v.replace(/[\u0900-\u097f\u200c\u200d]+/g,kdWord14)}
function en14(s){return '<span style="font-family:Times New Roman;font-size:calc(1em - 2pt)">'+esc(s)+'</span>'}
function legacy14(v){
 return String(v).split(/([A-Z]\d[\w()./\\_-]*(?:\/[\w()._-]+)+|\d{1,4}(?:[-/]\d{1,4})+|\d{1,5})/g).map((s,i)=>i%2?en14(s):esc(s)).join('')
}
function bilingual14(v){
 return String(v).split(/([\u0900-\u097f\u200c\u200d]+)/g).map((s,i)=>!s?'':i%2?esc(kd14(s)):/^\s+$/.test(s)?s:en14(s)).join('')
}
function encodeHindi14(el){
 if(!el||!/[\u0900-\u097f]/.test(el.textContent))return;
 const iter=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[];
 while(iter.nextNode())if(/[\u0900-\u097f]/.test(iter.currentNode.data))nodes.push(iter.currentNode);
 for(const node of nodes){
  const fragment=document.createDocumentFragment();
  for(const part of node.data.split(/([\u0900-\u097f\u200c\u200d]+)/g)){
   if(!/[\u0900-\u097f]/.test(part)){fragment.append(part);continue}
   const span=document.createElement('span');
   span.style.fontFamily='"'+KRUTI+'"';span.textContent=kd14(part);fragment.append(span)
  }
  node.replaceWith(fragment)
 }
}
function cleanText14(el){
 return el.innerText.replace(/\u200b/g,'').replace(/\u00a0/g,' ').trim()
}
function cleanHTML14(html){
 // The same tag allowlist as the order editor. Keep only document formatting.
 const t=document.createElement('template');t.innerHTML=safe(html);
 for(const el of t.content.querySelectorAll('[style]')){
  for(const prop of ['width','height','marginLeft','marginRight','marginBottom','textIndent','fontSize','lineHeight']){
   const value=el.style[prop];if(!value)continue;
   if(prop==='fontSize'&&/^calc\(1em [+-] (?:[12]pt|(?:1\.3333|2\.6666)\d*px)\)$/.test(value))continue;
   if(!/^(?:auto|\d+(?:\.\d+)?(?:pt|px|em|%|mm)?)$/.test(value)||parseFloat(value)>1200)el.style[prop]=''
  }
  if(el.style.fontFamily){
   const name=el.style.fontFamily.split(',')[0].replace(/["']/g,'').trim();
   el.style.fontFamily=fontNames.includes(name)?'"'+name+'"':''
  }
 }
 return t.innerHTML
}
function noteHTML14(e){
 if(!e)return '';
 if(e.rich)return cleanHTML14(e.rich);
 if(/[\u0900-\u097f]/.test(e.note))return bilingual14(e.note);
 return e.hi||/\b(?:fnukad|izfrfu;qfDr|izfrfu;qDfr|vkMZj|deZpkjh|dk;kZy;|Jh .* ds rgr)\b/.test(e.note)?legacy14(e.note):en14(e.note)
}
function saveRegion14(el){
 if(!el?.isConnected||!el.closest('#letter13')||!el.isContentEditable)return;
 const x=el.dataset,t=cleanText14(el),d=at13.d;
 const html=cleanHTML14(el.innerHTML);
 if(x.note!=null){
  const event=d.events[+x.note];if(!event)return;
  event.note=t;event.rich=html;event.hi=true
 }else if(x.key||x.field){
  const k=x.key||x.field;
  if(x.key)d[k]=t;else d.edits[k]=t;
  d.rich[k]=html;
  if(el.style.textAlign)d.align[k]=el.style.textAlign
 }
}
function capture14(){
 if(!$('letter13')||at13?.locked)return;
 for(const el of $('letter13').querySelectorAll('.edit13[contenteditable]')){encodeHindi14(el);saveRegion14(el)}
}
function noteBox14(holder,v){
 const ed=$('noteBody13'),button=holder.querySelector('button');
 ed.innerHTML=noteHTML14(v);
 let saved=null;
 function highlight(m){
  holder.className='recToggle '+(m==='H'?'hi':'en');holder.dataset.mode=m;
  button.setAttribute('aria-checked',String(m==='H'))
 }
 function track(){
  const sel=getSelection();if(!sel.rangeCount)return;
  const r=sel.getRangeAt(0);if(!ed.contains(r.startContainer)||!ed.contains(r.endContainer))return;
  saved=r.cloneRange();
  const anchor=sel.focusNode?.nodeType===1?sel.focusNode:sel.focusNode?.parentElement;
  if(anchor)highlight(getComputedStyle(anchor).fontFamily.includes(KRUTI)?'H':'E')
 }
 function jump(m){
  const s=getSelection(),r=saved?.cloneRange()||document.createRange();
  if(!saved||!ed.contains(r.endContainer)){r.selectNodeContents(ed);r.collapse(false)}
  r.collapse(false);
  // Start a sibling run at a span boundary so long notes stay shallow.
  let n=r.startContainer;
  if(r.startOffset===(n.nodeType===3?n.length:n.childNodes.length)){
   while(n!==ed&&!n.nextSibling&&n.parentNode!==ed)n=n.parentNode;
   if(n!==ed&&n.parentNode===ed){r.setStartAfter(n);r.collapse(true)}
  }
  ed.focus();s.removeAllRanges();s.addRange(r);
  changeFont(r,m==='H'?KRUTI:'Times New Roman',m==='H'?12:10);
  saved=s.getRangeAt(0).cloneRange();highlight(m)
 }
 highlight(v?.hi===false?'E':'H');
 button.onmousedown=e=>e.preventDefault();
 button.onclick=e=>{
  const side=e.target.closest('b');
  jump(side?(side===button.firstElementChild?'H':'E'):holder.dataset.mode==='H'?'E':'H')
 };
 ed.onkeyup=ed.onmouseup=ed.onfocus=ed.onblur=ed.ontouchend=track;
 ed.onpaste=e=>{
  e.preventDefault();const t=cleanLines18(e.clipboardData.getData('text/plain'));
  if(/[\u0900-\u097f]/.test(t))document.execCommand('insertHTML',false,'<span style="font-family:&quot;Kruti Dev 010&quot;;font-size:12pt">'+bilingual14(t)+'</span>');
  else document.execCommand('insertText',false,t);
  track()
 };
 ed.ondrop=e=>e.preventDefault();
 ed.onkeydown=e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();document.execCommand('insertText',false,'\t')}};
 ed.onbeforeinput=()=>{if(!cleanText14(ed)&&!ed.querySelector('span')&&holder.dataset.mode==='E')jump('E')};
 ed.oninput=track;
 if(v){
  const end=document.createRange();end.selectNodeContents(ed);end.collapse(false);saved=end;
  const leaf=ed.lastElementChild;if(leaf&&ed.lastChild===leaf)highlight(getComputedStyle(leaf).fontFamily.includes(KRUTI)?'H':'E')
 }
}
function normalize14(d,days){
 d.rich=d.rich||{};d.align=d.align||{};

 if(/^मासिक उपस्थिति \d+ \S+ \d+ से \d+ \S+ \d+ तक भिजवाने बाबत्।$/.test(d.subject))d.subject=kdSubject14(days);
}
function reviewBar14(){
 return `<div class="reviewBar14 noprint">
 <div id="tools" class="tools">${toolbar()}</div>${formatBar18()}<div id="gridbar" hidden></div>
 <div class="quick14"><select id="file27" title="File / Subject" aria-label="Attendance file subject"></select>${btn('dispatch14','Dispatch','create')+btn('date14','Date','cal')+btn('extraDispatch14','Add dispatch line','plus')+btn('insert14','Add text','plus')+btn('jump14','Note','plus')+btn('fonts14','Fonts')}</div>
 <div class="warn" id="fontWarning" hidden></div></div>`
}
// Attendance file selection · Aditya Narayan Swami
function linkFile27(paper){
 const pick=$('file27'),d=at13.d,field=paper.querySelector('[data-key=dispatch]');
 if(!pick||!field)return;
 let files=[],request=0;
 function style(){
  if(fileYear25(d.dispatch)||chosenFile24(d.dispatch,files)){
   field.classList.remove('kd13','kd14');field.style.fontFamily='"Times New Roman",serif'
  }
 }
 function draw(list){
  files=list;
  pick.innerHTML=fileOptions24(files);pick.disabled=!files.length;
  pick.value=chosenFile24(d.dispatch,files)?.prefix||'';style()
 }
 draw(state.files||[]);
 api('fileList24').then(r=>{if(pick.isConnected&&!request){state.files=r.files;draw(r.files)}}).catch(()=>{if(pick.isConnected)toast('Using the last loaded file list.')});
 field.addEventListener('input',()=>{request++;pick.value=chosenFile24(field.textContent,files)?.prefix||''});
 pick.onchange=async()=>{
  const prefix=pick.value,n=++request;
  if(!prefix)return;
  const prev=field.innerHTML;
  try{
   const year=officeYear25(),res=await api('dispatchNext',{year});
   if(!pick.isConnected||request!==n||at13.d!==d||prev!==field.innerHTML||at13.locked)return;
   if(year!==officeYear25())throw Error('Year changed. Select the subject again.');
   d.dispatch=fileDispatch24(prefix,res.next);field.textContent=d.dispatch;
   d.rich.dispatch=field.innerHTML;draw(state.files||[]);changed13();fitAttendance16()
  }catch(e){if(pick.isConnected){draw(state.files||[]);report(e)}}
 }
}

function linkReview14(){
 range=null;activeEditor=null;gridCell=null;
 const paper=$('letter13');
 $('size').value='12';
 for(const option of [...$('font').options])if(['Mangal','Kohinoor Devanagari','Nirmala UI','DevLys 010'].includes(option.value))option.remove();
 function go(el,select=false){
  if(!el)return;
  el.focus();const r=document.createRange();r.selectNodeContents(el);if(!select)r.collapse(false);
  const s=getSelection();s.removeAllRanges();s.addRange(r);remember();
  el.scrollIntoView({block:'center',inline:'nearest'})
 }
 function wire(){
  for(const ed of paper.querySelectorAll('.edit13[contenteditable]')){
   ed.classList.add('matter');
   const align=at13.d.align[ed.dataset.key||ed.dataset.field];if(align)ed.style.textAlign=align;
   if(!ed.getAttribute('aria-label')){
    const k=ed.dataset.key||ed.dataset.field;
    const labels={hdstate:'State',hdname:'Office name',hdaddress:'Office address',hdemail:'Email',hdphone:'IP phone',to:'Recipient',dispatch:'Dispatch',date:'Date',subject:'Subject',secondNo:'Second dispatch',secondDate:'Second date',bodyText14:'Additional text',endNote:'Closing note',sigofficer:'Signatory',sigpost:'Designation',sigunit:'Unit'};
    ed.setAttribute('aria-label',labels[k]||(/^dayNote/.test(k)||!k?'Employee note':k.replace(/^fixed/,'Note ').replace(/^(name|post)([0-9]+)$/,(_,label,i)=>label+' '+(+i+1))))
   }
   ed.setAttribute('role','textbox')
  }
  wireTools();
  for(const ed of paper.querySelectorAll('.matter')){
   ed.onpaste=e=>paste18(e,true);
  }
 }
 wire();
 linkFile27(paper);
 on('dispatch14',()=>go(paper.querySelector('[data-key=dispatch]')));
 on('date14',()=>go(paper.querySelector('[data-key=date]'),true));
 on('insert14',()=>go($('bodyText14')));
 on('jump14',()=>go(paper.querySelector('[data-key=endNote]')));
 on('extraDispatch14',()=>{
  const line=$('repeat14'),el=line.querySelector('[data-field=secondNo]');
  if(!cleanText14(el)){
   el.innerHTML=paper.querySelector('[data-key=dispatch]').innerHTML;
   line.querySelector('[data-field=secondDate]').innerHTML=paper.querySelector('[data-key=date]').innerHTML;
   changed13()
  }
  line.hidden=false;go(el,true)
 });
 on('fonts14',fontDialog);
 on('remove14',()=>{for(const el of $('repeat14').querySelectorAll('.edit13')){el.innerHTML='';saveRegion14(el)}$('repeat14').hidden=true;changed13()});
 return wire
}

const roles15={rajnet:'RajNET Field Engineer',rswan:'RSWAN Engineer',sweeper:'Sweeper'};
const names15={P:'Present',A:'Absent',GH:'Government holiday',WO:'Weekly off',L:'Leave'};
function contractCards15(){
 const list=reg13.profiles||{};
 $('profiles15').innerHTML=`<p>One profile per position. Each person has an individual calendar-month attendance sheet.</p><div class="peopleBox">${Object.keys(roles15).map(k=>`<div class="atLine"><div><b>${roles15[k]}</b><small>${esc(list[k]?.name||'Profile not set up')}</small></div><div class="atButtons">${btn('edit-'+k,list[k]?'Edit profile':'Add profile','create')}${list[k]?btn('make-'+k,'Attendance','cal'):''}</div></div>`).join('')}</div>`;
 for(const k of Object.keys(roles15)){
  $('edit-'+k).setAttribute('aria-label',(list[k]?'Edit':'Add')+' profile for '+roles15[k]);
  if(list[k])$('make-'+k).setAttribute('aria-label','Attendance for '+roles15[k]);
  on('edit-'+k,()=>manageContract16(k,list));
  on('make-'+k,()=>openContract15(k))
 }
}
function contractEdit15(k,v,complete,details=null){
 const sweep=k==='sweeper';
 const field=(key,title,hi=false,def='',max=100)=>`<label class="label" for="cp-${key}">${title}</label><input id="cp-${key}" value="${esc(v?.[key]??def)}" maxlength="${max}" autocomplete="off" ${hi?'class="kdNote14" spellcheck="false"':''}>`;
 modal(roles15[k],`<div id="contractForm15"><p>Save once to reuse this profile each month.</p>${field('name','Name in English')}${field('hiName','Name in Kruti Dev'+(sweep?'':' (optional)'),true,'',140)}${sweep?field('agency','Agency in Kruti Dev (optional)',true,'',180):field('block','Panchayat Samiti',false,state.block,80)+field('district','District',false,state.district,80)}${privateFields16(details)}<div class="atFoot">${btn('store15','Save profile','save','primary')}</div></div>`);
 if(details){
  const account=$('cp-account'),address=$('cp-agencyAddress');
  address.addEventListener('input',()=>{
   const value=address.value.trim();
   address.classList.toggle('kdNote14',details.agencyAddressKruti===true||!value||value!==details.agencyAddress)
  });
  on('show16',()=>{const show=account.type==='password';account.type=show?'text':'password';$('show16').textContent=show?'Hide':'Show';$('show16').setAttribute('aria-pressed',String(show))});
  const section=$('private16');
  $('dialog').addEventListener('close',()=>section.remove(),{once:true})
 }
 on('store15',async()=>{
  const profile={},extra={};
  for(const el of $('contractForm15').querySelectorAll('input')){
   let val=el.value.trim();
   if(el.classList.contains('kdNote14'))val=kd14(val);
   (el.closest('#private16')?extra:profile)[el.id.slice(3)]=val
  }
  if(!profile.name||sweep&&!profile.hiName||!sweep&&(!profile.block||!profile.district))throw Error('Complete the required profile fields.');
  if(details)extra.agencyAddressKruti=$('cp-agencyAddress').classList.contains('kdNote14');
  const dlg=$('dialog'),form=$('contractForm15');
  form.inert=true;$('close').disabled=true;dlg.oncancel=e=>e.preventDefault();
  try{
   const result=await api('contractSave',{role:k,profile,rev:v?.rev||0,...(details?{details:extra}:{})});
   dlg.close();complete(result);toast('Contract profile saved')
  }finally{form.inert=false;dlg.oncancel=null;if($('close'))$('close').disabled=false}
 })
}
function monthData15(month,k){
 if(!/^(?:19|20|21)\d\d-(?:0[1-9]|1[0-2])$/.test(month)||!Object.hasOwn(roles15,k))throw Error('Choose a valid month and year.');
 const [year,m]=month.split('-').map(Number),last=new Date(Date.UTC(year,m,0)).getUTCDate();
 const days=Array.from({length:last},(_,i)=>{
  const t=new Date(Date.UTC(year,m-1,i+1)),week=t.getUTCDay(),iso=t.toISOString().slice(0,10);
  return {iso,n:i+1,week,off:week===0||k==='sweeper'&&week===6}
 });
 return {days,issue:new Date(Date.UTC(year,m,1)).toISOString().slice(0,10).split('-').reverse().join('-'),label:new Date(Date.UTC(year,m-1,1)).toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})}
}
function prevMonth15(month){
 const [year,m]=month.split('-').map(Number);
 return new Date(Date.UTC(year,m-1,0)).toISOString().slice(0,7)
}
function status15(a){
 const marks=a.days.map(v=>v.off?'WO':'P');
 for(const code of ['GH','L'])for(const [first,last] of a.ranges[code]){
  for(let i=first;i<=last;i++)if(marks[i]==='P')marks[i]=code
 }
 return marks.map((c,i)=>a.manual[i]||c)
}
function counts15(marks){
 const t={P:0,A:0,WO:0,L:0,GH:0};
 for(const c of marks)t[c]++;
 return t
}
async function openContract15(k){
 const r=await api('contractList');if(r.office)state.office=r.office;
 dirty=false;nav(5);enable13();
 at13={k,r,step:0,month:prevMonth15(month13()),pending:false,locked:false};
 drawContract15()
}
function drawContract15(){
 const a=at13,{k,step,r}=a,profile=r.profiles[k],sweep=k==='sweeper',review=step===3;
 const title=roles15[k],has=!!profile;
 $('printSize').textContent='';
 $('main').innerHTML=`<section class="atWrap ${review?'review13':'atNarrow'}">
 <div class="atHead"><div><button class="plain" id="return13">‹ Create Attendance</button><h1>${title}</h1><div class="sub13">${step?esc(profile.name)+' · '+a.label+' · ':''}A4 ${sweep?'landscape':'portrait'} · ${sweep?'Saturday and Sunday off':'Sunday off'}</div></div>
 ${review?`<div class="atButtons">${btn('ctFit','Fit width')+btn('ctFull','100%')+btn('ctPrintPdf','Save PDF','download')+btn('ctPrint','Print','print','primary')}</div>`:''}</div>
 <div class="steps13" aria-label="Contract attendance steps">${['Month','Holidays','Leave','Review'].map((v,i)=>`<button id="ctStep${i}" ${i===step?'class="on" aria-current="step"':i>step?'disabled':''}>${i+1} · ${v}</button>`).join('')}</div>
 <div id="stage13"></div></section>`;
 on('return13',pickAttendance);
 for(let i=0;i<step;i++)on('ctStep'+i,()=>goContract15(i));
 window.scrollTo(0,0);
 if(review)return printSheet15();
 if(step)return calendar15();
 $('stage13').innerHTML=`<div class="atCard"><div class="atLine"><div><h2>${has?esc(profile.name):'Set up the employee'}</h2>${has&&!sweep?`<small>${esc(profile.block)} · ${esc(profile.district)}</small>`:''}</div>${btn('setup15',has?'Edit profile':'Add profile','create')}</div>
 ${!has?'<p>Save a profile once to start generating monthly attendance.</p>':''}
 <label for="ctMonth" class="label">Attendance month and year</label><input id="ctMonth" type="month" min="1900-01" max="2199-12" value="${a.month}">
 <div class="range15" id="period15"></div>
 <p>Choose holidays for this employee separately. Print or save the finished letter as a PDF. Monthly entries stay in this session only.</p>
 <div class="atFoot">${btn('ctStart','Choose holidays','arrow','primary')}</div></div>`;
 function label(){
  const m=$('ctMonth').value;
  try{const v=monthData15(m,k);$('period15').textContent=showDate13(v.days[0])+' – '+showDate13(v.days.at(-1))+'   ·   Issue date '+v.issue;$('ctStart').disabled=!has}
  catch{$('ctStart').disabled=true;$('period15').textContent='Select a calendar month.'}
 }
 label();on('ctMonth',label,'input');
 on('setup15',()=>contractEdit15(k,profile,result=>{a.r=result;if(!a.days&&$('ctMonth').value)a.month=$('ctMonth').value;
 if(a.d)for(const key of ['employee','district','block','heading']){delete a.d.edits[key];delete a.d.rich[key]}
 drawContract15()}));
 on('ctStart',async()=>{
  const month=$('ctMonth').value;
  if(a.days&&a.month!==month&&dirty&&!confirm('Start another month? This clears the current attendance selections and letter.'))return;
  if(!a.days||month!==a.month){
   Object.assign(a,monthData15(month,k),{month,ranges:{GH:[],L:[]},manual:{},d:{edits:{},rich:{},align:{},dispatch:state.office.prefix,date:'',endNote:''}});
   a.d.date=a.issue;dirty=false;await suggest17(a.d,state.office.prefix);if(at13!==a||currentView!==5)return
  }
  goContract15(1)
 })
}
function goContract15(step){
 if(at13.step===3)capture14();
 at13.step=step;at13.pending=false;drawContract15()
}
function calendar15(){
 const a=at13,{days,step,ranges}=a,leave=step===2,code=leave?'L':'GH',rangesHere=ranges[code];
 let first=null,last=null;
 $('stage13').innerHTML=`<div class="atCard"><div class="atLine"><b>${leave?'Leave (L)':'Government holidays (GH)'}</b><small id="summary15"></small></div>
 <p>Choose the first and last date. Tap twice for one day. ${leave?'Weekly offs and holidays are skipped.':'Weekly offs are already marked.'}</p>
 <div class="calendar13"><div class="week13">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(v=>'<b>'+v+'</b>').join('')}</div><div class="dates13">${days.map((v,i)=>`<button id="dt${i}" aria-label="${showDate13(v)}" ${i?'':'style="grid-column:'+((v.week+6)%7+1)+'"'}>${v.n}<small></small></button>`).join('')}</div></div>
 <div class="atLine"><strong id="sel15" aria-live="polite"></strong><div class="atButtons">${btn('clear15','Clear','','plain')+btn('add15',leave?'Add leave':'Add holiday','plus')}</div></div>
 <div id="ranges15"></div></div>
 <div class="atFoot">${btn('back15','Back')+btn('generate15',leave?'Generate attendance':'Continue to leave','arrow','primary')}</div>`;
 function paint(hover){
  const marks=status15(a),t=counts15(marks);
  const end=last??hover??first;
  days.forEach((v,i)=>{
   const b=$('dt'+i),c=marks[i],active=first!==null&&i>=first&&i<=end;
   b.className=c==='WO'?'off13':c==='GH'?'off13 gh13':c==='L'?'busy13':'';
   b.classList.toggle('in13',active&&c==='P');b.classList.toggle('tip13',i===first||first!==null&&i===end);
   b.setAttribute('aria-pressed',String(active||c===code));b.querySelector('small').textContent=c==='P'?'':c;b.title=showDate13(v)+' · '+names15[c]
  });
  $('summary15').textContent=t.P+' present · '+t.GH+' GH · '+t.L+' leave · '+t.WO+' off';
  $('sel15').textContent=first===null?'Select dates or continue without adding any':showDate13(days[first])+(last===null?' · Select end':last===first?' · 1 day':' – '+showDate13(days[last]));
  $('add15').disabled=last===null;a.pending=first!==null
 }
 function list(){
  $('ranges15').innerHTML=rangesHere.map(([x,y],j)=>`<div class="event13"><div><b>${code}</b> · ${showDate13(days[x])}${x===y?'':' – '+showDate13(days[y])}</div>${btn('rm15-'+j,'Remove','','plain')}</div>`).join('');
  rangesHere.forEach((_,j)=>on('rm15-'+j,()=>{rangesHere.splice(j,1);changed13();reset()}))
 }
 function reset(){first=null;last=null;paint();list()}
 function apply(){
  if(first===null)return;
  if(last===null)throw Error('Select the last date or tap the same date again.');
  const eligible=status15({...a,manual:{},ranges:{GH:ranges.GH,L:leave?ranges.L:[]}});
  if(!eligible.slice(first,last+1).includes('P'))throw Error('There are no new working days in that range.');
  for(let i=first;i<=last;i++)if(eligible[i]==='P')delete a.manual[i];
  rangesHere.push([first,last]);changed13();reset()
 }
 for(let i=0;i<days.length;i++){
  on('dt'+i,()=>{if(first===null||last!==null||i<first){first=i;last=null}else last=i;paint()});
  on('dt'+i,()=>{if(first!==null&&last===null&&i>=first)paint(i)},'mouseenter')
 }
 on('clear15',reset);on('add15',apply);on('back15',()=>goContract15(step-1));
 on('generate15',async()=>{apply();if(leave){
  await Promise.all([available(KRUTI),available('Times New Roman')]);
  if(a.k==='sweeper'){
   const info=await api('sweepPrint');
   if(info.rev!==a.r.profiles.sweeper.rev)throw Error('Profile changed. Reopen sweeper attendance.');
   a.printDetails=info.details
  }
 }if(at13===a&&currentView===5&&a.step===step)goContract15(step+1)});
 reset()
}

// Keep bottom clearance after the last baseline, including when the browser rounds table rows.
function fitAttendance16(){
 const paper=$('letter13');
 if(!paper)return;
 const portrait=paper.classList.contains('portrait15');
 const width=portrait?186:273,height=portrait?254:168;
 const old=paper.classList.contains('touch13');
 paper.classList.remove('touch13');paper.classList.add('measure16');
 paper.style.setProperty('--measure16',width+'mm');
 try{
  const box=paper.getBoundingClientRect();
  if(!box.width||!box.height)return;
  const px=box.width/width;
  const factor=printFactor16(box.width,Math.max(box.height,paper.scrollHeight),paper.scrollWidth,px*height);
  paper.style.setProperty('--fit16',String(factor))
 }finally{
  paper.classList.remove('measure16');if(old)paper.classList.add('touch13')
 }
}
function printFactor16(w,h,sw,room){
 const across=Math.min(1,w/Math.max(w,sw));
 // Long registers paginate with repeating headers instead of becoming illegible.
 return Math.floor(Math.min(across,Math.max(.80,room/h),1)*1000)/1000
}
window.addEventListener('beforeprint',fitAttendance16);
function printSheet15(){
 const a=at13,{k,r,days,d,label}=a,o={...(r.office||state.office),documentPt:13},p=r.profiles[k],sweep=k==='sweeper';
 const codes=sweep?['P','GH','L']:['P','A','GH','L'];
 const initial=status15({...a,manual:{}});
 function field(key,value='',cls='',title=key,isKey=false){
  const text=isKey?d[key]:d.edits[key]??value,html=d.rich[key]!=null?cleanHTML14(d.rich[key]):esc(text);
  return `<span class="edit13 ${cls}" data-${isKey?'key':'field'}="${key}" ${key==='bodyText14'?'id="bodyText14"':''} aria-label="${esc(title)}" contenteditable="true" spellcheck="false">${html}</span>`
 }
 const cell=i=>`<td class="mark15"><b></b><select data-index="${i}" aria-label="${showDate13(days[i])}">${(days[i].off?['WO',...codes]:codes).map(c=>`<option value="${c}">${c} · ${names15[c]}</option>`).join('')}<option value="reset">Calendar (${initial[i]})</option></select></td>`;
 const signer=key=>{
  const {font,size}=fieldStyle(o,key,o[key]);
  return `<span style="font-family:'${font}',Mangal,serif;font-size:${size}pt">${field(key,o[key],'','Verifier '+key)}</span>`
 };
 const district=field('district',p.district||''),block=field('block',p.block||'');
 const month=label.toUpperCase();
 const engineer=`<div class="ctTitle">${field('heading',roles15[k]+' Monthly Attendance')}</div>
 <div class="meta15"><div>Name: ${field('employee',p.name)}</div><div>Panchayat Samiti: ${block}</div>
 <div>District: ${district}</div><div>Month &amp; Year: ${month}</div></div>`;
 const intro=(p.agency?'QeZ '+p.agency+' }kjk ':'')+'lkQ&lQkbZ dkfeZd '+p.hiName+' dk mifLFkfr fooj.k';
 const cleaner=`<div class="ctTitle">${field('heading',intro,'kd14','Attendance heading')}</div>
 ${sweepGrid17(a,p)}`;
 const horizontal=`<table class="ctData15 sweepData15"><thead><tr><th class="kd14">fnukad</th>${days.map(t=>'<th>'+t.n+'</th>').join('')}</tr></thead><tbody><tr><th class="kd14">mifLFkfr</th>${days.map((t,i)=>cell(i)).join('')}</tr></tbody></table>`;
 const vertical=`<table class="ctData15 engineer15"><colgroup><col style="width:19%"><col style="width:18%"><col style="width:36%"><col style="width:27%"></colgroup>
 <thead><tr><th>Date</th><th>Day</th><th>Attendance<div>P · Present &nbsp; A · Absent &nbsp; L · Leave<br>GH · Gazetted holiday &nbsp; WO · Sunday</div></th><th>Remarks</th></tr></thead>
 <tbody>${days.map((t,i)=>`<tr><td>${t.iso.split('-').reverse().join('-')}</td><td>${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][t.week]}</td>${cell(i)}<td>${field('remark'+i,'','remark15','Remarks for '+showDate13(t))}</td></tr>`).join('')}</tbody></table>`;
 const totals=[['all','Days in month'],['P','Working days (P)'],['GH','Gazetted holidays (GH)'],['L','Total leave (L)'],...sweep?[]:[['WO','Sundays (WO)']]];
 const summary=`<table class="ctData15 total15"><thead><tr>${totals.map(t=>'<th>'+t[1]+'</th>').join('')}</tr></thead><tbody><tr>${totals.map(t=>'<td id="total15-'+t[0]+'"></td>').join('')}</tr></tbody></table>`;
 const sign=sweep?`<div class="sign13">(${signer('officer')})<br>${signer('post')}<br>${officeText(o,'unit')}</div>`:`<div class="verify15"><div>Verifier Name: ${signer('officer')}<br>Verifier Designation: ${signer('post')}<br>${officeText(o,'unit')}</div><div>Verifier Signature:</div></div>`;
 $('stage13').innerHTML=`<div class="reviewTools13 noprint"><span>Edit the letter or select a day's status to update totals.</span><strong id="liveTotals15" aria-live="polite"></strong></div>
 ${reviewBar14()}
 <div id="paperTray"><article id="letter13" class="contract15 ${sweep?'sweep15':'portrait15'}">
 <div id="head13">${header(o)}</div>
 ${sweep?cleaner:engineer}
 ${field('bodyText14','',sweep?'kd14':'','Additional text')}
 ${sweep?horizontal:vertical}${summary}
 <div class="extra13">${field('endNote','',sweep?'kd14':'','Closing note',true)}</div>${sign}
 </article></div><div class="atFoot noprint">${btn('back15','Back to leave')}${btn('another15','Create another','plus')}</div>`;
 const paper=$('letter13'),hd=$('head13');
 hd.querySelector('.dispatch').innerHTML=`<div><span class="kd14">Øekad &amp; </span>${field('dispatch','',mode(o,'prefix')==='H'?'kd14':'','Dispatch',true)}</div><div><span class="kd14">fnukad &amp; </span>${field('date','','','Date',true)}</div>`;
 const keys=['state','name',...(o.address?['','address']:[]),...(o.email?['','email']:[]),...(o.phone?['','phone']:[])];
 hd.querySelectorAll('.letterhead span').forEach((el,i)=>{if(keys[i])el.innerHTML=field('hd'+keys[i],o[keys[i]],'',keys[i])});
 $('extraDispatch14').remove();
 linkReview14();
 paper.oninput=e=>{if(e.target.closest('.edit13'))changed13()};
 paper.addEventListener('focusout',e=>{if(e.target.matches('.edit13')){encodeHindi14(e.target);saveRegion14(e.target)}});
 function update(){
  const marks=status15(a),t=counts15(marks);
  paper.querySelectorAll('select[data-index]').forEach((el,i)=>{
   el.value=marks[i];el.title=showDate13(days[i])+' · '+names15[marks[i]];
   el.previousElementSibling.textContent=marks[i];el.parentNode.classList.toggle('override15',!!a.manual[i])
  });
  for(const [id] of totals)$('total15-'+id).textContent=id==='all'?days.length:t[id];
  $('liveTotals15').textContent=t.P+' P · '+t.GH+' GH · '+t.L+' L · '+t.WO+' WO'+(t.A?' · '+t.A+' A':'')
 }
 paper.onchange=e=>{
  const el=e.target;if(!el.matches('select[data-index]'))return;
  const i=Number(el.dataset.index);
  if(el.value==='reset'||el.value===initial[i])delete a.manual[i];else a.manual[i]=el.value;
  changed13();update()
 };
 update();
 const fit=()=>{paper.style.zoom=Math.min(1,($('paperTray').clientWidth-8)/paper.offsetWidth)};
 fit();on('ctFit',fit);on('ctFull',()=>paper.style.zoom=1);
 on('back15',()=>goContract15(2));on('another15',pickAttendance);
 $('printSize').textContent='@page{size:'+(sweep?'297mm 210mm':'210mm 297mm')+';margin:11mm 12mm 16mm}';
 for(const key of ['ctPrint','ctPrintPdf'])on(key,async()=>{
  capture14();
  for(const name of [KRUTI,'Times New Roman'])if(!await available(name)){await fontDialog();return}
  await Promise.all([...paper.querySelectorAll('img')].map(im=>im.decode()));await document.fonts.ready;
  document.title=roles15[k]+' Attendance '+a.month;fitAttendance16();await export17(key.endsWith('Pdf'))
 })
}
function year13(){return Number(today().slice(-4))}
function month13(){return today().split('-').reverse().slice(0,2).join('-')}
function enable13(){
 $('printSize').textContent='';
 for(const n of [KRUTI,'Times New Roman','Mangal'])available(n);
 $('main').classList.remove('collapsed')
}
function pickAttendance(){
 closeMenus();
 modal('Create Attendance',`<div class="atChoices">
 <button id="staffStart">${icon('people')}<span>Staff Attendance<small>16th to 15th · Landscape letter</small></span>${icon('arrow')}</button>
 ${Object.keys(roles15).map(k=>`<button id="start-${k}">${icon(k==='sweeper'?'file':'office')}<span>${roles15[k]}<small>${k==='sweeper'?'Landscape · Saturday and Sunday off':'Portrait · Sunday off'}</small></span>${icon('arrow')}</button>`).join('')}</div>`);
 for(const k of Object.keys(roles15))on('start-'+k,async()=>{if(!canLeave())return;$('dialog').close();await openContract15(k)});
 on('staffStart',async()=>{if(!canLeave())return;$('dialog').close();await atHome()})
}
async function employees13(){
 const r=await api('staffList');
 dirty=false;nav(4);enable13();reg13=r;personYear13=year13();drawPeople13()
}
function atRange13(month){
 const days=atDays_(month);
 return showDate13(days[0])+' – '+showDate13(days.at(-1))
}
function showDate13(day){
 return new Date(day.iso+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
}
function drawPeople13(){
 const {staff,history}=reg13,y=personYear13,active=staff.filter(x=>!x.archived);
 $('main').innerHTML=`<section class="atWrap">
 <div class="atHead"><div><small>MANAGE EMPLOYEES</small><h1>Permanent employees</h1></div>${btn('newPerson','Add employee','plus','primary')}</div>
 <div class="atLine"><div><b>${active.length} active</b> · ${esc(active.find(e=>e.head)?.name||'Add the head of office first')}</div><label>Leave year <input id="leaveYear" type="number" min="1901" max="2199" value="${y}"></label></div>
 <div class="peopleBox">${staff.length?staff.map((e,i)=>{
  const b=atYear_(e,y,history);
  return `<div class="person13"><div class="who13"><span>${esc(e.name[0].toUpperCase())}</span><div><b>${esc(e.name)}</b> ${e.head?'<em>Head of office</em>':e.archived?'<em>Archived</em>':''}<small>${esc(e.post)} · ${esc(e.number)}</small><div class="kd13">${esc(e.hiName)} &nbsp; ${esc(e.hiPost)}</div></div></div>
  <div><small>Annual CL</small>${b.quota}</div><div><small>Prior use / adjustment</small>${b.opening}</div><div><small>Finalised CL</small>${b.used}</div><div><small>CL left</small><b>${b.balance}</b></div>${btn('person'+i,'Edit','create')}</div>`
 }).join(''):'<div class="empty13">Add employees in both languages to use them on letters and attendance sheets.</div>'}</div>
 <p>Each calendar year starts with 15 CL unless you change the allowance. Enter prior usage once for leave taken before this register began. Only finalised attendance affects the totals.</p>
 <div class="atFoot">${btn('attNow','Create Attendance','file')}</div></section>`;
 on('newPerson',()=>person13(-1));staff.forEach((_,i)=>on('person'+i,()=>person13(i)));
 on('leaveYear',e=>{if(e.target.value&&e.target.checkValidity()){personYear13=Number(e.target.value);drawPeople13()}},'change');on('attNow',pickAttendance)
}
function person13(i){
 const {staff,history}=reg13,y=personYear13;
 const e=i<0?{uid:rand(),name:'',number:'',post:'',hiName:'',hiPost:'',head:!staff.length,archived:false,years:{}}:structuredClone(staff[i]);
 const b=atYear_(e,y,history);
 modal(i<0?'Add employee':'Edit employee',`<form id="personForm">
 ${field('eid13','Employee ID',e.number)}
 <div class="two13">${[['name','Name · English'],['hiName','Name · Kruti Dev'],['post','Post · English'],['hiPost','Post · Kruti Dev']].map(([k,l])=>`<div>${field('ep'+k,l,e[k])}</div>`).join('')}</div>
 <label class="option spaced"><input type="checkbox" id="head13" ${e.head?'checked':''}> Head of office · default signatory</label>
 <small>The head is used for new letters. Dashboard access keys stay unchanged.</small>
 ${i>=0?`<label class="option"><input type="checkbox" id="archive13" ${e.archived?'checked':''}> Archive for future periods</label>`:''}
 <div class="balance13"><strong>Casual leave · ${y}</strong><div class="two13"><label>Annual allowance<input type="number" required min="0" max="366" step=".5" id="quota13" value="${b.quota}"></label>
 <label>Balance now<input type="number" required step=".5" id="left13" value="${b.balance}"></label></div>
 <small id="calc13"></small>
 ${history.filter(h=>h.final&&h.usage[e.uid]?.[y]).sort((a,b)=>b.month.localeCompare(a.month)).map(h=>`<p>${esc(h.month)} · ${Object.entries(h.usage[e.uid][y]).filter(([c])=>['CL',...atOther_].includes(c)).map(([c,v])=>c+' '+v).join(' · ')||'No leave'}</p>`).join('')}
 </div><div class="atFoot"><button class="primary" id="savePerson">Save employee</button></div></form>`);
 for(const k of ['hiName','hiPost'])entryFont($('ep'+k),'H');
 for(const input of $('personForm').querySelectorAll('input:not([type=checkbox])')){input.required=true;input.maxLength=120}
 const quota=()=>$('quota13').valueAsNumber,opening=()=>quota()-b.used-$('left13').valueAsNumber;
 function calc(){ $('calc13').textContent='Finalised CL '+b.used+' · Prior usage / adjustment '+(Number.isFinite(opening())?opening():'—') }
 on('quota13',()=>{$('left13').value=quota()-b.used-b.opening;calc()},'input');on('left13',calc,'input');calc();
 on('personForm',async ev=>{
  ev.preventDefault();
  e.number=$('eid13').value.trim();for(const k of ['name','hiName','post','hiPost'])e[k]=$('ep'+k).value.trim();
  e.head=$('head13').checked;e.archived=!!$('archive13')?.checked;
  if(e.archived&&e.head)throw Error('Choose a new head before archiving this employee.');
  if(!e.head&&!staff.some(p=>p.uid!==e.uid&&p.head))throw Error('Select another employee as head first.');
  if(e.head&&staff.some(p=>p.head&&p.uid!==e.uid)&&!confirm('Make '+e.name+' the new head and default signatory?'))return;
  e.years[y]={quota:quota(),opening:opening()};
  const updated=staff.map(p=>e.head?{...p,head:false}:p);updated[i<0?updated.length:i]=e;
  $('savePerson').disabled=true;
  try{
   const result=await api('staffSave',{staff:updated,revision:reg13.revision});
   reg13={...reg13,staff:updated,revision:result.revision};
   $('dialog').close();drawPeople13();toast('Employee saved');state=await api('load')
  }finally{if($('savePerson'))$('savePerson').disabled=false}
 },'submit')
}
function signer13(modes){
 const people=state.people||[];if(!people.length)return;
 const current=people.find(p=>[p.hiName,p.name].includes(state.office.officer));
 $('rowofficer').insertAdjacentHTML('beforebegin',`<label class="label" for="signer13">Signatory</label><select id="signer13"><option value="">Custom name and designation</option>${people.map(e=>`<option value="${e.uid}">${esc(e.name)} · ${esc(e.post)}${e.head?' (Head)':''}</option>`).join('')}</select>`);
 $('signer13').value=current?.uid||'';
 function fill(){
  const e=people.find(p=>p.uid===$('signer13').value);if(!e)return;
  $('pofficer').value=modes.officer==='H'?e.hiName:e.name;
  $('ppost').value=modes.post==='H'?e.hiPost:e.post;setDirty()
 }
 on('signer13',fill,'change');
 for(const k of ['officer','post']){on('lang'+k,fill);on('p'+k,()=>{$('signer13').value=''},'input')}
}
async function atHome(){
 const r=await api('staffList');
 dirty=false;nav(5);enable13();at13=null;
 const month=month13(),active=r.staff.filter(e=>!e.archived);
 $('main').innerHTML=`<section class="atWrap atNarrow"><div class="atHead"><div><small>CREATE ATTENDANCE</small><h1>Staff Attendance</h1></div></div>
 <div class="atCard"><h2>Choose the ending month</h2><div class="atLine"><input aria-label="Ending month" type="month" id="end13" value="${month}"><strong id="span13"></strong></div>
 <p>${active.length?active.length+' employees including the head of office. Saturdays and Sundays are marked automatically.':'Add employees before starting a new period.'}</p>
 <div class="atFoot">${!active.length?btn('goPeople','Add employees','people'):''}${btn('begin13','Continue','arrow','primary')}</div></div>
 <div class="atLine spaced"><h2>Saved attendance</h2>${btn('trash33','Trash')}</div><div class="peopleBox">${r.history.length?r.history.sort((a,b)=>b.month.localeCompare(a.month)).map(h=>`<div class="atLine"><b>${atRange13(h.month)}</b><span>${h.final?'Finalised':'Draft'}</span><div class="row">${btn('open'+h.month,'Open')}${h.final?'':btn('del'+h.month,'Delete','','delete20')}</div></div>`).join(''):'<p class="empty13">Drafts and finalised letters will appear here.</p>'}</div></section>`;
 function label(){
  const m=$('end13').value,old=r.history.find(x=>x.month===m);
  $('span13').textContent=m?atRange13(m):'';$('begin13').disabled=!m||!active.length&&!old;
  $('begin13').textContent=old?'Open '+(old.final?'finalised letter':'draft'):'Choose holidays'
 }
 on('trash33',()=>drafts(true));label();on('end13',label,'input');on('goPeople',employees13);on('begin13',()=>open13($('end13').value));const anchor=$('end13');
 r.history.forEach(h=>{
  on('open'+h.month,()=>open13(h.month));
  on('del'+h.month,()=>moveAttendance33(h,r.revision,false,()=>{if(anchor===$('end13'))return atHome()}))
 })
}
async function open13(month){
 const r=await api('staffOpen',{month}),days=atDays_(month),final=r.history.some(h=>h.month===month&&h.final);
 if(r.office)state.office=r.office;const office=state.office;const d=r.record||{month,staff:r.staff.filter(x=>!x.archived),office,events:[],manual:{},edits:{},dispatch:office.prefix,date:'E-Sign Date',to:state.attendanceTo||'',subject:'मासिक उपस्थिति '+[days[0],days.at(-1)].map(e=>new Date(e.iso+'T00:00:00Z').toLocaleDateString('hi-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})).join(' से ')+' तक भिजवाने बाबत्।',endNote:''};
 if(!r.record)await suggest17(d,office.prefix);
 normalize14(d,days);
 if(!d.staff.length)throw Error('Add employees first.');
 d.staff.forEach(e=>{const latest=r.staff.find(p=>p.uid===e.uid);if(latest)e.years=latest.years});
 at13={r,d,days,final,locked:final,step:r.record?d.staff.length+1:0};dirty=false;draw13()
}
function draw13(){
 const {d,step,final,locked}=at13,n=d.staff.length,review=step>n;
 const person=d.staff[step-1];
 $('main').innerHTML=`<section class="atWrap ${review?'review13':'atNarrow'}">
 <div class="atHead"><div><button class="plain" id="return13">‹ Staff Attendance</button><h1>${review?'Attendance letter':person?esc(person.name):'Select holidays'}</h1>
 <div class="sub13">${atRange13(d.month)} · ${person?esc(person.post)+' · Employee '+step+' of '+n:final?locked?'Finalised':'Correcting final attendance':n+' employees'}</div></div>
 <div class="atButtons"><span id="atState" role="status">${dirty?'Unsaved changes':''}</span>
 ${final?'':btn('draft13','Save draft','save')}
 ${review?btn('print13Pdf','Save PDF','download')+btn('print13','Print','print'):''}
 ${review?(locked?btn('correct13','Correct','create'):btn('final13',final?'Finalise correction':'Finalise','','primary')):''}</div></div>
 ${locked?'':`<div class="steps13">${btn('hol13','1 · Holidays','',!step?'on':'')}<select aria-label="Employee step" id="which13" class="${person?'on':''}"><option value="">2 · Employees</option>${d.staff.map((p,i)=>`<option value="${i+1}" ${step===i+1?'selected':''}>${i+1} · ${esc(p.name)}</option>`).join('')}</select>${btn('rev13','3 · Review','',review?'on':'')}</div>`}
 <div id="stage13"></div></section>`;
 on('return13',()=>{if(canLeave())return atHome()});
 on('hol13',()=>step13(0));on('which13',e=>step13(+e.target.value||1),'change');on('rev13',()=>step13(n+1));
 on('draft13',()=>save13(false));on('final13',()=>save13(true));
 on('correct13',()=>{at13.locked=false;draw13()});
 if(review)letter13();else survey13(person);
 window.scrollTo(0,0)
}
function changed13(){dirty=true;if($('atState'))$('atState').textContent='Unsaved changes'}
function step13(step){
 capture14();
 if(at13.pending&&at13.ready)at13.add();if(saving)return;if(at13.pending&&!confirm('Discard this unfinished range?'))return draw13StepReset();
 at13.pending=false;at13.step=step;draw13()
}
function draw13StepReset(){if($('which13'))$('which13').value=at13.step>0&&at13.step<=at13.d.staff.length?String(at13.step):''}
function survey13(person){
 const {d,days,step,r}=at13,uid=person?.uid||'*';
 const codes=['CL','HC','ML','PL','RH','EOL','A','OD','OT','T','ED','WFH'];
 let start=null,end=null,editing=-1;
 const label=c=>c==='HC'?'P ½ CL':c;
 const yearInfo=()=>person?atSummary_(d,person,r.history).years.map(y=>y.year+' · '+y.left+' CL left').join(' / '):'';
 $('stage13').innerHTML=`<div class="atCard">
 <div class="atLine"><b>${person?'Leave, duty & travel':'Government holidays'}</b><small id="yearInfo">${yearInfo()}</small></div>
 ${person?`<label class="label" for="kind13">Type of entry</label><select id="kind13">${codes.map(c=>`<option value="${c}">${label(c)} · ${atCodes_[c]}</option>`).join('')}</select>`:''}
 <p>Choose the first and last day. Tap twice for a single day. ${person?'Weekends and holidays are skipped.':'Weekends are already off.'}</p>
 <div class="calendar13"><div class="week13">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(a=>'<b>'+a+'</b>').join('')}</div>
 <div class="dates13">${days.map((v,i)=>`<button id="dt${i}" aria-label="${showDate13(v)}" ${i?'':'style="grid-column:'+((v.week+6)%7+1)+'"'}><span>${v.n}${!i||v.n===1?' '+showDate13(v).split(' ')[1]:''}</span><small></small></button>`).join('')}</div></div>
 <div class="atLine"><strong id="picked13" aria-live="polite"></strong>${btn('clear13','Clear','','plain')}</div>
 <div id="note13" hidden><div class="atLine"><b>Order / duty note</b>${rocker('Note')}</div><div id="noteBody13" contenteditable="true" role="textbox" spellcheck="false" aria-multiline="true" aria-label="Order or duty note" data-hint="Type in Kruti Dev. Switch to EN for references and dates."></div>
 ${btn('reuse13','Use previous note','','plain')}</div>
 <div class="atFoot">${btn('plus13',person?'Add entry':'Add holiday','plus')}</div>
 <div id="events13"></div></div>
 <div class="atFoot">${btn('back13','Back')}${btn('next13',step===d.staff.length?'Review letter':person?'Next employee':'Continue to employees','arrow','primary')}</div>`;
 const code=()=>person?$('kind13').value:'GH',holder=$('note13').querySelector('.recToggle');
 function last(){
  const prior=d.events.filter((e,j)=>e.uid===uid&&e.code===code()&&j!==editing&&e.note).at(-1);
  if(prior)return prior;
  for(const h of [...r.history].sort((a,b)=>b.at.localeCompare(a.at))){
   const note=h.notes[uid]?.[code()];if(note)return {note:typeof note==='string'?note:note.text,hi:!!note.hi,rich:note.rich||''}
  }
 }
 function noteUI(v){
  $('note13').hidden=!atNote_.includes(code());$('reuse13').hidden=!last();
  noteBox14(holder,v)
 }
 function color(i){
  const b=i??end??start;
  days.forEach((_,j)=>{
   const el=$('dt'+j),inRange=start!==null&&j>=start&&j<=b;
   el.classList.toggle('in13',inRange);el.classList.toggle('tip13',inRange&&(j===start||j===b));
   el.setAttribute('aria-pressed',String(inRange))
  });
  $('picked13').textContent=start===null?'Select a start date':showDate13(days[start])+(end===null?' · Select end':start===end?' · 1 day':' – '+showDate13(days[end])+' · '+(end-start+1)+' days');
  $('plus13').disabled=end===null;
  at13.ready=end!==null;at13.pending=start!==null||!!cleanText14($('noteBody13'))
 }
 function update(){
  const marks=atGrid_(d,uid);
  days.forEach((v,i)=>{
   const el=$('dt'+i),c=marks[i];el.className=c==='GH'?'off13 gh13':atOff_.includes(c)?'off13':c==='P'?'':'busy13';
   el.querySelector('small').textContent=c==='P'?'':label(c);
   el.title=showDate13(v)+' · '+atCodes_[c]
  });
  $('yearInfo').textContent=yearInfo();
  $('events13').innerHTML=d.events.map((e,j)=>e.uid!==uid?'':`<div class="event13"><div><b>${label(e.code)}</b> · ${showDate13(days[e.a])}${e.b!==e.a?' – '+showDate13(days[e.b]):''}<small class="kdNote14">${noteHTML14(e)}</small></div>${btn('change'+j,'Edit','','plain')}${btn('del'+j,'Remove','','plain')}</div>`).join('');
  d.events.forEach((e,j)=>{
   if(e.uid!==uid)return;
   on('change'+j,()=>{editing=j;start=e.a;end=e.b;if(person)$('kind13').value=e.code;noteUI(e);$('plus13').textContent='Update entry';color();$('stage13').scrollIntoView({block:'start'})});
   on('del'+j,()=>{d.events.splice(j,1);changed13();reset()})
  });color()
 }
 function reset(){
  editing=-1;start=end=null;noteUI();$('plus13').innerHTML=icon('plus')+(person?'Add entry':'Add holiday');update()
 }
 function add(){
  encodeHindi14($('noteBody13'));
  const c=code(),note=atNote_.includes(c)?cleanText14($('noteBody13')):'';
  if(end===null)throw Error('Select the first and last day.');
  if(atNote_.includes(c)&&!note){$('noteBody13').focus();throw Error('Enter a note or reuse the previous one.')}
  const e={uid,code:c,a:start,b:end,note,hi:holder.dataset.mode==='H',rich:note?cleanHTML14($('noteBody13').innerHTML):''};
  const next=[...d.events];next[editing<0?next.length:editing]=e;
  const conflict=atOverlap_(next,days);if(conflict>=0)throw Error('Already marked on '+showDate13(days[conflict])+'. Edit the existing entry.');
  if(person&&!days.slice(start,end+1).some(v=>v.base==='P'&&!d.events.some(x=>x.uid==='*'&&x.a<=days.indexOf(v)&&x.b>=days.indexOf(v))))throw Error('This range has no working days. Use the review grid to override an off day.');
  d.events=next;changed13();reset()
 }
 days.forEach((v,i)=>{
  on('dt'+i,()=>{
   if(start===null||end!==null||i<start){start=i;end=null}
   else end=i;
   color();if(end!==null&&!person)add()
  });
  on('dt'+i,()=>{if(start!==null&&end===null&&i>=start)color(i)},'pointerenter')
 });
 $('stage13').querySelector('.dates13').onpointerleave=()=>color();
 on('kind13',()=>{noteUI();color()},'change');on('noteBody13',()=>color(),'input');
 on('reuse13',()=>{noteUI(last());color();const ed=$('noteBody13');ed.focus();getSelection().selectAllChildren(ed);getSelection().collapseToEnd()});
 on('clear13',reset);on('plus13',add);on('back13',()=>step?step13(step-1):canLeave()&&atHome());
 on('next13',()=>{if(at13.pending)add();step13(step+1)});
 at13.add=add;if(!person)$('plus13').hidden=true;
 reset()
}
async function save13(final){
 const a=at13,{d,r}=a;
 capture14();
 if(a.pending&&a.ready)a.add();if(a.pending)throw Error('Complete or clear the selected range first.');
 if(saving)return;
 if(final){
  if(!d.dispatch||d.dispatch===d.office.prefix||!d.date||!d.subject||!d.to)throw Error('Complete the dispatch number, date, recipient and subject.');
  const neg=d.staff.filter(e=>atSummary_(d,e,r.history).years.some(y=>y.left<0)).map(e=>e.name);
  if(!confirm((neg.length?'Negative CL balance for '+neg.join(', ')+'.\n':'')+(a.final?'Replace the previous final counts':'Post these counts to the leave register')+' for '+atRange13(d.month)+'?'))return
 }
 const el=$('main');saving=true;el.inert=true;$('atState').textContent='Saving…';
 try{
  const result=await api('staffPut',{record:d,revision:r.revision,month:d.month,final,revise:a.final});
  r.revision=result.revision;
  r.history=r.history.filter(h=>h.month!==d.month).concat({month:d.month,at:new Date().toISOString(),final,usage:result.usage,notes:result.notes});
  dirty=false;$('atState').textContent='Draft saved';
  if(final){if(!a.final)d.layout33=true;a.final=a.locked=true;draw13();toast('Attendance finalised · leave register updated')}
 }finally{el.inert=false;saving=false;if($('atState')?.textContent==='Saving…')$('atState').textContent='Not saved'}
}
function letter13(){
 const {d,days,r,locked}=at13;
 const range=atRange13(d.month),decJan=days[0].year!==days.at(-1).year;
 const editable=locked?'':'contenteditable="true" spellcheck="false"';
 const region=(k,v,cls,attr,id='',initial='')=>{
  let value=attr==='key'?d[k]:d.edits[k]??v;
  const uni=/[\u0900-\u097f]/.test(value||'');
  if(uni||/[\u0900-\u097f]/.test(v||''))cls+=' kd14';
  const body=d.rich[k]!=null?cleanHTML14(d.rich[k]):uni?bilingual14(value):initial&&!Object.hasOwn(d.edits,k)?initial:esc(value);
  return `<span class="edit13 ${cls}" ${id?'id="'+id+'"':''} data-${attr}="${k}" ${editable}>${body}</span>`
 };
 const text=(k,v,cls='',initial='',id='')=>region(k,v,cls,'field',id,initial);
 const field=(k,cls='',initial='')=>region(k,d[k],cls,'key','',initial);
 const headings=['Working days','Present in office','CL eligibility','CL used','CL balance','Other leave'];
 const codeName=c=>c==='HC'?'P ½ CL':c;
 const red=c=>['A','CL','ML','PL','EOL','RH','GH','OD','ED','T','WFH','OT'].includes(c);
 const options=Object.entries(atCodes_).map(([c,n])=>`<option value="${c}">${codeName(c)} · ${n}</option>`).join('')+'<option value="reset">Use calendar default</option>';
 function cell(c,i,j){
  const desc=d.staff[i].name+' · '+showDate13(days[j]);
  return `<td class="day13"><span></span>${locked?'':`<select aria-label="${esc(desc)}" data-row="${i}" data-day="${j}">${options}</select>`}</td>`
 }
 const noteOne=kdOne14.map(([h,e])=>h+e).join('');
 const richOne=kdOne14.map(([h,e])=>esc(h)+en14(e)).join('');
 $('stage13').innerHTML=`<div class="reviewTools13 noprint"><span>${locked?'Finalised letter':'Select a day to change its status. Edit text directly on the letter.'}</span>
 <div class="atButtons">${locked?'':btn('clearOverrides','Reset day edits')}${btn('atZoom','Fit width')}${btn('actual13',phoneView()?'Edit days':'100%')}</div></div>
 ${locked?'':reviewBar14()}
 <div id="paperTray"><article id="letter13"  lang="hi">
 <div id="head13">${header(at13.final&&!d.layout33?d.office:{...d.office,documentPt:13})}</div>
 <div class="send13">${field('to','kd14')}</div><div class="subject13"><span class="kd14">fo"k; &amp; </span>${field('subject','kd14',legacy14(d.subject))}</div>
 ${text('bodyText14','','kd14','','bodyText14')}
 <table class="grid13"><colgroup><col style="width:2.1%"><col style="width:11%"><col style="width:6.9%">${days.map(()=>'<col>').join('')}${headings.map((_,i)=>'<col style="width:'+(i===5?5:3.1)+'%">').join('')}</colgroup>
 <thead><tr><th class="kd13">Ø-<br>la-</th><th class="kd13">uke vf/kdkjh @ deZpkjh</th><th class="kd13">in</th>${days.map(v=>`<th title="${showDate13(v)}">${v.n}</th>`).join('')}${headings.map((h,i)=>`<th class="vert13"><span>${h}<br>${i===2||i===4?(decJan?'Dec / Jan':i===4?'As on '+showDate13(days.at(-1)):days[0].year):range}${i===5?'<br>PL / EOL / ML / RH':''}</span></th>`).join('')}</tr></thead>
 <tbody>${d.staff.map((e,i)=>`<tr id="emp13-${i}"><td>${i+1}</td><td>${text('name'+i,e.hiName,'kd13')}</td><td>${text('post'+i,e.hiPost,'kd13')}</td>${atGrid_(d,e.uid).map((c,j)=>cell(c,i,j)).join('')}${headings.map(()=>'<td class="sum13"></td>').join('')}</tr>`).join('')}</tbody></table>
 <div class="dispatch" id="repeat14" ${d.edits.secondNo||d.edits.secondDate?'':'hidden'}><div><span class="kd14">Øekad &amp; </span>${text('secondNo','',mode(d.office,'prefix')==='H'?'kd13':'')}</div><div><span class="kd14">fnukad &amp; </span>${text('secondDate','')} ${locked?'':btn('remove14','Remove','','noprint plain')}</div></div>
 <div class="notes13">
 <div><b class="kd14">uksV &amp; </b>1. ${text('fixed1',noteOne,'kd14',richOne)}</div>
 <div>2. ${text('fixed2',kdTwo14,'kd14')}</div>
 <div>3. ${text('fixed3',kdThree14,'kd14')}</div>
 <div id="dynamic13"></div>
 <div class="extra13">${field('endNote','kd14')}</div>
 </div>
 <div class="sign13">(<span id="sigName13"></span>)<br><span id="sigPost13"></span><br><span id="sigUnit13"></span></div>
 </article></div><div id="status13" class="noprint"></div>
 ${locked?'':`<div class="atFoot noprint">${btn('goBack13','Back to employees')}${btn('more13','Add note','plus')}</div>`}`;
 const paper=$('letter13');
 const hd=$('head13');
 hd.querySelector('.dispatch').innerHTML=`<div><span class="kd14">Øekad &amp; </span>${field('dispatch',mode(d.office,'prefix')==='H'?'kd13':'')}</div><div><span class="kd14">fnukad &amp; </span>${field('date')}</div>`;
 const keys=['state','name',...(d.office.address?['','address']:[]),...(d.office.email?['','email']:[]),...(d.office.phone?['','phone']:[])];
 hd.querySelectorAll('.letterhead span').forEach((el,i)=>{if(keys[i])el.innerHTML=text('hd'+keys[i],d.office[keys[i]])});
 for(const [k,id] of [['officer','sigName13'],['post','sigPost13'],['unit','sigUnit13']]){
  $(id).innerHTML=officeText(at13.final&&!d.layout33?d.office:{...d.office,documentPt:13},k);$(id).firstElementChild.innerHTML=text('sig'+k,d.office[k])
 }
 let rewire;
 function syncNotes(){
  const rows=[],missing=[];
  const marks=d.staff.map(e=>atGrid_(d,e.uid));
  d.events.forEach((e,i)=>{
   if(!atNote_.includes(e.code))return;
   const pos=d.staff.findIndex(p=>p.uid===e.uid);
   if(!marks[pos].slice(e.a,e.b+1).includes(e.code))return;
   rows.push('<span class="edit13 kdNote14" data-note="'+i+'" '+editable+'>'+noteHTML14(e)+'</span>')
  });
  d.staff.forEach((e,i)=>marks[i].forEach((c,j)=>{
   if(!atNote_.includes(c)||d.events.some(v=>v.uid===e.uid&&v.code===c&&v.a<=j&&v.b>=j))return;
   const key='dayNote'+e.uid+'_'+j+'_'+c;
   if(!d.edits[key]?.trim())missing.push(e.name+' · '+c);
   rows.push(esc(e.name)+' · '+showDate13(days[j])+' · '+c+' – '+text(key,'','manualNote13 kd14'))
  }));
  $('dynamic13').innerHTML=rows.map((line,k)=>'<div>'+(k+4)+'. '+line+'</div>').join('');
  if(rewire)rewire();
  $('status13').textContent=missing.length?'Complete the notes at the bottom of the letter for '+missing.join(', '):'';

 }
 function updateRow(i){
  const e=d.staff[i],row=$('emp13-'+i),t=atSummary_(d,e,r.history),marks=atGrid_(d,e.uid);
  const yrs=k=>t.years.map(x=>x[k]).join(' / ');
  const values=[t.work,t.present,yrs('quota'),decJan?yrs('cl'):t.cl,yrs('left'),Object.entries(t.other).map(([c,n])=>c+' '+n).join('\n')||'–'];
  row.querySelectorAll('.sum13').forEach((v,j)=>{v.classList.toggle('split13',decJan);v.textContent=decJan&&[2,3,4].includes(j)?String(values[j]).replace(' / ',' /\n'):values[j]});
  row.querySelectorAll('.day13').forEach((td,j)=>{
   const c=marks[j],b=td.querySelector('span'),select=td.querySelector('select');
   b.className=(red(c)?'red13 ':'')+(['SAT','SUN','WFH','EOL'].includes(c)?'tight13':'');b.innerHTML=c==='HC'?'P<br><b class="red13">½ CL</b>':c;
   td.classList.toggle('manual13',!!d.manual[e.uid]?.[j]);
   td.title=e.name+' · '+showDate13(days[j])+' · '+atCodes_[c];
   if(select){select.value=c;select.title=td.title}
  })
 }
 function updateAll(){d.staff.forEach((_,i)=>updateRow(i));syncNotes()}
 updateAll();
 if(!locked)rewire=linkReview14();else if(fileYear25(d.dispatch)){const no=paper.querySelector('[data-key=dispatch]');no.classList.remove('kd13','kd14');no.style.fontFamily='Times New Roman'}
 paper.oninput=e=>{if(e.target.closest('.edit13')){saveRegion14(e.target.closest('.edit13'));changed13()}};
 paper.addEventListener('focusout',ev=>{
  if(ev.target.matches('.edit13')){encodeHindi14(ev.target);saveRegion14(ev.target)}
  if(ev.target.classList.contains('manualNote13')&&![...paper.querySelectorAll('.manualNote13')].some(e=>!e.innerText.trim()))$('status13').textContent=''
 });
 paper.onchange=ev=>{
  capture14();const s=ev.target,i=+s.dataset.row,j=+s.dataset.day,uid=d.staff[i].uid;
  const row=d.manual[uid]||(d.manual[uid]={});
  if(s.value==='reset')delete row[j];else row[j]=s.value;
  updateRow(i);syncNotes();changed13()
 };
 $('printSize').textContent='@page{size:297mm 210mm;margin:11mm 12mm 16mm}';
 function fit(){paper.classList.remove('touch13');paper.style.zoom=Math.min(1,($('paperTray').clientWidth-8)/paper.offsetWidth)}
 if(!phoneView())fit();else paper.classList.add('touch13');
 on('atZoom',fit);on('actual13',()=>{paper.classList.toggle('touch13',phoneView());paper.style.zoom=1});
 on('goBack13',()=>step13(d.staff.length));on('more13',()=>{paper.querySelector('.extra13 span').focus()});
 on('clearOverrides',()=>{if(confirm('Remove all manual day changes and use the survey ranges?')){capture14();d.manual={};updateAll();changed13()}});
 for(const key of ['print13','print13Pdf'])on(key,async()=>{
  capture14();const needed=new Set([KRUTI,'Times New Roman']);
  for(const el of paper.querySelectorAll('[style*="font-family"]')){
   const f=el.style.fontFamily.split(',')[0].replace(/["']/g,'').trim();if(fontNames.includes(f)&&f!=='Mangal')needed.add(f)
  }
  for(const name of needed)if(!await available(name)){await fontDialog();return}
  await Promise.all([...paper.querySelectorAll('img')].map(im=>im.decode()));await document.fonts.ready;document.title='Staff Attendance '+d.month;fitAttendance16();await export17(key.endsWith('Pdf'))
 })
}


