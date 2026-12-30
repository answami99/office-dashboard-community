function pdfBlob17(pages,w,h){
 const pt=mm=>(mm*72/25.4).toFixed(3),W=pt(w),H=pt(h);
 const chunks=[],offsets=[0];
 let length=0;
 function add(part){chunks.push(part);length+=typeof part==='string'?part.length:part.size}
 function obj(id){offsets[id]=length;add(id+' 0 obj\n')}
 add('%PDF-1.4\n');obj(1);add('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
 obj(2);add('<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>\nendobj\n');
 pages.forEach(({image,width,height},i)=>{
  const id=3+i*3,draw='q '+W+' 0 0 '+H+' 0 0 cm /Sheet Do Q\n';
  obj(id);add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Sheet ${id+2} 0 R >> >> /Contents ${id+1} 0 R >>\nendobj\n`);
  obj(id+1);add('<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream\nendobj\n');
  obj(id+2);add(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.size} >>\nstream\n`);
  add(image);add('\nendstream\nendobj\n')
 });
 const position=length;
 add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 offsets.slice(1).forEach(n=>add(String(n).padStart(10,'0')+' 00000 n \n'));
 add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+position+'\n%%EOF\n');
 return new Blob(chunks,{type:'application/pdf'})
}
function pageCuts17(height,room,avoid,breaks){
 const cuts=[0];
 while(cuts.at(-1)<height-.01){
  const top=cuts.at(-1),limit=Math.min(top+room,height);
  let end=breaks.find(y=>y>top+1&&y<limit)??limit;
  if(end<height){
   for(let pass=0;pass<12;pass++){
    const prev=end;
    for(const [a,b] of avoid)if(a>top+1&&a<end-.05&&b>end+.05&&b-a<room)end=a;
    if(end===prev)break
   }
  }
  cuts.push(end)
 }
 return cuts
}
function pdfLayout17(root){
 const origin=root.getBoundingClientRect(),bg=[],ink=[],avoid=[],breaks=[],range=document.createRange();
 let bottom=0,right=origin.width,left=0,top=0;
 function rect(b){
  const x=b.left-origin.left,y=b.top-origin.top,w=b.width,h=b.height;
  left=Math.min(left,x);top=Math.min(top,y);bottom=Math.max(bottom,y+h);right=Math.max(right,x+w);
  return {x,y,w,h}
 }
 function stroke(x,y,X,Y,size,color){
  ink.push(c=>{c.beginPath();c.lineWidth=size;c.strokeStyle=color;c.moveTo(x,y);c.lineTo(X,Y);c.stroke()})
 }
 function run(text,box,s,el){
  const {x,y,w,h}=box;
  if(!w||!h)return;
  const vertical=s.writingMode.startsWith('vertical'),length=vertical?h:w,depth=vertical?w:h;
  const font=s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily,color=s.color,under=s.textDecorationLine.includes('underline')||el.closest('u,.state,.ctTitle'),strike=s.textDecorationLine.includes('line-through')||el.closest('s,strike');
  const txt=s.textTransform==='uppercase'?text.toUpperCase():text;
  avoid.push([y,y+h]);
  ink.push(c=>{
   c.save();c.translate(x,vertical?y+h:y);if(vertical)c.rotate(-Math.PI/2);
   c.font=font;c.fillStyle=color;c.textBaseline='alphabetic';
   const metrics=c.measureText(txt);
   const baseline=metrics.fontBoundingBoxAscent?(depth+metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2:depth*.8;
   c.scale(length/Math.max(.1,metrics.width),1);c.fillText(txt,0,baseline);
   if(under)c.fillRect(0,baseline+1.5,metrics.width,.85);
   if(strike)c.fillRect(0,depth*.52,metrics.width,.85);
   c.restore()
  })
 }
 function visit(el){
  if(el.nodeType!==1||el.matches('select,button,script,style,[hidden],.noprint'))return;
  const s=getComputedStyle(el);
  if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0')return;
  const {x,y,w,h}=rect(el.getBoundingClientRect());
  if(el.matches('hr')){breaks.push(y);return}
  if(el.matches('tr,.sig,.sign13,.verify15,.dispatch,.letterhead,.total15,li,img,.sweepInfo17'))avoid.push([y,y+h]);
  if(s.backgroundColor!=='rgba(0, 0, 0, 0)')bg.push(c=>{c.fillStyle=s.backgroundColor;c.fillRect(x,y,w,h)});
  if(el.matches('td,th,table,.letterhead,.sweepInfo17,.sweepInfo17>div')){
   for(const [side,args] of Object.entries({Top:[x,y,x+w,y],Bottom:[x,y+h,x+w,y+h],Left:[x,y,x,y+h],Right:[x+w,y,x+w,y+h]})){
    const size=parseFloat(s['border'+side+'Width']);
    if(size)stroke(...args,size,s['border'+side+'Color'])
   }
  }
  if(el.tagName==='IMG'){ink.push(c=>c.drawImage(el,x,y,w,h));return}
  if(el.tagName==='LI'&&s.listStyleType!=='none'){
   const n=Array.from(el.parentElement.children).indexOf(el)+(el.parentElement.start||1);
   run(el.parentElement.tagName==='OL'?n+'.':'•',{x:x-22,y,w:n>=10?18:12,h:parseFloat(s.fontSize)*1.15},s,el)
  }
  for(const node of el.childNodes){
   if(node.nodeType===1){visit(node);continue}
   if(node.nodeType!==3)continue;
   for(const token of node.data.matchAll(/[^\s\u200b]+/gu)){
    const start=token.index,end=start+token[0].length;
    range.setStart(node,start);range.setEnd(node,end);
    const boxes=range.getClientRects();
    if(boxes.length===1)run(token[0],rect(boxes[0]),s,el);
    else if(boxes.length){
     let a=start,prev=null;
     for(let i=start;i<end;){
      const step=node.data.codePointAt(i)>65535?2:1;
      range.setStart(node,i);range.setEnd(node,i+step);
      const b=range.getBoundingClientRect();
      if(prev&&Math.abs(prev.top-b.top)>2){range.setStart(node,a);range.setEnd(node,i);run(node.data.slice(a,i),rect(range.getBoundingClientRect()),s,el);a=i}
      prev=b;i+=step
     }
     range.setStart(node,a);range.setEnd(node,end);run(node.data.slice(a,end),rect(range.getBoundingClientRect()),s,el)
    }
   }
  }
 }
 visit(root);
 return {left,top,right,bottom,avoid,breaks,draw(c){for(const op of bg)op(c);for(const op of ink)op(c)}}
}
async function makePdf17(){
 const letter=$('letter13'),portrait=letter?.classList.contains('portrait15');
 const {w,h}=letter?(portrait?{w:210,h:297}:{w:297,h:210}):pageSpec(order);
 const mm=96/25.4,wide=(w-(letter?24:34))*mm,room=(h-(letter?28:42))*mm;
 const pages=[],sources=letter?[letter]:[...document.querySelectorAll('#canvas .paper:not([hidden])')];
 const mount=document.createElement('div');
 mount.className='render17';mount.setAttribute('aria-hidden','true');mount.inert=true;
 document.body.append(mount);
 try{
  for(const source of sources){
   const copy=source.cloneNode(true);
   copy.classList.remove('touch13');
   if(letter)copy.classList.add('measure16');
   copy.style.setProperty('--measure16',wide+'px');
   copy.querySelectorAll('select,button,.noprint').forEach(el=>el.remove());
   mount.replaceChildren(copy);
   await Promise.all([...copy.querySelectorAll('img')].map(im=>im.decode()));
   copy.getBoundingClientRect();await document.fonts.ready;
   const layout=pdfLayout17(copy),{top,left,right,bottom,breaks,avoid}=layout;
   const scale=Math.min(1,(wide-4)/(right-left),letter?Math.max(.76,(room-4)/(bottom-top)):1);
   const cuts=pageCuts17(bottom-top,(room-4)/scale,avoid.map(([a,b])=>[a-top,b-top]),breaks.map(y=>y-top));
   for(let i=1;i<cuts.length;i++){
    const canvas=document.createElement('canvas'),res=Math.min(2.5,3500/(mm*Math.max(w,h)));
    canvas.width=Math.round(w*mm*res);canvas.height=Math.round(h*mm*res);
    try{
     const c=canvas.getContext('2d',{alpha:false});
     if(!c)throw Error('Cannot allocate a PDF page. Close unused tabs and retry.');
     c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);
     c.scale(res,res);c.translate((w*mm-(right-left)*scale)/2,(letter?12:13)*mm);
     c.scale(scale,scale);c.translate(-left,-top-cuts[i-1]);
     c.beginPath();c.rect(left-1,top+cuts[i-1]-1,right-left+2,cuts[i]-cuts[i-1]+2);c.clip();
     layout.draw(c);
     const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.965));
     if(image?.type!=='image/jpeg')throw Error('Could not render this PDF. Use browser print.');
     pages.push({image,width:canvas.width,height:canvas.height})
    }finally{canvas.width=canvas.height=1}
   }
  }
 }finally{mount.remove()}
 if(!pages.length)throw Error('No printable content.');
 return {blob:pdfBlob17(pages,w,h),count:pages.length}
}
async function export17(direct=false){
 const ios=/iP(hone|ad|od)/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
 if(!ios&&!direct){window.print();return}
 const name=(document.title||'Office').replace(/[\\/:*?"<>|]/g,'-').slice(0,120)+'.pdf';
 const {blob,count}=await makePdf17();
 const url=URL.createObjectURL(blob),file=new File([blob],name,{type:'application/pdf'});
 let share=false;
 try{share=!!(navigator.share&&navigator.canShare?.({files:[file]}))}catch{}
 modal('PDF ready',`<p>${esc(name)} · ${count} page${count===1?'':'s'}</p>
 <div class="row savePdf17">${share?btn('share17','Share PDF','download','primary'):''}
 <a href="${url}" download="${esc(name)}" target="_blank" rel="noopener">Save PDF</a>
 <a href="${url}" target="_blank" rel="noopener">Open PDF</a></div>
 <p>On iPhone, open the PDF and choose Share → Save to Files or Print.</p>${btn('native17','Browser print','print')}`);
 $('dialog').addEventListener('close',()=>setTimeout(()=>URL.revokeObjectURL(url),60000),{once:true});
 on('native17',()=>{$('dialog').close();window.print()});
 on('share17',async()=>{try{await navigator.share({files:[file],title:name})}catch(e){if(e.name!=='AbortError')report(Error('Use Open PDF, then Share.'))}})
}

// Imported documents use Squire's HTML normalizer and DOMPurify before
// passing through the same restricted document schema as saved drafts.
