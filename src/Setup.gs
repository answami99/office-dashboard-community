// Office Dashboard • independent office installer • Aditya Narayan Swami
// Run from the bound spreadsheet menu. Never invoke setup from the web app.
function initializeOffice_(){
 const b=SpreadsheetApp.getActiveSpreadsheet(),p=PropertiesService.getScriptProperties();
 private_(b);
 const ui=SpreadsheetApp.getUi();
 if(p.getProperty('MAPPING')){ui.alert('Already connected. Use the dashboard for configuration.');return}
 const ans=ui.prompt('Office name','Enter the English name of this office. You can set the bilingual heading later.',ui.ButtonSet.OK_CANCEL);
 if(ans.getSelectedButton()!==ui.Button.OK)return;
 const name=clean_(ans.getResponseText(),180);guard_(name,'Enter an office name.');
 const lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  const file=DriveApp.getFileById(b.getId());
  guard_(!p.getProperty('MAPPING')&&file.getSharingAccess()===DriveApp.Access.PRIVATE&&b.getSheets().length===1&&b.getSheets()[0].getLastRow()===0,'Start with one blank, private spreadsheet named My-Office.');
  const folder=DriveApp.createFolder('Office Dashboard – '+name);
  file.moveTo(folder);
  const year=Utilities.formatDate(new Date(),'Asia/Kolkata','yyyy');
  const dispatch=folder.createFolder('Dispatch');
  dispatch.createFolder(year);
  p.setProperties({FIRST_YEAR:year,DISPATCH_ROOT:dispatch.getId(),OFFICE_ROOT:folder.createFolder('Approved knowledge').getId(),FONT_ROOT:folder.createFolder('Fonts').getId(),OFFICE_SLOT:'office-'+Utilities.getUuid()});
  b.setSpreadsheetTimeZone('Asia/Kolkata');
  for(const [tab,cols] of Object.entries(HEADER_)){
   const s=tab==='Office'?b.getSheets()[0].setName(tab):b.insertSheet(tab);
   write_(s,1,1,[cols]);s.setFrozenRows(1);
   s.getRange(1,1,1,cols.length).setFontWeight('bold').setBackground('#dcefe8')
  }
  const office=b.getSheetByName('Office');
  const defaults={name,unit:name,prefix:'Office/',officer:'Office Head',post:'Officer',intro:'izfrfyfi fuEufyf[kr dks izsf"kr gS&',languages:'EEEEEEEEEH'};
  write_(office,2,1,[...FIELDS_,'folder',...EXTRA_].map(k=>[k,defaults[k]||'']));
  office.setColumnWidth(2,390);SpreadsheetApp.flush();
  connect_(folder.getId(),p,b);
 }finally{lock.releaseLock()}
 ui.alert('Office ready. Generate your first host key from the Office Dashboard menu.')
}
function officeFont_(name){
 const id=PropertiesService.getScriptProperties().getProperty('FONT_ROOT');
 const files=DriveApp.getFolderById(id).getFilesByName(name+'.ttf');
 guard_(files.hasNext(),'Upload '+name+'.ttf in the Fonts folder.');
 const file=files.next();guard_(!files.hasNext()&&file.getSize()<=2500000,'Use one licensed font file per family, up to 2.5 MB.');
 return Utilities.base64Encode(Utilities.gzip(file.getBlob()).getBytes())
}
