/* Foodnati onboarding draft: local fields + IndexedDB photos. */
(() => {
  'use strict';
  const KEY = 'foodnati_partner_form_draft_v1';
  const DB = 'foodnati_partner_photo_draft_v1';
  const INPUTS = ['aadhaarName','aadhaarNumber','bankHolder','bankName','bankAccount','bankConfirm','bankIFSC','homeHouseNumber','homeBuildingName','homeStreetName','homeLandmark','homeArea','homeCity','homeDistrict','homeState','homePincode'];
  const PHOTOS = ['profilePhoto','vehiclePhoto','rcPhoto','licencePhoto'];
  const get = id => document.getElementById(id);
  let restored = false;
  function dbOpen() {
    return new Promise((resolve,reject) => {
      const req = indexedDB.open(DB,1);
      req.onupgradeneeded = () => { if(!req.result.objectStoreNames.contains('photos')) req.result.createObjectStore('photos'); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function putPhoto(id,file) {
    const db=await dbOpen();
    try { await new Promise((resolve,reject) => {
      const tx=db.transaction('photos','readwrite');
      tx.objectStore('photos').put(file || null,id);
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
    }); } finally { db.close(); }
  }
  async function getPhoto(id) {
    const db=await dbOpen();
    try { return await new Promise((resolve,reject)=>{
      const tx=db.transaction('photos','readonly');
      const req=tx.objectStore('photos').get(id);
      req.onsuccess=()=>resolve(req.result || null);
      req.onerror=()=>reject(req.error);
    }); } finally { db.close(); }
  }
  function saveFields() {
    const data={};
    for(const id of INPUTS) { const el=get(id); if(el) data[id]=el.value; }
    try { localStorage.setItem(KEY,JSON.stringify(data)); }
    catch(err) { console.error('Draft fields save failed',err); }
  }
  function restoreFields() {
    let data={};
    try { data=JSON.parse(localStorage.getItem(KEY)||'{}')||{}; } catch {}
    for(const id of INPUTS) if(Object.prototype.hasOwnProperty.call(data,id) && get(id)) get(id).value=data[id];
  }
  async function restorePhotos() {
    const restoredFiles={};
    for(const id of PHOTOS) {
      try { const file=await getPhoto(id); if(file instanceof Blob) restoredFiles[id]=file; }
      catch(err) { console.warn('Could not restore '+id,err); }
    }
    window.dispatchEvent(new CustomEvent('foodnati:draft-photos-restored',{detail:restoredFiles}));
  }
  async function restore() {
    if(restored) return;
    restored=true;
    restoreFields();
    await restorePhotos();
  }
  document.addEventListener('input',e=>{
    if(INPUTS.includes(e.target?.id)) saveFields();
  });
  document.addEventListener('change',e=>{
    const id=e.target?.id;
    if(INPUTS.includes(id)) saveFields();
    if(PHOTOS.includes(id)) {
      const file=e.target.files?.[0] || null;
      putPhoto(id,file).catch(err=>console.error('Photo draft save failed',err));
    }
  });
  window.addEventListener('foodnati:delivery-login',()=>{ restore().catch(console.error); });
  window.foodnatiClearDraft = async () => {
    localStorage.removeItem(KEY);
    localStorage.removeItem('foodnati_delivery_mobile');
    await new Promise(resolve=>{
      const req=indexedDB.deleteDatabase(DB);
      req.onsuccess=req.onerror=req.onblocked=resolve;
    });
  };
})();
