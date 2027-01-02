function codec37(){
 const map={...kdPairs14,'़':'+','ॅ':'W','्र':'z','ह्न':'à','क्त':'ä','ट्ट':'Í','ट्ठ':'Î','ड्ढ':'Ï','न्न':'é','•':'Û','ट्र':'Vª','ड्र':'Mª','ठ्र':'Bª','ढ्र':'<ª',
 '१':'ƒ','२':'„','३':'…','४':'†','५':'‡','६':'ˆ','७':'‰','८':'Š','९':'‹','०':'Œ',
 '॰':'å','॥':'AA','(':'¼',')':'½','{':'¿','}':'À','=':'¾','+':'$','-':'&','/':'@',',':']','.':'-',';':'(','?':'\\','!':'!','“':'ß','”':'Þ','‘':'^','’':'*','÷':'»'};
 const back={};
 for(const [key,v] of Object.entries(map))if(v)back[v]=key;
 for(const [key,v] of Object.entries(kdHalf14))back[v]=key+'्';
 Object.assign(back,{f:'ि',Z:'Z','Á':'प्र','ç':'प्र','Ã':'ई','Ä':'घ','Ü':'श्','ª':'्र','¢':'े','¨':'ो','®':'ो','©':'ौ','±':'Zं','£':'ख्र','è':'ध्','ñ':'॰','–':'दृ','—':'कृ','Ù':'त्त्','Ó':'च्य','Ô':'ड्ढ','Ñ':'कृ','Ö':'झ्','ì':'द्द','î':'य्','Ë':'ध्','í':'ट्ट','ï':'ड्ड','ð':'ठ्ठ','ò':'ॉ','ó':'स्त्र','ô':'क्क','õ':'र्','ö':'द्र','÷':'झ्','ù':'द्म','²':'ं','Û':'•','Nª':'छ्र','Vª':'ट्र','Bª':'ठ्र','Mª':'ड्र','<ª':'ढ्र'});
 function encode(input){
  const parts=[];
  function put(s,plain=false){
   if(parts.length&&parts.at(-1).plain===plain)parts.at(-1).s+=s;else parts.push({s,plain})
  }
  for(const [unit] of input.replace(/[क़-य़ऱऩऴ]/g,x=>x.normalize('NFD')).matchAll(/(?:[क-ह]़?्)*[क-ह]़?[ािीुूृेैोौॉॅंँः्]*|॥|./gsu)){
   if(map[unit]){put(map[unit]);continue}
   if(!/^[क-ह]/.test(unit)){put(unit,!/^[0-9\s]$/.test(unit));continue}
   const reph=/^र्[क-ह]/.test(unit);
   let s=unit.slice(reph?2:0),out=s.includes('ि')?'f':'';
   s=s.replace('ि','');
   const tail=reph?s.match(/[ंँः]*$/)[0]:'';
   s=s.slice(0,s.length-tail.length);
   while(s){
    let key=[s.slice(0,3),s.slice(0,2),s[0]].find(k=>map[k])||s[0];
    s=s.slice(key.length);
    if(/^्र/.test(s)&&/[टठडढछ]$/.test(key)){out+=map[key]+'ª';s=s.slice(2)}
    else if(/^्[क-ह]/.test(s)&&!s.startsWith('्र')&&kdHalf14[key]){out+=kdHalf14[key];s=s.slice(1)}
    else out+=map[key]||key
   }
   put(out+(reph?'Z':'')+Array.from(tail,x=>map[x]).join(''))
  }
  return parts
 }
 function decode(raw){
  let s=raw.replace(/[ÆÇÉÊÈ]/g,c=>({'Æ':'\uE000','Ç':'\uE001','É':'\uE002','Ê':'\uE003','È':'ीं'})[c]),out='';
  for(let i=0;i<s.length;){
   let key=[s.slice(i,i+3),s.slice(i,i+2),s[i]].find(k=>back[k])||s[i];
   out+=back[key]||key;i+=key.length
  }
  return out.replace(/([ि\uE000-\uE003])((?:[क-ह]़?्)*[क-ह]़?)/g,(_,m,c)=>c+'ि'+({'ि':'','\uE000':'Z','\uE001':'ं','\uE002':'Zं','\uE003':'Z'})[m])
   .replace(/((?:[क-ह]़?्)*[क-ह]़?[ािीुूृेैोौॉॅंँः]*)Z/g,'र्$1').replace(/[\uE000-\uE003]/g,c=>'ÆÇÉÊ'[c.charCodeAt(0)-57344]).normalize('NFC')
 }
 return {encode,decode}
}
// Unicode dictation uses the Pages launcher so microphone permission belongs
// to the visible site, even when Apps Script nests the editor inside frames.
function hindiDictation(u,k,convert){
 if(!/^https:\/\//.test(portal43) || window===window.top)return;
 const mic=document.createElement('button'), note=document.createElement('small');
 mic.type='button'; mic.id='hindiMic'; mic.lang='hi';
 mic.style.cssText='display:inline-flex;align-items:center;gap:6px;min-height:40px';
 mic.innerHTML='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/></svg><span></span>';
 const caption=mic.lastElementChild;
 note.lang='hi';note.setAttribute('role','status');
 note.style.cssText='padding:8px 14px;line-height:1.55;background:var(--lav);color:var(--violet)';
 const header=u.closest('article').querySelector('header');
 header.append(mic);header.after(note);note.hidden=true;note.style.display="none";
 const controls=[...$('symbols37').querySelectorAll('button'),$('copyuni37'),$('copykd37')];
 let port,timer,base,start,end,listening=false;
 function label(text,pressed){
  caption.textContent=text;mic.setAttribute('aria-pressed',String(pressed));
 }
 function show(text){note.textContent=text;note.hidden=!text;note.style.display=text?"block":"none"}
 function lock(value){u.readOnly=k.readOnly=value;for(const el of controls)el.disabled=value}
 function reset(message){
  clearTimeout(timer);port?.close();port=null;listening=false;lock(false);
  mic.disabled=false;label('हिन्दी बोलें',false);show(message)
 }
 function cancel(){
  if(!port)return;
  port.postMessage('cancel');reset('')
 }
 function display(text){
  const left=base.slice(0,start),right=base.slice(end);
  const gap=left&&!/\s$/.test(left)&&!/[(“‘]$/.test(left)?' ':'';
  const after=right&&!/^[\s।,;:?!.)”’]/.test(right)?' ':'';
  const prefix=left+gap+text;
  u.value=text?prefix+after+right:base;
  if(text)u.setSelectionRange(prefix.length,prefix.length);
  else u.setSelectionRange(start,end);
  convert(u);
  if(!right){u.scrollTop=u.scrollHeight;k.scrollTop=k.scrollHeight}
 }
 const errors={
  unsupported:'इस ब्राउज़र में वॉइस टाइपिंग उपलब्ध नहीं है। नया Chrome या Safari आज़माएँ।',
  denied:'इस साइट को माइक्रोफ़ोन की अनुमति देकर दोबारा प्रयास करें।',
  micError:'माइक्रोफ़ोन शुरू नहीं हुआ। उसकी सेटिंग जाँचें और फिर प्रयास करें।',
  loadError:'हिन्दी मॉडल लोड नहीं हुआ। इंटरनेट कनेक्शन जाँचकर फिर प्रयास करें।',
  error:'आवाज़ को लिखने में समस्या आई। कृपया फिर प्रयास करें।',
  cancel:'माइक्रोफ़ोन बंद है।'
 };
 reset('');
 mic.onclick=()=>{
  if(port){
   if(!listening)return cancel();
   mic.disabled=true;port.postMessage('stop');return
  }
  const channel=new MessageChannel(),current=port=channel.port1;
  label('रद्द करें',true);show('हिन्दी मॉडल तैयार हो रहा है… पहली बार लगभग 35 MB डाउनलोड होगा।');
  timer=setTimeout(()=>{cancel();show('डैशबोर्ड की वेबसाइट फिर से खोलें और दोबारा प्रयास करें।')},6000);
  current.onmessage=({data})=>{
   if(port!==current||!u.isConnected)return;
   clearTimeout(timer);
   if(data.type==='loading')return;
   if(data.type==='permission')return show('माइक्रोफ़ोन की अनुमति दें…');
   if(data.type==='listening'){
    base=u.value;start=u.selectionStart;end=u.selectionEnd;
    listening=true;lock(true);label('रोकें',true);
    return show('सुन रहा है… हिन्दी में बोलें। अंतिम पाठ के लिए रोकें दबाएँ।')
   }
   if(data.type==='finishing'){mic.disabled=true;return show('पाठ तैयार हो रहा है…')}
   if(listening&&(data.type==='text'||data.type==='done')){
    display(data.text);
    if(data.type==='done')reset(data.text?'':'आवाज़ नहीं मिली। कृपया फिर बोलें।');
    return
   }
   reset(errors[data.type]||errors.error)
  };
  window.top.postMessage('office-hindi-mic',portal43,[channel.port2])
 };
 $('clear37').addEventListener('click',cancel,true);
 const observer=new MutationObserver(()=>{if(!u.isConnected){cancel();observer.disconnect()}});
 observer.observe($('main'),{childList:true});
}
function converter37(){
 dirty=false;nav(12);enable13();
 const {encode,decode}=codec37();
 const pane=(id,label,sub,placeholder)=>`<article><header><div><label for="${id}">${label}</label><small>${sub}</small></div>${id==='uni37'?'':'<button id="raw37" aria-pressed="false">Raw text</button>'}</header>
 <div class="field37"><textarea id="${id}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" placeholder="${placeholder}" ${id==='uni37'?'lang="hi-IN" inputmode="text"':''}></textarea><div hidden id="preview${id}"></div></div>
 <footer><span id="count${id}"></span><button id="copy${id}">Copy ${label}</button></footer></article>`;
 $('main').innerHTML=`<section id="desk37"><header><div><small>TOOLS &nbsp; / &nbsp; हिन्दी</small><h1>Unicode <span>⇄</span> Kruti Dev</h1></div><button id="clear37">Clear both</button></header>
 <p>Type or paste on either side to convert instantly.</p>
 <p id="status37" role="status"></p><div class="pair37">${pane('uni37','Unicode','Mangal · हिन्दी','यहाँ हिन्दी लिखें…')}${pane('kd37','Kruti Dev','010 · Remington','Paste Kruti Dev text…')}</div>
 <div id="symbols37">Insert ${['।','॥','॰','़','ँ','्','“','”','(',')','/','₹','%','@','+','–'].map(c=>'<button>'+c+'</button>').join('')}</div>
 <p id="mixed37" hidden>English and unsupported symbols keep their original font in formatted copies. Plain Kruti Dev text can be ambiguous.</p>
 <p id="font37"></p></section>`;
 const u=$('uni37'),k=$('kd37'),v=$('previewkd37'),status=$('status37');
 let parts=[],previous='',raw=false,active=u;
 hindiDictation(u,k,field=>{active=field;convert(field)});
 function html(){return parts.map(({s,plain})=>'<span style="font-family:'+(plain?'Arial, sans-serif':'Kruti Dev 010')+'">'+esc(s)+'</span>').join('')}
 function update(){
  previous=k.value;
  for(const field of [u,k])$('count'+field.id).textContent=(field.value.trim().match(/\S+/g)||[]).length+' words';
  const mixed=parts.some(p=>p.plain);
  $('mixed37').hidden=!mixed;
  v.hidden=raw||!mixed||document.activeElement===k;
  k.style.opacity=v.hidden?'1':'0';
  if(!v.hidden)v.innerHTML=html();
  k.classList.toggle('raw37',raw);$('raw37').setAttribute('aria-pressed',String(raw))
 }
 function convert(field){
  status.textContent='';
  if(field===u){parts=encode(u.value);k.value=parts.map(p=>p.s).join('')}
  else{
   const next=k.value;let a=0,b=0;
   while(a<previous.length&&previous[a]===next[a])a++;
   while(b<Math.min(previous.length,next.length)-a&&previous.at(-1-b)===next.at(-1-b))b++;
   const mask=parts.map(p=>(p.plain?'1':'0').repeat(p.s.length)).join('');
   const flags=mask.slice(0,a)+'0'.repeat(next.length-a-b)+mask.slice(previous.length-b);
   parts=Array.from(flags.matchAll(/1+|0+/g),m=>({plain:m[0][0]==='1',s:next.slice(m.index,m.index+m[0].length)}));
   u.value=parts.map(p=>p.plain?p.s:decode(p.s)).join('')
  }
  update()
 }
 for(const field of [u,k]){
  field.onfocus=()=>{active=field;update()};
  field.onblur=()=>update();
  if(field===k)field.onscroll=()=>{v.scrollTop=k.scrollTop};
  field.oninput=()=>convert(field);
  field.oncompositionupdate=()=>requestAnimationFrame(()=>{if(field.isConnected&&document.activeElement===field)convert(field)});
  field.oncompositionend=()=>convert(field);
  on('copy'+field.id,async()=>{
   if(!field.value)return;
   try{
    if(field===k&&window.ClipboardItem&&navigator.clipboard?.write){
     const blob=(s,type)=>new Blob([s],{type});
     await navigator.clipboard.write([new ClipboardItem({'text/plain':blob(k.value,'text/plain'),'text/html':blob('<div style="white-space:pre-wrap">'+html()+'</div>','text/html')})])
    }else await navigator.clipboard.writeText(field.value);
    status.textContent='Copied '+(field===k?'Kruti Dev':'Unicode')
   }catch{field.focus();field.select();status.textContent=document.execCommand('copy')?'Copied as plain text':'Text selected. Use Copy on your device.'}
  })
 }
 function insert(field,text){
  field.focus();field.setRangeText(text,field.selectionStart,field.selectionEnd,'end');convert(field)
 }
 $('symbols37').onclick=e=>{
  if(e.target.tagName!=='BUTTON')return;
  const c=e.target.textContent;
  if(active===k){
   const offset=n=>{let length=0;for(const {plain,s} of parts){if(n<=0)break;const part=s.slice(0,n);length+=(plain?part:decode(part)).length;n-=s.length}return length};
   u.setSelectionRange(offset(k.selectionStart),offset(k.selectionEnd))
  }
  insert(u,c)
 };
 on('clear37',()=>{u.value='';convert(u);u.focus()});
 on('raw37',()=>{raw=!raw;update()});
 available(KRUTI).then(ok=>{if(!ok&&k.isConnected){$('font37').textContent='Kruti Dev 010 unavailable. Showing encoded text until the font loads.';raw=true;update()}});
 update()
}
