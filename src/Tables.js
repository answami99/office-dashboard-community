let pick19=null,hot19=null,over19=null,drag19=null,railFrame19=0,watch19=null;
const undo19=[],redo19=[];
const tableSelector19='#canvas .matter table,#paperTray .matter table';
function editable19(t){
 return !!(t?.isConnected&&t.matches(tableSelector19)&&!t.matches('.grid13,.ctData15')&&t.closest('.matter')?.isContentEditable&&t.rows.length&&t.rows[0].cells.length&&t.getClientRects().length)
}
function group19(t,kind,index){
 const rows=Array.from(t.rows);
 if(kind==='row')return rows[index]?[Array.from(rows[index].cells)]:[];
 if(kind==='column')return rows.map(r=>[r.cells[index]]).filter(r=>r[0]);
 return rows.map(r=>Array.from(r.cells))
}
function address19(t,kind,index){
 const matrix=group19(t,kind,index),cells=matrix.flat();
 return {t,kind,index,matrix,cells,cell:cells[0],label:kind==='all'?'Table':(kind==='row'?'Row ':'Column ')+(index+1)}
}
function showActions19(){
 const p=pick19;
 if(!$('ops19'))return;
 $('ops19').hidden=!p;
 if(p){
  $('gPos').textContent=p.label+' · '+p.cells.length+' cells';
  $('gScope').value=p.kind;
  $('delete19').textContent='Delete '+(p.kind==='all'?'table':p.kind)
 }else{
  $('gScope').value='cell';
  if(gridCell?.isConnected)$('gPos').textContent='R'+(gridCell.parentElement.rowIndex+1)+' · C'+(gridCell.cellIndex+1)
 }
}
function release19(){
 if(pick19){pick19=null;showActions19()}
 hot19=null;
 queueRail19()
}
function detach19(){
 if(railFrame19)cancelAnimationFrame(railFrame19);
 railFrame19=0;watch19?.disconnect();watch19=null;
 pick19=hot19=over19=drag19=null;
 $('edges19')?.remove()
}
function queueRail19(){
 if(!railFrame19&&$('edges19'))railFrame19=requestAnimationFrame(()=>{railFrame19=0;drawRail19()})
}
function choose19(t,kind,index){
 if(!editable19(t))return;
 if(kind==='column'&&!gridRegular(t))return toast('Select a row or the full table when cells are merged.');
 const p=address19(t,kind,index);if(!p.cell)return;
 pick19=p;hot19=null;over19=t;
 gridFocus(p.cell);showActions19();queueRail19()
}
function position19(el,x,y,w,h){
 el.style.cssText='left:'+x+'px;top:'+y+'px;width:'+Math.max(w,0)+'px;height:'+Math.max(h,0)+'px'
}
function drawRail19(){
 const root=$('edges19');if(!root)return;
 if(pick19&&(!editable19(pick19.t)||!pick19.cell.isConnected)){pick19=null;showActions19()}
 const t=drag19?.t||(editable19(over19)?over19:null)||pick19?.t||gridCell?.closest('table');
 if(!editable19(t)||$('main').dataset.view==='Preview'){root.hidden=true;return}
 const viewport=t.closest('#canvas,#paperTray'),clip=viewport.getBoundingClientRect();
 const left=Math.max(0,clip.left),top=Math.max(0,clip.top,document.querySelector('.reviewBar14')?.getBoundingClientRect().bottom||0);
 const right=Math.min(innerWidth,clip.right),bottom=Math.min(innerHeight,clip.bottom);
 const rect=t.getBoundingClientRect(),rows=Array.from(t.rows),cols=Array.from(rows[0].cells);
 if(rect.bottom<top||rect.right<left||rect.top>bottom||rect.left>right){root.hidden=true;return}
 root.hidden=false;
 root.style.clipPath='inset('+top+'px '+(innerWidth-right)+'px '+(innerHeight-bottom)+'px '+left+'px)';
 const regular=gridRegular(t),size=matchMedia('(pointer: coarse)').matches?22:14;
 const active=pick19?.t===t?pick19:null;
 const x=cols[0].getBoundingClientRect().left,y=rows[0].getBoundingClientRect().top;
 const side=Math.min(size,Math.max(12,x-left-2));
 const rx=Math.max(left,x-side-2),ry=Math.max(top,y-size-2);
 const signature=[rows.length,cols.length,regular].join('/');
 if(root.table19!==t||root.signature19!==signature){
  root.table19=t;root.signature19=signature;hot19=null;
  watch19?.disconnect();
  watch19=new ResizeObserver(queueRail19);
  for(const node of [t,viewport,t.closest('.matter'),...cols,...rows])watch19.observe(node);
  const control=(kind,i,label,disabled=false)=>`<button type="button" class="select19 ${kind}19" aria-label="Select ${label}" data-kind="${kind}" data-index="${i}" ${disabled?'disabled':''}></button>`;
  const grip=(kind,i)=>`<button type="button" class="grip19 ${kind}19" data-drag="${kind}" data-index="${i}" aria-label="Resize ${kind} ${i+1}"></button>`;
  root.innerHTML=`<div class="shade19"></div>${control('all',0,'table')}${cols.map((_,i)=>control('column',i,'column '+(i+1),!regular)).join('')}${rows.map((_,i)=>control('row',i,'row '+(i+1))).join('')}${regular?cols.slice(1).map((_,i)=>grip('column',i)).join(''):''}${rows.map((_,i)=>grip('row',i)).join('')}<output class="measure19"></output>`;
  root.bands19=Array.from(root.querySelectorAll('.select19'));
  root.grips19=Array.from(root.querySelectorAll('.grip19'))
 }
 const preview=hot19?.t===t&&hot19.cell?.isConnected?hot19:null,sel=preview||active;
 const cr=cols.map(c=>c.getBoundingClientRect()),rr=rows.map(r=>r.getBoundingClientRect());
 const railStep=Math.max(2,rect.width/Math.max(1,t.offsetWidth)*96/25.4);
 root.style.setProperty('--tick19',railStep+'px');
 for(const button of root.bands19){
  const {kind,index}=button.dataset,i=Number(index),col=kind==='column',all=kind==='all';
  const b=col?cr[i]:rr[i];
  position19(button,col?b.left:rx,col||all?ry:b.top,col?b.width:side,col||all?size:b.height);
  button.setAttribute('aria-pressed',String(!!active&&active.kind===kind&&i===active.index));
  const hint=all?'Select table':col?'Select column '+(i+1)+' · '+(cols[i].offsetWidth*2.54/96).toFixed(2)+' cm':'Select row '+(i+1)+' · '+Math.round(rows[i].offsetHeight*.75)+' pt';
  button.title=button.disabled?'Merged cells · select a row or table':hint
 }
 for(const g of root.grips19){
  const i=+g.dataset.index,col=g.dataset.drag==='column',b=col?cr[i]:rr[i];
  position19(g,col?b.right-4:rx,col?ry:b.bottom-4,col?8:side,col?size:8);
  g.title=col?'Drag to resize column':'Drag to resize row'
 }
 const shade=root.firstElementChild;
 shade.replaceChildren();shade.classList.toggle('preview19',!!preview);
 if(sel&&!drag19){
  const blocks=sel.kind==='row'?Array.from(rows[sel.index].getClientRects()):sel.kind==='column'?rows.flatMap(r=>Array.from(r.cells[sel.index].getClientRects())):Array.from(t.getClientRects());
  for(const b of blocks){
   if(b.bottom<top||b.top>bottom)continue;
   const div=document.createElement('div');position19(div,b.left,b.top,b.width,b.height);shade.append(div)
  }
 }
 const tip=root.lastElementChild;
 tip.hidden=true;
 const target=drag19||preview;
 if(target&&target.kind!=='all'){
  const col=target.kind==='column',i=target.index,b=col?cr[i]:rr[i];
  tip.textContent=col?(cols[i].offsetWidth*2.54/96).toFixed(2)+' cm':Math.round(rows[i].offsetHeight*.75)+' pt';
  tip.hidden=false;
  tip.style.left=Math.max(left+2,Math.min(right-75,col?(drag19?b.right:b.left+b.width/2)-30:rx-62))+'px';
  tip.style.top=Math.max(top+1,Math.min(bottom-24,col?ry-24:(drag19?b.bottom:b.top+b.height/2)-11))+'px'
 }
}
function adjust19(t,kind,i,delta,base){
 if(kind==='column'){
  gridSet(t,gridSize(base.v.slice(),i,base.v[i]+delta*100/base.w))
 }else t.rows[i].style.height=Math.min(1200,Math.max(5,base.pt*(1+delta/base.h)))+'pt';
 queueRail19()
}
function base19(t,i){
 const r=t.rows[i]||t.rows[0];
 return {w:t.getBoundingClientRect().width,v:gridWidths(t),h:r.getBoundingClientRect().height,pt:r.offsetHeight*.75}
}
function bindRail19(){
 detach19();undo19.length=redo19.length=0;
 const root=document.createElement('div');root.id='edges19';root.className='noprint';root.hidden=true;
 root.setAttribute('role','group');root.setAttribute('aria-label','Select or resize table');document.body.append(root);
 root.onpointerover=e=>{
  const b=e.target.closest('[data-kind]');
  if(!drag19&&b&&!b.disabled&&editable19(root.table19)){hot19=address19(root.table19,b.dataset.kind,+b.dataset.index);queueRail19()}
 };
 root.onpointerout=e=>{if(!drag19){hot19=null;queueRail19()}};
 root.onmousedown=e=>e.preventDefault();
 root.onclick=e=>{const b=e.target.closest('[data-kind]');if(b)choose19(root.table19,b.dataset.kind,+b.dataset.index)};
 root.onkeydown=e=>{
  const b=e.target.closest('[data-drag]');if(!b)return;
  const kind=b.dataset.drag,col=kind==='column',i=+b.dataset.index,t=root.table19;
  const sign=e.key===(col?'ArrowLeft':'ArrowUp')?-1:e.key===(col?'ArrowRight':'ArrowDown')?1:0;
  if(!sign)return;
  e.preventDefault();e.stopPropagation();
  const base=base19(t,i),before=t.outerHTML;
  const unit=col?base.w/t.offsetWidth*96/25.4:base.h/base.pt;
  adjust19(t,kind,i,sign*unit*(e.shiftKey?10:1),base);commit19(t,before);
  if(gridCell?.closest('table')===t)gridShow(gridCell,true)
 };
 root.onpointerdown=e=>{
  const b=e.target.closest('[data-drag]');if(e.button!==0||!b)return;
  e.preventDefault();
  const t=root.table19,kind=b.dataset.drag,index=+b.dataset.index,base=base19(t,index),before=t.outerHTML;
  drag19={t,kind,index};hot19=null;
  b.setPointerCapture(e.pointerId);
  b.onpointermove=ev=>adjust19(t,kind,index,kind==='column'?ev.clientX-e.clientX:ev.clientY-e.clientY,base);
  b.onlostpointercapture=()=>{
   b.onpointermove=null;b.onlostpointercapture=null;drag19=null;
   commit19(t,before);if(gridCell?.closest('table')===t)gridShow(gridCell,true)
  }
 };
 const viewport=$('canvas')||$('paperTray');
 if(viewport){
  viewport.onpointermove=e=>{
   if(e.buttons||drag19)return;
   const found=e.target.closest('table');
   let next=editable19(found)?found:null;
   if(!next)for(const t of viewport.querySelectorAll('.matter table')){
    if(!editable19(t))continue;
    const b=t.getBoundingClientRect();
    if(e.clientX>=b.left-26&&e.clientX<=b.right+4&&e.clientY>=b.top-26&&e.clientY<=b.bottom+4){next=t;break}
   }
   if(over19!==next){over19=next;queueRail19()}
  }
 }
}
document.addEventListener('scroll',queueRail19,true);
window.addEventListener('resize',queueRail19);
document.addEventListener('pointerdown',e=>{
 if(!$('edges19')||e.target.closest('#edges19,#gridbar,.tools,.format18,dialog'))return;
 if(pick19)release19();
 over19=null;queueRail19()
},true);

