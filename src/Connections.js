// The server returns integration status, never an existing provider credential.
async function connectionsPanel(){
 const config=await api('connections');
 if(!$('openConnections'))return;
 const {settings,records,control,gemini,bot}=config;
 const groups=[
  ['Google Sheets', {VC_SHEET:'VC spreadsheet URL or ID',VC_LOCATION:'Room or block filter (blank includes all)'}],
  ['Drive folders',{DISPATCH_ROOT:'Dispatch folder URL or ID',FIRST_YEAR:'First dispatch year',OFFICE_ROOT:'Approved Gemini documents only',FONT_ROOT:'Licensed fonts',CALENDAR_ROOT:'Calendar scans (optional)'}],
  ['Office defaults',{BLOCK:'Block',DISTRICT:'District',ATTENDANCE_TO:'Attendance addressee'}],
  ['OfficeGPT',{OFFICE_MODEL:'Gemini model ID'}],
  ['Publishing',{ATLAS_URL:'Embeddable atlas URL',SITE_ORIGIN:'GitHub Pages origin (optional)'}]
 ];
 modal('Connections',`<p>Each change applies to this office. Keep the control sheet private.</p>
 <form id="connectionsForm" autocomplete="off">
 ${groups.map(([title,fields],i)=>`<details ${i===0?'open':''}><summary>${title}</summary>
 ${i===0?`<p><a target="_blank" rel="noopener noreferrer" href="https://docs.google.com/spreadsheets/d/${esc(control)}">Access workbook ↗</a> · <a target="_blank" rel="noopener noreferrer" href="https://docs.google.com/spreadsheets/d/${esc(records)}">Records ↗</a></p>
 ${control===records?field('cfg-records','Optional separate records spreadsheet','', 'Blank, private and owned by you')+'<p>Leave empty to use the access workbook. Connect once before adding people or records. The new file will be initialized.</p>':'<p>Separate records workbook connected.</p>'}`:''}
 ${i===1?'<p>Use separate folders. Everyone with dashboard access can query approved documents. Gemini can receive their contents.</p>':''}
 ${Object.keys(fields).map(k=>k==='ATTENDANCE_TO'?'<label class="label" for="cfg-ATTENDANCE_TO">Attendance addressee</label><textarea id="cfg-ATTENDANCE_TO">'+esc(settings[k])+'</textarea>':field('cfg-'+k,fields[k],settings[k],k==='SITE_ORIGIN'?'https://your-account.github.io':k==='OFFICE_MODEL'?'gemini-3.5-flash-lite':'')).join('')}
 ${i===3?`<label class="label" for="cfgSecret">Gemini key · ${gemini?'saved, leave blank to keep':'not connected'}</label>
 <input id="cfgSecret" type="password" autocomplete="new-password">
 ${gemini?'<label><input type="checkbox" id="clearKey"> Remove Gemini key</label>':''}`:''}
 </details>`).join('')}
 <details><summary>Telegram</summary><p>Connect a bot and link people in Host Controls → Telegram.</p>
 ${bot?'<label><input type="checkbox" id="disconnectBot"> Disconnect @'+esc(bot)+' and clear mappings</label>':''}</details>
 ${btn('saveConnections','Save connections','save','primary spaced')}</form>`);
 const form=$('connectionsForm');
 form.onsubmit=e=>e.preventDefault();
 on('saveConnections',async()=>{
  const payload={};
  for(const [key,old] of Object.entries(settings)){
   const v=$('cfg-'+key).value.trim();if(v!==old)payload[key]=v
  }
  payload.records=$('cfg-records')?.value.trim()||'';
  payload.secret=$('cfgSecret').value.trim();
  payload.clearKey=!!$('clearKey')?.checked;payload.disconnectBot=!!$('disconnectBot')?.checked;
  if(payload.records&&!confirm('Initialize this empty workbook and switch all office records to it? This is a one-time choice.'))return;
  if((payload.clearKey||payload.disconnectBot)&&!confirm('Remove selected credentials and associated connections?'))return;
  await api('saveConnections',payload);
  $('dialog').close();form.reset();
  state=await api('load');await hostControls25();toast('Connections saved')
 })
}
