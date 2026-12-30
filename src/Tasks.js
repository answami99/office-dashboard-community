const states26=['Pending','Work Started','Completed'];
let boardData26,archive26=false,filter26='',query26='';
async function boardHome26(){
 dirty=false;nav(9);enable13();
 $('main').innerHTML='<section class="hostWrap25"><h1>To-Do</h1><p>Loading tasks…</p></section>';
 const data=await api('board');if(currentView!==9)return;
 boardData26=data;
 $('main').innerHTML=`<section class="board26"><header><h1>To-Do</h1><input type="search" id="search26" aria-label="Search tasks" placeholder="Search tasks" value="${esc(query26)}"><select id="filter26" aria-label="Filter status"><option value="">All statuses</option>${states26.map(s=>'<option>'+s+'</option>').join('')}</select>${btn('archive26',archive26?'Active tasks':'Archive')}${btn('refresh26','Refresh')}</header><div class="lanes26" id="lanes26"></div></section>`;
 $('filter26').value=filter26;
 on('filter26',e=>{filter26=e.target.value;draw26()},'change');
 on('search26',e=>{query26=e.target.value;draw26()},'input');
 on('archive26',()=>{archive26=!archive26;$('archive26').textContent=archive26?'Active tasks':'Archive';draw26()});
 on('refresh26',boardHome26);draw26()
}
function delivery27(t){
 if(!t.assignee||t.archived)return '';
 const error=t.delivery?.error;
 return '<span class="delivery27 '+(error?'failed':'')+'">'+esc(error?'Telegram · '+error:t.delivery?'Assignment sent to Telegram':'Telegram delivery unconfirmed')+'</span>'
}
function draw26(){
 const {tasks,staff}=boardData26,person=t=>staff.find(e=>e.uid===t.assignee)?.name||(t.assignee?'Former employee':'Unassigned');
 const shown=tasks.filter(t=>t.archived===archive26&&(!filter26||t.status===filter26)&&[t.title,t.description,t.label,t.by,person(t),...t.items.map(x=>x.text)].join(' ').toLowerCase().includes(query26.trim().toLowerCase())).sort((a,b)=>b.updated.localeCompare(a.updated));
 $('lanes26').innerHTML=['Daily','Regular'].map(list=>{
  const group=shown.filter(t=>t.list===list);
  return `<section class="lane26" data-list="${list}"><header><h2>${list} Tasks</h2><small>${group.length}</small>${archive26?'':btn('new'+list,'Add task','plus')}</header>
  ${group.map(t=>`<article draggable="${!archive26}" data-card="${esc(t.id)}"><button class="open26" id="card${t.id}">${t.label?'<small>'+esc(t.label)+'</small>':''}<strong>${esc(t.title)}</strong>${t.description?'<span class="summary27">'+esc(t.description)+'</span>':''}<span>${esc(person(t))} · Created by ${esc(t.by)}</span></button><footer><select aria-label="Status of ${esc(t.title)}" class="status26 s${states26.indexOf(t.status)}" id="state${t.id}" ${archive26?'disabled':''}>${states26.map(s=>'<option '+(s===t.status?'selected':'')+'>'+s+'</option>').join('')}</select><small>${t.items.length?'✓ '+t.items.filter(x=>x.done).length+'/'+t.items.length:''} ${t.due?' · '+esc(t.due):''}</small></footer>${delivery27(t)}</article>`).join('')||'<p>No matching tasks</p>'}</section>`
 }).join('');
 for(const lane of $('lanes26').children){
  const list=lane.dataset.list;
  on('new'+list,()=>edit26({list,status:'Pending',items:[],log:[]}));
  lane.ondragover=e=>{if(!archive26){e.preventDefault();lane.classList.add('over26')}};
  lane.ondragleave=()=>lane.classList.remove('over26');
  lane.ondrop=e=>{e.preventDefault();lane.classList.remove('over26');const t=shown.find(t=>t.id===e.dataTransfer.getData('application/x-office-task'));if(t&&t.list!==list&&!archive26)save26({...t,list}).catch(report)}
 }
 for(const t of shown){
  const open=$('card'+t.id);open.parentElement.ondragstart=e=>e.dataTransfer.setData('application/x-office-task',t.id);
  on(open.id,()=>edit26(t));on('state'+t.id,async e=>{try{await save26({...t,status:e.target.value})}catch(err){draw26();throw err}},'change')
 }
}
async function save26(t){
 if(saving)throw Error('Another save is in progress.');
 saving=true;
 try{
  const {log,...payload}=t;
  const result=await api('taskSave',payload);
  if(currentView!==9)return;
  boardData26=result;if($('dialog').open)$('dialog').close();draw26();toast(result.warning?'Saved. '+result.warning:'Task saved')
 }finally{saving=false}
}
function edit26(t){
 const select=(id,title,values,v)=>`<label>${title}<select id="${id}">${values.map(([key,name])=>`<option value="${esc(key)}" ${v===key?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`;
 const people=[['','Unassigned'],...boardData26.staff.map(e=>[e.uid,e.name+' · '+e.post])];
 if(t.assignee&&!people.some(([key])=>key===t.assignee))people.push([t.assignee,'Former employee']);
 modal(t.id?'Task details':'New task',`<div class="edit26">${field('title26','Task title',t.title||'')}<label>Description<textarea rows="3" id="desc26" maxlength="6000">${esc(t.description||'')}</textarea></label>
 <div class="pair26">${select('list26','List',[['Daily','Daily Tasks'],['Regular','Regular Tasks']],t.list)}${select('status26','Status',states26.map(s=>[s,s]),t.status)}</div>
 ${select('person26','Assign',people,t.assignee||'')}
 ${t.id&&t.canRetry&&t.assignee&&people.some(([key])=>key===t.assignee)&&!t.archived&&t.status!=='Completed'?`<section id="notify32"><div class="assignment32">${delivery27(t)}</div><div class="notifyButtons32"></div><small role="status"></small></section>`:delivery27(t)}
 <div class="pair26"><label>Due date<input type="date" id="due26" value="${esc(t.due||'')}"></label><label>Label<input id="label26" maxlength="45" value="${esc(t.label||'')}"></label></div>
 ${field('url26','Attachment link',t.url||'','https://…')}${t.url?`<a href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">Open attachment ↗</a>`:''}
 <div class="row between spaced"><b>Checklist</b>${btn('addItem26','Add item','plus')}</div><div id="items26"></div>
 <label>Comment<textarea id="comment26" rows="2" maxlength="1800"></textarea></label>
 <div class="row spaced">${btn('saveTask26',t.id?'Save changes':'Create task','save','primary')}${t.id?btn('move26',t.archived?'Restore':'Archive')+btn('copy26','Duplicate'):''}${t.id&&t.canDelete?btn('deleteTask28','Delete task','trash'):''}</div>
 ${t.log.length?'<h3>Activity</h3>'+t.log.map(l=>`<p><b>${esc(l.who)}</b> · ${esc(l.event)}<br><small>${esc(emDate25(l.now))}</small>${l.comment?'<br>'+esc(l.comment):''}</p>`).join(''):''}</div>`);
 const add=(x={})=>{const row=document.createElement('div');row.className='row';row.innerHTML=`<input type="checkbox" aria-label="Done" ${x.done?'checked':''}><input aria-label="Checklist item" maxlength="300" value="${esc(x.text||'')}"><button aria-label="Remove item">×</button>`;row.lastChild.onclick=()=>row.remove();$('items26').append(row);return row.children[1]};
 t.items.forEach(add);on('addItem26',()=>add().focus());
 const read=()=>({...t,title:$('title26').value,description:$('desc26').value,list:$('list26').value,status:$('status26').value,assignee:$('person26').value,due:$('due26').value,label:$('label26').value,url:$('url26').value,comment:$('comment26').value,items:[...$('items26').children].map(r=>({done:r.children[0].checked,text:r.children[1].value}))});
 const snapshot32=()=>{const {title,description,list,status,assignee,due,label,url,comment,items}=read();return JSON.stringify([title,description,list,status,assignee,due,label,url,comment,items])};
 const original32=snapshot32(),target32=$('notify32');
 const status32=()=>t.manual32?'Last reminder · '+emDate25(t.manual32.at)+' · '+t.manual32.by:'';
 function wire32(){
  if(!target32)return;
  const recipient=people.find(([key])=>key===t.assignee)?.[1];
  if(!recipient)return;
  const buttons=target32.querySelector('.notifyButtons32'),info=target32.querySelector('small');
  let busy=false;
  function reset(){
   buttons.innerHTML=btn('remind32','Send Reminder','bell32')+(t.delivery?.error?btn('resend27','Retry assignment'):'');
   on('remind32',()=>ask(true));on('resend27',()=>ask(false))
  }
  function ask(manual){
   if(saving||busy)return;
   if(snapshot32()!==original32){info.textContent='Save changes before sending.';return}
   info.textContent='Send this '+(manual?'reminder':'assignment')+' to '+recipient+' on Telegram?';
   buttons.innerHTML=btn('confirm32','Send now','mail','primary')+btn('cancel32','Cancel');
   on('cancel32',()=>{info.textContent=status32();reset()});
   on('confirm32',async()=>{
    if(saving||busy)return;
    if(snapshot32()!==original32){info.textContent='Save changes before sending.';reset();return}
    busy=true;saving=true;
    const controls=[...$('dialog').querySelectorAll('button,input,textarea,select')].filter(el=>!el.disabled);
    controls.forEach(el=>el.disabled=true);
    try{
     const r=await api(manual?'remind32':'retryTask27',{id:t.id,day:t.day,rev:t.rev,recipient:t.assignee});
     if(currentView!==9||target32!==$('notify32'))return;
     boardData26=r;draw26();
     const updated=r.tasks.find(x=>x.id===t.id);
     t.rev=updated.rev;t.delivery=updated.delivery;t.manual32=updated.manual32;
     target32.querySelector('.assignment32').innerHTML=delivery27(t);
     info.textContent=r.warning||((manual?'Reminder':'Assignment')+' sent to '+recipient+' · '+emDate25(manual?t.manual32.at:t.delivery.at))
    }catch(e){info.textContent=e.message}
    finally{controls.forEach(el=>el.disabled=false);busy=false;saving=false;reset()}
   })
  }
  info.textContent=status32();reset()
 }
 wire32();
 on('deleteTask28',async()=>{
  if(saving||!confirm('Permanently delete “'+t.title+'” for everyone? This will also remove its comments and reminders.'))return;
  saving=true;
  try{
   const next=await api('taskDelete28',{id:t.id,rev:t.rev,day:t.day});
   if(currentView!==9)return;
   boardData26=next;$('dialog').close();draw26();toast('Task deleted')
  }finally{saving=false}
 });
 on('saveTask26',()=>save26(read()));on('move26',()=>save26({...read(),archived:!t.archived}));
 on('copy26',()=>{const draft=read();$('dialog').close();edit26({...draft,id:'',status:'Pending',archived:false,log:[],title:draft.title+' (copy)'})});
 $('title26').focus()
}
async function telegram26(){
 let data=await api('tgView');if(currentView!==8)return;
 modal('Telegram notifications','<div id="tg26"></div>');
 function draw(){
  $('tg26').innerHTML=`<p>${data.bot?'Connected to @'+esc(data.bot):'Create Office-Dashboard with @BotFather and paste its token here.'}</p><div class="row"><input type="password" autocomplete="off" id="botToken26" placeholder="Bot token" aria-label="Bot token">${btn('connect26',data.bot?'Replace bot':'Connect bot')}</div>
  ${data.bot?`<p>Map the permanent employee for assignments. For status alerts, also save the same username against their host or access account. Send each person their private Start link, then check connections.</p>${btn('sync26','Check connections')}<div>${data.targets.map((t,i)=>`<section class="spaced"><b>${esc(t.label)}</b><div class="row"><input id="tgname${i}" aria-label="Telegram username" placeholder="@username" value="${esc(t.name)}">${btn('link'+i,'Save')}</div>${t.connected?'<small>Connected</small>':t.url?`<small>Awaiting Start · private link</small><a target="_blank" rel="noopener" href="${esc(t.url)}">Open Telegram ↗</a><input readonly value="${esc(t.url)}" onclick="this.select()">`:''}</section>`).join('')}</div>`:''}`;
  const change=async(op,a)=>{data=await api(op,a);if($('tg26'))draw()};
  on('connect26',()=>change('tgConnect',{token:$('botToken26').value}));on('sync26',()=>change('tgSync',{}));
  data.targets.forEach((t,i)=>on('link'+i,()=>change('tgLink',{key:t.key,name:$('tgname'+i).value})))
 }
 draw()
}

