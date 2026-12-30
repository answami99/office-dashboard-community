function vcClock47(ms=Date.now()){
 const local=ms+19800000,time=local%86400000,cut=63000000;
 const date=t=>new Date(t).toISOString().slice(0,10);
 return {today:date(local),day:date(local+(time>=cut?86400000:0)),delay:(time<cut?cut:86400000)-time}
}
async function vc46(){
 dirty=false;nav(13);enable13();
 $('main').innerHTML='<section id="vcDesk46" class="tool46"><header><h1>VC</h1><button id="refresh46">Refresh</button></header><div id="vcBody46" aria-live="polite">Loading the schedule…</div></section>';
 const host=$('vcBody46');if(!state.vcReady){host.textContent='A host can connect a VC spreadsheet in Host Controls → Connections.';$('refresh46').hidden=true;return}let rows=[],clock=vcClock47(),day=clock.day;
 function draw(){
  const today=ist46(),tomorrow=new Date(Date.parse(today)+86400000).toISOString().slice(0,10);
  const entries=rows.filter(r=>r.date===day);
  const next=rows.find(r=>r.date>day&&!r.cancel);
  host.innerHTML='<div class="datestrip46"><button data-date="'+today+'">Today</button><button data-date="'+tomorrow+'">Tomorrow</button><input aria-label="VC date" type="date" value="'+day+'">'+(next?'<button data-date="'+next.date+'">Next VC · '+dateLabel46(next.date)+' ↗</button>':'')+'</div><h2>'+dateLabel46(day)+' · IST</h2>'+
   (entries.length?entries.map((r,i)=>'<button class="meet46" data-go="'+i+'"><strong>'+esc(r.start+' – '+r.end)+'</strong><span>'+esc(r.title)+'<small>'+esc([r.department,r.locations].filter(Boolean).join(' · '))+'</small></span><b>'+(r.cancel?'Cancelled':'Message ↓')+'</b></button>').join('')+
   '<h2>Ready to share</h2><div class="notices46">'+entries.map((r,i)=>'<button class="notice46" data-msg="'+i+'"><span>'+esc(r.message)+'</span><footer><small>'+(r.exact?'Telegram':'Schedule preview')+'</small><b>Copy message</b></footer></button>').join('')+'</div>':'<p class="empty46">No VC scheduled for this date.</p>');
  host.querySelectorAll('[data-date]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.date===day);b.onclick=()=>{day=b.dataset.date;draw()}});
  host.querySelector('input').onchange=e=>{if(e.target.value){day=e.target.value;draw()}};
  host.querySelectorAll('[data-msg]').forEach(b=>b.onclick=()=>copyVC46(entries[+b.dataset.msg].message,b));
  host.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const dest=host.querySelector('[data-msg="'+b.dataset.go+'"]');dest.scrollIntoView({block:'center'});dest.focus({preventScroll:true})})
 }
 async function refresh(){
  const btn=$('refresh46');if(!btn||btn.disabled)return;btn.disabled=true;btn.textContent='Refreshing…';
  try{rows=await api('vc46');if(host.isConnected)draw()}catch(e){if(host.isConnected)host.textContent='Schedule unavailable. Please refresh.';report(e)}finally{btn.disabled=false;btn.textContent='Refresh'}
 }
 function syncDay(){
  if(!host.isConnected)return;
  const next=vcClock47();
  clearTimeout(tick46);tick46=setTimeout(syncDay,next.delay);
  if(next.today!==clock.today||next.day!==clock.day){
   clock=next;day=next.day;draw();refresh()
  }
 }
 life46=syncDay;document.addEventListener('visibilitychange',syncDay);
 $('refresh46').onclick=refresh;syncDay();await refresh()
}
