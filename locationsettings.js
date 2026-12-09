(function(){
'use strict';
const trigger=document.getElementById('fnLocationSettingsBtn');
if(!trigger)return;
if(document.getElementById('fnLocationSettingsFullPage'))return;
const style=document.createElement('style');style.textContent=`
#fnLocationSettingsFullPage,#fnLocationSettingsFullPage *{box-sizing:border-box}
#fnLocationSettingsFullPage{position:fixed;inset:0;z-index:2147483002;display:none;flex-direction:column;background:#fff;color:#222;font-family:Arial,sans-serif;height:100dvh}
#fnLocationSettingsFullPage.active{display:flex}
.fnls-header{height:calc(56px + env(safe-area-inset-top,0px));min-height:calc(56px + env(safe-area-inset-top,0px));padding:env(safe-area-inset-top,0px) 15px 0;display:flex;align-items:center;gap:14px;border-bottom:1px solid #eee;background:#fff}
#fnLocationBackBtn{border:0;background:transparent;color:#222;font-size:19px;width:36px;height:36px;cursor:pointer}
.fnls-title{font-size:18px;font-weight:700}
.fnls-body{flex:1;min-height:0;overflow-y:auto;padding:22px 14px calc(30px + env(safe-area-inset-bottom,0px));-webkit-overflow-scrolling:touch}
.fnls-container{max-width:650px;margin:0 auto}
.fnls-heading{font-size:16px;font-weight:700;margin:0 0 14px}
.fnls-card{border:1px solid #e9e9e9;border-radius:14px;background:#fff;overflow:hidden;margin-bottom:13px}
.fnls-selected{width:100%;min-height:70px;padding:15px;display:flex;align-items:center;justify-content:space-between;gap:12px;background:none;border:0;text-align:left;cursor:pointer;font-family:inherit}
.fnls-city{font-size:15px;font-weight:700;overflow-wrap:anywhere}
.fnls-right{display:flex;align-items:center;gap:12px;min-width:0}
.fnls-district{font-size:12px;color:#777;text-align:right;overflow-wrap:anywhere}
.fnls-chevron{font-size:12px;color:#777;transition:transform .25s}
.fnls-card.expanded .fnls-chevron{transform:rotate(180deg)}
.fnls-dropdown{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .3s,opacity .3s}
.fnls-card.expanded .fnls-dropdown{grid-template-rows:1fr;opacity:1}
.fnls-clip{overflow:hidden;min-height:0}
.fnls-details{padding:0 15px}
.fnls-card.expanded .fnls-details{border-top:1px solid #eee;padding:9px 15px 13px}
.fnls-detail{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid #f3f3f3;font-size:12px}
.fnls-detail:last-child{border-bottom:0}
.fnls-detail-label{color:#777}
.fnls-detail-value{font-weight:600;text-align:right;max-width:64%;overflow-wrap:anywhere}
.fnls-options{margin-top:22px}
.fnls-option{display:flex;align-items:center;gap:12px;min-height:70px;padding:14px 13px}
.fnls-option-name{flex:1;font-size:14px;font-weight:600}
.fnls-tick{font-size:17px;color:#bbb}
.fnls-tick.ok{color:#1b9953}
.fnls-option.verified .fnls-open{display:none}
.fnls-option:not(.verified) .fnls-tick{display:none}
.fnls-open{background:#fff0f5;border:0;color:#e52d72;border-radius:9px;font-weight:700;font-size:12px;padding:10px 15px;cursor:pointer}
.fnls-status{padding:0 14px 13px;font-size:12px;color:#777;line-height:1.6;overflow-wrap:anywhere}
.fnls-status:empty{display:none}
.fnls-loader{min-height:90px;display:flex;align-items:center;justify-content:center}
.fnls-spinner{width:27px;height:27px;border:3px solid #ffe0ec;border-top-color:#f42b75;border-radius:50%;animation:fnlsSpin .75s linear infinite}
@keyframes fnlsSpin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.fnls-dropdown,.fnls-chevron{transition:none}}
`;document.head.appendChild(style);
const page=document.createElement('div');page.id='fnLocationSettingsFullPage';page.setAttribute('aria-hidden','true');page.innerHTML=`
<div class="fnls-header"><button type="button" id="fnLocationBackBtn" aria-label="Back"><i class="fa-solid fa-arrow-left"></i></button><span class="fnls-title">Location Settings</span></div>
<div class="fnls-body"><div class="fnls-container"><h2 class="fnls-heading">Selected Location</h2><div id="fnSelectedLocationContent"></div>
<div class="fnls-options">
<div class="fnls-card"><div class="fnls-option"><span class="fnls-option-name">Current Location</span><i id="fnlsPermissionTick" class="fa-solid fa-circle-check fnls-tick"></i><button type="button" class="fnls-open" id="fnlsPermissionOpen">Open</button></div><div class="fnls-status" id="fnlsPermissionStatus"></div></div>
<div class="fnls-card"><div class="fnls-option"><span class="fnls-option-name">Sending Location</span><i id="fnlsCurrentTick" class="fa-solid fa-circle-check fnls-tick"></i><button type="button" class="fnls-open" id="fnlsCurrentOpen">Open</button></div><div class="fnls-status" id="fnlsCurrentStatus"></div></div>
<div class="fnls-card"><div class="fnls-option"><span class="fnls-option-name">Device Location Settings</span><i id="fnlsDeviceTick" class="fa-solid fa-circle-check fnls-tick"></i><button type="button" class="fnls-open" id="fnlsDeviceOpen">Open</button></div><div class="fnls-status" id="fnlsDeviceStatus"></div></div>
</div></div></div>`;document.body.appendChild(page);
const $=id=>document.getElementById(id),selected=$('fnSelectedLocationContent');let previousOverflow='',version=0;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const value=v=>v===null||v===undefined||v===''?'Not available':esc(v);
const parse=v=>{if(v&&typeof v==='object')return v;try{return JSON.parse(v)||{}}catch{return {}}};
const detail=(label,val)=>`<div class="fnls-detail"><span class="fnls-detail-label">${esc(label)}</span><span class="fnls-detail-value">${value(val)}</span></div>`;
function render(loc){selected.innerHTML=`<div class="fnls-card" id="fnlsSelectedCard"><button type="button" class="fnls-selected" id="fnlsSelectedToggle" aria-expanded="false"><span class="fnls-city">${value(loc.city||loc.name)}</span><span class="fnls-right"><span class="fnls-district">${value(loc.district)}</span><i class="fa-solid fa-chevron-down fnls-chevron"></i></span></button><div class="fnls-dropdown"><div class="fnls-clip"><div class="fnls-details">${detail('Address',loc.address)}${detail('State',loc.state)}${detail('Pincode',loc.pincode)}${detail('Country',loc.country)}</div></div></div></div>`;
$('fnlsSelectedToggle').onclick=()=>{const card=$('fnlsSelectedCard'),open=!card.classList.contains('expanded');card.classList.toggle('expanded',open);$('fnlsSelectedToggle').setAttribute('aria-expanded',String(open))};}
function client(){return [window.supabaseClient,window._supabaseClient,window.supabaseDB,window.sb].find(x=>x&&typeof x.from==='function')||null}
function mobile(){return String(localStorage.getItem('foodnati_session_mobile')||localStorage.getItem('mobile_number')||window.foodnatiPartnerMobile||'').replace(/\D/g,'').slice(-10)}
async function fetchSelected(){const v=++version;selected.innerHTML='<div class="fnls-loader"><div class="fnls-spinner"></div></div>';const sb=client(),phone=mobile();if(!sb||phone.length!==10){selected.innerHTML='<div class="fnls-status">'+(!sb?'Supabase client not found.':'Partner mobile not found.')+'</div>';return}try{const {data,error}=await sb.from('delierypatner').select('patner_details').eq('patner_details->>mobile_number',phone).limit(1).maybeSingle();if(error)throw error;if(v!==version||!page.classList.contains('active'))return;const loc=parse(parse(data?.patner_details).selected_location);if(!Object.keys(loc).length){selected.innerHTML='<div class="fnls-status">No selected location found.</div>';return}render(loc)}catch(err){console.error('Foodnati location:',err);if(v===version)selected.innerHTML='<div class="fnls-status">Unable to load selected location.</div>'}}
function tick(id,ok){const el=$(id);el.classList.toggle('ok',!!ok);el.closest('.fnls-option').classList.toggle('verified',!!ok)}
// Native WebView uses Kotlin permission and GPS tracking; browser geolocation is disabled there.
const bridge=()=>window.FoodnatiAndroid || null;
const asBool=v=>v===true||v===1||String(v).toLowerCase()==='true'||String(v)==='1';
let deviceOn=null, permissionGranted=false, gpsSaved=false;
let lastGpsSavedAt=0;
function resetStatuses(){['fnlsPermissionStatus','fnlsCurrentStatus','fnlsDeviceStatus'].forEach(id=>$(id).textContent='')}
function syncTicks(){
 tick('fnlsPermissionTick',permissionGranted);
 tick('fnlsCurrentTick',gpsSaved && deviceOn!==false);
 tick('fnlsDeviceTick',deviceOn===true);
}
async function refreshPermission(){
 try{
  if(navigator.permissions?.query){
   const result=await navigator.permissions.query({name:'geolocation'});
   permissionGranted=result.state==='granted';
   result.onchange=()=>{permissionGranted=result.state==='granted';syncTicks()};
  }
 }catch(e){console.warn('Geolocation permission status unavailable:',e)}
 syncTicks();
}
function requestBrowserPosition(){
 if(!navigator.geolocation)return;
 navigator.geolocation.getCurrentPosition(()=>{
  permissionGranted=true;
  // A GPS fix is not proof that a database upload succeeded.
  syncTicks();
 },err=>{if(err.code===1)permissionGranted=false;syncTicks()},
 {enableHighAccuracy:true,timeout:15000,maximumAge:0});
}
function refreshDevice(){
 try{bridge()?.checkLocationStatus?.();bridge()?.checkDeviceLocation?.()}catch(e){console.warn('Device location check:',e)}
 // Native callback is the only reliable Android master-location switch status.
}
$('fnlsPermissionOpen').onclick=()=>{
 if(typeof bridge()?.requestLocationAndStart==='function'){
  try{bridge().requestLocationAndStart()}catch(e){console.warn(e)}
 }else requestBrowserPosition();
 setTimeout(()=>{if(bridge()?.checkLocationStatus)refreshDevice();else refreshPermission()},700);
};
let fnlsToastTimer=null;
function showDutyToast(message){
 let toast=document.getElementById('fnlsDutyToast');
 if(!toast){
  toast=document.createElement('div');
  toast.id='fnlsDutyToast';
  toast.setAttribute('role','status');
  toast.setAttribute('aria-live','polite');
  toast.style.cssText='position:fixed;left:50%;bottom:calc(35px + env(safe-area-inset-bottom,0px));transform:translate(-50%,12px);z-index:2147483647;max-width:min(90vw,420px);width:max-content;padding:13px 18px;border-radius:12px;background:#222;color:white;font:500 13px/1.5 Arial,sans-serif;text-align:center;box-shadow:0 5px 22px rgba(0,0,0,.2);opacity:0;pointer-events:none;transition:opacity .2s,transform .2s';
  document.body.appendChild(toast);
 }
 toast.textContent=message;
 clearTimeout(fnlsToastTimer);
 requestAnimationFrame(()=>{toast.style.opacity='1';toast.style.transform='translate(-50%,0)'});
 fnlsToastTimer=setTimeout(()=>{toast.style.opacity='0';toast.style.transform='translate(-50%,12px)'},3000);
}
$('fnlsCurrentOpen').onclick=()=>{
 showDutyToast('Please go On Duty and come back here for troubleshooting.');
};
$('fnlsDeviceOpen').onclick=()=>{
 try{
  if(typeof bridge()?.openDeviceLocationSettings==='function')bridge().openDeviceLocationSettings();
  else bridge()?.openLocationSettings?.();
 }catch(e){console.warn('Open device settings:',e)}
};
const prevPermission=window.foodnatiNativeLocationResult;
window.foodnatiNativeLocationResult=function(granted,reason){
 try{if(typeof prevPermission==='function')prevPermission.apply(this,arguments)}finally{
  permissionGranted=asBool(granted)||reason==='device';if(!permissionGranted)gpsSaved=false;
  syncTicks();
 }
};
const prevDevice=window.foodnatiDeviceLocationChanged;
window.foodnatiDeviceLocationChanged=function(enabled){
 try{if(typeof prevDevice==='function')prevDevice.apply(this,arguments)}finally{
  deviceOn=asBool(enabled);if(!deviceOn)gpsSaved=false;
  syncTicks();
 }
};
const prevSaved=window.foodnatiNativeGpsSaved;
window.foodnatiNativeGpsSaved=function(){
 try{if(typeof prevSaved==='function')prevSaved.apply(this,arguments)}finally{
  gpsSaved=true;lastGpsSavedAt=Date.now();permissionGranted=true;syncTicks();
 }
};
const prevError=window.foodnatiNativeGpsError;
window.foodnatiNativeGpsError=function(message){
 try{if(typeof prevError==='function')prevError.apply(this,arguments)}finally{
  gpsSaved=false;syncTicks();
 }
};

// Explicit native status query. No browser geolocation permission assumptions.
window.foodnatiLocationStatus=function(permission,device){
 permissionGranted=asBool(permission);deviceOn=asBool(device);
 if(!permissionGranted||!deviceOn)gpsSaved=false;
 syncTicks();
};
// Query latest Supabase GPS update so a missed broadcast does not hide a real success.
let gpsCheckBusy=false;
async function refreshSendingStatus(){
 if(gpsCheckBusy)return;
 const db=client(),phone=mobile();if(!db||phone.length!==10)return;
 gpsCheckBusy=true;
 try{
  const {data,error}=await db.from('delierypatner')
    .select('delivery_boy_location,patner_details')
    .eq('patner_details->>mobile_number',phone).limit(1).maybeSingle();
  if(error)throw error;
  const gps=parse(data?.delivery_boy_location);
  const stamp=Date.parse(gps.updated_at||'');
  const recent=Number.isFinite(stamp)&&Date.now()-stamp>=0&&Date.now()-stamp<30000;
  gpsSaved=recent;
  syncTicks();
 }catch(e){console.warn('GPS sending status:',e)}finally{gpsCheckBusy=false}
}

function refreshAll(){if(!bridge())refreshPermission();refreshDevice();refreshSendingStatus();syncTicks()}
setInterval(()=>{if(page.classList.contains("active"))refreshAll()},5000);
function open(){
 previousOverflow=document.body.style.overflow;
 document.body.style.overflow='hidden';page.classList.add('active');
 page.setAttribute('aria-hidden','false');resetStatuses();fetchSelected();refreshAll();
}
window.addEventListener('focus',()=>{if(page.classList.contains('active'))refreshAll()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&page.classList.contains('active'))refreshAll()});
function close(){version++;page.classList.remove('active');page.setAttribute('aria-hidden','true');document.body.style.overflow=previousOverflow}
trigger.addEventListener('click',e=>{e.preventDefault();open()});$('fnLocationBackBtn').onclick=close;
let x=0,y=0,edge='';page.addEventListener('touchstart',e=>{if(e.touches.length!==1)return;x=e.touches[0].clientX;y=e.touches[0].clientY;edge=x<=40?'left':x>=innerWidth-40?'right':''},{passive:true});page.addEventListener('touchend',e=>{if(!edge)return;const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>=70&&Math.abs(dx)>Math.abs(dy)&&((edge==='left'&&dx>0)||(edge==='right'&&dx<0)))close();edge=''},{passive:true});page.addEventListener('touchcancel',()=>edge='',{passive:true});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&page.classList.contains('active'))close()});
window.foodnatiOpenLocationSettings=open;window.foodnatiCloseLocationSettings=close;window.foodnatiRefreshSelectedLocation=fetchSelected;
})();
