function ogFont(r){
 return r.language==='kruti'&&!/[\u0900-\u097f]/.test(r.text)?KRUTI:/[\u0900-\u097f]/.test(r.text)?'Mangal':'Times New Roman'
}
function ogInsert(r){
 if(currentView!==0||!$('body'))return;
 const family=ogFont(r),pt=bodyPoints(family,pageSpec(order).base);
 available(family);
 const template=document.createElement('template');
 template.innerHTML=family===KRUTI?esc(r.text):ogMarkup(r.text);
 for(const node of template.content.childNodes){
  const table=node.querySelector?.('table');
  if(table){
   table.style.fontFamily='"'+family+'", serif';table.style.fontSize=pt+'pt';$('body').append(table.cloneNode(true));continue
  }
  for(const line of node.textContent.trim().split(/\n+/)){
   if(!line)continue;const p=document.createElement('p');p.style.fontFamily='"'+family+'", serif';p.style.fontSize=pt+'pt';p.textContent=line;$('body').append(p)
  }
 }
 range=null;activeEditor=null;setDirty();count();schedulePages();checkFonts();$('og').close();if(phoneView())showDocumentView('Write');$('body').lastElementChild?.scrollIntoView({block:'nearest'});toast('Added to the order. Review it before saving.')
}


function ogExcluded(name){
 const s=String(name||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,'');
 return /a+dha+r|aa+da+r|aadhr|passb[o0]+k|pasbuk|bank|आधार|पासबुक|बैंक|बेंक|बॅंक/.test(s)
}

