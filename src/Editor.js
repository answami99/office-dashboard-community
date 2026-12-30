const KRUTI='Kruti Dev 010', legacyFonts=[KRUTI,'DevLys 010'];
const fontNames=[...legacyFonts,'Mangal','Arial','Times New Roman','Calibri','Kohinoor Devanagari','Nirmala UI'];
const fallbackFonts={'Mangal':'Noto Sans Devanagari','Kohinoor Devanagari':'Noto Sans Devanagari','Nirmala UI':'Noto Sans Devanagari','Arial':'Arimo','Times New Roman':'Tinos','Calibri':'Carlito'};
const loaded=new Map(),pending=new Map(),packs=new Map();
function currentFonts(){
 const editors=[$('body'),$('annex')].filter(el=>el&&!el.closest('[hidden]'));
 const active=new Set(['Mangal',KRUTI,'Times New Roman']);
 for(const area of editors)for(const el of [area,...area.querySelectorAll('[style*="font-family"],font[face]')]){
  const fam=el.style.fontFamily||el.getAttribute('face')||'';
  active.add(fam.split(',')[0].replace(/["']/g,'').trim())
 }
 return fontNames.filter(n=>active.has(n))
}
async function checkFonts(){
 const view=$('fontWarning');if(!view)return;
 const names=currentFonts(),checks=await Promise.all(names.map(available));
 if(view!==$('fontWarning'))return;
 const missing=names.filter((n,i)=>!checks[i]);
 view.hidden=!missing.length;
 view.textContent=missing.join(', ')+' unavailable. Open Fonts to retry or select a local file.';
}
async function registerFace(name,data,label){
 const face=new FontFace(name,data);
 await face.load();
 document.fonts.add(face);loaded.set(name,label);return true
}
async function fontBytes(key){
 if(packs.has(key))return packs.get(key);
 const task=(async()=>{
  const storageKey=appKey+'-fonts-v1-'+key;
  let data;
  try{data=localStorage.getItem(storageKey)}catch{}
  for(let attempt=0;attempt<2;attempt++){
   const cached=!!data;
   if(!data)data=await api('font',{name:key});
   try{
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const buffer=await new Response(stream).arrayBuffer();
    if(buffer.byteLength<1000||buffer.byteLength>2500000)throw Error('Invalid font');
    if(!cached)try{localStorage.setItem(storageKey,data)}catch{}
    return {buffer,cached}
   }catch(e){
    try{localStorage.removeItem(storageKey)}catch{}
    if(!cached)throw e;
    data=null
   }
  }
 })();
 packs.set(key,task);
 try{return await task}catch(e){packs.delete(key);throw e}
}
async function resolveFace(name){
 const pack=async()=>{
  if(demo)return false;
  const key=fallbackFonts[name]||name;
  const {buffer,cached}=await fontBytes(key);
  return registerFace(name,buffer.slice(0),(key===name?'':key+' · ')+(cached?'Cached':'Office'))
 };
 // Prefer the office keyboard files so the same glyphs appear on every device.
 if(legacyFonts.includes(name))try{if(await pack())return true}catch{}
 for(const local of [name,...(name===KRUTI?['KrutiDev010']:name==='DevLys 010'?['DevLys-010','DevLys 010 Normal']:[])]){
  try{return await registerFace(name,'local("'+local+'")','On device')}catch{}
 }
 if(fallbackFonts[name])try{return await pack()}catch{}
 return false
}
function available(name){
 if(loaded.has(name))return Promise.resolve(true);
 if(!pending.has(name))pending.set(name,resolveFace(name).finally(()=>pending.delete(name)));
 return pending.get(name)
}
async function fontDialog(){
 modal('Office fonts','<p>Kruti Dev 010 is the default for new typing. Use the Remington keyboard layout. Changing the font does not convert Unicode text.</p><p>Office fonts are cached on this browser. A substitute is named below when the original typeface is unavailable.</p>'+fontNames.map((n,i)=>'<div class="record row between"><strong>'+n+'</strong><small id="face'+i+'">Checking…</small></div>').join(''));
 await Promise.all(fontNames.map(async(n,i)=>{
  const ok=await available(n),label=$('face'+i);if(!label)return;
  if(ok){label.textContent=loaded.get(n);return}
  label.innerHTML='<input style="max-width:190px" aria-label="Load '+n+'" id="type'+i+'" type="file" accept=".ttf,.otf,.woff,.woff2">';
  on('type'+i,async e=>{const f=e.target.files[0];if(!f)return;await registerFace(n,await f.arrayBuffer(),'This tab');label.textContent='This tab';await checkFonts()},'change')
 }))
}
// Rebuild inert clipboard/draft markup. Never insert arbitrary HTML or load remote resources.
function safe(source){
 const t=document.createElement('template');t.innerHTML=String(source||'');
 const tags='p div br span font b strong i em u s strike sub sup ol ul li blockquote table thead tbody tfoot tr td th h1 h2 h3 h4 hr pre'.split(' ');
 const props=['color','backgroundColor','fontFamily','fontSize','fontWeight','fontStyle','textDecoration','textAlign','verticalAlign','lineHeight','textIndent','marginLeft','marginBottom','width','height','marginRight'];
 function copy(node,into,depth=0){
  if(depth>50)return;
  if(node.nodeType===3){into.append(document.createTextNode(node.data));return}
  if(node.nodeType!==1)return;
  const tag=node.localName.toLowerCase();
  if(['script','style','svg','math','object','iframe','template','noscript'].includes(tag))return;
  let el=into;
  if(tags.includes(tag)){
   el=document.createElement(tag);
   for(const p of props){
    const v=node.style?.[p];
    if(v&&v.length<100&&!/url|var\(|expression|[;{}\\]/i.test(v))el.style[p]=v
   }
   for(const attr of ['colspan','rowspan','size','start'])if(/^[0-9]{1,3}$/.test(node.getAttribute(attr)))el.setAttribute(attr,node.getAttribute(attr));
   if(tag==='font'){if(node.face)el.style.fontFamily=node.face;if(node.color)el.style.color=node.color}
   if(node.align&&/^(left|right|center|justify)$/.test(node.align))el.style.textAlign=node.align;
   into.append(el)
  }
  for(const ch of node.childNodes)copy(ch,el,depth+1)
 }
 const into=document.createElement('div');for(const ch of t.content.childNodes)copy(ch,into);return into.innerHTML
}
function toolbar(){
 const tool=(cmd,title,symbol)=>`<button type="button" data-cmd="${cmd}" aria-label="${title}" title="${title}">${paths[symbol]?icon(symbol):symbol}</button>`;
 const sep='<span class="sep"></span>';
 const menu=(id,values,label)=>`<select aria-label="${label}" title="${label}" id="${id}">${values.map(n=>`<option>${n}</option>`).join('')}</select>`;
 return tool('undo','Undo','undo')+tool('redo','Redo','redo')+sep+menu('font',fontNames,'Font')+menu('size',Array.from({length:117},(_,i)=>i+4),'Size in points')+
 sep+tool('bold','Bold','<b>B</b>')+tool('italic','Italic','<i>I</i>')+tool('underline','Underline','<u>U</u>')+tool('strikeThrough','Strikethrough','<s>S</s>')+
 `<label title="Text colour"><span class="swatch">A</span><input aria-label="Text colour" id="foreColor" type="color" value="#af3041"></label><label title="Highlight"><span class="swatch" style="border-color:#ffdf68">${icon('highlight')}</span><input aria-label="Highlight" id="hiliteColor" type="color" value="#ffdf68"></label>`+sep+
 ['Left','Center','Right','Full'].map(a=>tool('justify'+a,a==='Full'?'Justify':a,a.toLowerCase())).join('')+sep+tool('insertUnorderedList','Bullet list','list')+tool('insertOrderedList','Numbered list','1.')+tool('outdent','Decrease indent','outdent')+tool('indent','Increase indent','indent')+tool('tab','Insert Tab',icon('tab')+'Tab')+tool('table','Insert or edit table','table')+tool('break','Page break','split')+tool('removeFormat','Clear formatting','Tₓ')
}
function bodyPoints(font,base=13){return legacyFonts.includes(font)?base:base-2}
function pointSize(el){
 return Math.round(parseFloat(getComputedStyle(el).fontSize)*.75)
}
function adjustedPoints(pt,from,to){
 return Math.max(4,Math.min(120,pt+2*(Number(legacyFonts.includes(to))-Number(legacyFonts.includes(from)))))
}
function changeFont(r,to,points){
 const sel=getSelection(),parts=[],caret=r.collapsed;
 function apply(node,start,end){
  const parent=node.nodeType===1?node:node.parentElement;
  const from=getComputedStyle(parent).fontFamily.split(',')[0].replace(/['"]/g,'').trim();
  const span=document.createElement('span');
  if(to)span.style.fontFamily='"'+to+'"';
  const pt=pointSize(parent),delta=adjustedPoints(pt,from,to)-pt;
  if(points)span.style.fontSize=points+'pt';
  else if(delta)span.style.fontSize='calc(1em '+(delta>0?'+ ':'- ')+Math.abs(delta)+'pt)';
  if(caret){
   span.append('\u200b');r.insertNode(span)
  }else{
   if(end<node.length)node.splitText(end);
   const text=start?node.splitText(start):node;
   text.before(span);span.append(text)
  }
  return span.firstChild
 }
 if(caret){
  const cursor=apply(r.startContainer);r.setStart(cursor,cursor.length);r.collapse(true)
 }else{
  const walker=document.createTreeWalker(activeEditor,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
   const n=walker.currentNode;if(!r.intersectsNode(n))continue;
   const start=n===r.startContainer?r.startOffset:0,end=n===r.endContainer?r.endOffset:n.length;
   if(end>start)parts.push([n,start,end])
  }
  if(!parts.length)return;
  const nodes=parts.map(args=>apply(...args));
  r.setStart(nodes[0],0);r.setEnd(nodes.at(-1),nodes.at(-1).length)
 }
 sel.removeAllRanges();sel.addRange(r)
}
function remember(){
 const s=getSelection();if(!s.rangeCount)return;
 const r=s.getRangeAt(0);const ed=r.startContainer.parentElement?.closest('.matter')||r.startContainer.closest?.('.matter');
 if(!ed||!ed.isContentEditable||!ed.contains(r.endContainer)||!ed.isConnected||$('dialog').open)return;
 activeEditor=ed;range=r.cloneRange();
 for(const b of document.querySelectorAll('.tools button[data-cmd]'))if(!['table','break','tab'].includes(b.dataset.cmd))b.classList.toggle('on',document.queryCommandState(b.dataset.cmd));
 if(!$('font')||!$('size'))return;
 const focus=r.startContainer;
 const el=focus.nodeType===1?focus:focus.parentElement;
 if(pick19&&(!r.collapsed||!pick19.cell.contains(focus)))release19();
 gridShow(el.closest('td,th')?.closest('table')?.matches('.grid13,.ctData15')?null:el.closest('td,th'));
 const style=getComputedStyle(el),font=(r.collapsed&&document.queryCommandValue('fontName')||style.fontFamily).split(',')[0].replace(/['"]/g,'').trim();
 if(fontNames.includes(font))$('font').value=font;
 const para18=el.closest('p,div,h1,h2,h3,h4,li,blockquote,pre,td,th');
 if($('line18')&&para18){
  $('line18').value=para18.style.lineHeight||'';
  $('gap18').value=para18.style.marginBottom?String(parseFloat(para18.style.marginBottom)):''
 }
 const size=pointSize(el);if([...$('size').options].some(o=>o.value===String(size)))$('size').value=size
}
document.addEventListener('selectionchange',remember);
function restore(){
 if(!activeEditor?.isConnected||!activeEditor.offsetWidth){activeEditor=$('body')||$('bodyText14');range=null}
 const s=getSelection(),saved=range?.cloneRange();activeEditor.focus();range=saved;
 if(!range||!activeEditor.contains(range.startContainer)||!activeEditor.contains(range.endContainer)){range=document.createRange();range.selectNodeContents(activeEditor);range.collapse(false)}
 s.removeAllRanges();s.addRange(range);
}
function run(cmd,val=null){
 if((cmd==='undo'||cmd==='redo')&&history19(cmd==='redo'))return;
 if(scope19(cmd,val))return;
 if(pick19)release19();
 restore();document.execCommand('styleWithCSS',false,true);
 if(cmd==='fontName')changeFont(getSelection().getRangeAt(0),val);
 else if(cmd==='size')changeFont(getSelection().getRangeAt(0),null,Number(val));
 else document.execCommand(cmd,false,val);
 remember();if(cmd==='fontName')$('font').value=val;setDirty();count()
}

let gridCell=null;
function gridWidths(t){
 const row=t.rows[0],v=Array.from(row.cells,c=>c.getBoundingClientRect().width||1);
 return v.map(x=>x*100/v.reduce((a,b)=>a+b,0))
}
function gridSet(t,widths){
 for(const row of t.rows)Array.from(row.cells).forEach((c,i)=>c.style.width=widths[i].toFixed(4)+'%')
}
function gridSize(v,i,p){
 if(v.length<2)return v;
 const j=i===v.length-1?i-1:i+1,total=v[i]+v[j],min=Math.min(3,total/3);
 v[i]=Math.max(min,Math.min(total-min,p));v[j]=total-v[i];return v
}
function gridRegular(t){
 const n=t.rows[0].cells.length;
 return Array.from(t.rows).every(r=>r.cells.length===n&&Array.from(r.cells).every(c=>c.colSpan===1&&c.rowSpan===1))
}
function gridFocus(c){
 const r=document.createRange(),sel=getSelection();
 activeEditor=c.closest('.matter');activeEditor.focus();r.selectNodeContents(c);r.collapse(true);
 sel.removeAllRanges();sel.addRange(r);range=r.cloneRange();gridShow(c,true)
}
function gridShow(c,force=false){
 const bar=$('gridbar');if(!bar||!force&&gridCell===c)return;
 gridCell=c;bar.hidden=!c;
 if(pick19&&pick19.cell!==c)release19();
 queueRail19();if(!c)return;
 const t=c.closest('table'),r=c.parentElement;
 $('gPos').textContent='R'+(r.rowIndex+1)+' · C'+(c.cellIndex+1);
 $('gWidth').value=Math.round(c.getBoundingClientRect().width/t.getBoundingClientRect().width*1000)/10;
 $('gHeight').value=Math.round(r.offsetHeight*.75);
 $('gWide').value=parseFloat(t.style.width)||100;
 $('gPlace').value=t.style.marginLeft==='0px'?'left':t.style.marginRight==='0px'?'right':'center';
 $('gAlign').value=getComputedStyle(c).textAlign;
 $('gVertical').value=getComputedStyle(c).verticalAlign;
 if(pick19)showActions19();
}
function gridChange(action,value){
 if(changeSelection19(action,value))return;
 const table=gridCell?.closest('table');
 if(!table?.isConnected)return;
 const before=table.outerHTML,prior=table.previousSibling,owner=table.parentNode;
 const selection=pick19;
 if(pick19)release19();
 applyGrid19(action,value);
 const node=table.isConnected?table:prior?prior.nextSibling:owner.firstChild;
 if(node)commit19(table,before,node);
 if(selection&&table.isConnected&&['wide','place','equal','width'].includes(action))choose19(table,selection.kind,selection.index)
}
function applyGrid19(action,value){
 const c=gridCell;if(!c?.isConnected)return;
 const t=c.closest('table'),row=c.parentElement,i=c.cellIndex,k=row.rowIndex;
 let next=c;
 if(['above','below','before','after','dropRow','dropCol','equal','width'].includes(action)&&!gridRegular(t)){toast('Rows or columns in this pasted table contain merged cells. Edit individual cells or use a rectangular table.');return}
 const v=gridWidths(t);
 if(action==='remove'||action==='dropRow'&&t.rows.length===1||action==='dropCol'&&v.length===1){
  if(!confirm('Remove this table and all its contents?'))return;
  const p=document.createElement('p');p.innerHTML='<br>';t.replaceWith(p);gridShow(null,true);range=null;activeEditor=p.closest('.matter');activeEditor.focus()
 }else{
  if(action==='above'||action==='below'){
   const head=row.closest('thead'),before=action==='above';
   const r=head&&!before?(t.tBodies[0]||t.createTBody()).insertRow(0):row.parentElement.insertRow(row.sectionRowIndex+Number(!before));
   const tag=r.closest('thead')?'th':'td';r.style.height=row.style.height;
   r.innerHTML=('<'+tag+'><br></'+tag+'>').repeat(v.length);gridSet(t,v);next=r.cells[i]
  }else if(action==='before'||action==='after'){
   const col=i+Number(action==='after');
   for(const r of t.rows){const el=document.createElement(r.closest('thead')?'th':'td');el.innerHTML='<br>';r.insertBefore(el,r.cells[col]||null)}
   v.splice(col,0,100/v.length);gridSet(t,v.map(x=>x*(v.length-1)/v.length));next=row.cells[col]
  }else if(action==='dropRow'){
   t.deleteRow(k);next=t.rows[Math.min(k,t.rows.length-1)].cells[i];gridSet(t,v)
  }else if(action==='dropCol'){
   for(const r of t.rows)r.deleteCell(i);
   const lost=v.splice(i,1)[0];gridSet(t,v.map(x=>x*100/(100-lost)));next=row.cells[Math.min(i,v.length-1)]
  }else if(action==='width')gridSet(t,gridSize(v,i,+value));
  else if(action==='height')row.style.height=+value>0?Math.min(1200,+value)+'pt':'';
  else if(action==='equal')gridSet(t,v.map(()=>100/v.length));
  else if(action==='wide')t.style.width=Math.max(10,Math.min(100,+value))+'%';
  else if(action==='place'){t.style.marginLeft=value==='left'?'0':'auto';t.style.marginRight=value==='right'?'0':'auto'}
  else if(action==='align'||action==='vertical'){
   const scope=$('gScope').value;
   const cells=scope==='row'?[...row.cells]:scope==='column'?[...t.rows].map(r=>r.cells[i]).filter(Boolean):scope==='all'?[...t.rows].flatMap(r=>[...r.cells]):[c];
   for(const cell of cells){
    if(action==='vertical')cell.style.verticalAlign=value;
    else{cell.style.textAlign=value;cell.querySelectorAll('p,div').forEach(el=>el.style.textAlign=value)}
   }
  }
  gridFocus(next)
 }
 setDirty();count();schedulePages()
}
function wireGrid(){
 bindRail19();
 gridCell=null;const bar=$('gridbar');
 if(!bar.dataset.wired){bar.dataset.wired='1';
 const pick=(id,name,options)=>`<select id="g${id}" title="${name}" aria-label="${name}">${options.split(' ').map(s=>`<option value="${s}">${s[0].toUpperCase()+s.slice(1)}</option>`).join('')}</select>`;
 const number=(id,name,label)=>`<label title="${name}">${label} <input type="number" id="g${id}" min="0" step="any" aria-label="${name}"></label>`;
 bar.innerHTML=`<strong id="gPos"></strong><select id="gOp" aria-label="Rows and columns"><option value="">Rows &amp; columns</option><optgroup label="Insert"><option value="above">Row above</option><option value="below">Row below</option><option value="before">Column left</option><option value="after">Column right</option></optgroup><option value="equal">Distribute columns</option><optgroup label="Delete"><option value="dropRow">Delete row</option><option value="dropCol">Delete column</option><option value="remove">Delete table</option></optgroup></select>
 ${number('Width','Column width in percent','Column %')}${number('Height','Row height in points','Row pt')}
 <span class="gGroup">${pick('Scope','Apply alignment to','cell row column all')}${pick('Align','Horizontal alignment','left center right justify')}${pick('Vertical','Vertical alignment','top middle bottom')}</span>
 <span class="gGroup">${number('Wide','Table width in percent','Table %')}${pick('Place','Table position','left center right')}</span>`;
 bar.onchange=e=>{let id=e.target.id.slice(1),v=e.target.value;if(id==='Scope'){
  if(!gridCell?.isConnected)return;
  if(v==='cell'){release19();gridFocus(gridCell)}
  else choose19(gridCell.closest('table'),v,v==='row'?gridCell.parentElement.rowIndex:v==='column'?gridCell.cellIndex:0);
  return
 }if(!v)return;if(id==='Op')e.target.value='';gridChange(id==='Op'?v:id.toLowerCase(),v)};
 }
 bindSelection19();
 function edge(e){
  const c=e.target.closest('td,th');if(!c||c.closest('table')?.matches('.grid13,.ctData15'))return {};
  const b=c.getBoundingClientRect(),r=c.parentElement;
  return {c,kind:Math.abs(e.clientX-b.right)<6&&c.cellIndex<r.cells.length-1?'col':Math.abs(e.clientY-b.bottom)<5?'row':''}
 }
 for(const ed of document.querySelectorAll('.matter')){
  if(ed.dataset.drags)continue;ed.dataset.drags='1';
  ed.addEventListener('pointermove',e=>{if(e.buttons)return;const {kind}=edge(e);ed.style.cursor=kind?kind+'-resize':''});
  ed.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;
   const {kind,c}=edge(e);if(!kind)return;
   const t=c.closest('table');if(kind==='col'&&!gridRegular(t))return;
   e.preventDefault();gridShow(c,true);
   const before=t.outerHTML,w=gridWidths(t),i=c.cellIndex,r=c.parentElement,b=t.getBoundingClientRect(),h=r.getBoundingClientRect().height,pt=r.offsetHeight*.75;
   ed.setPointerCapture(e.pointerId);
   ed.onpointermove=f=>{
    if(kind==='col')gridSet(t,gridSize(w.slice(),i,w[i]+100*(f.clientX-e.clientX)/b.width));
    else r.style.height=Math.max(5,Math.min(1200,pt*(1+(f.clientY-e.clientY)/h)))+'pt';
    gridShow(c,true)
   };
   ed.onlostpointercapture=()=>{ed.onpointermove=null;ed.onlostpointercapture=null;ed.style.cursor='';commit19(t,before)}
  })
 }
}
function tableDialog(){
 restore();const start=range.startContainer,cell=(start.nodeType===1?start:start.parentElement).closest('td,th');
 if(cell?.closest('table')?.matches('.grid13,.ctData15')){toast('Use Add text to insert a separate table.');return}
 if(cell){gridShow(cell,true);$('gOp').focus();return}
 modal('Insert table',`<div id="gPicker" class="spaced"></div><div class="row"><div>${field('rows','Rows','4')}</div><div>${field('cols','Columns','3')}</div></div><label class="option spaced"><input id="headrow" type="checkbox" checked>Repeat first row as heading</label>${btn('insert','Insert table','table','primary spaced')}`);
 function draw(nr,nc){[...$('gPicker').children].forEach((el,j)=>el.classList.toggle('chosen',j%10<nc&&Math.floor(j/10)<nr))}
 for(let j=0;j<80;j++){
  const r=1+Math.floor(j/10),c=1+j%10,b=document.createElement('button');b.title=r+' rows × '+c+' columns';b.setAttribute('aria-label',b.title);
  b.onmouseenter=()=>{$('rows').value=r;$('cols').value=c;draw(r,c)};
  b.onclick=()=>{b.onmouseenter();$('insert').click()};$('gPicker').append(b)
 }
 draw(4,3);for(const k of ['rows','cols'])$(k).oninput=()=>draw(+$('rows').value,+$('cols').value);
 on('insert',()=>{
  const nr=+$('rows').value,nc=+$('cols').value;
  if(!Number.isInteger(nr)||!Number.isInteger(nc)||nr<1||nr>200||nc<1||nc>20)throw Error('Use 1–200 rows and 1–20 columns.');
  const h=$('headrow').checked&&nr>1,old=new Set(activeEditor.querySelectorAll('table'));
  $('dialog').close();
  run('insertHTML','<table>'+(h?'<thead><tr>'+'<th><br></th>'.repeat(nc)+'</tr></thead>':'')+'<tbody>'+('<tr>'+'<td><br></td>'.repeat(nc)+'</tr>').repeat(nr-Number(h))+'</tbody></table><p><br></p>');
  const added=[...activeEditor.querySelectorAll('table')].find(t=>!old.has(t));if(added)gridFocus(added.rows[0].cells[0])
 })
}

function wireTools(){
 wireGrid();wire18();
 if(!$('tools').dataset.wired){$('tools').dataset.wired='1';
 $('tools').onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()};
 $('tools').onclick=e=>{const cmd=e.target.closest('button')?.dataset.cmd;if(!cmd)return;if(cmd==='tab')typeTab();else if(cmd==='table')tableDialog();else if(cmd==='break')run('insertHTML','<hr><p><br></p>');else run(cmd)};
 on('font',async e=>{const n=e.target.value;run('fontName',n);const missing=!await available(n);if(!$('fontWarning'))return;$('fontWarning').hidden=!missing;$('fontWarning').textContent=n+' unavailable. Load it under Fonts before printing.'},'change');
 on('size',e=>run('size',e.target.value),'change');
 for(const c of ['foreColor','hiliteColor'])on(c,e=>{e.target.previousElementSibling.style.borderColor=e.target.value;run(c,e.target.value)},'change');
 }
 for(const ed of document.querySelectorAll('.matter')){
  ed.oninput=()=>{activeEditor=ed;setDirty();count()};
  ed.onpaste=e=>paste18(e);
  ed.ondrop=e=>e.preventDefault();
  ed.onkeydown=e=>editorKeys(e,ed);
 }
}

function phoneView(){return matchMedia('(max-width:800px)').matches}
function showDocumentView(view){
 const main=$('main'),canvas=$('canvas');
 if(!canvas)return;
 main.dataset.view=view;closeMenus();
 for(const key of ['Details','Write','Preview']){
  const b=$('m'+key);b.classList.toggle('on',key===view);b.setAttribute('aria-pressed',String(key===view))
 }
 const mobile=phoneView();
 for(const area of [$('body'),$('annex')])area.inert=mobile&&view==='Preview';
 if(mobile&&view==='Preview'){zoom=0;canvas.scrollTop=0;canvas.scrollLeft=0}
 if(view!=='Write')gridShow(null,true);
 fit()
}
function updateLayoutName(){
 const spec=pageSpec(order);
 $('layoutName').textContent=phoneView()?spec.name:spec.name+' · '+(spec.land?'Landscape':'Portrait')+' · '+spec.base+' pt'
}
function wireStudio(){
 $('main').classList.remove('collapsed');
 wireDrop('pageBtn','layoutDrop');wireDrop('exportBtn','exportDrop');
 on('sideToggle',()=>{
  const closed=$('main').classList.toggle('collapsed');
  $('sideToggle').setAttribute('aria-expanded',String(!closed));fit()
 });
 for(const key of ['Details','Write','Preview'])on('m'+key,()=>showDocumentView(key));
 on('mDraft',()=>officeChat(true));
 on('writeNext',()=>showDocumentView('Write'));
 on('exportDrop',closeMenus);
 $('pageSetup').insertAdjacentHTML('afterend',btn('layoutDoneBtn','Done','','primary'));
 on('layoutDoneBtn',()=>{closeMenus();$('pageBtn').focus()});
 $('main').dataset.view='Write';$('mWrite').setAttribute('aria-pressed','true');updateLayoutName()
}
function typeTab(reverse=false){
 restore();const sel=getSelection(),r=sel.getRangeAt(0);
 if(reverse){
  const before=r.startContainer,start=r.startOffset;
  if(r.collapsed){
   let text=before,n=start;
   if(before.nodeType===1||!start){
    let prev=before.nodeType===1?before.childNodes[start-1]:before.previousSibling;
    while(prev?.lastChild)prev=prev.lastChild;
    if(prev?.nodeType===3){text=prev;n=prev.length}
   }
   if(text.nodeType===3&&n>0&&text.data[n-1]==='\t'){
    r.setStart(text,n-1);sel.removeAllRanges();sel.addRange(r);document.execCommand('delete',false,null)
   }else{document.execCommand('outdent',false,null)}
  }else document.execCommand('outdent',false,null)
 }else if(!document.execCommand('insertText',false,'\t')){
  r.deleteContents();const tab=document.createTextNode('\t');r.insertNode(tab);
  r.setStartAfter(tab);r.collapse(true);sel.removeAllRanges();sel.addRange(r)
 }
 remember();setDirty();count();schedulePages()
}
function editorKeys(e,ed){
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.isComposing){
  if(['1','2','5'].includes(e.key)){e.preventDefault();paragraph18('lineHeight',e.key==='5'?'1.5':e.key);return}
  if(e.key.toLowerCase()==='h'){e.preventDefault();find18();return}
 }
 if(e.key==='Escape'){ed.dataset.leave='1';return}
 if(e.key!=='Tab'){delete ed.dataset.leave;return}
 if(e.isComposing||e.metaKey||e.altKey)return;
 if(ed.dataset.leave){delete ed.dataset.leave;return}
 remember();
 const n=getSelection().anchorNode;
 const cell=(n?.nodeType===1?n:n?.parentElement)?.closest('td,th');
 if(!cell||cell.closest('table')?.matches('.grid13,.ctData15')||e.ctrlKey){
  if(e.ctrlKey&&!cell)return;
  e.preventDefault();typeTab(e.shiftKey);return
 }
 const cells=Array.from(cell.closest('table').rows).flatMap(row=>[...row.cells]),next=cells[cells.indexOf(cell)+(e.shiftKey?-1:1)];
 if(!next&&!e.shiftKey){
  e.preventDefault();gridShow(cell,true);gridChange('below');if(gridCell)gridFocus(gridCell.parentElement.cells[0]);return
 }
 if(next){e.preventDefault();const r=document.createRange();r.selectNodeContents(next);getSelection().removeAllRanges();getSelection().addRange(r);remember()}
}
function today(){return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata'}).format(new Date()).replaceAll('/','-')}
function blank(sample){
 const {recipients}=state,office={...state.office};
 return {office,basePt:sample?12:13,paperSize:'A4',orientation:'Portrait',copyModes:sample?(state.recipientModes||[]).slice(0,2):[],typingFont:sample?'Mangal':KRUTI,title:sample?'साप्ताहिक प्रगति समीक्षा बैठक':'Untitled order',dispatch:office.prefix+(sample?'बैठक/2026/101':''),date:today(),include:sample,copies:sample?recipients.slice(0,2):[],copyDispatch:'',copyDate:'',auto:true,sync:true,second:true,lines:2,annex:'',hasAnnex:false,kind:'Order',
 body:sample?'<p style="text-align:center"><b><u>कार्यालय आदेश</u></b></p><p><b>विषय – ब्लॉक स्तरीय साप्ताहिक प्रगति समीक्षा बैठक के संबंध में।</b></p><p style="text-indent:36px">विभागीय योजनाओं की प्रगति की समीक्षा हेतु आगामी सोमवार को प्रातः 11 बजे कार्यालय के वीसी कक्ष में बैठक आयोजित की जाएगी।</p><p style="text-indent:36px">समस्त संबंधित कार्मिक अपने प्रभार की योजनाओं की अद्यतन प्रगति रिपोर्ट सहित निर्धारित समय पर उपस्थित होना सुनिश्चित करें।</p>':'<p style="text-align:center"><b><u>dk;kZy; vkns\'k</u></b></p><p><br></p>'}
}
function setDirty(){if(currentView===5&&$('letter13')){saveRegion14(activeEditor);changed13();return}dirty=true;$('saved')?.classList?.remove('done');$('saved')?.classList?.add('dirty');if($('saved'))$('saved').textContent='Unsaved changes'}
function count(){
 if(!$('body'))return;
 const t=[$('body').innerText,order.hasAnnex?$('annex').innerText:''].join(' ').trim();$('words').textContent=(t?t.split(/\s+/).length:0)+' words'
}
let flowObserver,pageFrame;
function pageControls(){
 const list=(id,label,items)=>`<label>${label}<select id="${id}" aria-label="${label}">${items.map(v=>`<option>${v}</option>`).join('')}</select></label>`;
 return `<div id="pageSetup">${list('paperSize','Page size',Object.keys(sheetsMM))}${list('orientation','Orientation',['Portrait','Landscape'])}${list('basePt','Document pt',Array.from({length:21},(_,i)=>8+i))}</div>`
}
function paginate(){
 if(!$('pageCount')||!$('canvas')||!order||matchMedia('print').matches)return;
 const spec=pageSpec(order),height=spec.h*96/25.4,step=height+24;
 const wrap=CSS.supports('column-height:100px')&&CSS.supports('column-wrap:wrap');
 let total=0;
 for(const paper of document.querySelectorAll('.paper')){
  if(paper.hidden)continue;
  const flow=paper.querySelector('.pageFlow');
  const pages=Math.max(1,Math.ceil((flow.offsetHeight+42*96/25.4+24-1)/step));
  paper.style.setProperty('--stack',(pages*step-24)+'px');
  const signature=[total,pages,height].join('/');
  if(signature!==paper.dataset.pages){
   paper.dataset.pages=signature;
   paper.querySelectorAll('.sheetGap').forEach(g=>g.remove());
   for(let n=1;n<pages;n++){
    const gap=document.createElement('div');gap.className='sheetGap noprint';gap.setAttribute('aria-hidden','true');
    gap.style.top=(n*step-24)+'px';gap.textContent='Page '+(total+n+1);
    if(!wrap){gap.style.height='1px';gap.style.borderTop='1px dashed #a5ada5';gap.textContent=''}
    paper.append(gap)
   }
  }
  total+=pages
 }
 $('pageCount').textContent=spec.name+' · '+total+(total===1?' page':' pages')
}
function schedulePages(){
 queueRail19();
 cancelAnimationFrame(pageFrame);pageFrame=requestAnimationFrame(paginate)
}
function layoutDocument(){
 updateLayoutName();
 const spec=pageSpec(order);
 $('canvas').style.setProperty('--pw',spec.w+'mm');$('canvas').style.setProperty('--ph',spec.h+'mm');
 $('printSize').textContent='@page{size:'+spec.w+'mm '+spec.h+'mm;margin:13mm 17mm 29mm}';
 for(const area of [$('body'),$('annex')])area.style.fontSize=bodyPoints(order.typingFont||'Mangal',spec.base)+'pt';
 $('size').value=String(bodyPoints(order.typingFont||'Mangal',spec.base));
 $('copies').style.fontSize=(spec.base-2)+'pt';
 const o=scaledOffice(order);
 document.querySelectorAll('.letterhead').forEach(el=>{const tmp=document.createElement('div');tmp.innerHTML=header(o);el.replaceWith(tmp.firstElementChild)});
 paint();fit()
}
function wirePageControls(){
 const spec=pageSpec(order);
 $('paperSize').value=spec.name;$('orientation').value=spec.land?'Landscape':'Portrait';$('basePt').value=String(spec.base);
 for(const id of ['paperSize','orientation','basePt'])on(id,e=>{
  order[id]=id==='basePt'?Number(e.target.value):e.target.value;
  if(id!=='basePt')zoom=0;
  setDirty();layoutDocument()
 },'change');
 flowObserver?.disconnect();flowObserver=new ResizeObserver(schedulePages);
 document.querySelectorAll('.pageFlow').forEach(flow=>flowObserver.observe(flow));
 layoutDocument()
}
function fit(){
 if(!$('canvas')||!order)return;
 const auto=Math.min(1,Math.max(.1,($('canvas').clientWidth-(innerWidth<=800?26:52))/(pageSpec(order).w*96/25.4)));
 document.querySelectorAll('.paper').forEach(p=>p.style.zoom=zoom||auto);$('percent').textContent=Math.round(100*(zoom||auto))+'%';schedulePages();
}
addEventListener('resize',()=>{if(!$('canvas'))return;updateLayoutName();for(const el of [$('body'),$('annex')])el.inert=phoneView()&&$('main').dataset.view==='Preview';fit()});
function viewportHeight(){document.documentElement?.style.setProperty('--officeHeight',Math.min(innerHeight,window.visualViewport?.height||innerHeight)+'px')}
window.visualViewport?.addEventListener('resize',viewportHeight);
viewportHeight();
function rangeNumber(){
 const n=order.copies.length,m=order.dispatch.match(/^(.*?)(\d+)\s*$/);
 if(!m||!n||m[2].length>10)return '';
 const padded=i=>String(Number(m[2])+i).padStart(m[2].length,'0');
 return m[1]+padded(1)+(n>1?'-'+padded(n):'')
}
function header(o){return `<div class="letterhead${o.logoLeft||o.logo?' sides':''}">${logo(o.logoLeft,"left")}${logo(o.logo)}${logo(o.logoCenter,"center")}<div class="state">${officeText(o,'state')}</div><div class="officeName">${officeText(o,'name')}</div><div class="contact">${o.address?officeText(o,'address','irk & ','H')+officeText(o,'address'):''}</div><div class="contact">${o.email?officeText(o,'email','E-mail ','E')+officeText(o,'email'):''}${o.phone?' &nbsp; '+officeText(o,'phone','IP Phone ','E')+officeText(o,'phone'):''}</div></div><div class="dispatch top"></div>`}
function signature(o,full){return `<div class="sig" style="margin-top:${(order.lines===3?3:2)*1.35}em">${full?'('+officeText(o,'officer')+')<br>':''}${officeText(o,'post')}<br>${officeText(o,'unit')}</div>`}
function paint(){
 const o=scaledOffice(order),line=(no,date)=>dispatchLine(o,no,date);
 document.querySelectorAll('.top').forEach(e=>e.innerHTML=line(order.dispatch,order.date));
 $('signature').innerHTML=signature(o,true);
 $('copyFields').hidden=$('copies').hidden=!order.include;
 $('annexPaper').hidden=!order.hasAnnex;
 $('copyDispatch').disabled=!!order.auto;$('copyDate').disabled=!!order.sync;
 if(order.auto)$('copyDispatch').value=order.copyDispatch=rangeNumber();
 if(order.sync)$('copyDate').value=order.copyDate=order.date;
 $('copies').innerHTML=`<div class="dispatch">${line(order.copyDispatch,order.copyDate)}</div><div class="copyLead">${officeText(o,'intro')}</div><ol>${order.copies.map((s,i)=>'<li>'+officeText(o,'intro',s,copyMode(order,i))+'</li>').join('')}</ol>${order.second?signature(o,false):''}`;
 $('selected').textContent=order.copies.length+' चयनित';
 $('linkNo').hidden=!order.auto||!!order.copyDispatch||!order.copies.length;
 count()
}
function options(){
 const q=$('filter').value.toLowerCase();
 const all=[...new Set([...state.recipients,...order.copies])].filter(n=>n.toLowerCase().includes(q));
 $('choices').innerHTML=all.map((s,i)=>`<div class="recipientChoice"><label class="option"><input type="checkbox" id="to${i}" ${order.copies.includes(s)?'checked':''}><span>${esc(s)}</span></label></div>`).join('')||'<small>कोई प्राप्तकर्ता नहीं मिला।</small>';
 all.forEach((s,i)=>{
  const check=$('to'+i),idx=order.copies.indexOf(s);
  const m=idx>=0?copyMode(order,idx):state.recipientModes?.[state.recipients.indexOf(s)]||'E';
  entryFont(check.nextElementSibling,m);
  on('to'+i,()=>{
   if(check.checked){order.copies.push(s);order.copyModes.push(m)}
   else{const j=order.copies.indexOf(s);if(j>=0){order.copies.splice(j,1);order.copyModes.splice(j,1)}}
   setDirty();paint()
  },'change')
 })
}
function editOrderCopies(){
 modal('प्रतिलिपि संपादित करें',`<small>Changes apply to this order only.</small><div id="editList" class="spaced"></div><div class="row between">${btn('editPlus','जोड़ें','plus')}${btn('editDone','Apply to order','save','primary')}</div>`);
 const list=$('editList');
 function add(text,m){
  const row=document.createElement('div');row.className='row';row.innerHTML=`<textarea rows="2" maxlength="800" aria-label="प्राप्तकर्ता">${esc(text)}</textarea>${rocker('प्राप्तकर्ता')}<button class="plain" aria-label="Remove recipient">${icon('trash')}</button>`;
  const box=row.firstElementChild;
  wireRocker(row.querySelector('.recToggle'),m,v=>{entryFont(box,v);box.style.background=v==='H'?'var(--cream)':'var(--lav)';if(row.isConnected)box.focus()});
  row.lastElementChild.onclick=()=>row.remove();list.append(row);if(!text)box.focus()
 }
 order.copies.forEach((s,i)=>add(s,copyMode(order,i)));
 if(!list.children.length)add('','H');
 on('editPlus',()=>add('','H'));
 on('editDone',()=>{
  const rows=Array.from(list.children,r=>[r.firstElementChild.value.trim(),r.querySelector('.recToggle').dataset.mode]).filter(r=>r[0]);
  if(new Set(rows.map(r=>r[0])).size!==rows.length)throw Error('Remove duplicate recipients.');
  order.copies=rows.map(r=>r[0]);order.copyModes=rows.map(r=>r[1]);$('filter').value='';options();setDirty();paint();$('dialog').close()
 })
}

function create(doc=null,sample=false){

 nav(0);id=doc?.id||'';version=doc?.version||0;order=doc?.order||blank(sample);dirty=false;range=null;activeEditor=null;
 const d=order;d.copyModes=d.copies.map((_,i)=>copyMode(d,i));
 if(!doc&&!sample&&state.files?.length)d.dispatch='';
 $('main').innerHTML=`<div class="actions">
 <button id="sideToggle" title="Show or hide document details" aria-label="Document details" aria-expanded="true">${icon('side')}</button>
 <div class="grow titleBox"><input aria-label="Draft title" id="title" maxlength="180" value="${esc(d.title)}"><small id="saved" role="status">${sample?'Sample draft':id?'Saved · Version '+version:'New draft'}</small></div>
 <div class="actionDrop layoutMenu"><button id="pageBtn" aria-expanded="false" title="Page setup">${icon('page')}<span id="layoutName">Page</span>${icon('down')}</button><div class="popover" id="layoutDrop" hidden><strong>Page setup</strong>${pageControls()}</div></div>
 ${demo?'':btn('ogDraft','Draft with AI','spark')}
 <div class="actionDrop"><button id="exportBtn" aria-expanded="false" aria-label="Export document">${icon('download')}<span>Export</span>${icon('down')}</button><div class="popover" id="exportDrop" hidden>${btn('pdf17','Save PDF','download')+btn('print','Print','print')}${btn('word','Word document (.docx)','file')}</div></div>
 <button id="save" class="primary" aria-label="Save draft" title="Save draft (Ctrl / ⌘ S)">${icon('save')}<span>Save<span class="desktopOnly"> draft</span></span></button>
 </div>
 <div class="workspace"><div class="desk"><div id="tools" class="tools">${toolbar()}</div>${formatBar18()}<div id="gridbar" class="noprint" hidden></div><div class="warn" id="fontWarning" hidden></div>
 <div id="canvas"><article class="paper" lang="hi"><div class="pageFlow">${header(scaledOffice(d))}<div id="body" class="matter" role="textbox" aria-label="Order body" contenteditable="true" data-hint="यहाँ आदेश का विवरण लिखें…" spellcheck="false">${safe(d.body)}</div><div id="signature"></div><div class="copies" id="copies"></div></div></article>
 <article class="paper" id="annexPaper" lang="hi" hidden><div class="pageFlow">${header(scaledOffice(d))}<div id="annex" class="matter" contenteditable="true" aria-label="Annexure" data-hint="यहाँ संलग्नक या तालिका जोड़ें…" spellcheck="false">${safe(d.annex)}</div></div></article></div>
 <div class="status row between"><div class="row"><span id="pageCount">A4</span><span id="words"></span></div>${btn('fontSetup','Fonts')}<div class="row zoomControls">${btn('minus','−')}<span id="percent"></span>${btn('plus','+')}${btn('fit','Fit')}</div></div></div>
 <aside><div class="row between"><h2>आदेश विवरण</h2>${btn('fresh','नया','plus','plain tiny')}</div>
 <section><div class="segments">${btn('Order','कार्यालय आदेश','file',d.kind==='Order'?'on':'')}${btn('Letter','पत्र','mail',d.kind==='Letter'?'on':'')}</div>
 <label class="label" for="subject24">File / Subject</label><select id="subject24" aria-label="File subject">${fileOptions24(state.files||[])}</select><small id="fileHint24" class="fileHint24" role="status"></small>
 ${field('dispatch','क्रमांक',d.dispatch,'क्रमांक दर्ज करें')}
 <div class="row between"><label class="label" for="date">दिनांक</label>${btn('esign',d.date==='E-Sign Date'?'आज की दिनांक':'ई-हस्ताक्षर की तिथि','','plain tiny spaced')}</div><input id="date" value="${esc(d.date)}"></section>
 <section>${toggle('include','प्रतिलिपि',d.include)}<div id="copyFields">
 <div class="row between spaced"><small id="selected"></small>${btn('add','अन्य प्राप्तकर्ता','plus','plain tiny')}</div><input id="filter" type="search" placeholder="प्राप्तकर्ता खोजें" aria-label="प्राप्तकर्ता खोजें"><div id="choices"></div>${btn('editRecipients','प्रतिलिपि संपादित करें','create')}
 <label class="option"><input type="checkbox" id="auto" ${d.auto?'checked':''}>अगले क्रमांक स्वतः भरें</label><input id="copyDispatch" aria-label="प्रतिलिपि क्रमांक" value="${esc(d.copyDispatch)}" placeholder="प्रतिलिपि क्रमांक"><small id="linkNo" hidden>मूल क्रमांक के अंत में अंक लिखें या स्वतः भरने का विकल्प हटाएँ।</small>
 <label class="option"><input type="checkbox" id="sync" ${d.sync?'checked':''}>आदेश की दिनांक रखें</label><input id="copyDate" aria-label="प्रतिलिपि दिनांक" value="${esc(d.copyDate)}">
 <label class="option"><input type="checkbox" id="second" ${d.second?'checked':''}>पद एवं कार्यालय दोहराएँ</label></div></section>
 <section>${toggle('hasAnnex','अलग संलग्नक',d.hasAnnex)}<div class="row between spaced"><label for="lines">हस्ताक्षर का स्थान</label><select id="lines" style="width:108px"><option value="2">२ पंक्तियाँ</option><option value="3">३ पंक्तियाँ</option></select></div></section>
 ${btn('writeNext','Continue writing','arrow','primary spaced')}
 </aside></div>
 <div class="mobileRail noprint" aria-label="Document views">
 ${btn('mDetails','Details','side')}${btn('mWrite','Write','create','on')}${btn('mPreview','Preview','preview')}${demo?'':btn('mDraft','Draft with AI','spark')}
 </div>`;
 wireStudio();
 on('ogDraft',()=>officeChat(true));
 $('minus').setAttribute('aria-label','Zoom out');$('plus').setAttribute('aria-label','Zoom in');
 const baseFont=fontNames.includes(d.typingFont)?d.typingFont:'Mangal';
 for(const area of [$('body'),$('annex')]){
  area.style.fontFamily=`"${baseFont}", Mangal, "Kohinoor Devanagari", "Nirmala UI", sans-serif`;
  area.style.fontSize=bodyPoints(baseFont)+'pt'
 }
 $('font').value=baseFont;$('size').value=String(pointSize($('body')));
 $('lines').value=d.lines;
 for(const k of ['title','dispatch','date','copyDispatch','copyDate','include','auto','sync','second','hasAnnex','lines']){
  on(k,e=>{const el=e.target;d[k]=el.type==='checkbox'?el.checked:k==='lines'?Number(el.value):el.value;setDirty();paint();
   if(k==='hasAnnex'&&!d[k])$('canvas').scrollTop=0; if(k==='hasAnnex'&&d[k]&&!phoneView()){$('annexPaper').scrollIntoView({block:'start'});$('annex').focus()}
   if(k==='date')$('esign').textContent=d.date==='E-Sign Date'?'आज की दिनांक':'ई-हस्ताक्षर की तिथि'
  },'input')
 }
 for(const kind of ['Order','Letter'])on(kind,()=>{
  if(d.kind===kind)return;
  if($('body').innerText.trim().replace('कार्यालय आदेश','').replace("dk;kZy; vkns'k",'').replaceAll('\u200b','').trim()&&!confirm('Replace the current body with the new template?'))return;
  d.kind=kind;$('body').innerHTML=baseFont===KRUTI?(kind==='Order'?blank(false).body:'<p>lsok esa]</p><p><br></p><p><b>fo"k; &amp; </b></p><p><b>lanHkZ &amp; </b></p><p><br></p>'):(kind==='Order'?'<p style="text-align:center"><b><u>कार्यालय आदेश</u></b></p><p><br></p>':'<p>सेवा में,</p><p><br></p><p><b>विषय – </b></p><p><b>संदर्भ – </b></p><p><br></p>');
  range=null;activeEditor=null;$('font').value=baseFont;$('size').value=String(bodyPoints(baseFont,pageSpec(d).base));for(const k of ['Order','Letter'])$(k).classList.toggle('on',k===kind);setDirty();count()
 });
 on('fresh',()=>{if(canLeave())create()});on('word',downloadWord);
 on('esign',()=>{$('date').value=d.date==='E-Sign Date'?today():'E-Sign Date';$('date').dispatchEvent(new Event('input'))});
 on('editRecipients',editOrderCopies);
 on('filter',options,'input');
 on('add',()=>{modal('अन्य प्राप्तकर्ता',`${rocker('नया प्राप्तकर्ता')}${field('extra','नाम, पद एवं कार्यालय')}${btn('use','इस आदेश में जोड़ें','','primary spaced')}`);const slot=$('dialog').querySelector('.recToggle');wireRocker(slot,'H',m=>entryFont($('extra'),m));on('use',()=>{const s=$('extra').value.trim();if(!s||d.copies.includes(s))throw Error('नया प्राप्तकर्ता लिखें।');d.copies.push(s);d.copyModes.push(slot.dataset.mode);$('filter').value='';options();setDirty();paint();$('dialog').close()})});
 on('save',save);on('print',()=>printDoc());on('pdf17',()=>printDoc(true));
 wireFileNumber24(d,!doc&&!sample);on('fontSetup',fontDialog);
 on('minus',()=>{zoom=Math.max(.1,parseInt($('percent').textContent)/100-.1);fit()});on('plus',()=>{zoom=Math.min(2,parseInt($('percent').textContent)/100+.1);fit()});on('fit',()=>{zoom=0;fit()});
 if(d.office.languages)for(const id of ['dispatch','copyDispatch']){
  const m=mode(d.office,'prefix');$(id).style.fontFamily=family(m);$(id).style.fontSize=m==='E'?'10pt':'12pt'
 }
 wireTools();options();wirePageControls();checkFonts();
  if(!demo){available('DevLys 010');available('Times New Roman')}
}
async function save(){
 if(saving)return;saving=true;$('save').disabled=true;
 const snapshot=()=>JSON.stringify([order,$('body').innerHTML,$('annex').innerHTML]);
 try{
  order.body=safe($('body').innerHTML);order.annex=safe($('annex').innerHTML);
  const original=snapshot();$('saved').textContent='Saving…';
  const result=await api('save',{id,version,order});id=result.id;version=result.version;
  dirty=original!==snapshot();
  if(result.office&&JSON.stringify(result.office)!==JSON.stringify(order.office)){
   order.office=result.office;layoutDocument()
  }
  $('saved').classList.toggle('dirty',dirty);$('saved').classList.toggle('done',!dirty);$('saved').textContent=dirty?'Unsaved changes':'Saved · Version '+version;toast(demo?'Saved in this browser':'Draft saved to Sheets')
 }catch(e){setDirty();throw e}finally{saving=false;$('save').disabled=false}
}
// The Word package is assembled locally. No external conversion or network requests.
function wordZip(entries){
 const enc=new TextEncoder(),parts=[],directory=[];let offset=0;
 const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)];
 const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let n=0;n<8;n++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i});
 for(const [path,value] of Object.entries(entries)){
  const bytes=typeof value==='string'?enc.encode(value):value,name=enc.encode(path);
  let crc=-1;for(const b of bytes)crc=crcTable[(crc^b)&255]^(crc>>>8);
  const header=[...u16(20),...u16(0),...u16(0),...u16(0),...u16(33),...u32(~crc),...u32(bytes.length),...u32(bytes.length),...u16(name.length),...u16(0)];
  const record=new Uint8Array([...u32(0x04034b50),...header,...name]);
  parts.push(record,bytes);
  directory.push(new Uint8Array([...u32(0x02014b50),...u16(20),...header,...new Uint8Array(10),...u32(offset),...name]));
  offset+=record.length+bytes.length
 }
 const end=new Uint8Array([...u32(0x06054b50),...u32(0),...u16(directory.length),...u16(directory.length),...u32(directory.reduce((n,e)=>n+e.length,0)),...u32(offset),...u16(0)]);
 return new Blob([...parts,...directory,end],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
}
function buildWord(d,body,annex,ratio=2){
 const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',base='http://schemas.openxmlformats.org/',rel=base+'officeDocument/2006/relationships',wp=base+'drawingml/2006/wordprocessingDrawing';
 const x=s=>esc(String(s??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u200b]/g,''));
 const spec=pageSpec(d),width=spec.tw-1928,files={},o=scaledOffice(d);
 const color=v=>{
  if(!v||v==='transparent'||v==='rgba(0, 0, 0, 0)')return '';
  if(/^#[\da-f]{6}$/i.test(v))return v.slice(1);
  const m=v.match(/^rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/);
  return m?m.slice(1).map(a=>(+a).toString(16).padStart(2,'0')).join(''):''
 };
 function run(t,s={}){
  const font=x(s.font||'Times New Roman'),sz=Math.min(240,Math.max(8,Math.round((s.size||12)*2)));
  const cs=/Mangal|Devanagari|Nirmala/i.test(font)?font:'Mangal';
  const attrs=`<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${cs}"/>`+(s.bold?'<w:b/><w:bCs/>':'')+(s.italic?'<w:i/><w:iCs/>':'')+(s.strike?'<w:strike/>':'')+(s.color?`<w:color w:val="${s.color}"/>`:'')+`<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>`+(s.u?'<w:u w:val="single"/>':'')+(s.bg?`<w:shd w:val="clear" w:fill="${s.bg}"/>`:'')+(s.vert?`<w:vertAlign w:val="${s.vert}"/>`:'')+'<w:lang w:val="en-IN" w:bidi="hi-IN"/>';
  return `<w:r><w:rPr>${attrs}</w:rPr>`+String(t).replaceAll('\u200b','').split(/(\n|\t)/).map(v=>v==='\n'?'<w:br/>':v==='\t'?'<w:tab/>':`<w:t xml:space="preserve">${x(v)}</w:t>`).join('')+'</w:r>'
 }
 function p(r,s={}){
  const jc=({center:'center',right:'right',justify:'both',both:'both',end:'right'})[s.align]||'left';
  return '<w:p><w:pPr>'+(s.keep?'<w:keepNext/>':'')+(s.together?'<w:keepLines/>':'')+(s.page?'<w:pageBreakBefore/>':'')+(s.rule?'<w:pBdr><w:bottom w:val="single" w:sz="9" w:space="4" w:color="202020"/></w:pBdr>':'')+(s.tab?`<w:tabs><w:tab w:val="right" w:pos="${width}"/></w:tabs>`:'')+`<w:spacing w:before="${s.before||0}" w:after="${s.after??85}" w:line="${s.line||280}" w:lineRule="auto"/><w:ind w:left="${s.left||0}" w:right="${s.right||0}" ${s.hang?'w:hanging="340"':`w:firstLine="${s.first||0}"`}/><w:jc w:val="${jc}"/></w:pPr>${r}</w:p>`
 }
 function style(node,parent={}){
  const c=getComputedStyle(node),s={...parent};
  s.font=c.fontFamily.split(',')[0].replace(/["']/g,'').trim();
  s.size=Math.round(parseFloat(c.fontSize)*1.5)/2;
  s.bold=Number(c.fontWeight)>=600||c.fontWeight==='bold';s.italic=c.fontStyle==='italic';
  s.color=color(c.color);s.bg=color(c.backgroundColor)||s.bg;
  s.u=s.u||c.textDecorationLine.includes('underline');s.strike=s.strike||c.textDecorationLine.includes('line-through');
  if(c.verticalAlign==='super'||c.verticalAlign==='sub')s.vert=c.verticalAlign==='super'?'superscript':'subscript';
  s.align=c.textAlign;s.first=Math.max(0,Math.round(parseFloat(c.textIndent)*15)||0);
  return s
 }
 function table(el,w){
  const rows=[...el.rows],grid=[],remaining=[];
  let max=1;
  for(const row of rows){
   const line=[];let col=0;
   function skip(){while(remaining[col]?.count>0){const a=remaining[col];line.push({span:a.span,cont:true});a.count--;col+=a.span}}
   for(const cell of row.cells){
    skip();const span=Math.max(1,Math.min(63,cell.colSpan||1));
    const start=cell.rowSpan>1;if(start)remaining[col]={count:cell.rowSpan-1,span};
    line.push({cell,span,start});col+=span;
   }
   skip();max=Math.max(max,col);grid.push(line)
  }
  const ratio=/%$/.test(el.style?.width||'')?Math.max(.1,Math.min(1,parseFloat(el.style.width)/100)):1;
  w=Math.round(w*ratio);
  const align=el.style?.marginLeft==='0px'?'left':el.style?.marginRight==='0px'?'right':'center';
  const raw=Array.from(rows[0]?.cells||[],c=>/%$/.test(c.style?.width||'')?parseFloat(c.style.width):0);
  const total=raw.reduce((a,b)=>a+b,0);
  const widths=Array.from({length:max},(_,i)=>Math.round(w*(raw.length===max&&raw.every(x=>x>0)?raw[i]/total:1/max)));
  return `<w:tbl><w:tblPr><w:tblW w:w="${w}" w:type="dxa"/><w:jc w:val="${align}"/><w:tblBorders>`+['top','left','bottom','right','insideH','insideV'].map(b=>`<w:${b} w:val="single" w:sz="5" w:color="383838"/>`).join('')+'</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>'+widths.map(n=>`<w:gridCol w:w="${n}"/>`).join('')+'</w:tblGrid>'+grid.map((line,i)=>{
   const height=rows[i].style?.height||'',twips=Math.round(parseFloat(height)*(height.endsWith('pt')?20:15));
   let col=0;
   return '<w:tr><w:trPr><w:cantSplit/>'+(twips>0?`<w:trHeight w:val="${twips}" w:hRule="atLeast"/>`:'')+(rows[i].parentNode.tagName==='THEAD'?'<w:tblHeader/>':'')+'</w:trPr>'+line.map(({cell,span,cont,start})=>{
    const size=widths.slice(col,col+span).reduce((a,b)=>a+b,0);col+=span;
    const shade=cell&&color(getComputedStyle(cell).backgroundColor),vertical=cell&&getComputedStyle(cell).verticalAlign;
    const text=cell?blocks(cell,size,true):'';
    return `<w:tc><w:tcPr><w:tcW w:w="${size}" w:type="dxa"/>`+(span>1?`<w:gridSpan w:val="${span}"/>`:'')+(cont?'<w:vMerge/>':start?'<w:vMerge w:val="restart"/>':'')+(shade?`<w:shd w:fill="${shade}"/>`:'')+`<w:vAlign w:val="${vertical==='bottom'?'bottom':vertical==='top'?'top':'center'}"/></w:tcPr>`+text+(!text||text.endsWith('</w:tbl>')?'<w:p/>':'')+'</w:tc>'
   }).join('')+'</w:tr>'
  }).join('')+'</w:tbl>'
 }

 function blocks(root,w=width,cell=false){
  let out='',runs='',para={};const flush=(force=false)=>{if(runs||force)out+=p(runs,{...para,after:para.after??(cell?35:100),line:para.line??(cell?245:280)});runs=''};
  function walk(n,s,level=0){
   if(n.nodeType===3){if(n.data.trim()||n.data.includes('\t')||runs)runs+=run(n.data,s);return}
   if(n.nodeType!==1)return;
   const tag=n.tagName;
   if(tag==='TABLE'){flush();out+=table(n,w);return}
   if(tag==='HR'){flush();out+=p('<w:r><w:br w:type="page"/></w:r>',{after:0});return}
   if(tag==='BR'){if(n.parentNode.childNodes.length>1)runs+=run('\n',s);return}
   const block=/^(P|DIV|H[1-6]|LI|BLOCKQUOTE|OL|UL|PRE)$/.test(tag);
   const props=style(n,s),prev=para;
   if(block){
    flush();para={align:props.align,first:props.first,left:tag==='BLOCKQUOTE'?450:0};
    const line=n.style?.lineHeight,after=n.style?.marginBottom;
    if(+line>=1&&+line<=3)para.line=Math.round(+line*240);
    if(after&&after.endsWith('pt'))para.after=Math.round(parseFloat(after)*20);
    else if(after==='0px')para.after=0;
    if(tag==='LI'){
     const parent=n.parentNode,index=[...parent.children].indexOf(n)+(parent.start||1);
     para.left=420*Math.max(1,level);para.hang=true;
     runs=run((parent.tagName==='OL'?index+'.':'•')+'  ',{font:'Times New Roman',size:spec.base-2})
    }
   }
   for(const child of n.childNodes)walk(child,props,level+Number(tag==='OL'||tag==='UL'));
   if(block){flush(!n.childNodes.length||(n.childNodes.length===1&&n.firstChild.tagName==='BR'));para=prev}
  }
  const s=style(root);para={align:s.align};
  for(const child of root.childNodes)walk(child,s);
  flush();return out
 }
 const images={};
 for(const [pos,key] of Object.entries({left:'logoLeft',center:'logoCenter',right:'logo'})){
  const match=o[key]?.match(/^data:image\/(png|jpeg);base64,([a-z0-9+/=]+)$/i);
  if(match)images[pos]=match
 }
 let imageId=0;
 function picture(pos){
  if(!images[pos])return '';
  const aspect=ratio[pos]||Number(ratio)||2;
  const cx=Math.round(Math.min(684000,(pos==='center'?360000:285000)*aspect)),cy=Math.round(cx/aspect);
  return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="1" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="margin"><wp:align>${pos}</wp:align></wp:positionH><wp:positionV relativeFrom="paragraph"><wp:posOffset>${pos==="center"?0:-96000}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:wrapNone/><wp:docPr id="${++imageId}" name="Office logo ${imageId}"/><a:graphic><a:graphicData uri="${base}drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="Logo"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rLogo${pos}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`
 }
 function officeRun(k,style={},v=o[k],forced){
  return run(v,{...style,...fieldStyle(o,k,v,forced)})
 }
 function dispatch(no,date){
  return p(officeRun('prefix',{},'Øekad & ','H')+officeRun('prefix',{},no,fileNumberLanguage24(no))+run('\t',{size:spec.base-2})+
   officeRun('date',{},'fnukad & ','H')+officeRun('date',{},date,'E'),{tab:true,keep:true,before:120,after:180})
 }
 function heading(page=false){
  const mid={align:'center',keep:true,after:0,line:245};
  const inset=images.left||images.right?{left:820,right:820}:{};
  const pics=picture('left')+picture('center')+picture('right');
  return (images.center?p(pics,{...mid,page,line:240,after:390}):'')+
   p((images.center?'':pics)+officeRun('state',{bold:true,u:true}),{...mid,...inset,page:page&&!images.center})+
   p(officeRun('name',{bold:true}),{...mid,before:45})+
   (o.address?p(officeRun('address',{},'irk & ','H')+officeRun('address'),mid):'')+
   p((o.email?officeRun('email',{},'E-mail ','E')+officeRun('email'):'')+(o.phone?officeRun('phone',{},(o.email?'      ':'')+'IP Phone ','E')+officeRun('phone'):''),{...mid,rule:true,after:90})+dispatch(d.dispatch,d.date)
 }
 function signature(full){
  const style={size:spec.base-2,bold:true};
  return p((full?run('(',style)+officeRun('officer',style)+run(')\n',style):'')+officeRun('post',style)+run('\n',style)+officeRun('unit',style),{align:'center',left:Math.round(width*.49),before:d.lines===3?810:540,after:80,together:true,line:248})
 }
 let content=heading()+blocks(body)+signature(true);
 if(d.include){
  content+=dispatch(d.copyDispatch,d.copyDate)+p(officeRun('intro'),{keep:true,after:30});
  content+=d.copies.map((v,i)=>p(run((i+1)+'.  ',{font:'Times New Roman',size:spec.base-2})+officeRun('intro',{},v,copyMode(d,i)),{left:540,hang:true,after:20,line:255,keep:i===d.copies.length-1&&d.second})).join('');
  if(d.second)content+=signature(false)
 }
 if(d.hasAnnex)content+=heading(true)+blocks(annex);
 const rels=s=>xml+`<Relationships xmlns="${base}package/2006/relationships">${s}</Relationships>`;
 files['[Content_Types].xml']=xml+`<Types xmlns="${base}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
 files['_rels/.rels']=rels(`<Relationship Id="rDoc" Type="${rel}/officeDocument" Target="word/document.xml"/>`);
 const links=Object.entries(images).map(([pos,image])=>{
  const target='media/logo-'+pos+'.'+image[1];
  files['word/'+target]=Uint8Array.from(atob(image[2]),c=>c.charCodeAt(0));
  return `<Relationship Id="rLogo${pos}" Type="${rel}/image" Target="${target}"/>`
 });
 if(links.length)files['word/_rels/document.xml.rels']=rels(links.join(''));
 files['word/document.xml']=xml+`<w:document xmlns:w="${base}wordprocessingml/2006/main" xmlns:r="${rel}" xmlns:wp="${wp}" xmlns:a="${base}drawingml/2006/main" xmlns:pic="${base}drawingml/2006/picture"><w:body>${content}<w:sectPr><w:pgSz w:w="${spec.tw}" w:h="${spec.th}" w:orient="${spec.land?'landscape':'portrait'}"/><w:pgMar w:top="737" w:right="964" w:bottom="1644" w:left="964" w:header="380" w:footer="380" w:gutter="0"/></w:sectPr></w:body></w:document>`;
 return wordZip(files)
}
function downloadWord(){
 if(phoneView())showDocumentView('Preview');
 const ratios={};
 for(const img of document.querySelectorAll('.letterhead img'))ratios[img.className]=img.naturalWidth/img.naturalHeight;
 const file=buildWord(order,$('body'),$('annex'),ratios);
 const a=document.createElement('a');a.download=(order.title.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,'-').slice(0,115)||'Office order')+'.docx';
 a.href=URL.createObjectURL(file);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}


async function printDoc(direct=false){
 if(!order.dispatch.trim()||order.dispatch.trim()===order.office.prefix.trim()||!order.date.trim())throw Error('क्रमांक एवं दिनांक भरें।');
 if(order.include&&(!order.copies.length||!order.copyDispatch.trim()||!order.copyDate.trim()))throw Error('प्रतिलिपि का विवरण पूर्ण करें या विकल्प हटाएँ।');
 if(order.hasAnnex&&!$('annex').innerText.trim())throw Error('संलग्नक पूर्ण करें या विकल्प हटाएँ।');
 for(const n of currentFonts())if(!await available(n)){await fontDialog();$('modalMsg').textContent='Load '+n+' before printing.';return}
 if(phoneView())showDocumentView('Preview');
 await document.fonts.ready;document.title=order.title||'Order';await export17(direct)
}
document.addEventListener('keydown',e=>{if(currentView===5&&at13?.k&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if($('ctPrint'))$('ctPrint').click();else toast('Use Generate attendance to print or save as PDF.');return}if(currentView===5&&$('draft13')&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save13(false).catch(report);return}if(currentView===0&&$('save')&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save().catch(report)}});
window.addEventListener('beforeunload',e=>{if(dirty||saving||currentView===5&&at13?.pending){e.preventDefault();e.returnValue=''}});

