function cleanLines18(text,join=false){
 const lines=String(text).replace(/\r\n?/g,'\n').replace(/[\u200b\ufeff]/g,'').replace(/[\u00a0\u2000-\u200a\u202f ]+/g,' ').split('\n').map(v=>v.replace(/^ +| +$/g,''));
 if(join)return lines.join('\n').trim().split(/\n{2,}/).map(p=>p.replace(/\n/g,' ')).join('\n');
 return lines.filter(s=>s.trim()).join('\n')
}
function pasteTable18(text){
 const lines=text.replace(/\r\n?/g,'\n').replace(/\n+$/,'').split('\n').map(r=>r.split('\t'));
 if(lines.length<2||lines[0].length<2||!lines.every(r=>r.length===lines[0].length))return '';
 return '<table><tbody>'+lines.map(row=>'<tr>'+row.map(c=>'<td>'+(esc(cleanLines18(c))||'<br>')+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function import18(html,mode){
 const input=document.createElement('div');
 const purify=v=>DOMPurify.sanitize(v,{RETURN_DOM_FRAGMENT:true,ALLOWED_TAGS:'b strong em i s strike u font p div span br sub sup table tbody tfoot thead tr td th ol ul li blockquote h1 h2 h3 h4 pre'.split(' '),ALLOWED_ATTR:['align','style','face','colspan','rowspan','start','size','color'],ALLOW_DATA_ATTR:false,ALLOW_ARIA_ATTR:false});
 input.append(purify(safe(html)));
 if(mode==='source')return cleanHTML14(input.innerHTML);
 const nodes=()=>{const w=document.createTreeWalker(input,NodeFilter.SHOW_TEXT),out=[];while(w.nextNode())out.push(w.currentNode);return out};
 for(const n of nodes()){
  if(!n.data.trim()&&(!n.previousSibling||!n.nextSibling||n.previousSibling.matches?.('br,p,div,li,tr,td,th,table')||n.nextSibling.matches?.('br,p,div,li,tr,td,th,table'))){n.remove();continue}
  n.data=n.data.replace(/[\u200b\ufeff]/g,'').replace(/[\s\u00a0]+/g,' ')
 }
 for(const el of input.querySelectorAll('*')){
  const s=el.style,legacy=/Kruti Dev|DevLys/i.test(s.fontFamily)?s.fontFamily:'';
  for(const prop of [...s])if(!['font-weight','font-style','text-decoration','text-align','vertical-align'].includes(prop))s.removeProperty(prop);
  if(legacy)s.fontFamily=legacy;
  el.removeAttribute('size');
  if(!el.style.cssText)el.removeAttribute('style')
 }
 if(!input.querySelector('table')&&input.querySelector('p,div,h1,h2,h3,h4,ul,ol,blockquote')){
  const staging=document.createElement('div');
  let engine;
  try{
   engine=new Squire(staging,{blockTag:'P',sanitizeToDOMFragment:purify,addLinks:false});
   engine.setHTML(input.innerHTML);input.innerHTML=safe(engine.getHTML())
  }finally{engine?.destroy()}
 }
 for(const el of [...input.querySelectorAll('p,div,h1,h2,h3,h4,li,td,th,blockquote')].reverse()){
  while(el.lastChild?.nodeName==='BR')el.lastChild.remove();
  while(el.firstChild?.nodeName==='BR')el.firstChild.remove();
  if(!el.textContent.trim()&&!el.querySelector('table')){
   if(el.matches('td,th'))el.innerHTML='<br>';else el.remove();
   continue
  }
  if(el.matches('p,div,h1,h2,h3,h4'))el.style.marginBottom='0pt';
  if(el.firstChild?.nodeType===3)el.firstChild.data=el.firstChild.data.trimStart();
  if(el.lastChild?.nodeType===3)el.lastChild.data=el.lastChild.data.trimEnd()
 }
 for(const br of input.querySelectorAll('br'))if(br.previousSibling?.nodeName==='BR')br.remove();
 for(const t of input.querySelectorAll('table'))t.style.width='100%';
 while(input.lastChild?.nodeName==='BR')input.lastChild.remove();
 while(input.firstChild?.nodeName==='BR')input.firstChild.remove();
 if(input.children.length===1&&input.childNodes.length===1&&input.firstChild.matches('p,div')&&!input.querySelector('table,p p,div div,div p,ol,ul'))return cleanHTML14(input.firstChild.innerHTML);
 return cleanHTML14(input.innerHTML)
}
function paste18(e,attendance=false){
 e.preventDefault();remember();
 const data=e.clipboardData,html=data.getData('text/html'),raw=data.getData('text/plain');
 if(gridCell?.isConnected&&gridCell.closest('.matter')===activeEditor&&(/<table\b/i.test(html)||raw.includes('\t')&&raw.includes('\n'))){
  const c=gridCell;fill19({t:c.closest('table'),cell:c},html,raw,true);return
 }
 const mode=$('paste18')?.value||'clean',plain=mode==='plain'?raw.replace(/\r\n?/g,'\n'):cleanLines18(raw,mode==='join');
 let rich='';
 if(html&&(mode==='clean'||mode==='source')){
  try{rich=import18(html,mode)}catch{rich=''}
 }
 if(!rich&&mode==='clean')rich=pasteTable18(raw);
 if(attendance&&/[\u0900-\u097f]/.test(plain)){
  if(rich&&/<table\b/i.test(rich)){
   const box=document.createElement('div');box.innerHTML=rich;
   const w=document.createTreeWalker(box,NodeFilter.SHOW_TEXT),text=[];while(w.nextNode())text.push(w.currentNode);
   for(const n of text)if(/[\u0900-\u097f]/.test(n.data)){const span=document.createElement('span');span.className='kd14';span.style.fontFamily=KRUTI;span.innerHTML=bilingual14(n.data);n.replaceWith(span)}
   rich=box.innerHTML
  }else rich='<span style="font-family:&quot;Kruti Dev 010&quot;">'+bilingual14(plain)+'</span>'
 }
 if(rich)run('insertHTML',rich);
 else if(plain)run('insertText',plain);
 schedulePages()
}
function formatBar18(){
 return `<div class="format18 noprint" id="format18">
 <label><span>Line</span><select id="line18" aria-label="Line spacing" title="Line spacing"><option value="">Spacing</option>${[1,1.15,1.25,1.3,1.4,1.5,1.75,2,2.5,3].map(n=>'<option>'+n+'</option>').join('')}</select></label>
 <label><span>After</span><select id="gap18" aria-label="Space after paragraph"><option value="">Auto</option>${[0,3,6,8,10,12,18,24].map(n=>'<option value="'+n+'">'+n+' pt</option>').join('')}</select></label>
 <label><span>Paste</span><select id="paste18" aria-label="Paste format"><option value="clean">Clean formatting</option><option value="join">Join wrapped lines</option><option value="plain">Plain text</option><option value="source">Keep formatting</option></select></label>
 <button id="clean18" type="button" title="Remove extra spaces and blank lines from selected text">Clean selection</button>
 <button id="find18" type="button">Find &amp; replace</button>
 <button id="insertTable18" type="button">${icon('table')} Table</button></div>
`
}
function paragraphs18(){
 restore();const r=getSelection().getRangeAt(0),ed=activeEditor;
 const selector='p,div,li,h1,h2,h3,h4,blockquote,pre,td,th';
 const blocks=[...ed.querySelectorAll(selector)].filter(el=>r.intersectsNode(el)&&!el.querySelector(selector));
 if(blocks.length)return blocks;
 const n=r.startContainer,el=(n.nodeType===1?n:n.parentElement).closest(selector);
 if(el&&el!==ed&&ed.contains(el))return [el];
 if(!ed.querySelector('table,p,div,li')){
  const block=document.createElement('p');block.append(...ed.childNodes);if(!block.childNodes.length)block.append(document.createElement('br'));ed.append(block);
  const nr=document.createRange();nr.selectNodeContents(block);nr.collapse(false);range=nr;restore();return [block]
 }
 document.execCommand('formatBlock',false,'p');remember();
 const focus=getSelection().anchorNode,parent=(focus?.nodeType===1?focus:focus?.parentElement)?.closest('p');
 return parent&&ed.contains(parent)?[parent]:[]
}
function paragraph18(prop,value){
 if(scope19(prop,value))return;
 const blocks=paragraphs18();
 for(const el of blocks)el.style[prop]=value;
 if(blocks.length){setDirty();schedulePages();remember()}
}

// Table controls live outside the editable document and never enter saved or printed HTML.
