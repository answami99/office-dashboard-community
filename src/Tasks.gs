const taskStates26_=['Pending','Work Started','Completed'];
function day26_(now=new Date()){
 const local=new Date(now.getTime()+19800000),day=local.getUTCDay();
 return {date:local.toISOString().slice(0,10),weekday:day>0&&day<6,minute:local.getUTCHours()*60+local.getUTCMinutes()}
}
function taskRead26_(book){
 const sheet=book.getSheetByName('Office tasks');
 if(!sheet)return [];
 const cells=sheet.getRange(1,1,sheet.getLastRow(),1).getValues();
 guard_(cells.shift()?.[0]==='Office tasks v1','Check the Office tasks sheet.');
 return cells.map(([v])=>atDecode_(v))
}
function taskWrite26_(book,i,t){
 const value=atEncode_(t);guard_(value.length<49000,'Shorten this card before saving.');
 let sheet=book.getSheetByName('Office tasks');
 if(!sheet){sheet=book.insertSheet('Office tasks');write_(sheet,1,1,[['Office tasks v1']])}
 write_(sheet,i+2,1,[[value]])
}
function currentTask26_(t,day){
 if(t.list==='Daily'&&!t.archived&&day.weekday&&t.day!==day.date)return {...t,day:day.date,status:'Pending',manual32:null,items:t.items.map(x=>({...x,done:false}))};
 return t
}
function tg26_(token,method,args){
 try{
  const r=JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot'+token+'/'+method,{method:'post',contentType:'application/json',payload:JSON.stringify(args),muteHttpExceptions:true,followRedirects:false}).getContentText());
  if(r.ok)return r.result
  const reason={400:'Check the private chat and restart the bot.',401:'Reconnect the bot token.',403:'Unblock the bot and press Start.',409:'Use a dedicated bot without another webhook.',429:'Telegram rate limit. Retry later.'};
  guard_(false,'Telegram '+r.error_code+'. '+(reason[r.error_code]||'Try again later.'))
 }catch(e){if(String(e.message).startsWith('Office: '))throw e}
 guard_(false,'Telegram could not complete the request. Check the bot token and chat connection.')
}
function links26_(p){return JSON.parse(p.getProperty('TG_LINKS26')||'[]')}
// Notification routing · Aditya Narayan Swami
// Telegram uses UTF-16 offsets. Keep office text literal, even when it contains markup.
function taskNotice32_(t,kind,who='',before=''){
 const heading={assigned:'📌 Task assigned',manual:'🔔 Task reminder',daily:'⏰ Daily reminder',change:'🔄 Status update'}[kind];
 const messages=[];
 const date=String(t.due||'').replace(/^(\d{4})-(\d\d)-(\d\d)$/,(_,y,m,d)=>Number(d)+' '+('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[Number(m)-1])+' '+y);
 let text='',entities=[];
 function add(value,type){
  if(type&&value)entities.push({offset:text.length,length:value.length,type});
  text+=value
 }
 function field(label,value){if(value){add('\n');add(label,'bold');add('  '+value)}}
 function flush(){messages.push({text,entities});text='';entities=[]}
 add(heading+'  ·  '+t.list,'italic');
 add('\n\n');add(t.title,'bold');add('\n');
 field('Status',before?before+' → '+t.status:t.status);
 field('Due',date);
 field(kind==='change'?'Updated by':kind==='manual'?'Reminder from':'Created by',who||t.by);
 let rest=String(t.description||'').replace(/\r\n?/g,'\n').trim();
 if(rest){
  add('\n\n');add('Description','bold');add('\n');
  while(rest){
   const room=4000-text.length;
   let n=Math.min(rest.length,room);
   if(n<rest.length){
    const split=Math.max(rest.lastIndexOf('\n',n-1),rest.lastIndexOf(' ',n-1));
    if(split>room*.7)n=split+1;
    if(/[\uD800-\uDBFF]/.test(rest[n-1]))n--
   }
   add(rest.slice(0,n));rest=rest.slice(n);
   if(rest){flush();add(t.title,'bold');add('\n');add('Description · continued','italic');add('\n')}
  }
 }
 flush();return messages
}
// Match only one active permanent employee. Never infer access privileges from names.
function taskEmployee_(staff,name){
 const n=normalized29_(name);
 const matches=n?staff.filter(e=>normalized29_(e.name)===n):[];
 return matches.length===1?matches[0]:null
}
function taskPeople_(p,staff,users){
 const people=staff.map(e=>({key:'staff-'+e.uid,label:e.name+' · '+e.post,aliases:['staff-'+e.uid]}));
 function attach(key,name,role){
  const employee=taskEmployee_(staff,name);
  if(employee)people.find(t=>t.key==='staff-'+employee.uid).aliases.push(key);
  else people.push({key,label:role+' · '+name,aliases:[key]})
 }
 for(const h of hosts18_(p))if(h.created)attach('host-'+h.id,h.name,'Host');
 for(const [key,name] of members22_(users))attach(key,name,'Access');
 return people
}
function taskLink_(links,aliases){
 const candidates=aliases.map(key=>links.find(l=>l.key===key)).filter(Boolean);
 return candidates.find(l=>l.chat)||candidates[0]
}
function send27_(p,key,messages,people=[]){
 const aliases=people.find(t=>t.aliases.includes(key))?.aliases||[key];
 const token=p.getProperty('TG_TOKEN26');
 if(!token)return 'Connect the Telegram bot in Host Controls.';
 let link=taskLink_(links26_(p),aliases);
 if(link?.pin&&!link.chat){
  try{tgAdmin26_('tgSync',{},p,[],[]);link=taskLink_(links26_(p),aliases)}catch(e){}
 }
 if(!link?.chat)return link?.pin?'Ask the recipient to open their private Telegram link and tap Start.':'No Telegram mapping. Ask the host to connect this account.';
 let sent=0;
 try{
  for(const part of messages){
   tg26_(token,'sendMessage',{chat_id:String(link.chat),...part,disable_web_page_preview:true});
   sent++
  }
  return ''
 }catch(e){return (sent?'Only part of the message was sent. ':'')+String(e.message).replace(/^Office: /,'')}
}
function assignment27_(p,t,people){
 return send27_(p,'staff-'+t.assignee,taskNotice32_(t,'assigned'),people)
}
function deliver27_(book,p,i,t,people){
 const error=assignment27_(p,t,people);
 t.delivery={at:new Date().toISOString(),error};
 taskWrite26_(book,i,t);SpreadsheetApp.flush();
 return error
}
function tgAdmin26_(op,a,p,staff,users){
 const targets=taskPeople_(p,staff,users);
 let token=p.getProperty('TG_TOKEN26'),links=links26_(p),bot=p.getProperty('TG_NAME26')||'';
 if(op==='tgConnect'){
  const next=clean_(a.token,150);guard_(/^\d+:[\w-]{25,120}$/.test(next),'Enter the bot token from BotFather.');
  const me=tg26_(next,'getMe',{});
  guard_(me.is_bot&&me.username,'Choose a Telegram bot.');
  if(bot!==me.username){links=[];p.deleteProperty('TG_OFFSET26');p.deleteProperty('TG_LINKS26')}
  bot=me.username;token=next;p.setProperty('TG_TOKEN26',token);p.setProperty('TG_NAME26',bot)
 }
 if(op==='tgLink'){
  guard_(token&&targets.some(x=>x.key===a.key),'Connect the bot and choose an employee or creator.');
  const name=clean_(a.name,40).replace(/^@/,'').toLowerCase();
  guard_(!name||/^[a-z0-9_]{4,32}$/.test(name),'Check the Telegram username.');
  const group=targets.find(t=>t.key===a.key).aliases;
  const same=links.find(x=>group.includes(x.key)&&x.name===name&&x.chat);
  links=links.filter(x=>!group.includes(x.key));
  if(name){
   const previous=same||links.find(x=>x.name===name&&x.chat);
   links.push({key:a.key,name,chat:previous?.chat||'',pin:Utilities.getUuid().replace(/-/g,'')})
  }
  guard_(JSON.stringify(links).length<8500,'Too many Telegram mappings for this register.');
  p.setProperty('TG_LINKS26',JSON.stringify(links))
 }
 if(op==='tgSync'){
  guard_(token,'Connect the bot first.');
  const updates=tg26_(token,'getUpdates',{offset:Number(p.getProperty('TG_OFFSET26')||0),limit:100,timeout:0,allowed_updates:['message']});
  for(const u of updates){
   const m=u.message,pin=m?.text?.match(/^\/start ([a-f0-9]{32})$/)?.[1];
   if(pin&&m.chat.type==='private'&&m.from?.username){
    const name=m.from.username.toLowerCase();
    if(links.some(l=>l.pin===pin&&l.name===name&&!l.chat))for(const l of links)if(l.name===name&&!l.chat){l.chat=String(m.chat.id);l.pin=''}
   }
  }
  p.setProperty('TG_LINKS26',JSON.stringify(links));
  if(updates.length)p.setProperty('TG_OFFSET26',String(updates.at(-1).update_id+1))
 }
 return {bot,targets:targets.map(t=>{const l=taskLink_(links,t.aliases);return {key:t.key,label:t.label,name:l?.name||'',connected:!!l?.chat,url:l&&!l.chat?'https://t.me/'+bot+'?start='+l.pin:''}})}
}
function board26_(op,a,book,p,user,users,creator){
 private_(book);
 const staff=atRead_(book).staff.filter(x=>!x.archived).map(({uid,name,post})=>({uid,name,post}));
 if(op.startsWith('tg')){guard_(user.head,'Host access required.');return tgAdmin26_(op,a,p,staff,users)}
 const day=day26_(),tasks=taskRead26_(book).map(t=>currentTask26_(t,day));
 const view=warning=>({tasks:tasks.map(t=>({...t,canDelete:!!creator.key&&creator.key===t.creator,canRetry:user.head||creator.key===t.creator})),staff,warning,day:day.date});
 if(op==='board'){
  if(a.home===true){
   const own=taskEmployee_(staff,user.name);
   return {staff:own?[own]:[],tasks:own?tasks.filter(t=>t.assignee===own.uid&&!t.archived&&t.status!=='Completed'):[]}
  }
  return view('')
 }
 const people=taskPeople_(p,staff,users);
 const i=tasks.findIndex(t=>t.id===a.id),old=tasks[i];
 guard_(!a.id||old&&old.rev===a.rev&&a.day===old.day,'This card changed. Refresh the board.');
 if(op==='taskDelete28'){
  guard_(old&&creator.key&&creator.key===old.creator,'Only the task creator can delete this task.');
  book.getSheetByName('Office tasks').deleteRow(i+2);
  tasks.splice(i,1);
  return view('')
 }
 if(op==='remind32'){
  guard_(old&&old.assignee&&!old.archived&&old.status!=='Completed'&&staff.some(x=>x.uid===old.assignee),'Choose a current employee on an open task.');
  guard_(creator.key===old.creator||user.head,'Only the task creator or a host can send reminders.');
  guard_(a.recipient===old.assignee,'The assignee changed. Refresh the board.');
  guard_(!old.manual32||Date.now()-Date.parse(old.manual32.at)>=30000,'A reminder was just sent. Wait 30 seconds.');
  const error=send27_(p,'staff-'+old.assignee,taskNotice32_(old,'manual',creator.label),people);
  if(!error){
   old.manual32={at:new Date().toISOString(),by:creator.label};
   taskWrite26_(book,i,old);SpreadsheetApp.flush()
  }
  return view(error)
 }
 if(op==='retryTask27'){
  guard_(old&&old.assignee&&!old.archived&&staff.some(x=>x.uid===old.assignee)&&(creator.key===old.creator||user.head),'Only the creator or host can resend an active assignment.');
  guard_(!old.delivery||Date.now()-Date.parse(old.delivery.at)>30000,'Wait 30 seconds before retrying.');
  old.rev++;
  return view(deliver27_(book,p,i,old,people))
 }
 const title=clean_(a.title,180),description=clean_(a.description,6000),due=clean_(a.due,10),label=clean_(a.label,45),url=clean_(a.url,1200);
 guard_(title&&['Regular','Daily'].includes(a.list)&&taskStates26_.includes(a.status)&&(!due||/^\d{4}-\d{2}-\d{2}$/.test(due))&&(!url||/^https:\/\/[^\s]+$/i.test(url)),'Check title, date, status and HTTPS attachment link.');
 guard_(!a.assignee||staff.some(x=>x.uid===a.assignee)||old&&a.assignee===old.assignee,'Choose an active permanent employee.');
 guard_(Array.isArray(a.items)&&a.items.length<=80,'Use up to 80 checklist items.');
 const items=a.items.map(x=>({text:clean_(x.text,300),done:x.done===true})).filter(x=>x.text);
 const now=new Date().toISOString(),who=user.head?creator.label:user.name;
 const t={reminded:old?.reminded||'',id:old?.id||Utilities.getUuid(),rev:(old?.rev||0)+1,creator:old?.creator||creator.key,by:old?.by||who,created:old?.created||now,updated:now,day:day.date,title,description,due,label,url,items,assignee:a.assignee||'',status:a.status,list:a.list,archived:a.archived===true,log:old?.log||[]};
 const changed=old&&old.status!==t.status,assigned=t.assignee&&(!old||old.assignee!==t.assignee||old.list!==t.list||old.archived&&!t.archived);
 if(!assigned&&t.assignee===old?.assignee&&old?.manual32&&old.day===t.day)t.manual32=old.manual32;
 if(!assigned&&t.assignee===old?.assignee&&old?.delivery)t.delivery=old.delivery;
 if(old?.reminded&&!assigned)t.reminded=old.reminded;
 const comment=clean_(a.comment||'',1800);
 const events=[!old?'Created':changed?old.status+' → '+t.status:old.archived!==t.archived?t.archived?'Archived':'Restored':'Edited'];
 if(assigned)events.push('Assigned to '+staff.find(x=>x.uid===t.assignee)?.name);
 t.log=[{who,now,event:events.join(' · '),comment},...t.log].slice(0,120);
 taskWrite26_(book,old?i:tasks.length,t);SpreadsheetApp.flush();
 if(old)tasks[i]=t;else tasks.push(t);
 const warnings=[];
 if(assigned&&!t.archived)warnings.push(deliver27_(book,p,old?i:tasks.length-1,t,people));
 if(changed){
  const err=send27_(p,t.creator,taskNotice32_(t,'change',who,old.status),people);
  if(err)warnings.push('Creator alert · '+err)
 }
 return view([...new Set(warnings.filter(Boolean))].join(' '))
}
// Owner-installed minute trigger. The early exit does not read office data.
function dailyOfficeTasks_(){
 const d=day26_();if(!d.weekday||d.minute<690||d.minute>=750)return;
 const p=PropertiesService.getScriptProperties();if(!p.getProperty('TG_TOKEN26')||p.getProperty('TG_DONE26')===d.date)return;
 const lock=LockService.getScriptLock();if(!lock.tryLock(3000))return;
 try{
  const control=SpreadsheetApp.openById(JSON.parse(p.getProperty('MAPPING')).id);private_(control);const b=recordsBook_(control,p);
  const staff=atRead_(b).staff.filter(x=>!x.archived),active=new Set(staff.map(x=>x.uid));
  const people=taskPeople_(p,staff,rows_(control.getSheetByName('Access'),6));
  let retry=false;
  for(const [i,raw] of taskRead26_(b).entries()){
   const t=currentTask26_(raw,d);
   if(t.archived||t.list!=='Daily'||t.reminded===d.date||!active.has(t.assignee)||t.status==='Completed')continue;
   if(send27_(p,'staff-'+t.assignee,taskNotice32_(t,'daily'),people)){retry=true;continue}
   t.reminded=d.date;taskWrite26_(b,i,t);SpreadsheetApp.flush()
  }
  if(!retry)p.setProperty('TG_DONE26',d.date)
 }finally{lock.releaseLock()}
}

// Installed by the workbook owner. The trailing underscore keeps the trigger private.
function configureReminders_(){
 const ui=SpreadsheetApp.getUi(),book=SpreadsheetApp.getActiveSpreadsheet();
 private_(book);
 guard_(JSON.parse(PropertiesService.getScriptProperties().getProperty('MAPPING')||'{}').id===book.getId(),'Set up this office first.');
 const answer=ui.alert('Weekday reminders','Enable Telegram reminders at or shortly after 11:30 AM IST? Choose No to disable.',ui.ButtonSet.YES_NO_CANCEL);
 if(answer!==ui.Button.YES&&answer!==ui.Button.NO)return;
 const triggers=ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='dailyOfficeTasks_');
 if(answer===ui.Button.YES&&!triggers.length)ScriptApp.newTrigger('dailyOfficeTasks_').timeBased().everyMinutes(5).create();
 if(answer===ui.Button.NO)for(const t of triggers)ScriptApp.deleteTrigger(t);
 ui.alert(answer===ui.Button.YES?'Reminders enabled.':'Reminders disabled.')
}