function commit19(t,before,node=t){
 if(!node.isConnected)return;
 const ed=node.closest('.matter');
 if(!ed)return;
 if(before&&before!==node.outerHTML){
  undo19.push({node,before,after:node.outerHTML});
  if(undo19.length>35)undo19.shift();
  redo19.length=0
 }
 activeEditor=ed;setDirty();count();schedulePages();queueRail19()
}
function history19(redo){
 const src=redo?redo19:undo19,dst=redo?undo19:redo19;
 const entry=src.at(-1);
 if(!entry||!entry.node.isConnected||entry.node.outerHTML!==(redo?entry.before:entry.after))return false;
 const old=entry.node,container=document.createElement('template');
 container.innerHTML=redo?entry.after:entry.before;
 const node=container.content.firstElementChild;
 if(!node||!node.matches('table,p'))return false;
 release19();old.replaceWith(node);
 for(const item of [...src,...dst])if(item.node===old)item.node=node;
 dst.push(src.pop());over19=null;
 if(node.tagName==='TABLE')gridFocus(node.rows[0].cells[0]);
 else{activeEditor=node.closest('.matter');range=null;gridShow(null,true);activeEditor.focus()}
 commit19(node,null);return true
}
function scope19(cmd,val){
 const p=pick19;
 if(!p?.cell.isConnected)return false;
 const align={justifyLeft:'left',justifyRight:'right',justifyCenter:'center',justifyFull:'justify'};
 const styles={bold:'fontWeight',italic:'fontStyle',underline:'textDecoration',strikeThrough:'textDecoration',foreColor:'color',hiliteColor:'backgroundColor',fontName:'fontFamily',size:'fontSize',lineHeight:'lineHeight',marginBottom:'marginBottom',vertical:'verticalAlign'};
 const prop=styles[cmd],before=p.t.outerHTML;
 const first=getComputedStyle(p.cell);
 const toggles={bold:+first.fontWeight>=600?'400':'700',italic:first.fontStyle==='italic'?'normal':'italic',underline:first.textDecorationLine.includes('underline')?'none':'underline',strikeThrough:first.textDecorationLine.includes('line-through')?'none':'line-through'};
 if(!prop&&!align[cmd]&&!['removeFormat','align'].includes(cmd))return false;
 for(const c of p.cells){
  if(align[cmd]||cmd==='align'){
   c.style.textAlign=align[cmd]||val;
   for(const el of c.querySelectorAll('p,div,li'))el.style.textAlign=c.style.textAlign
  }else if(cmd==='removeFormat'){
   for(const el of [c,...c.querySelectorAll('*')]){
    for(const key of Object.values(styles))el.style[key]='';
    if(el.matches('font,b,strong,i,em,u,s,strike'))el.replaceWith(...el.childNodes)
   }
  }else{
   const applied=toggles[cmd]??(cmd==='size'?val+'pt':val);
   if(cmd==='fontName'){
    const old=firstFamily19(c);
    c.style.fontSize=adjustedPoints(pointSize(c),old,val)+'pt'
   }
   c.style[prop]=applied;
   for(const child of c.querySelectorAll('*')){
    if(cmd==='fontName')child.style.fontSize='';
    if(child.style[prop]||child.matches('font,strong,b,i,u,em,strike,s')&&!['backgroundColor','verticalAlign','marginBottom'].includes(prop))child.style[prop]=applied;
    if(child.matches('p,div,li')&&['marginBottom','lineHeight'].includes(cmd))child.style[prop]=applied;
    if(applied==='none'&&child.matches(cmd==='underline'?'u':'s,strike'))child.replaceWith(...child.childNodes)
   }
  }
 }
 commit19(p.t,before);
 gridShow(p.cell,true);showActions19();
 if(cmd==='size'||cmd==='fontName')$('size').value=String(pointSize(p.cell));
 return true
}
function firstFamily19(el){return getComputedStyle(el).fontFamily.split(',')[0].replace(/['"]/g,'').trim()}
function changeSelection19(action,value){
 const p=pick19;
 if(!p)return false;
 if(action==='align'||action==='vertical')return scope19(action,value);
 if(action==='height'){
  const before=p.t.outerHTML;
  for(const r of new Set(p.cells.map(c=>c.parentElement)))r.style.height=+value>0?Math.min(+value,1200)+'pt':'';
  commit19(p.t,before);gridShow(p.cell,true);return true
 }
 if(action==='clear'){
  const before=p.t.outerHTML;
  for(const c of p.cells)c.innerHTML='<br>';
  commit19(p.t,before);return true
 }
 if(action==='delete'){
  gridChange(p.kind==='row'?'dropRow':p.kind==='column'?'dropCol':'remove');return true
 }
 return false
}
function transfer19(p){
 const table=p.t.cloneNode(false);
 if(p.kind==='column')table.style.width='100%';
 for(const line of p.matrix){
  const row=table.insertRow();
  for(const c of line){
   const copy=c.cloneNode(true);
   if(p.kind==='column')copy.style.width='100%';
   row.append(copy)
  }
 }
 const html=safe(table.outerHTML),text=p.matrix.map(line=>line.map(c=>c.innerText.replace(/[\r\n\t]+/g,' ').trim()).join('\t')).join('\r\n');
 return {html,text}
}
function matrix19(html,text){
 if(/<table[\s>]/i.test(html)){
  const tmp=document.createElement('div');tmp.innerHTML=cleanHTML14(html);
  const table=tmp.querySelector('table');
  if(!table?.rows.length||!gridRegular(table)||table.querySelector('table'))return [];
  return Array.from(table.rows,r=>Array.from(r.cells,c=>c.innerHTML||'<br>'))
 }
 return text.replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n').map(row=>row.split('\t').map(s=>esc(s)||'<br>'))
}
function canFill19(matrix,rows,cols){
 return !!matrix.length&&matrix.every(r=>r.length===matrix[0].length)&&((matrix.length===1&&matrix[0].length===1)||(matrix.length===rows&&matrix[0].length===cols))
}
function fill19(p,html,text,anchor=false){
 if(!p?.cell.isConnected||!editable19(p.t)||!text&&!html)return false;
 const matrix=matrix19(html,text);
 let targets=p.matrix;
 if(anchor&&matrix.length&&matrix[0].length&&gridRegular(p.t)){
  const r=p.cell.parentElement.rowIndex,c=p.cell.cellIndex;
  targets=Array.from(p.t.rows).slice(r,r+matrix.length).map(row=>Array.from(row.cells).slice(c,c+matrix[0].length))
 }
 if(!targets?.length||!canFill19(matrix,targets.length,targets[0].length)||targets.some(r=>r.length!==targets[0].length)){
  toast('Select a matching set of cells or paste a single value. No cells changed.');return false
 }
 const before=p.t.outerHTML;
 targets.forEach((line,i)=>line.forEach((cell,j)=>{
  cell.innerHTML=matrix.length===1&&matrix[0].length===1?matrix[0][0]:matrix[i][j];
  if(cell.closest('#letter13'))encodeHindi14(cell)
 }));
 commit19(p.t,before);
 if(!anchor)choose19(p.t,p.kind,p.index);
 return true
}
function clipboardTarget19(){
 return pick19&&editable19(pick19.t)&&!document.querySelector('dialog[open]')&&!document.activeElement?.matches('textarea,input')?pick19:null
}
for(const type of ['copy','cut'])document.addEventListener(type,e=>{
 const p=clipboardTarget19();
 if(!p||!e.clipboardData)return;
 const {text,html}=transfer19(p);
 e.clipboardData.setData('text/plain',text);e.clipboardData.setData('text/html',html);
 e.preventDefault();e.stopImmediatePropagation();
 if(type==='cut')changeSelection19('clear')
},true);
document.addEventListener('paste',e=>{
 const p=clipboardTarget19();
 if(!p||!e.clipboardData)return;
 e.preventDefault();e.stopImmediatePropagation();
 fill19(p,e.clipboardData.getData('text/html'),e.clipboardData.getData('text/plain'))
},true);
async function copy19(cut){
 const p=pick19;if(!p)return;
 p.cell.closest('.matter').focus({preventScroll:true});
 if(document.execCommand('copy')){
  if(cut)changeSelection19('clear');toast(cut?'Cut':'Copied');return
 }
 const {text,html}=transfer19(p);
 try{
  await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([text],{type:'text/plain'}),'text/html':new Blob([html],{type:'text/html'})})]);
  if(cut&&pick19===p)changeSelection19('clear');toast('Copied')
 }catch{toast('Use Ctrl or ⌘ + C to copy the selection.')}
}
async function read19(){
 const p=pick19;if(!p)return;
 try{
  const text=await navigator.clipboard.readText();
  if(!text)throw Error('Clipboard unavailable');
  if(pick19===p)fill19(p,'',text);
 }catch{
  if(pick19!==p)return;
  modal('Paste into '+p.label,`<p>Paste here using Ctrl or ⌘ + V. On a phone, touch and hold the box and choose Paste.</p><textarea id="incoming19" aria-label="Paste cells" rows="3"></textarea>`);
  $('incoming19').onpaste=e=>{
   e.preventDefault();$('dialog').close();
   fill19(p,e.clipboardData.getData('text/html'),e.clipboardData.getData('text/plain'))
  };
  $('incoming19').focus()
 }
}
function bindSelection19(){
 const bar=$('gridbar');
 if(!$('ops19')){
  $('gPos').insertAdjacentHTML('afterend',`<span id="ops19" hidden>${btn('copy19','Copy')+btn('cut19','Cut')+btn('paste19','Paste')+btn('clear19','Clear')+btn('delete19','Delete')}</span>`);
  $('ops19').onmousedown=e=>e.preventDefault();
  on('copy19',()=>copy19(false));on('cut19',()=>copy19(true));on('paste19',read19);
  on('clear19',()=>changeSelection19('clear'));on('delete19',()=>changeSelection19('delete'))
 }
 bar.hidden=true;showActions19()
}
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.defaultPrevented||document.querySelector('dialog[open]')||!e.target.closest?.('.matter,#edges19,#gridbar,.format18,.tools')||e.target.matches('input,textarea,select'))return;
 const mod=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();
 const consume=()=>{e.preventDefault();e.stopImmediatePropagation()};
 if(mod&&['z','y'].includes(key)&&history19(key==='y'||e.shiftKey)){consume();return}
 if(gridCell?.isConnected&&e.code==='Space'&&(mod||e.shiftKey)){
  consume();choose19(gridCell.closest('table'),mod&&e.shiftKey?'all':mod?'column':'row',mod?gridCell.cellIndex:gridCell.parentElement.rowIndex);return
 }
 if(!pick19)return;
 if(mod&&['b','i','u'].includes(key)){consume();scope19(({b:'bold',i:'italic',u:'underline'})[key]);return}
 if(key==='escape'){consume();const c=pick19.cell;release19();gridFocus(c);return}
 if(key==='delete'||key==='backspace'){consume();changeSelection19(key==='backspace'?'delete':'clear');return}
 if(!mod&&!e.altKey&&(key.length===1||key==='tab'||key.startsWith('arrow')||key==='enter')){
  const c=pick19.cell;release19();gridFocus(c);
  if(key.length===1){const r=document.createRange();r.selectNodeContents(c);getSelection().removeAllRanges();getSelection().addRange(r)}
 }
},true);
function find18(){
 const editors=[...document.querySelectorAll('.matter[contenteditable=true]')].filter(e=>!e.closest('[hidden]')&&e.isConnected);
 if(!editors.length)return;
 modal('Find and replace',`<div id="search18"><label>Find<input id="query18"></label><label>Replace with<input id="new18"></label><label><input type="checkbox" id="case18"> Match case</label><output id="total18"></output><div class="row">${btn('next18','Find next')+btn('sub18','Replace')+btn('all18','Replace all','','primary')}</div></div>`);
 let found=[],index=0;
 function highlight(){
  $('total18').textContent=found.length?(index+1)+' of '+found.length+' matches':'No matches';
  CSS.highlights?.delete('find18');
  if(found.length){
   const r=found[index];if(window.Highlight&&CSS.highlights)CSS.highlights.set('find18',new Highlight(r));
   r.startContainer.parentElement.scrollIntoView({block:'center',inline:'nearest'})
  }
 }
 function search(){
  found=[];index=0;
  const q=$('query18').value;
  if(q){
   const pattern=new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$('case18').checked?'g':'gi');
   for(const ed of editors){
    const walker=document.createTreeWalker(ed,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
     const n=walker.currentNode;
     for(const m of n.data.matchAll(pattern)){
      const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);found.push(r)
     }
    }
   }
  }
  highlight()
 }
 function change(all){
  if(!found.length)return;
  const val=$('new18').value,replacements=all?found.slice().reverse():[found[index]],changed=new Set();
  for(const r of replacements){
   const node=r.startContainer;changed.add(node.parentElement.closest('.matter'));node.replaceData(r.startOffset,r.endOffset-r.startOffset,val)
  }
  for(const ed of changed){activeEditor=ed;setDirty()}
  count();schedulePages();search()
 }
 on('query18',search,'input');on('case18',search,'change');on('next18',()=>{index=(index+1)%Math.max(1,found.length);highlight()});
 on('sub18',()=>change(false));on('all18',()=>change(true));$('query18').focus();
 $('dialog').addEventListener('close',()=>CSS.highlights?.delete('find18'),{once:true})
}
function wire18(){
 if(!$('line18')||$('line18').dataset.ready)return;
 $('line18').dataset.ready='1';
 for(const id of ['line18','gap18'])on(id,e=>{
  const v=e.target.value;
  paragraph18(id==='line18'?'lineHeight':'marginBottom',v&&id==='gap18'?v+'pt':v)
 },'change');
 on('insertTable18',tableDialog);
 on('clean18',()=>{
  restore();const sel=getSelection();
  if(sel.isCollapsed||!sel.toString().trim())return toast('Select text to clean first.');
  if(sel.getRangeAt(0).cloneContents().querySelector('table,tr,td,th'))return toast('Select text inside a single cell.');
  run('insertText',cleanLines18(sel.toString()));schedulePages()
 });
 on('find18',find18)
}