function ogMarkup(text){
 const inline=s=>esc(s).replace(/\*\*([^\n]+?)\*\*/g,'<strong>$1</strong>').replace(/`([^`\n]+)`/g,'<code>$1</code>');
 let html='',lines=String(text||'').split('\n'),code=false;
 for(let i=0;i<lines.length;i++){
  const s=lines[i];
  if(s.startsWith('```')){html+=code?'</pre>':'<pre>';code=!code;continue}
  if(code){html+=esc(s)+'\n';continue}
  if(s.includes('|')&&/^\s*\|?\s*:?-{3,}/.test(lines[i+1]||'')&&lines[i+1].includes('|')){
   const row=(s,k)=>'<tr>'+s.trim().replace(/^\||\|$/g,'').split('|').map(c=>'<'+k+'>'+inline(c.trim())+'</'+k+'>').join('')+'</tr>';
   html+='<div class="ogTable"><table><thead>'+row(s,'th')+'</thead><tbody>';i++;
   while(i+1<lines.length&&lines[i+1].includes('|'))html+=row(lines[++i],'td');
   html+='</tbody></table></div>';continue
  }
  if(/^#{1,5} /.test(s))html+='<h3>'+inline(s.replace(/^#+ /,''))+'</h3>';
  else html+=inline(s.replace(/^\s*[-*] /,'• '))+(i<lines.length-1?'\n':'')
 }
 return html+(code?'</pre>':'')
}
function ogPlain(r){return ogFont(r)===KRUTI?r.text:r.text.replace(/^#{1,5} /gm,'').replace(/\*\*([^\n]+?)\*\*/g,'$1').replace(/^\s*[-*] /gm,'• ')}
function officeChat(drafting=false){
 closeOrderMenu();
 const dlg=$('og'),session=rand(),valid=()=>dlg.dataset.session===session&&dlg.open;
 dlg.dataset.session=session;dlg.className='';
 let busy=false,thread='',turns=[],list=[],files=[],seq=0;
 const sparkle=icon('spark'),clip='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12l-8 8a6 6 0 0 1-8-8l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 1 1-3-3l8-8"/></svg>';
 dlg.innerHTML=`<div id="ogSide"><div class="row ogBrand">${sparkle}OfficeGPT</div>${btn('ogNew','New chat','plus')}<input id="ogFind" type="search" aria-label="Search chats" placeholder="Search chats"><small>Recent chats</small><div id="ogHistory">Loading…</div></div>
 <div id="ogRoom"><div id="ogTop" class="row"><button id="ogMenu" title="Chat history" aria-label="Chat history">${icon('list')}</button><div class="grow"><h2>${drafting?'Draft with OfficeGPT':'OfficeGPT'}</h2></div><button id="ogNewTop" title="New chat" aria-label="Start a new chat">${icon('create')}</button><button id="ogClose" aria-label="Close OfficeGPT">${icon('close')}</button></div>
 <div id="ogFlow" role="log"></div><div id="ogFoot"><div id="ogStatus" role="status"></div><div id="ogForm"><div id="ogFiles"></div>
 <textarea id="ogPrompt" aria-label="Message OfficeGPT" rows="1" maxlength="12000" spellcheck="false" placeholder="${drafting?'Describe the order or attach a reference…':'Ask OfficeGPT anything…'}"></textarea>
 <div class="row"><input type="file" id="ogFile" accept="image/png,image/jpeg,image/webp,application/pdf" multiple hidden><button type="button" id="ogAttach" title="Attach a PDF or image" aria-label="Attach a PDF or image">${clip}<span>Attach</span></button>
 <select id="ogLang" ${drafting?'':'hidden'} aria-label="Draft language"><option value="hi">Hindi · Mangal</option><option value="kruti">Hindi · Kruti Dev</option><option value="en">English</option></select>
 <button id="ogSend" aria-label="Send message" title="Send message"><svg viewBox="0 0 24 24"><path d="M12 20V4M5 11l7-7 7 7"/></svg></button></div></div>
 <small id="ogHint">${'Free Gemini may review prompts, attachments and matched Drive files. Use public data only.'} The owner can see saved chats.</small></div></div>`;
 dlg.showModal();
 const flow=$('ogFlow'),lang=$('ogLang'),input=$('ogPrompt'),status=$('ogStatus'),file=$('ogFile');
 function size(){input.style.height='auto';input.style.height=Math.min(170,input.scrollHeight+3)+'px';$('ogSend').disabled=busy||!(files.length||input.value.trim())}
 let elapsedTimer;
 function lock(v,msg=''){
  clearInterval(elapsedTimer);
  if(v){const began=Date.now();elapsedTimer=setInterval(()=>{
   if(!valid()){clearInterval(elapsedTimer);return}
   const seconds=Math.floor((Date.now()-began)/1000);
   if(seconds>=8)status.textContent=(seconds>=25?'Still working. Reading several files can take a minute.':msg)+' · '+seconds+'s'
  },1000)}
  busy=v;status.textContent=msg;status.classList.toggle('thinking',v);
  for(const el of dlg.querySelectorAll('button,select,textarea'))if(!['ogMenu','ogClose'].includes(el.id))el.disabled=v;
  size();if(!v&&valid())input.focus()
 }
 function hello(){
  const examples=drafting?['बैठक में प्रगति रिपोर्ट सहित उपस्थित होने का आदेश लिखें।','Draft a letter requesting a weekly progress report.']:['Summarise the latest block meeting and list action items.','इस पत्र में दिए गए निर्देशों और समय सीमा का सार बताइए।','Help me prepare a meeting agenda.'];
  flow.innerHTML=`<div id="ogHello"><div class="ogStar">${sparkle}</div><h1>${drafting?'What should the order say?':'How can I help today?'}</h1><p>${drafting?'Start with a few details or drop in a reference document.':'Ask a question, explore office records or attach a document.'}</p><div id="ogSuggestions">${examples.map((t,i)=>btn('ogEx'+i,t,['drafts','file','create'][i])).join('')}</div></div>`;
  examples.forEach((t,i)=>on('ogEx'+i,()=>{input.value=t;input.focus();size()}))
 }
 function history(){
  const target=$('ogHistory');target.replaceChildren();
  for(const r of list.filter(x=>x.title.toLowerCase().includes($('ogFind').value.toLowerCase()))){
   const b=document.createElement('button');b.className=thread===r.id?'on':'';b.disabled=busy;b.title=r.title;
   b.innerHTML=esc(r.title)+'<small>'+esc(new Date(r.at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}))+'</small>';
   b.onclick=async()=>{
    if(busy)return;dlg.classList.remove('history');lock(true,'Opening chat…');
    try{
     const data=await api('aiHistory',{id:r.id});if(!valid())return;
     if(!data.length)throw Error('Chat unavailable.');
     thread=r.id;turns=data;input.value='';files=[];chips();
     if(drafting&&['kruti','en','hi'].includes(data.at(-1).language))lang.value=data.at(-1).language;
     render();history();lock(false)
    }catch(e){if(valid())lock(false,e.message)}
   };target.append(b)
  }
  if(!target.childElementCount)target.textContent=list.length?'No matches':'Your chats will appear here.'
 }
 async function refresh(){
  const ticket=++seq;
  try{const data=await api('aiHistory');if(valid()&&ticket===seq){list=data;history()}}
  catch(e){if(valid())$('ogHistory').textContent=e.message}
 }
 function chips(){
  $('ogFiles').innerHTML=files.map((f,i)=>`<button id="ogRemove${i}" title="Remove ${esc(f.name)}">${icon('file')}<span>${esc(f.name)}</span>${icon('close')}</button>`).join('');
  files.forEach((f,i)=>on('ogRemove'+i,()=>{files.splice(i,1);chips()}));size()
 }
 function attach(items){
  if(busy)return;
  const next=files.concat(Array.from(items));file.value='';
  if(next.some(f=>ogExcluded(f.name))){status.textContent='Aadhaar, passbook and bank files are excluded. Choose another file.';return}
  if(next.some(f=>!['image/jpeg','image/png','image/webp','application/pdf'].includes(f.type)||!f.size)){status.textContent='Choose a non-empty PDF, JPG, PNG or WebP.';return}
  if(next.length>8||next.reduce((n,f)=>n+f.size,0)>12*1024*1024){status.textContent='Use up to eight files totalling 12 MB per message.';return}
  files=next;chips();status.textContent='';input.focus()
 }
 function dataFor(f){return new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve({name:f.name,mimeType:f.type,data:reader.result.split(',')[1]});reader.onerror=()=>reject(Error('Unable to read attachment.'));reader.readAsDataURL(f)
 })}
 function question(r){return `<div class="ogQ">${(r.names||[]).map(n=>'<small>'+esc(n)+'</small>').join('')}${esc(r.prompt)}</div>`}
 function render(){
  flow.replaceChildren();if(!turns.length){hello();return}
  for(const [i,r] of turns.entries()){
   const refs=r.sources||[],node=document.createElement('div'),text=r.extract||r.text||'',legacy=r.language==='kruti'&&ogFont(r)===KRUTI;
   node.innerHTML=`${question(r)}<div class="ogA"><div class="ogBadge">${sparkle}</div><div class="ogReply"><div class="ogText">${legacy?esc(text):ogMarkup(text)}</div>
   ${r.note?'<small>'+esc(r.note)+'</small>':''}
   ${refs.length?`<details><summary>${refs.length} ${refs.length===1?'source':'sources'}</summary>${refs.map((f,j)=>`<div class="ogRef"><span>${j+1}</span><div class="grow"><a target="_blank" rel="noopener noreferrer" href="${esc(/^https:\/\//i.test(f.url)?f.url:'#')}">${esc(f.title)} ↗</a><small>${esc(f.path||'')} ${f.date?' · Updated '+esc(f.date):''}</small></div></div>`).join('')}</details>`:''}
   <div class="row">${text?btn('ogCopy'+i,'Copy'):''}${text&&currentView===0?btn('ogAdd'+i,'Insert into order','plus'):''}${btn('ogRetry'+i,'Edit prompt','create')}</div></div></div>`;
   flow.append(node);
   if(legacy){available(KRUTI);node.querySelector('.ogText').style.fontFamily='"'+KRUTI+'",serif'}
   on('ogCopy'+i,async()=>{
    try{await navigator.clipboard.writeText(ogPlain({...r,text}));status.textContent='Copied'}
    catch{const sel=getSelection();sel.selectAllChildren(node.querySelector('.ogText'));status.textContent='Text selected. Press Ctrl+C or ⌘C.'}
   });
   on('ogRetry'+i,()=>{input.value=r.prompt;input.focus();size();if(r.names?.length)status.textContent='Reattach original files to read them again.'});
   on('ogAdd'+i,()=>ogInsert({...r,text:ogPlain({...r,text})}))
  }
  flow.scrollTop=flow.lastElementChild.offsetTop-flow.offsetTop
 }
 async function send(){
  if(busy||!input.value.trim()&&!files.length)return;
  const prompt=input.value.trim()||(drafting?'Draft an order based on the attached files.':'Extract the text and any tables from the attached files. Preserve names, dates and numbers.');
  if(!turns.length)flow.replaceChildren();
  const pending=document.createElement('div');pending.innerHTML=question({prompt,names:files.map(f=>f.name)});flow.append(pending);flow.scrollTop=flow.scrollHeight;
  lock(true,files.length?'Reading attachments…':'Thinking…');
  try{
   const attachments=await Promise.all(files.map(dataFor));if(!valid())return;
   const r=await api('aiAsk',{id:thread,mode:drafting?'draft':'chat',prompt,language:drafting?lang.value:'auto',attachments});
   if(!valid())return;
   thread=r.id;turns.push(r);
   if(!r.failed){files=[];input.value='';chips()}
   render();lock(false);refresh()
  }catch(e){if(valid()){pending.remove();lock(false,e.message)}}
 }
 function reset(){
  thread='';turns=[];files=[];lang.value='hi';input.value='';$('ogFind').value='';
  dlg.classList.remove('history');hello();chips();lock(false);history()
 }
 on('ogFind',history,'input');on('ogMenu',()=>dlg.classList.toggle('history'));on('ogClose',()=>dlg.close());on('ogNew',reset);on('ogNewTop',reset);
 on('ogPrompt',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();return send()}},'keydown');
 on('ogPrompt',size,'input');on('ogSend',send);on('ogAttach',()=>file.click());file.onchange=()=>attach(file.files);
 dlg.ondragover=e=>{e.preventDefault();$('ogForm').classList.add('drop')};
 dlg.ondragleave=()=>$('ogForm').classList.remove('drop');
 dlg.ondrop=e=>{e.preventDefault();$('ogForm').classList.remove('drop');attach(e.dataTransfer.files)};
 input.onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();attach(e.clipboardData.files)}};
 dlg.onclose=()=>{clearInterval(elapsedTimer);if(!dlg.open){dlg.dataset.session='';dlg.replaceChildren();dlg.ondrop=dlg.ondragover=dlg.ondragleave=null}};
 reset();refresh()
}


// Shared calendar arithmetic. Dates are civil dates stored as ISO strings.
