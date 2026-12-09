(() => {
  "use strict";

  // ==========================================
  // FOODNATI DELIVERY PARTNER
  // ==========================================

  const TABLE = "delierypatner";
  const COLUMN = "online_offline_history";
  const TIME_ZONE = "Asia/Kolkata";

  const DEFAULT_HISTORY = {
    is_online: false,
    current_session: null,
    last_on_time: null,
    last_off_time: null,
    total_seconds: 0,
    days: {}
  };

  let partnerId = null;
  let partnerMobile = null;

  let profileLogoutBusy = false;
  let isOnline = false;
  let isSaving = false;
  let initialized = false;
  let locationRequestPending = false;
  let nativeTrackingRequested = false;

  let toggle = null;
  let statusText = null;
  let statusContainer = null;

  // ==========================================
  // SUPABASE CLIENT
  // ==========================================

  function getClient() {
    return window.supabaseClient || window._supabaseClient;
  }

  // ==========================================
  // DATE HELPERS
  // ==========================================

  function getDateKey(date) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(date);

    const get = type =>
      parts.find(p => p.type === type)?.value;

    return (
      get("year") + "-" +
      get("month") + "-" +
      get("day")
    );
  }

  function getDayStartUTC(dateKey) {
    return new Date(
      dateKey + "T00:00:00+05:30"
    ).getTime();
  }

  function getNextDateKey(dateKey) {
    return getDateKey(
      new Date(
        getDayStartUTC(dateKey) + 86400000
      )
    );
  }

  function normalizeHistory(value) {
    const data =
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
        ? value
        : {};

    return {
      ...DEFAULT_HISTORY,
      ...data,
      days:
        data.days &&
        typeof data.days === "object" &&
        !Array.isArray(data.days)
          ? { ...data.days }
          : {}
    };
  }

  // ==========================================
  // ONLINE / OFFLINE UI
  // ==========================================

  
function updateStatus() {
  if (!toggle || !statusText) return;

  toggle.classList.toggle("active", isOnline);

  if (statusContainer) {
    statusContainer.classList.toggle(
      "is-online",
      isOnline
    );
  }

  toggle.setAttribute(
    "aria-checked",
    String(isOnline)
  );

  toggle.setAttribute(
    "aria-label",
    isOnline ? "Go offline" : "Go online"
  );

  statusText.textContent =
    isOnline ? "Online" : "Offline";

  toggle.disabled =
    isSaving || locationRequestPending || profileLogoutBusy || !partnerId;

  // OFFLINE CONTENT
  const offlineContent = document.getElementById(
    "fnHomeOfflineContent"
  );

  if (offlineContent) {
    offlineContent.classList.toggle(
      "fn-hidden",
      isOnline
    );
  }

  // ONLINE MAP
  const onlineMap = document.getElementById(
    "fnOnlineMapSection"
  );

  if (onlineMap) {
    onlineMap.classList.toggle(
      "fn-map-visible",
      isOnline
    );

    if (isOnline) {
      initializeOnlineMap();
      initializeMapBottomSheet();
    } else {
      fnStopMapUpdates();
    }
  }
}

  // ==========================================
  // ONLINE SESSION HISTORY
  // ==========================================

  function addSessionToDays(
    history,
    startISO,
    endISO
  ) {
    const startMs =
      new Date(startISO).getTime();

    const endMs =
      new Date(endISO).getTime();

    if (
      !Number.isFinite(startMs) ||
      !Number.isFinite(endMs) ||
      endMs <= startMs
    ) {
      return;
    }

    let cursor = startMs;

    while (cursor < endMs) {
      const dateKey = getDateKey(
        new Date(cursor)
      );

      const nextKey =
        getNextDateKey(dateKey);

      const boundary =
        getDayStartUTC(nextKey);

      const segmentEnd =
        Math.min(endMs, boundary);

      if (segmentEnd <= cursor) break;

      const seconds = Math.max(
        0,
        (segmentEnd - cursor) / 1000
      );

      const existingDay =
        history.days[dateKey] || {};

      const day = {
        ...existingDay,
        date: dateKey,
        total_seconds:
          Number(
            existingDay.total_seconds || 0
          ) + seconds,
        sessions:
          Array.isArray(
            existingDay.sessions
          )
            ? [...existingDay.sessions]
            : []
      };

      day.total_minutes = Number(
        (day.total_seconds / 60).toFixed(2)
      );

      day.sessions.push({
        on_time:
          new Date(cursor).toISOString(),
        off_time:
          new Date(segmentEnd).toISOString(),
        duration_seconds: seconds,
        duration_minutes: Number(
          (seconds / 60).toFixed(2)
        )
      });

      history.days[dateKey] = day;
      cursor = segmentEnd;
    }
  }

  // ==========================================
  // SUPABASE PARTNER RECORD
  // ==========================================

  async function getPartnerRecord() {
    const client = getClient();

    if (!client || !partnerId) {
      throw new Error(
        "Partner session unavailable"
      );
    }

    const { data, error } = await client
  .from(TABLE)
  .select(
    "id, patner_details, profile_photo, selected_store, verification_status, online_offline_history"
  )
  .eq("id", partnerId)
  .eq("verification_status", "accepted")
  .single();

    if (error) throw error;

    const savedMobile = String(
      data?.patner_details?.mobile_number ||
      ""
    ).replace(/\D/g, "").slice(-10);

    if (
      !partnerMobile ||
      savedMobile !== partnerMobile
    ) {
      throw new Error(
        "Partner mobile mismatch"
      );
    }

    return data;
  }

  // ==========================================
  // REAL PARTNER PHOTO FROM SUPABASE
  // ==========================================

  
function updatePartnerPhoto(data) {
  const photo = document.getElementById(
    "acceptedProfilePhoto"
  );

  const loader = document.getElementById(
    "fnAvatarLoader"
  );

  if (!photo) return;

  // Actual uploaded profile photo
  const photoUrl = String(
    data?.profile_photo || ""
  ).trim();

/* TOP NAV PROFILE PHOTO */
const navPhoto = document.getElementById("fnNavProfilePhoto");
const navFallback = document.getElementById("fnNavProfileFallback");

if (navPhoto && navFallback) {
  navPhoto.onload = null;
  navPhoto.onerror = null;

  navPhoto.style.display = "none";
  navFallback.style.display = "block";

  if (photoUrl) {
    navPhoto.onload = function () {
      navPhoto.style.display = "block";
      navFallback.style.display = "none";
    };

    navPhoto.onerror = function () {
      navPhoto.style.display = "none";
      navFallback.style.display = "block";
    };

    navPhoto.src = photoUrl;

    if (navPhoto.complete && navPhoto.naturalWidth > 0) {
      navPhoto.onload();
    }
  } else {
    navPhoto.removeAttribute("src");
  }
}

  photo.onload = null;
  photo.onerror = null;

  photo.style.display = "none";
  photo.style.opacity = "0";
  photo.removeAttribute("src");

  if (loader) {
    loader.style.display = "none";
  }

  if (!photoUrl) {
    console.warn(
      "No profile photo saved in profile_photo"
    );
    return;
  }

  if (loader) {
    loader.style.display = "block";
  }

  photo.onload = function () {
    photo.style.display = "block";
    photo.style.opacity = "1";

    if (loader) {
      loader.style.display = "none";
    }
  };

  photo.onerror = function () {
    photo.style.display = "none";

    if (loader) {
      loader.style.display = "none";
    }

    console.error(
      "Profile photo failed to load:",
      photoUrl
    );
  };

  photo.src = photoUrl;

  if (
    photo.complete &&
    photo.naturalWidth > 0
  ) {
    photo.onload();
  }
}

  // ==========================================
  // PROFILE NAME / MOBILE / ID
  // ==========================================

  function updatePartnerName(data) {
    const details =
      data?.patner_details || {};

    const name = String(
      details.name ||
      details.full_name ||
      details.partner_name ||
      details.owner_name ||
      "Partner"
    ).trim();

    const mobile = String(
      details.mobile_number ||
      partnerMobile ||
      ""
    ).trim();

    const id = data?.id;

    const nameElement =
      document.getElementById(
        "acceptedProfileName"
      );

    const mobileElement =
      document.getElementById(
        "acceptedProfileMobile"
      );

    const idElement =
      document.getElementById(
        "acceptedProfileId"
      );

    if (nameElement) {
      nameElement.textContent =
        name || "Partner";
    }

    if (mobileElement) {
      mobileElement.textContent =
        mobile
          ? "Mobile: " + mobile
          : "Mobile: --";
    }

    if (idElement) {
      idElement.textContent =
        id != null
          ? "Partner ID: " + id
          : "Partner ID: --";
    }
// ==========================================
// SELECTED STORE LOCATION
// ==========================================

const storeElement = document.getElementById(
  "acceptedProfileStore"
);

if (storeElement) {
  storeElement.replaceChildren();

  const location =
    data?.selected_store?.details?.location || {};

  const city = String(location.city || "").trim();
  const district = String(location.district || "").trim();
  const state = String(location.state || "").trim();
  const pincode = String(location.pincode || "").trim();

  const line1 = [city, district]
    .filter(Boolean)
    .join(", ");

  const line2 = [state, pincode]
    .filter(Boolean)
    .join(" - ");

  [line1, line2].filter(Boolean).forEach(line => {
    const span = document.createElement("span");
    span.textContent = line;
    storeElement.appendChild(span);
  });
}
    updatePartnerPhoto(data);
  }

  // ==========================================
  // LOAD PARTNER DATA
  // ==========================================

  async function loadPartnerData() {
    try {
      const data =
        await getPartnerRecord();

      const history =
        normalizeHistory(
          data[COLUMN]
        );

      isOnline =
        Boolean(history.is_online);

      updatePartnerName(data);
      updateStatus();

      console.log(
        "Partner profile loaded successfully"
      );

    } catch (error) {
      console.error(
        "Failed to load partner data:",
        error
      );
    }
  }

  // ==========================================
  // SAVE ONLINE / OFFLINE
  // ==========================================

  async function saveStatus(targetOnline) {
    // Explicit target prevents stale callbacks from accidentally toggling duty.
    if (typeof targetOnline !== "boolean") {
      console.error("saveStatus requires an explicit duty state");
      return false;
    }
    if (
      isSaving ||
      !partnerId
    ) {
      return;
    }

    const client = getClient();

    if (!client) {
      console.error(
        "Supabase client unavailable"
      );
      return;
    }

    isSaving = true;
    updateStatus();

    try {
      // Never allow an active order to be interrupted, including from other callers.
      if (!targetOnline && await hasActiveAssignedOrder()) {
        showLocationToast("Please complete your current order before going offline.");
        return false;
      }
      const data =
        await getPartnerRecord();

      const history =
        normalizeHistory(
          data[COLUMN]
        );

      // Do not invert the stored state. Repeated Online/Offline requests are no-ops.
      if (Boolean(history.is_online) === targetOnline) {
        isOnline = targetOnline;
        updateStatus();
        return true;
      }

      const now = new Date();
      const nowISO =
        now.toISOString();

      if (targetOnline) {

        // GO ONLINE

        history.is_online = true;
        history.last_on_time = nowISO;

        history.current_session = {
          on_time: nowISO
        };

      } else {

        // GO OFFLINE

        const startedAt =
          history.current_session?.on_time ||
          history.last_on_time;

        if (!startedAt) {
          throw new Error(
            "Online session start time missing"
          );
        }

        const startMs =
          new Date(
            startedAt
          ).getTime();

        if (!Number.isFinite(startMs)) {
          throw new Error(
            "Invalid session start time"
          );
        }

        const durationSeconds = Math.max(
          0,
          (
            now.getTime() -
            startMs
          ) / 1000
        );

        addSessionToDays(
          history,
          startedAt,
          nowISO
        );

        history.total_seconds =
          Number(
            history.total_seconds || 0
          ) + durationSeconds;

        history.is_online = false;
        history.last_off_time = nowISO;
        history.current_session = null;
      }

      const {
        data: updated,
        error
      } = await client
        .from(TABLE)
        .update({
          [COLUMN]: history
        })
        .eq("id", partnerId)
        .eq(
          "verification_status",
          "accepted"
        )
        .select("id")
        .single();

      if (error) throw error;

      if (!updated) {
        throw new Error(
          "Database update failed"
        );
      }

      isOnline =
        history.is_online;

      updateStatus();

      console.log(
        "Online/offline history saved:",
        history
      );
      return true;

    } catch (error) {
      console.error("Online/offline save failed:", error);

      await loadPartnerData();
      return false;

    } finally {
      isSaving = false;
      updateStatus();
    }
  }



// ==========================================
// FOODNATI GOOGLE MAPS (no map UI controls)
// ==========================================
let fnLiveMap=null,fnBikeMarker=null,fnRestaurantMarker=null,fnCustomerMarker=null;
let fnRouteLine=null,fnDirectionsService=null,fnMapPollTimer=null,fnMapBusy=false;
let fnMapLastBike=null,fnMapLastBearing=0,fnMapFollowing=true;
let fnDutyZoomPending=true,fnMapDutyGeneration=0;
let fnMapLastRouteAt=0,fnMapRouteKey='',fnMapStage='',fnMapCurrentOrder=null,fnMapRestaurantRow=null,fnMapLastOrderId='';
let fnMapAnimation=0,fnMapRoutePoints=[],fnAddressPopupTimer=null,fnOpenInfoWindow=null,fnMapInitializing=false;
let fnMapOrderEventAt=0;
const fnGoogleReady=()=>Boolean(window.google?.maps?.Map && window.google?.maps?.Marker);
function fnCoordinates(v){
  if(typeof v==='string'){try{v=JSON.parse(v)}catch(_){return null}}
  if(Array.isArray(v)&&v.length>=2){const a=Number(v[0]),b=Number(v[1]);return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180?[a,b]:null}
  if(!v||typeof v!=='object')return null;
  const lat=Number(v.latitude??v.lat??v.restaurant_latitude??v.customer_latitude);
  const lng=Number(v.longitude??v.lng??v.lon??v.long??v.restaurant_longitude??v.customer_longitude);
  if(Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180&&(lat||lng))return [lat,lng];
  for(const k of ['location','coordinates','coords','position','address'])if(v[k]&&v[k]!==v){const pt=fnCoordinates(v[k]);if(pt)return pt}
  return null;
}
function fnPickCoordinates(o,keys){for(const k of keys){const p=fnCoordinates(o?.[k]);if(p)return p}return null}
function fnRestaurantPoint(order,row){return fnCoordinates(row)||fnCoordinates(order?.restaurant_details)||fnPickCoordinates(order,['restaurant_location','restaurant_coordinates','restaurant_latlng','pickup_location','restaurant'])}
function fnCustomerPoint(order){return fnPickCoordinates(order,['delivery_location','customer_location','customer_coordinates','delivery_coordinates','delivery_address','customer_address'])}
function fnDistanceMeters(a,b){const r=Math.PI/180,d1=(b[0]-a[0])*r,d2=(b[1]-a[1])*r,h=Math.sin(d1/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(d2/2)**2;return 12742000*Math.asin(Math.min(1,Math.sqrt(h)))}
function fnBearing(a,b){const r=Math.PI/180,y=Math.sin((b[1]-a[1])*r)*Math.cos(b[0]*r),x=Math.cos(a[0]*r)*Math.sin(b[0]*r)-Math.sin(a[0]*r)*Math.cos(b[0]*r)*Math.cos((b[1]-a[1])*r);return(Math.atan2(y,x)*180/Math.PI+360)%360}
function fnAngleDelta(a,b){return((b-a+540)%360)-180}
function fnGooglePoint(p){return{lat:p[0],lng:p[1]}}
function fnBikeIcon(){return{url:'dell.webp',scaledSize:new google.maps.Size(72,72),anchor:new google.maps.Point(36,36)}}
function fnRotateBike(deg){
  // Google Marker image cannot rotate directly: use custom DOM overlay with rotation.
  if(fnBikeMarker?.element){fnBikeMarker.element.style.transform=`rotate(${deg}deg)`}
}
function fnCreateBikeOverlay(point){
  class BikeOverlay extends google.maps.OverlayView{
    constructor(){super();this.position=fnGooglePoint(point);this.element=null;this.setMap(fnLiveMap)}
    onAdd(){const div=document.createElement('div');div.style.cssText='position:absolute;width:72px;height:72px;pointer-events:none;transform-origin:center;will-change:transform';const img=document.createElement('img');img.src='dell.webp';img.alt='Delivery bike';img.style.cssText='width:100%;height:100%;object-fit:contain';div.appendChild(img);this.element=div;this.getPanes().overlayMouseTarget.appendChild(div)}
    draw(){if(!this.element)return;const px=this.getProjection()?.fromLatLngToDivPixel(new google.maps.LatLng(this.position));if(px){this.element.style.left=(px.x-36)+'px';this.element.style.top=(px.y-36)+'px'}}
    setPosition(p){this.position=fnGooglePoint(p);this.draw()}
    getPosition(){return this.position}
    onRemove(){this.element?.remove();this.element=null}
  }
  return new BikeOverlay(point);
}
// Visual-only road snapping: GPS remains unchanged in Supabase.
// Snap to the nearest point on the active driving-route polyline, only when
// the GPS fix is reasonably close (within 55m). Never invent a road position.
function fnRoadPoint(point){
  if(!point||!fnMapRoutePoints?.length)return point;
  const latRad=point[0]*Math.PI/180,cos=Math.cos(latRad),R=111320;
  let best=null,bestDistance=Infinity;
  const asPair=p=>[typeof p.lat==='function'?p.lat():p.lat,typeof p.lng==='function'?p.lng():p.lng];
  for(let i=1;i<fnMapRoutePoints.length;i++){
    const a=asPair(fnMapRoutePoints[i-1]),b=asPair(fnMapRoutePoints[i]);
    const ax=(a[1]-point[1])*cos*R,ay=(a[0]-point[0])*R;
    const bx=(b[1]-point[1])*cos*R,by=(b[0]-point[0])*R;
    const dx=bx-ax,dy=by-ay,len2=dx*dx+dy*dy;
    const t=len2?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/len2)):0;
    const x=ax+t*dx,y=ay+t*dy,d=Math.hypot(x,y);
    if(d<bestDistance){bestDistance=d;best=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]}
  }
  return best&&bestDistance<=55?best:point;
}
function fnMoveBike(point){
  if(!fnLiveMap||!point||!isOnline)return;
  point=fnRoadPoint(point);
  if(fnDutyZoomPending){
    const el=document.getElementById("fnDeliveryLiveMap");
    if(el && el.clientWidth>0 && el.clientHeight>0){
      fnDutyZoomPending=false;
      fnMapFollowing=true;
      fnLiveMap.panTo(fnGooglePoint(point));
      fnLiveMap.setZoom(16);
      if(fnMapCurrentOrder && fnOrderStage(fnMapCurrentOrder)){
        const stage=fnOrderStage(fnMapCurrentOrder);
        fnFitThreePoints(point,stage=== "restaurant" ? fnRestaurantPoint(fnMapCurrentOrder,fnMapRestaurantRow):null,fnCustomerPoint(fnMapCurrentOrder));
      }
    }
  }
  if(!fnBikeMarker){fnBikeMarker=fnCreateBikeOverlay(point);fnMapLastBike=point;fnLiveMap.setCenter(fnGooglePoint(point));fnLiveMap.setZoom(16);fnScheduleTripFit();return}
  const pos=fnBikeMarker.getPosition(),from=[pos.lat,pos.lng],d=fnDistanceMeters(from,point);
  if(d<2)return;
  if(d>2000){fnBikeMarker.setPosition(point);fnMapLastBike=point;return}
  fnMapLastBearing=(fnMapLastBearing+fnAngleDelta(fnMapLastBearing,fnBearing(from,point))+360)%360;
  const seq=++fnMapAnimation,begin=performance.now(),duration=1000;
  function frame(now){if(seq!==fnMapAnimation||!fnBikeMarker)return;const t=Math.min(1,(now-begin)/duration),e=t*t*(3-2*t);fnBikeMarker.setPosition([from[0]+(point[0]-from[0])*e,from[1]+(point[1]-from[1])*e]);fnRotateBike(fnMapLastBearing);if(t<1)requestAnimationFrame(frame)}
  requestAnimationFrame(frame);fnMapLastBike=point;
  if(fnMapFollowing){if(fnMapCurrentOrder?.delivery_boy_mobile_number)fnFitActiveTrip();else fnLiveMap.panTo(fnGooglePoint(point));}
}
function fnImageURL(v){
  if(typeof v==='object'&&v)v=v.url||v.publicUrl||v.path||v.image_url||v.image||'';
  if(typeof v!=='string'||!v.trim())return '';
  v=v.trim();if(/^https?:\/\//i.test(v))return v;
  const db=getClient();for(const bucket of ['restaurant-applications','restaurant_image-patnersfoodnati']){try{const url=db?.storage?.from(bucket)?.getPublicUrl(v)?.data?.publicUrl;if(url)return url}catch(_){}}
  return '';
}
function fnRestaurantImage(order,row){const details=typeof order?.restaurant_details==='string'?(()=>{try{return JSON.parse(order.restaurant_details)}catch(_){return {}}})():order?.restaurant_details||{};const keys=['restaurant_image','restaurant_image_url','restaurant_photo','restaurant_image_path','restaurant_image-patnersfoodnati','image_url','image'];for(const obj of [row,details,order])for(const k of keys){const url=fnImageURL(obj?.[k]);if(url)return url}return ''}
function fnRemoveMarker(marker){if(marker)marker.setMap(null);return null}
function fnAddressText(value){
  if(typeof value==='string'){try{const parsed=JSON.parse(value);if(parsed&&typeof parsed==='object')value=parsed}catch(_){return value.trim()}}
  if(!value||typeof value!=='object')return '';
  for(const key of ['full_address','address','restaurant_address','delivery_address','street_address','formatted_address','address_line1'])if(value[key]){const nested=fnAddressText(value[key]);if(nested)return nested}
  if(value.location){const nested=fnAddressText(value.location);if(nested)return nested}
  return [value.street,value.area,value.city,value.district,value.state,value.pincode].filter(x=>typeof x==='string'||typeof x==='number').map(String).filter(Boolean).join(', ');
}
function fnEscapeText(value){return String(value||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}
function fnCloseAddressPopup(){clearTimeout(fnAddressPopupTimer);if(fnOpenInfoWindow){fnOpenInfoWindow.setMap(null);fnOpenInfoWindow=null}}
function fnShowAddressPopup(point,address){
  fnCloseAddressPopup();if(!fnLiveMap||!point)return;
  class AddressCard extends google.maps.OverlayView{
    constructor(){super();this.position=fnGooglePoint(point);this.element=null;this.setMap(fnLiveMap)}
    onAdd(){const el=document.createElement('div');el.style.cssText='position:absolute;transform:translate(-50%,calc(-100% - 14px));max-width:220px;min-width:110px;padding:9px 12px;background:white;border-radius:10px;box-shadow:0 3px 14px #0003;font:12px/1.45 Poppins,Arial,sans-serif;color:#222;overflow-wrap:anywhere;pointer-events:none';el.textContent=address||'Address unavailable';this.element=el;this.getPanes().floatPane.appendChild(el)}
    draw(){if(!this.element)return;const v=this.getProjection()?.fromLatLngToDivPixel(new google.maps.LatLng(this.position));if(v){this.element.style.left=v.x+'px';this.element.style.top=v.y+'px'}}
    onRemove(){this.element?.remove();this.element=null}
  }
  fnOpenInfoWindow=new AddressCard();fnAddressPopupTimer=setTimeout(fnCloseAddressPopup,20000);
}
function fnBindAddressPopup(marker,title,address){if(!marker)return;marker.addListener('click',()=>fnShowAddressPopup([marker.getPosition().lat(),marker.getPosition().lng()],address))}
function fnRestaurantAddress(order,row){const details=typeof order?.restaurant_details==='string'?(()=>{try{return JSON.parse(order.restaurant_details)}catch(_){return {}}})():order?.restaurant_details||{};return fnAddressText(row?.restaurant_address)||fnAddressText(row)||fnAddressText(details)||fnAddressText(order?.restaurant_location)||''}
function fnCustomerAddress(order){return fnAddressText(order?.delivery_location)||fnAddressText(order?.customer_location)||fnAddressText(order?.delivery_address)||''}
function fnSetRestaurant(point,image,address){
  if(!fnLiveMap||!point){fnRestaurantMarker=fnRemoveMarker(fnRestaurantMarker);return}
  const key=point.join(',')+'|'+image+'|'+address;
  if(fnRestaurantMarker?._fnKey===key)return;
  fnRestaurantMarker=fnRemoveMarker(fnRestaurantMarker);
  // Restaurant photo card ABOVE the location pin. Route remains unchanged.
  class RestaurantPhotoPin extends google.maps.OverlayView {
    constructor(){super();this.position=fnGooglePoint(point);this.element=null;this.listeners=[];this.setMap(fnLiveMap)}
    onAdd(){
      const wrap=document.createElement('div');
      wrap.className='fn-restaurant-photo-pin';
      wrap.style.cssText='position:absolute;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);cursor:pointer;pointer-events:auto;filter:drop-shadow(0 3px 5px rgba(0,0,0,.2));';
      const card=document.createElement('div');
      card.style.cssText='width:66px;height:58px;padding:3px;border-radius:10px;background:#fff;border:2px solid #e82b65;overflow:hidden;display:grid;place-items:center;';
      if(image){
        const img=document.createElement('img');img.src=image;img.alt='Restaurant';img.style.cssText='width:100%;height:100%;object-fit:cover;border-radius:6px;display:block';
        img.onerror=()=>{img.remove();card.textContent='🍽️';card.style.fontSize='29px'};
        card.appendChild(img);
      }else{card.textContent='🍽️';card.style.fontSize='29px'}
      const pin=document.createElement('div');
      pin.innerHTML='<i class="fa-solid fa-location-dot" aria-hidden="true"></i>';
      pin.style.cssText='color:#e82b65;font-size:31px;line-height:32px;text-shadow:0 1px 2px #fff;';
      wrap.append(card,pin);
      wrap.addEventListener('click',e=>{e.stopPropagation();this.listeners.forEach(fn=>fn())});
      this.element=wrap;
      this.getPanes().overlayMouseTarget.appendChild(wrap);
    }
    draw(){if(!this.element)return;const pixel=this.getProjection()?.fromLatLngToDivPixel(new google.maps.LatLng(this.position));if(pixel){this.element.style.left=pixel.x+'px';this.element.style.top=pixel.y+'px'}}
    getPosition(){return new google.maps.LatLng(this.position)}
    addListener(event,callback){if(event==='click'){this.listeners.push(callback);return{remove:()=>{this.listeners=this.listeners.filter(fn=>fn!==callback)}}}return{remove(){}}}
    onRemove(){this.element?.remove();this.element=null;this.listeners=[]}
  }
  fnRestaurantMarker=new RestaurantPhotoPin();
  fnRestaurantMarker._fnKey=key;
  fnRestaurantMarker.addListener('click',()=>fnShowAddressPopup(point,address));
}
function fnSetCustomer(point,address){
  if(!fnLiveMap||!point){fnCustomerMarker=fnRemoveMarker(fnCustomerMarker);return}
  const key=point.join(',')+'|'+address;if(fnCustomerMarker?._fnKey===key)return;
  fnCustomerMarker=fnRemoveMarker(fnCustomerMarker);
  fnCustomerMarker=new google.maps.Marker({position:fnGooglePoint(point),map:fnLiveMap,title:'Customer Home',icon:{url:'home.png',scaledSize:new google.maps.Size(30,30),anchor:new google.maps.Point(15,28)}});
  fnCustomerMarker._fnKey=key;fnBindAddressPopup(fnCustomerMarker,'Customer Address',address);
}
function fnOrderStage(order){if(!order)return '';const s=String(order.order_status||'').toLowerCase().replace(/[\s_-]+/g,'');if(['delivered','cancelled','canceled','rejected'].includes(s))return '';if(['ontheway','pickedup','orderpickedup','outfordelivery','pickupcompleted','collected'].includes(s))return 'customer';return 'restaurant'}
// Keep the active trip inside the visible map above the order sheet.
function fnTripPadding(){
  const map=fnLiveMap.getDiv().getBoundingClientRect();
  const sheet=document.getElementById('fnMapBottomSheet');
  const r=sheet?.getBoundingClientRect();
  const covered=r&&r.height&&r.top<map.bottom&&r.bottom>map.top?Math.max(0,map.bottom-Math.max(map.top,r.top)):0;
  const top=Math.min(96,Math.max(12,Math.floor((map.height-covered)*.28)));
  const bottom=Math.min(Math.max(0,map.height-top-32),covered+40);
  const side=Math.min(48,Math.max(8,map.width/8));
  return {top:Math.round(top),bottom:Math.round(bottom),left:Math.round(side),right:Math.round(side)};
}
function fnFitThreePoints(bike,restaurant,customer){
  if(!fnLiveMap)return;
  const pts=[bike,restaurant,customer].filter(Boolean);
  if(!pts.length)return;
  const bounds=new google.maps.LatLngBounds();
  pts.forEach(p=>bounds.extend(fnGooglePoint(p)));
  if(fnMapRouteKey)fnMapRoutePoints.forEach(p=>bounds.extend(p));
  if(fnMapCurrentOrder?.delivery_boy_mobile_number)fnLiveMap.fitBounds(bounds,fnTripPadding());
  else if(pts.length>1){fnLiveMap.fitBounds(bounds,70);if((fnLiveMap.getZoom()||0)>16)fnLiveMap.setZoom(16);}
}
function fnFitActiveTrip(){
  if(!fnLiveMap||!isOnline||!fnMapCurrentOrder||!fnMapCurrentOrder.delivery_boy_mobile_number||!fnMapFollowing)return;
  const stage=fnOrderStage(fnMapCurrentOrder);if(!stage)return;
  fnFitThreePoints(fnMapLastBike,stage==='restaurant'?fnRestaurantPoint(fnMapCurrentOrder,fnMapRestaurantRow):null,fnCustomerPoint(fnMapCurrentOrder));
}
let fnTripFitTimer,fnMapWasAssigned=false;
function fnScheduleTripFit(){
  clearTimeout(fnTripFitTimer);
  fnTripFitTimer=setTimeout(fnFitActiveTrip,80);
}

async function fnUpdateRoute(bike,destination){
  if(!bike||!destination||!fnLiveMap||fnDeviceLocationOff)return;
  const key=fnMapStage+'|'+destination.join(',')+'|'+Math.round(bike[0]*10000)+','+Math.round(bike[1]*10000);
  if(key===fnMapRouteKey||(fnRouteLine&&Date.now()-fnMapLastRouteAt<12000))return;
  fnMapLastRouteAt=Date.now();const stage=fnMapStage;
  if(!fnDirectionsService)fnDirectionsService=new google.maps.DirectionsService();
  try{
    const result=await fnDirectionsService.route({origin:fnGooglePoint(bike),destination:fnGooglePoint(destination),travelMode:google.maps.TravelMode.DRIVING});
    if(fnMapStage!==stage)return;
    const pts=result.routes?.[0]?.overview_path||[];if(!pts.length)return;
    fnRouteLine=fnRemoveMarker(fnRouteLine);
    fnRouteLine=new google.maps.Polyline({path:pts,strokeColor:'#ed4b89',strokeOpacity:.9,strokeWeight:5,map:fnLiveMap});
    fnMapRoutePoints=pts;fnMapRouteKey=key;fnScheduleTripFit();
  }catch(e){console.warn('Google Maps driving route unavailable. Check Directions API and billing:',e)}
}
function fnRenderOrderMap(order,row,bike){
  if(!fnLiveMap)return;
  const stage=fnOrderStage(order),restaurant=fnRestaurantPoint(order,row),customer=fnCustomerPoint(order),orderId=String(order?.order_id||'');
  if(!order||!stage){fnRestaurantMarker=fnRemoveMarker(fnRestaurantMarker);fnCustomerMarker=fnRemoveMarker(fnCustomerMarker);fnRouteLine=fnRemoveMarker(fnRouteLine);fnMapStage='';fnMapRouteKey='';fnMapLastOrderId='';fnMapWasAssigned=false;return}
  const changed=fnMapStage!==stage||fnMapLastOrderId!==orderId;
  const assignedNow=Boolean(order.delivery_boy_mobile_number);
  if(assignedNow&&!fnMapWasAssigned){fnMapFollowing=true;fnScheduleTripFit();}
  fnMapWasAssigned=assignedNow;
  if(changed){fnRouteLine=fnRemoveMarker(fnRouteLine);fnMapRoutePoints=[];fnMapRouteKey='';fnMapLastRouteAt=0}
  fnMapStage=stage;fnMapLastOrderId=orderId;
  if(changed)fnCloseAddressPopup();
  fnSetRestaurant(stage==='restaurant'?restaurant:null,fnRestaurantImage(order,row),fnRestaurantAddress(order,row));
  fnSetCustomer(customer,fnCustomerAddress(order));
  if(changed){fnMapFollowing=true;fnFitThreePoints(bike||fnMapLastBike,stage==='restaurant'?restaurant:null,customer);fnScheduleTripFit();}
  const target=stage==='restaurant'?restaurant:customer;if(bike&&target)fnUpdateRoute(bike,target);
  if(!restaurant&&stage==='restaurant')console.warn('Missing restaurant coordinates in patnersfoodnati/order');
}
async function fnRefreshMapData(){
  if(fnMapBusy||!isOnline||!partnerId||!getClient()||!fnLiveMap)return;fnMapBusy=true;
  const dutyGeneration=fnMapDutyGeneration;
  try{
    const db=getClient(),gps=await db.from(TABLE).select('delivery_boy_location').eq('id',partnerId).maybeSingle();if(gps.error)throw gps.error;
    if(!isOnline||dutyGeneration!==fnMapDutyGeneration)return;
    const bike=fnCoordinates(gps.data?.delivery_boy_location);if(bike)fnMoveBike(bike);
    let order=fnMapCurrentOrder,row=fnMapRestaurantRow;
    if(partnerMobile&&Date.now()-fnMapOrderEventAt>10000){
      const lockedId=String(window.foodnatiLockedDisplayOrderId||'');
      if(lockedId){
        const found=await db.from('foodnati_orders').select('*').eq('order_id',lockedId)
          .eq('restaurant_accept_status','accepted')
          .not('order_status','in','("delivered","cancelled")').limit(1);
        if(found.error)throw found.error;
        const candidate=found.data?.[0];
        const assigned=String(candidate?.delivery_boy_mobile_number||'').replace(/\D/g,'').slice(-10);
        if(candidate&&(!assigned||assigned===partnerMobile)){
          order=candidate;
          const d=typeof order.restaurant_details==='string'?JSON.parse(order.restaurant_details||'{}'):order.restaurant_details||{};
          if(d.restaurant_id!=null&&d.restaurant_id!==''){
            const rr=await db.from('patnersfoodnati').select('*').eq('restaurant_id',d.restaurant_id).maybeSingle();
            if(!rr.error)row=rr.data;
          }
        }else{
          order=null;row=null;
          window.foodnatiLockedDisplayOrderId='';
        }
      }else{
        // No independent newest-order selection: the order feed owns display priority.
        order=null;row=null;
      }
    }
    if(!isOnline||dutyGeneration!==fnMapDutyGeneration)return;
    fnMapCurrentOrder=order;fnMapRestaurantRow=row;fnRenderOrderMap(order,row,bike||fnMapLastBike);
  }catch(e){console.warn('Foodnati Google map update:',e.message||e)}finally{fnMapBusy=false}
}
function fnStartMapUpdates(){if(fnMapPollTimer)return;fnRefreshMapData();fnMapPollTimer=setInterval(fnRefreshMapData,5000)}
function fnStopMapUpdates(){clearInterval(fnMapPollTimer);fnMapPollTimer=null;fnDutyZoomPending=true;fnMapDutyGeneration++;fnMapFollowing=true;fnMapAnimation++;}
window.addEventListener('foodnati:order-map-data',event=>{const d=event.detail||{};fnMapOrderEventAt=Date.now();if(d.order&&window.foodnatiLockedDisplayOrderId&&String(d.order.order_id)!==String(window.foodnatiLockedDisplayOrderId))return;fnMapCurrentOrder=d.order||null;fnMapRestaurantRow=d.restaurantRow||null;if(fnLiveMap&&isOnline)fnRenderOrderMap(fnMapCurrentOrder,fnMapRestaurantRow,fnMapLastBike)});
document.addEventListener('foodnati:order-accept',()=>setTimeout(fnRefreshMapData,250));
window.addEventListener('foodnati:order-pickup',()=>setTimeout(fnRefreshMapData,250));
window.addEventListener('foodnati:order-delivered',()=>{fnMapCurrentOrder=null;fnMapRestaurantRow=null;setTimeout(fnRefreshMapData,250)});
function fnMapMessage(message){
  const el=document.getElementById('fnDeliveryLiveMap');if(!el)return;
  let note=document.getElementById('fnGoogleMapDiagnostic');
  if(!note){note=document.createElement('div');note.id='fnGoogleMapDiagnostic';note.style.cssText='position:absolute;z-index:999;top:12px;left:12px;right:12px;padding:12px;border-radius:10px;background:white;color:#333;box-shadow:0 2px 10px #0002;font:13px Poppins,Arial,sans-serif;pointer-events:none';el.appendChild(note)}
  note.textContent=message;
}
function fnEnsureMapLibrary(){
  if(fnGoogleReady())return;
  const scripts=[...document.scripts];
  const script=scripts.find(s=>s.src.includes('maps.googleapis.com/maps/api/js'));
  if(!script){fnMapMessage('Google Maps script missing in index.html. Add Maps JavaScript API script inside <head>.');return}
  if(!script.dataset.fnMapWatched){
    script.dataset.fnMapWatched='1';
    script.addEventListener('load',()=>{if(isOnline)initializeOnlineMap()});
    script.addEventListener('error',()=>fnMapMessage('Google Maps script failed to load. Check internet, API key and allowed website.'));
  }
}
function initializeOnlineMap(){
  const el=document.getElementById('fnDeliveryLiveMap');if(!el)return;
  // Google Maps requires a measurable map container, especially in WebView and hidden tabs.
  if(!el.style.minHeight)el.style.minHeight='280px';
  if(getComputedStyle(el).position==='static')el.style.position='relative';
  fnEnsureMapLibrary();
  if(!fnGoogleReady()){
    if(!fnMapInitializing){
      fnMapInitializing=true;let attempts=0;
      const wait=setInterval(()=>{
        if(!isOnline){clearInterval(wait);fnMapInitializing=false;return}
        if(fnGoogleReady()){clearInterval(wait);fnMapInitializing=false;initializeOnlineMap()}
        else if(++attempts>=100){clearInterval(wait);fnMapInitializing=false;fnMapMessage('Google Maps API not available. Open browser Console: check RefererNotAllowedMapError, BillingNotEnabledMapError or InvalidKeyMapError.');}
      },300);
    }
    return;
  }
  document.getElementById('fnGoogleMapDiagnostic')?.remove();
  try{
    if(!fnLiveMap){
      fnLiveMap=new google.maps.Map(el,{
        center:{lat:16.7545,lng:81.6817},zoom:13,
        disableDefaultUI:true,zoomControl:false,mapTypeControl:false,
        streetViewControl:false,fullscreenControl:false,scaleControl:false,
        rotateControl:false,keyboardShortcuts:false,gestureHandling:'greedy',clickableIcons:false
      });
      fnLiveMap.addListener('click',fnCloseAddressPopup);
      fnLiveMap.addListener('dragstart',()=>{fnMapFollowing=false;fnCloseAddressPopup()});
      window.foodnatiFollowBike=()=>{fnMapFollowing=true;if(fnMapLastBike){if(fnMapCurrentOrder?.delivery_boy_mobile_number)fnFitActiveTrip();else{fnLiveMap.panTo(fnGooglePoint(fnMapLastBike));fnLiveMap.setZoom(17)}}};
    }
    // Force layout after online section becomes visible; no Google Maps resize event needed.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(fnLiveMap&&isOnline&&fnMapLastBike&&fnDutyZoomPending)fnRefreshMapData();
    }));
    fnStartMapUpdates();
  }catch(error){console.error('Foodnati Google Map initialization failed:',error);fnMapMessage('Map initialization failed: '+(error.message||error));}
}

// ==========================================
// FOODNATI ARROW DRAGGABLE MAP SHEET
// ==========================================


// Gentle 4-second bottom-sheet bounce for a newly received order only.
// CSS translate is independent of the sheet's existing drag/expand transform.
let fnNewOrderSheetMotionTimer = null;
function fnStopNewOrderSheetMotion() {
  clearTimeout(fnNewOrderSheetMotionTimer);
  fnNewOrderSheetMotionTimer = null;
  document.getElementById("fnMapBottomSheet")?.classList.remove("fn-new-order-bounce");
}
window.addEventListener("foodnati:new-order-alert", () => {
  const sheet = document.getElementById("fnMapBottomSheet");
  if (!sheet) return;
  fnStopNewOrderSheetMotion();
  // Reflow ensures a new order can start a fresh animation.
  void sheet.offsetWidth;
  sheet.classList.add("fn-new-order-bounce");
  fnNewOrderSheetMotionTimer = setTimeout(fnStopNewOrderSheetMotion, 4000);
});
document.addEventListener("foodnati:order-accept", fnStopNewOrderSheetMotion);
if (!document.getElementById("fnNewOrderBounceStyle")) {
  const style = document.createElement("style");
  style.id = "fnNewOrderBounceStyle";
  style.textContent = `
    @keyframes fnNewOrderSheetBounce {
      0%, 100% { translate: 0 0; }
      50% { translate: 0 -9px; }
    }
    #fnMapBottomSheet.fn-new-order-bounce {
      animation: fnNewOrderSheetBounce .8s ease-in-out 5;
    }
    @media (prefers-reduced-motion: reduce) {
      #fnMapBottomSheet.fn-new-order-bounce { animation: none; }
    }
  `;
  document.head.appendChild(style);
}

function initializeMapBottomSheet() {
  const sheet = document.getElementById("fnMapBottomSheet");
  const handle = document.getElementById("fnMapSheetHandle");
  const content = sheet?.querySelector(".fn-map-sheet-content");

  if (!sheet || !handle || sheet.dataset.ready === "true") return;

  sheet.dataset.ready = "true";
  if(typeof ResizeObserver==='function'){
    const observer=new ResizeObserver(fnScheduleTripFit);
    observer.observe(sheet);
    const map=document.getElementById('fnDeliveryLiveMap');if(map)observer.observe(map);
  }
  sheet.addEventListener('transitionend',fnScheduleTripFit);
  window.addEventListener('resize',fnScheduleTripFit);

  const collapsedHeight = 160;

  let startY = 0;
  let lastDragY = 0;
  let startTranslate = 0;
  let currentTranslate = 0;
  let dragging = false;
  let moved = false;
  let suppressClick = false;
  let dragFromContent = false;

  function maxTranslate() {
    return Math.max(0, sheet.offsetHeight - (sheet.classList.contains("fn-compact-order-sheet") ? Math.min(sheet.offsetHeight, 360) : collapsedHeight));
  }

  function setExpanded(expanded) {
    sheet.classList.toggle("fn-sheet-expanded", expanded);
    if (!expanded && content) content.scrollTop = 0;
    sheet.style.transition = "";
    sheet.style.transform = "";

    fnScheduleTripFit();
    handle.setAttribute("aria-expanded", String(expanded));
    handle.setAttribute(
      "aria-label",
      expanded ? "Collapse order panel" : "Expand order panel"
    );

    const bottomNav = document.querySelector(
      "#acceptedScreen .accepted-bottom-nav"
    );

    if (bottomNav) {
      bottomNav.classList.remove("fn-bottom-nav-hidden");
    }
  }

  window.addEventListener("foodnati:expand-order-sheet", () => setExpanded(true));
  window.addEventListener("foodnati:collapse-order-sheet", () => setExpanded(false));

  sheet.addEventListener("pointerdown", function(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;

    if (e.target.closest(
      "a, button:not(#fnMapSheetHandle), input, textarea, select, " +
      ".fn-slide-bottom-layer, .fn-slide-track, .fn-slide-thumb"
    )) return;

    const fromHandle = handle.contains(e.target);
    const fromContent = content?.contains(e.target) === true;

    if (!fromHandle && !fromContent) return;

    // Content lo normal scrolling ni allow cheyyi.
    // Sheet drag only handle nunchi start avvali.
    if (fromContent && !fromHandle) return;

    dragging = true;
    moved = false;
    dragFromContent = false;
    startY = lastDragY = e.clientY;

    startTranslate = sheet.classList.contains("fn-sheet-expanded")
      ? 0
      : maxTranslate();

    currentTranslate = startTranslate;
    sheet.style.transition = "none";

    if (e.pointerType === "mouse") {
      sheet.setPointerCapture(e.pointerId);
    }
  });

  sheet.addEventListener("pointermove", function(e) {
    if (!dragging) return;

    lastDragY = e.clientY;
    const delta = e.clientY - startY;

    if (Math.abs(delta) > 6) moved = true;

    currentTranslate = Math.max(
      0,
      Math.min(maxTranslate(), startTranslate + delta)
    );

    sheet.style.transform =
      `translateY(${currentTranslate}px)`;
  });

  function finishDrag(cancelled = false) {
    if (!dragging) return;

    dragging = false;

    if (moved && !cancelled) {
      suppressClick = true;
      if (sheet.dataset.orderStage && sheet.dataset.orderStage !== "accept") {
        const delta = lastDragY - startY;
        if (Math.abs(delta) > 18) setExpanded(delta < 0);
        else setExpanded(sheet.classList.contains("fn-sheet-expanded"));
      } else setExpanded(currentTranslate < maxTranslate() / 2);
    } else {
      sheet.style.transition = "";
      sheet.style.transform = "";
    }
  }

  sheet.addEventListener("pointerup", () => finishDrag());
  sheet.addEventListener("pointercancel", () => finishDrag(true));

  handle.addEventListener("click", function(e) {
    if (suppressClick) {
      e.preventDefault();
      suppressClick = false;
      return;
    }

    setExpanded(
      !sheet.classList.contains("fn-sheet-expanded")
    );
  });

  // Scroll top lo unnappudu downward swipe chesthe collapse.
  // Normal order details scroll unchanged.
  if (content) {
    let touchStartY = 0;
    let touchStartScroll = 0;

    content.addEventListener("touchstart", function(e) {
      if (e.target.closest(".fn-slide-bottom-layer")) return;

      touchStartY = e.touches[0].clientY;
      touchStartScroll = content.scrollTop;
    }, { passive: true });

    content.addEventListener("touchend", function(e) {
      if (!sheet.classList.contains("fn-sheet-expanded")) {
        if (sheet.dataset.orderStage && sheet.dataset.orderStage !== "accept" && e.changedTouches[0].clientY - touchStartY < -65) setExpanded(true);
        return;
      }
      if (touchStartScroll > 1) return;
      if (content.scrollTop > 1) return;

      const distance =
        e.changedTouches[0].clientY - touchStartY;

      if (distance > 85) {
        setExpanded(false);
      }
    }, { passive: true });
  }

  setExpanded(false);
}

  // ==========================================
  // HOME / EARNINGS / PROFILE
  // ==========================================

  function showAcceptedPage(page) {
    const pages = {
      home: "acceptedHomePage",
      earnings: "acceptedEarningsPage",
      profile: "acceptedProfilePage"
    };

    const selectedPage =
      pages[page] ? page : "home";

    Object.entries(pages).forEach(
      ([key, id]) => {
        const element =
          document.getElementById(id);

        if (!element) {
          console.error(
            "Missing accepted page:",
            id
          );
          return;
        }

        const active =
          key === selectedPage;

        element.classList.toggle(
          "active",
          active
        );

        element.style.setProperty(
          "display",
          active ? "flex" : "none",
          "important"
        );
      }
    );

    document.querySelectorAll(
      "#acceptedScreen .bottom-nav-item"
    ).forEach(button => {
      const active =
        button.dataset.page ===
        selectedPage;

      button.classList.toggle(
        "active",
        active
      );
    });

    console.log(
      "Accepted page opened:",
      selectedPage
    );
  }

  // ==========================================
  // BOTTOM NAVIGATION
  // ==========================================

  function initBottomNavigation() {
    const screen =
      document.getElementById(
        "acceptedScreen"
      );

    if (!screen) {
      console.error(
        "acceptedScreen not found"
      );
      return;
    }

    screen.addEventListener(
      "click",
      event => {
        const button =
          event.target.closest(
            ".bottom-nav-item"
          );

        if (
          !button ||
          !screen.contains(button)
        ) {
          return;
        }

        event.preventDefault();

        showAcceptedPage(
          button.dataset.page ||
          "home"
        );
      }
    );

    showAcceptedPage("home");
  }

  // ==========================================
  // PROFILE OPTIONS
  // ==========================================


  async function profileLogout(button) {
    if (profileLogoutBusy) return;
    const dutyMessage = "You are currently on duty. Please go offline before logging out.";
    if (isOnline) { showLocationToast(dutyMessage); return; }
    if (isSaving || locationRequestPending || !partnerId) {
      showLocationToast("Please wait until your duty status is confirmed. Try again.");
      return;
    }
    profileLogoutBusy = true;
    const original = button.innerHTML;
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    button.innerHTML = '<span class="spinner" style="width:18px;height:18px;border-color:currentColor;border-right-color:transparent;vertical-align:middle" aria-label="Logging out"></span>';
    updateStatus();
    try {
      const data = await getPartnerRecord();
      if (isOnline || normalizeHistory(data[COLUMN]).is_online) {
        showLocationToast(dutyMessage);
        return;
      }
      if (await hasActiveAssignedOrder()) {
        showLocationToast("Please complete your current order before logging out.");
        return;
      }
      stopNativeTracking();
      if (typeof window.foodnatiFirebaseLogout === "function") {
        await window.foodnatiFirebaseLogout();
      } else {
        const fb = window.firebase;
        const app = fb?.apps?.find(a => a.name === "foodnati-delivery-otp") || (fb?.apps?.length === 1 ? fb.apps[0] : null);
        if (!app || typeof app.auth !== "function") throw new Error("Firebase auth unavailable");
        await app.auth().signOut();
      }
      if (typeof window.foodnatiClearDraft === "function") await window.foodnatiClearDraft();
      localStorage.clear();
      sessionStorage.clear();
      window.location.reload();
    } catch (error) {
      console.error("Profile logout failed:", error);
      showLocationToast("Unable to log out. Please check your connection and try again.");
    } finally {
      profileLogoutBusy = false;
      button.disabled = false;
      button.removeAttribute("aria-busy");
      button.innerHTML = original;
      updateStatus();
    }
  }

  function initProfileButtons() {
    const profilePage =
      document.getElementById(
        "acceptedProfilePage"
      );

    if (!profilePage) return;

    profilePage.addEventListener(
      "click",
      event => {
        const option =
          event.target.closest(
            "[data-profile-action]"
          );

        if (!option) return;

        const action =
          option.dataset.profileAction;

        if (action === "logout") {
          event.preventDefault();
          profileLogout(option);
          return;
        }

        console.log(
          "Profile option selected:",
          action
        );

        // Attendance, Report and KM pages
        // will be connected separately.
      }
    );

    // Logout button exists in HTML.
    // Connect it to your existing
    // verified-session logout handler.
  }

  // ==========================================
  // LOCATION CONSENT + NATIVE BACKGROUND GPS
  // ==========================================
  // The native Android foreground service performs background GPS tracking.
  // This JS only requests consent and starts/stops that native service.

  // Small non-blocking toast, automatically disappears after 5 seconds.
  let locationToastTimer = null;
  let locationSettingsPending = false;
  let locationDeniedPreviously = false;
  function showLocationToast(message) {
    let toast = document.getElementById("fnLocationToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "fnLocationToast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      Object.assign(toast.style, {
        position: "fixed", left: "50%", bottom: "calc(30px + env(safe-area-inset-bottom))",
        transform: "translateX(-50%)", background: "#252525", color: "#fff",
        borderRadius: "12px", padding: "12px 18px", fontSize: "13px",
        fontFamily: "Poppins, Arial, sans-serif", textAlign: "center",
        width: "max-content", maxWidth: "calc(100vw - 36px)", boxSizing: "border-box",
        boxShadow: "0 5px 20px rgba(0,0,0,.18)", zIndex: "2147483647",
        opacity: "0", pointerEvents: "none", transition: "opacity .2s ease"
      });
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.opacity = "1";
    clearTimeout(locationToastTimer);
    locationToastTimer = setTimeout(() => { toast.style.opacity = "0"; }, 5000);
  }

  // Native upload health: display only if partner is online and uploads fail/stall.
  const GPS_FAILURE_MS = 30000;
  let gpsLastSuccess = 0;
  let gpsWasHidden = document.hidden;
  let gpsActualError = "";
  let gpsActualErrorAt = 0;
  let gpsMonitorStarted = Date.now();
  let gpsRetryPending = false;
  let gpsRetryTimer = null;
  let gpsSuccessTimer = null;
  let fnDeviceLocationOff = false;
  let fnGpsResumeInProgress = false;
  let fnGpsRestartTimer = null;
  let fnGpsOffPromptTimer = null;
  let fnGpsLastStart = 0;
  let fnGpsLastStartPartner = null;
  async function restartGpsAfterLocationOn(force = false) {
    if (!partnerId || !isOnline || fnDeviceLocationOff || fnGpsResumeInProgress) return;
    if (typeof window.FoodnatiAndroid?.startOnlineTracking !== "function") return;
    if (!force && fnGpsLastStartPartner === String(partnerId) && Date.now() - fnGpsLastStart < 5000) return;
    fnGpsResumeInProgress = true;
    try {
      const client = getClient();
      const jwt = (await client?.auth?.getSession?.())?.data?.session?.access_token || "";
      if (!partnerId || !isOnline || fnDeviceLocationOff) return;
      gpsMonitorStarted = Date.now();
      // Starting an already running Android Service refreshes its GPS request;
      // do not stop/start it in a race.
      window.FoodnatiAndroid.startOnlineTracking(String(partnerId), jwt);
      fnGpsLastStart = Date.now();
      fnGpsLastStartPartner = String(partnerId);
    } catch (error) {
      console.error("GPS auto-resume failed:", error);
      showGpsRetrySheet();
    } finally {
      fnGpsResumeInProgress = false;
    }
  }
  let fnGpsAssignedId = "";
  function fnGpsActiveOrder() {
    const o = fnMapCurrentOrder;
    return Boolean(fnGpsAssignedId || (o && partnerMobile &&
      String(o.delivery_boy_mobile_number || "").replace(/\D/g, "").slice(-10) === partnerMobile && fnOrderStage(o)));
  }
  function fnGpsBannerLayout() {
    const overlay = document.getElementById("fnLocationOverlay");
    if (!overlay) return;
    const active = isOnline && fnGpsActiveOrder() && (overlay.dataset.gpsRetry === "1" || overlay.dataset.locationMode === "device" || overlay.dataset.locationMode === "settings");
    overlay.classList.toggle("fn-gps-banner", Boolean(active));
    if (active) {
      const nav = toggle?.closest("header, nav, .accepted-top-nav, .accepted-navbar, .accepted-topbar, .accepted-top-bar") || statusContainer;
      const bottom = nav?.getBoundingClientRect().bottom;
      overlay.style.setProperty("--fn-gps-top", Number.isFinite(bottom) && bottom > 0 ? bottom + "px" : "calc(env(safe-area-inset-top) + 60px)");
    }
  }
  document.addEventListener("foodnati:order-accept", e => { fnGpsAssignedId = String(e.detail?.orderId || ""); fnGpsBannerLayout(); });
  window.addEventListener("foodnati:order-map-data", e => {
    const o = e.detail?.order;
    if (!o) fnGpsAssignedId = "";
    else if (String(o.delivery_boy_mobile_number || "").replace(/\D/g, "").slice(-10) === partnerMobile && fnOrderStage(o)) fnGpsAssignedId = String(o.order_id);
    else if (String(o.order_id) !== fnGpsAssignedId) fnGpsAssignedId = "";
    fnGpsBannerLayout();
  });
  window.addEventListener("foodnati:order-delivered", () => { fnGpsAssignedId = ""; });
  window.addEventListener("resize", fnGpsBannerLayout);
  const fnGpsMapArt = `<div class="fn-gps-map-art" aria-hidden="true"><svg viewBox="0 0 80 80" class="fn-gps-moving-map"><rect width="80" height="80" fill="#e3ebd9"/><path d="M0 15L80 48M0 62L80 8M25 0L40 80M65 0L70 80" stroke="white" stroke-width="8" fill="none"/><rect x="5" y="27" width="16" height="19" rx="3" fill="#b8d7b0"/></svg><span class="fn-gps-wave"></span><span class="fn-gps-wave fn-gps-wave-two"></span><i class="fa-solid fa-location-dot"></i></div>`;
  function showGpsRetrySheet() {
    if (!partnerId || !isOnline || locationRequestPending || fnDeviceLocationOff || document.hidden) return;
    if (Date.now() - Math.max(gpsLastSuccess, gpsMonitorStarted) < GPS_FAILURE_MS) return;
    ensureLocationSheet();
    const overlay = document.getElementById("fnLocationOverlay");
    const card = overlay?.querySelector(".fn-location-card");
    if (!overlay || !card) return;
    // Preserve the device-location / permission sheet when it is already open.
    if (overlay.classList.contains("fn-visible") && !overlay.dataset.gpsRetry) return;
    if (overlay.dataset.gpsRetry === "1" && overlay.classList.contains("fn-visible")) { fnGpsBannerLayout(); return; }
    overlay.dataset.gpsRetry = "1";
    delete overlay.dataset.locationMode;
    card.innerHTML = `
      ${fnGpsMapArt}
      <div class="fn-location-handle"></div>
      <div class="fn-gps-original-art" style="width:100%;display:flex;justify-content:center;align-items:center;margin:4px 0 16px;overflow:hidden">
        <img src="loca.png" alt="Location" style="display:block;width:100%;max-width:420px;height:150px;object-fit:contain;object-position:center">
      </div>
      <div style="width:100%;text-align:center;margin:0 0 22px">
        <h3 style="margin:0 0 7px;font-size:18px;font-weight:600">Location not sending</h3>
        <p style="margin:0;font-size:13px;line-height:1.6">Unable to update live location.</p>
      </div>
      <button type="button" id="fnGpsRetryButton" style="background:#11884a;color:#fff">Retry</button>`;
    card.querySelector("#fnGpsRetryButton").addEventListener("click", retryGpsUpload);
    overlay.classList.add("fn-visible");
    fnGpsBannerLayout();
  }
  async function retryGpsUpload() {
    if (gpsRetryPending || !partnerId || !isOnline) return;
    if (fnDeviceLocationOff) { showLocationSheet("device"); return; }
    gpsRetryPending = true;
    gpsActualError = "";
    const btn = document.getElementById("fnGpsRetryButton");
    if (btn) { btn.disabled = true; btn.innerHTML = '<span style="display:inline-block;width:17px;height:17px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;animation:fnGpsSpin .7s linear infinite"></span>'; }
    if (!document.getElementById("fnGpsSpinStyle")) {
      const s=document.createElement("style");s.id="fnGpsSpinStyle";s.textContent="@keyframes fnGpsSpin{to{transform:rotate(360deg)}}";document.head.appendChild(s);
    }
    try {
      // Force a fresh native service START command even if the previous start was recent.
      await restartGpsAfterLocationOn(true);
      clearTimeout(gpsRetryTimer);
      gpsRetryTimer = setTimeout(() => {
        if (!gpsRetryPending) return;
        gpsRetryPending = false;
        const retry = document.getElementById("fnGpsRetryButton");
        if (retry) { retry.disabled = false; retry.textContent = "Retry"; }
      }, 15000);
    } catch(e) {
      gpsRetryPending = false;
      if (btn) { btn.disabled = false; btn.textContent = "Retry"; }
      console.error("GPS retry failed",e);
    }
  }
  window.foodnatiNativeGpsSaved = function() {
    gpsLastSuccess = Date.now(); gpsMonitorStarted = gpsLastSuccess;
    if (isOnline) fnRefreshMapData();
    gpsActualError = ""; gpsActualErrorAt = 0;
    if (gpsRetryPending || document.getElementById("fnLocationOverlay")?.dataset.gpsRetry === "1") {
      gpsRetryPending = false;
      clearTimeout(gpsRetryTimer);
      const btn = document.getElementById("fnGpsRetryButton");
      if (btn) { btn.disabled = true; btn.textContent = "Connected"; }
      clearTimeout(gpsSuccessTimer);
      gpsSuccessTimer = setTimeout(() => {
        const overlay=document.getElementById("fnLocationOverlay");
        if (overlay?.dataset.gpsRetry === "1") { delete overlay.dataset.gpsRetry; hideLocationSheet(); }
      }, 950);
    }
  };
  setInterval(() => {
    fnGpsBannerLayout();
    if (!isOnline && document.getElementById("fnLocationOverlay")?.dataset.gpsRetry === "1") hideLocationSheet();
    if (!partnerId || !isOnline || fnDeviceLocationOff || fnGpsResumeInProgress) { gpsMonitorStarted = Date.now(); return; }
    const last = Math.max(gpsLastSuccess, gpsMonitorStarted);
    if (!document.hidden && Date.now() - last >= GPS_FAILURE_MS) showGpsRetrySheet();
  }, 2000);

  function ensureLocationSheet() {
    if (document.getElementById("fnLocationOverlay")) return;

    const style = document.createElement("style");
    style.id = "fnLocationSheetStyles";
    style.textContent = `
      #fnLocationOverlay {
        position: fixed; inset: 0; z-index: 2147483000;
        display: none; align-items: flex-end; justify-content: center;
        background: rgba(0,0,0,.48); font-family: Poppins, Arial, sans-serif;
      }
      #fnLocationOverlay.fn-visible { display: flex; }
      #fnLocationOverlay .fn-location-card {
        width: 100%; max-width: 520px; box-sizing: border-box;
        padding: 14px 24px calc(24px + env(safe-area-inset-bottom));
        border-radius: 24px 24px 0 0; background: #fff;
        text-align: center; color: #171717;
        animation: fnLocationSlide .25s ease-out;
      }
      #fnLocationOverlay .fn-location-handle {
        width: 44px; height: 5px; border-radius: 9px;
        background: #d7d7d7; margin: 0 auto 22px;
      }
      #fnLocationOverlay .fn-location-symbol {
        display: flex; align-items: center; justify-content: center;
        margin-bottom: 14px;
      }
      #fnLocationOverlay .fn-location-image {
        width: 100px; height: 100px; object-fit: contain;
      }
      #fnLocationOverlay h3 { margin: 0 0 10px; font-size: 20px; font-weight: 600; }
      #fnLocationOverlay p { margin: 0 0 22px; font-size: 13px; line-height: 1.75; color: #606060; }
      #fnLocationOverlay button {
        display: block; width: 100%; height: 48px; border: 0;
        border-radius: 12px; font: 600 14px Poppins, Arial, sans-serif;
        cursor: pointer;
      }
      #fnLocationAllow { background: #11884a; color: #fff; }
      #fnLocationCancel { background: #f3f3f3; color: #333; margin-top: 10px; }
      #fnLocationOverlay .fn-settings-layout { display:flex; align-items:center; gap:16px; text-align:left; margin:12px 0 22px; }
      #fnLocationOverlay .fn-settings-picture { flex:0 0 43%; width:43%; max-height:220px; object-fit:contain; }
      #fnLocationOverlay .fn-settings-steps { flex:1; min-width:0; }
      #fnLocationOverlay .fn-settings-title { font-size:20px; line-height:1.35; margin:0 0 18px; text-align:center; width:100%; font-weight:600; }
      #fnLocationOverlay .fn-settings-step { font-size:13px; line-height:1.7; color:#252525; margin:6px 0; font-weight:500; }
      #fnLocationOverlay .fn-settings-arrow { color:#888; padding:0 4px; }
      #fnLocationOverlay #fnLocationSettings { background:#11884a; color:#fff; }
      #fnLocationOverlay .fn-location-image { width:100px; height:100px; object-fit:contain; }
      .fn-gps-map-art {display:none}
      #fnLocationOverlay.fn-gps-banner {inset:var(--fn-gps-top,60px) 0 auto; background:transparent; pointer-events:none; align-items:flex-start; z-index:2147483000}
      #fnLocationOverlay.fn-gps-banner .fn-location-card {pointer-events:auto; max-width:none; border-radius:0; padding:10px 12px; background:#fff5e5; display:flex; align-items:center; gap:10px; text-align:left; animation:none; box-shadow:0 2px 5px #0001}
      #fnLocationOverlay.fn-gps-banner .fn-location-handle, #fnLocationOverlay.fn-gps-banner .fn-gps-original-art, #fnLocationOverlay.fn-gps-banner .fn-settings-layout, #fnLocationOverlay.fn-gps-banner #fnLocationCancel {display:none!important}
      #fnLocationOverlay.fn-gps-banner .fn-location-card > div:not(.fn-gps-map-art):not(.fn-location-handle):not(.fn-gps-original-art):not(.fn-settings-layout) {flex:1; min-width:0; width:auto!important; text-align:left!important; margin:0!important}
      #fnLocationOverlay.fn-gps-banner h3 {font-size:14px!important; margin:0 0 4px!important; text-align:left; flex:1; width:auto}
      #fnLocationOverlay.fn-gps-banner p {font-size:11px!important; color:#806d54; margin:0!important}
      #fnLocationOverlay.fn-gps-banner button {width:auto; min-width:65px; height:36px; padding:0 12px; border-radius:8px; font-size:12px; flex-shrink:0}
      #fnLocationOverlay.fn-gps-banner .fn-gps-map-art {display:block; position:relative; width:54px; height:54px; flex:0 0 54px; border-radius:50%; overflow:hidden; background:#e3ebd9}
      .fn-gps-moving-map {position:absolute; width:80px; height:80px; left:-13px; top:-13px; animation:fnGpsMapMove 5s ease-in-out infinite}
      .fn-gps-map-art i {position:absolute; left:0; right:0; top:10px; text-align:center; color:#11884a; font-size:25px; filter:drop-shadow(0 1px 1px white)}
      .fn-gps-wave {position:absolute; left:17px; top:34px; width:20px; height:9px; border:1.5px solid #11884a; border-radius:50%; animation:fnGpsWave 1.5s infinite}
      .fn-gps-wave-two {animation-delay:.5s}
      @keyframes fnGpsMapMove {0%,100%{transform:translate(-8px,-8px)}50%{transform:translate(8px,8px)}}
      @keyframes fnGpsWave {from{transform:scale(.5);opacity:.9}to{transform:scale(1.5);opacity:0}}
      @media(prefers-reduced-motion:reduce){.fn-gps-moving-map,.fn-gps-wave{animation:none}}
      @keyframes fnLocationSlide {
        from { transform: translateY(100%); }
        to { transform: translateY(0); }
      }
    `;
    document.head.appendChild(style);

    const overlay = document.createElement("div");
    overlay.id = "fnLocationOverlay";
    overlay.innerHTML = `
      <section class="fn-location-card" role="dialog" aria-modal="true"
               aria-labelledby="fnLocationTitle">
        <div class="fn-location-handle"></div>
        <div class="fn-location-symbol">
  <img src="loc.png" alt="Location" class="fn-location-image">
</div>
        <h3 id="fnLocationTitle">Allow Location Access</h3>
        <p>
          Foodnati uses your location to assign nearby orders and track
          deliveries while you're online, even when the app is minimized
          or your screen is locked. A tracking notification will be shown.
          Tracking stops when you go offline.
        </p>
        <button type="button" id="fnLocationAllow">Allow Location</button>
        <button type="button" id="fnLocationCancel">Not Now</button>
      </section>`;
    document.body.appendChild(overlay);

    document.getElementById("fnLocationCancel")
      .addEventListener("click", hideLocationSheet);
    document.getElementById("fnLocationAllow")
      .addEventListener("click", requestNativeTracking);
    overlay.addEventListener("click", event => {
      if (event.target === overlay) hideLocationSheet();
    });
  }

  function showLocationSheet(mode = "permission") {
    ensureLocationSheet();
    const overlay = document.getElementById("fnLocationOverlay");
    const card = overlay?.querySelector(".fn-location-card");
    if (!overlay || !card) return;

    delete overlay.dataset.gpsRetry;
    overlay.dataset.locationMode = mode;
    if (mode === "device") {
      card.innerHTML = `
        <div class="fn-location-handle"></div>
        <h3 id="fnLocationTitle" class="fn-settings-title">Enable Location Access</h3>
        <div class="fn-settings-layout">
          <img src="loc2.png" alt="Enable device location" class="fn-settings-picture">
          <div class="fn-settings-steps">
            <div class="fn-settings-step">1. Tap <strong>Go to Settings</strong></div>
            <div class="fn-settings-step">2. Turn <strong>Device Location ON</strong></div>
            <div class="fn-settings-step">3. Return to Foodnati to go online</div>
          </div>
        </div>
        <button type="button" id="fnLocationSettings">Go to Settings</button>
        <button type="button" id="fnLocationCancel">Not Now</button>`;
      card.querySelector("#fnLocationSettings").addEventListener("click", () => {
        if (typeof window.FoodnatiAndroid?.openDeviceLocationSettings === "function") {
          locationRequestPending = true;
          hideLocationSheet();
          window.FoodnatiAndroid.openDeviceLocationSettings();
        } else showLocationToast("Please update the Foodnati Partner app.");
      });
    } else if (mode === "settings") {
      card.innerHTML = `
        <div class="fn-location-handle"></div>
        <h3 id="fnLocationTitle" class="fn-settings-title">Enable Location Access</h3>
        <div class="fn-settings-layout">
          <img src="loc.png" alt="How to enable location permission" class="fn-settings-picture">
          <div class="fn-settings-steps">
            <div class="fn-settings-step">1. Open <strong>Settings</strong></div>
            <div class="fn-settings-step">2. Tap <strong>App permissions</strong></div>
            <div class="fn-settings-step">3. Select <strong>Location</strong></div>
            <div class="fn-settings-step">4. Choose <strong>Allow all the time</strong> if available</div>
          </div>
        </div>
        <button type="button" id="fnLocationSettings">Go to Settings</button>
        <button type="button" id="fnLocationCancel">Not Now</button>`;
      card.querySelector("#fnLocationSettings").addEventListener("click", () => {
        if (typeof window.FoodnatiAndroid?.openLocationSettings === "function") {
          locationSettingsPending = true;
          locationRequestPending = true;
          hideLocationSheet();
          window.FoodnatiAndroid.openLocationSettings();
        } else {
          showLocationToast("Update the Foodnati Partner app to open location settings.");
        }
      });
    } else {
      card.innerHTML = `
        <div class="fn-location-handle"></div>
        <div class="fn-location-symbol"><img src="loc.png" alt="Location" class="fn-location-image"></div>
        <h3 id="fnLocationTitle">Allow Location Access</h3>
        <p>Foodnati uses your location for nearby orders and deliveries while you're online, including when the app is minimized. A tracking notification will appear. Tracking stops when you go offline.</p>
        <button type="button" id="fnLocationAllow">Allow Location</button>
        <button type="button" id="fnLocationCancel">Not Now</button>`;
      card.querySelector("#fnLocationAllow").addEventListener("click", requestNativeTracking);
    }
    card.querySelector("#fnLocationCancel").addEventListener("click", hideLocationSheet);
    if (mode === "device" || mode === "settings") card.insertAdjacentHTML("afterbegin", fnGpsMapArt);
    overlay.classList.add("fn-visible");
    fnGpsBannerLayout();
  }

  // Show the existing device-location sheet only when an online partner
  // turns Android Location OFF while using the app.
  window.foodnatiDeviceLocationChanged = function(enabled) {
    window.foodnatiGpsDeviceOff = enabled === false;
    if (!partnerId || !isOnline) return;
    const wasOff = fnDeviceLocationOff;
    fnDeviceLocationOff = !enabled;
    if (!enabled) {
      clearTimeout(fnGpsRestartTimer);
      clearTimeout(fnGpsOffPromptTimer);
      fnGpsLastStart = 0;
      fnGpsLastStartPartner = null;
      clearTimeout(gpsRetryTimer);
      clearTimeout(gpsSuccessTimer);
      gpsRetryPending = false;
      // Device OFF has priority over upload-failure Retry sheet.
      if (!locationRequestPending) {
        fnGpsOffPromptTimer = setTimeout(() => {
          if (fnDeviceLocationOff && isOnline && partnerId && !locationRequestPending) showLocationSheet("device");
        }, 1000);
      }
      // Native service stops GPS updates while the device switch is OFF.
      try { window.FoodnatiAndroid?.stopLocationTracking?.(); }
      catch (error) { console.warn("GPS stop on device OFF:", error); }
    } else {
      clearTimeout(fnGpsOffPromptTimer);
      locationRequestPending = false;
      const overlay = document.getElementById("fnLocationOverlay");
      if (overlay?.classList.contains("fn-visible") &&
          overlay.querySelector("#fnLocationSettings") &&
          overlay.querySelector('img[src="loc2.png"]')) {
        hideLocationSheet();
      }
      // Resume automatically after Android Location is switched back ON.
      clearTimeout(fnGpsRestartTimer);
      if (wasOff || fnGpsLastStartPartner !== String(partnerId) || Date.now() - Math.max(gpsLastSuccess, gpsMonitorStarted) >= GPS_FAILURE_MS) {
        fnGpsRestartTimer = setTimeout(() => restartGpsAfterLocationOn(true), 350);
      }
    }
  };

  function hideLocationSheet() {
    document.getElementById("fnLocationOverlay")?.classList.remove("fn-visible");
  }

  // Native Kotlin GPS only: no navigator.geolocation or WebView permission.
  function stopNativeTracking() {
    try { window.FoodnatiAndroid?.stopLocationTracking?.(); }
    catch (e) { console.warn("Native stop failed", e); }
  }

  function requestNativeTracking() {
    if (locationRequestPending || isSaving || isOnline || !partnerId) return;
    if (typeof window.FoodnatiAndroid?.requestLocationAndStart !== "function") {
      console.error("Foodnati: Android location bridge missing. Update the app.");
      return;
    }
    locationRequestPending = true;
    updateStatus();
    hideLocationSheet();
    window.FoodnatiAndroid.requestLocationAndStart();
  }

  window.foodnatiNativeGpsError = function(message) {
    console.error("Foodnati GPS: " + String(message));
    gpsActualError = String(message || "Native GPS reported an unspecified error");
    gpsActualErrorAt = Date.now();
    if (partnerId && isOnline && !fnDeviceLocationOff) { showGpsRetrySheet(); }
  };

  // Kotlin calls this ONLY after Android native permission is resolved.
  window.foodnatiNativeLocationResult = async function(granted, reason = "permission") {
    if (!locationRequestPending) return;
    locationRequestPending = false;
    updateStatus();
    if (!granted) {
      if (reason === "device") {
        locationDeniedPreviously = false;
        showLocationSheet("device");
      } else {
        locationDeniedPreviously = true;
        showLocationSheet("settings");
      }
      return;
    }
    hideLocationSheet();
    const dutySaved = await saveStatus(true);
    if (!dutySaved || !isOnline) return;
    // Pass verified row ID to native service; service does the GPS and REST PATCH.
    const client = getClient();
    let jwt = "";
    try { jwt = (await client?.auth?.getSession?.())?.data?.session?.access_token || ""; }
    catch (e) { console.warn("Auth session not available", e); }
    if (typeof window.FoodnatiAndroid?.startOnlineTracking !== "function") { console.error("Foodnati: Native GPS start method missing."); return; }
    window.FoodnatiAndroid.startOnlineTracking(String(partnerId), jwt);
    fnGpsLastStart = Date.now();
    fnGpsLastStartPartner = String(partnerId);
    gpsMonitorStarted = Date.now();
  };

  // Ask Android for the real device Location switch state after a cold start/resume.
  // Kotlin must call foodnatiDeviceLocationChanged(boolean) in response.
  function checkDeviceLocationAfterResume() {
    if (!partnerId || !isOnline) return;
    try {
      if (typeof window.FoodnatiAndroid?.checkDeviceLocation === "function") {
        window.FoodnatiAndroid.checkDeviceLocation();
      } else {
        console.warn("Native checkDeviceLocation bridge missing; update Android app for cold-start GPS check");
      }
    } catch (error) { console.error("Device location check failed:", error); }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { gpsWasHidden = true; return; }
    if (gpsWasHidden) {
      gpsWasHidden = false;
      gpsMonitorStarted = Date.now();
      const overlay = document.getElementById("fnLocationOverlay");
      if (overlay?.dataset.gpsRetry === "1" && !gpsRetryPending) {
        delete overlay.dataset.gpsRetry;
        hideLocationSheet();
      }
    }
    checkDeviceLocationAfterResume();
  });
  window.addEventListener("pageshow", checkDeviceLocationAfterResume);
  window.addEventListener("focus", checkDeviceLocationAfterResume);

  async function hasActiveAssignedOrder() {
    const db = getClient();
    if (!db || !partnerMobile) throw new Error("Cannot verify active orders. Please try again.");
    const { data, error } = await db.from("foodnati_orders")
      .select("order_id")
      .eq("delivery_boy_mobile_number", partnerMobile)
      .not("order_status", "in", '("delivered","cancelled")')
      .limit(1);
    if (error) throw error;
    return Array.isArray(data) && data.length > 0;
  }

  async function handleLocationToggle() {
    if (profileLogoutBusy || isSaving || locationRequestPending || !partnerId) return;
    if (!isOnline) {
      showLocationSheet(locationDeniedPreviously ? "settings" : "permission");
      return;
    }
    const wentOffline = await saveStatus(false);
    if (wentOffline && !isOnline) stopNativeTracking();
  }

  // ==========================================
  // INITIALIZE ACCEPTED SCREEN
  // ==========================================

  function initAcceptedNavbar() {
    if (initialized) return;

    initialized = true;

    toggle =
      document.getElementById(
        "acceptedOnlineToggle"
      );

    statusText =
      document.getElementById(
        "acceptedStatusText"
      );

    statusContainer =
      document.querySelector(
        "#acceptedScreen .accepted-status"
      );

    if (toggle && statusText) {
      toggle.addEventListener(
        "click",
        handleLocationToggle
      );

      updateStatus();

    } else {
      console.warn(
        "ON/OFF toggle elements not found"
      );
    }

    initBottomNavigation();
    initProfileButtons();
    
/* TOP NAV PROFILE CLICK */
const navProfileBtn = document.getElementById("fnNavProfileBtn");

if (navProfileBtn) {
  navProfileBtn.addEventListener("click", function () {
    showAcceptedPage("profile");
  });
}

  }

  // ==========================================
  // VERIFIED PARTNER LOGIN
  // ==========================================

  window.addEventListener(
    "foodnati:delivery-login",
    async event => {
      const detail =
        event.detail || {};

      if (
        !detail.verified ||
        String(
          detail.verificationStatus || ""
        ).trim().toLowerCase() !==
        "accepted"
      ) {
        return;
      }

      partnerId =
        detail.partnerId || null;

      partnerMobile = String(
        detail.mobile || ""
      ).replace(/\D/g, "").slice(-10);

      window.foodnatiVerifiedPartner = {
        id: partnerId,
        mobile: partnerMobile
      };

      // Do not kill tracking on login restoration. Reconcile after loading saved online state.
      isOnline = false;
      locationRequestPending = false;
      nativeTrackingRequested = false;
      fnDeviceLocationOff = false;
      gpsMonitorStarted = Date.now();

      updateStatus();
      showAcceptedPage("home");

      await loadPartnerData();
      if (isOnline) {
        gpsLastSuccess = 0;
        gpsActualError = ""; gpsActualErrorAt = 0;
        gpsMonitorStarted = Date.now();
        checkDeviceLocationAfterResume();
      }
    }
  );

  // ==========================================
  // START
  // ==========================================

  if (
    document.readyState === "loading"
  ) {
    document.addEventListener(
      "DOMContentLoaded",
      initAcceptedNavbar
    );
  } else {
    initAcceptedNavbar();
  }


  // Notification settings bottom sheet. Independent of duty and location.
  (function initNotificationSheet() {
    const native = window.FoodnatiAndroid;
    if (!native || typeof native.checkNotificationStatus !== "function") return;
    let sheet;
    function ensureSheet() {
      if (sheet) return sheet;
      const style = document.createElement("style");
      style.textContent = `
        #fnNotificationOverlay{position:fixed;inset:0;z-index:2147483600;display:none;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.48);font-family:Poppins,Arial,sans-serif}
        #fnNotificationOverlay.fn-visible{display:flex}
        #fnNotificationCard{box-sizing:border-box;width:100%;max-width:520px;background:#fff;border-radius:24px 24px 0 0;padding:14px 24px calc(26px + env(safe-area-inset-bottom));text-align:center;color:#171717}
        #fnNotificationHandle{width:44px;height:5px;border-radius:9px;background:#d7d7d7;margin:0 auto 18px}
        #fnNotificationImage{display:block;width:170px;max-width:65%;height:155px;object-fit:contain;margin:0 auto 14px}
        #fnNotificationHeading{font-size:20px;font-weight:600;line-height:1.4;margin:0 0 24px}
        #fnNotificationSettings{display:block;width:100%;height:48px;border:0;border-radius:12px;background:#11884a;color:#fff;font:600 15px Poppins,Arial,sans-serif;cursor:pointer}
      `;
      document.head.appendChild(style);
      sheet = document.createElement("div");
      sheet.id = "fnNotificationOverlay";
      sheet.innerHTML = `<div id="fnNotificationCard" role="dialog" aria-modal="true" aria-labelledby="fnNotificationHeading"><div id="fnNotificationHandle"></div><img id="fnNotificationImage" src="notification.webp" alt="Notification bell"><h3 id="fnNotificationHeading">Allow Notifications for Alerts</h3><button type="button" id="fnNotificationSettings">Open Settings</button></div>`;
      document.body.appendChild(sheet);
      sheet.querySelector("#fnNotificationSettings").addEventListener("click", () => native.openNotificationSettings?.());
      return sheet;
    }
    window.foodnatiNotificationStatus = function(enabled) {
      ensureSheet().classList.toggle("fn-visible", enabled === false);
    };
    function check() { try { native.checkNotificationStatus(); } catch(e) { console.warn("Notification status check failed", e); } }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", check);
    else check();
    document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
    window.addEventListener("focus", check);
  })();


  // ==========================================
  // ORDER-ACCEPTED CUSTOMER CHAT (ADDITIVE)
  // ==========================================
  function initAcceptedOrderChat() {
    let activeChatOrder = null, chatOpen = false, chatBusy = false;
    let lastMessages = "", lastOrderKey = "";
    const digits = v => String(v ?? "").replace(/\D/g, "").slice(-10);
    const parseChats = v => {
      if (Array.isArray(v)) return v;
      if (typeof v === "string") { try { const a=JSON.parse(v); return Array.isArray(a)?a:[]; } catch (_) {} }
      return [];
    };
    const isAccepted = order => {
      if (!order || !partnerMobile || digits(order.delivery_boy_mobile_number) !== digits(partnerMobile)) return false;
      const status = String(order.order_status || "").toLowerCase().replace(/[\s_-]/g,"");
      if (["delivered","cancelled","canceled","rejected"].includes(status)) return false;
      // Partner chat starts only after this partner accepts the order.
      return String(order.delivery_accept_status || order.delivery_partner_accept_status ||
        order.partner_accept_status || "").toLowerCase() === "accepted" ||
        (String(window.foodnatiLockedDisplayOrderId || "") === String(order.order_id) &&
         String(order.restaurant_accept_status || "").toLowerCase() === "accepted");
    };
    const style = document.createElement("style");
    style.id = "fnPartnerChatStyle";
    style.textContent = `
      #fnPartnerChatCircle{position:fixed;right:18px;bottom:calc(105px + env(safe-area-inset-bottom,0px));z-index:2147483646!important;touch-action:none;user-select:none;width:52px;height:52px;border:0;border-radius:50%;background:#f65391;color:white;box-shadow:0 5px 20px #0003;display:none;align-items:center;justify-content:center;font-size:21px;cursor:pointer}
      #fnPartnerChatCircle.fn-visible{display:flex!important}
      #fnPartnerChatBadge{position:absolute;top:-6px;right:-5px;min-width:19px;height:19px;padding:0 4px;box-sizing:border-box;border-radius:20px;background:#e5244b;color:#fff;border:2px solid white;display:none;align-items:center;justify-content:center;font:700 10px Poppins,Arial,sans-serif}
      #fnPartnerChatBadge.fn-visible{display:flex}
      #fnPartnerChatOverlay{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;z-index:2147483647!important;display:none;background:transparent!important;font-family:Poppins,Arial,sans-serif} #fnPartnerChatOverlay::backdrop{background:rgba(0,0,0,.48)!important}
      #fnPartnerChatOverlay.fn-visible{display:block!important;visibility:visible!important;pointer-events:auto!important}
      #fnPartnerChatPanel{position:fixed!important;top:50%!important;left:50%!important;right:auto!important;bottom:auto!important;transform:translate(-50%,-50%)!important;width:min(440px,90vw)!important;height:80dvh!important;max-height:800px!important;max-width:90vw!important;min-height:280px;background:#fff!important;border-radius:19px;display:flex!important;flex-direction:column;overflow:hidden;box-shadow:0 12px 40px #0003;opacity:1!important;visibility:visible!important;z-index:2147483647!important;animation:fnPartnerChatSmoothOpen .32s cubic-bezier(.2,.85,.2,1) both!important;will-change:clip-path,filter}
      @keyframes fnPartnerChatEnter{from{opacity:.5;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
      @keyframes fnPartnerChatSmoothOpen{0%{clip-path:inset(0 0 100% 0 round 19px);filter:blur(3px)}100%{clip-path:inset(0 0 0 0 round 19px);filter:blur(0)}}
      @media(prefers-reduced-motion:reduce){#fnPartnerChatPanel{animation:none!important}}
      #fnPartnerChatHeader{flex-shrink:0;display:flex;align-items:center;gap:12px;padding:13px 12px;border-bottom:1px solid #eee;background:white}
      #fnPartnerChatBack{border:0;background:transparent;color:#222;font-size:19px;padding:8px;cursor:pointer}
      #fnPartnerChatIdentity{min-width:0;flex:1}
      #fnPartnerChatName{font-size:14px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      #fnPartnerChatMobile{font-size:11px;color:#777;margin-top:2px}
      #fnPartnerChatRespect{font-size:clamp(8px,2.05vw,11px);white-space:nowrap;text-align:center;background:#fff8fb;color:#8c5b70;padding:9px 3px;border-bottom:1px solid #f7e9ef;flex-shrink:0}
      #fnPartnerChatMessages{flex:1;min-height:0;overflow-y:auto;background:#fafafa;padding:14px 12px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}
      .fn-partner-chat-bubble{max-width:82%;border-radius:15px;padding:9px 12px 7px;font-size:12px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}
      .fn-partner-chat-bubble.customer{align-self:flex-start;background:white;border:1px solid #eaeaea;border-bottom-left-radius:4px}
      .fn-partner-chat-bubble.delivery_partner{align-self:flex-end;background:#fce1ec;border-bottom-right-radius:4px}
      .fn-partner-chat-time{display:block;text-align:right;font-size:9px;color:#888;margin-top:4px}
      #fnPartnerChatEmpty{margin:auto;color:#999;font-size:12px;text-align:center}
      #fnPartnerChatError{display:none;padding:5px 12px;font-size:11px;color:#c33}
      #fnPartnerChatForm{flex-shrink:0;display:flex;gap:8px;padding:10px 11px calc(10px + env(safe-area-inset-bottom,0px));border-top:1px solid #eee;background:white}
      #fnPartnerChatInput{flex:1;min-width:0;background:#f7f7f7;border:1px solid #e8e8e8;border-radius:24px;padding:12px 14px;outline:none;font:12px Poppins,Arial,sans-serif}
      #fnPartnerChatSend{width:42px;height:42px;border:0;border-radius:50%;background:#f65391;color:white;font-size:16px;cursor:pointer}
      #fnPartnerChatSend:disabled{opacity:.5}
    `;
    document.head.appendChild(style);
    const button = document.createElement("button");
    button.type="button";button.id="fnPartnerChatCircle";button.setAttribute("aria-label","Chat with customer");
    button.innerHTML='<i class="fa-regular fa-comment-dots" aria-hidden="true"></i>';
    const badge=document.createElement("span");
    badge.id="fnPartnerChatBadge";badge.setAttribute("aria-label","Unread customer messages");button.append(badge);
    const seenKey = order => "foodnati_partner_chat_seen_"+String(partnerId||"")+"_"+String(order?.order_id??order?.id??"");
    function updateBadge(order) {
      if(!order){badge.classList.remove("fn-visible");return;}
      const incoming=parseChats(order.order_chats).filter(m=>m?.sender==="customer");
      let seen=0;try{seen=Number(localStorage.getItem(seenKey(order))||0);}catch(_){}
      const count=Math.max(0,incoming.length-seen);
      badge.textContent=count>99?"99+":String(count);
      badge.classList.toggle("fn-visible",count>0&&!chatOpen);
    }
    function markSeen(order) {
      if(!order)return;
      const count=parseChats(order.order_chats).filter(m=>m?.sender==="customer").length;
      try{localStorage.setItem(seenKey(order),String(count));}catch(_){}
      updateBadge(order);
    }

    const overlay = document.createElement("dialog");
    overlay.id="fnPartnerChatOverlay";
    overlay.innerHTML=`
      <section id="fnPartnerChatPanel" role="dialog" aria-modal="true" aria-label="Customer chat">
        <div id="fnPartnerChatHeader">
          <button id="fnPartnerChatBack" type="button" aria-label="Back"><i class="fa-solid fa-arrow-left"></i></button>
          <div id="fnPartnerChatIdentity"><div id="fnPartnerChatName">Customer</div><div id="fnPartnerChatMobile"></div></div>
        </div>
        <div id="fnPartnerChatRespect">Please respect your customer. Keep the conversation polite.</div>
        <div id="fnPartnerChatMessages"><div id="fnPartnerChatEmpty">No messages yet</div></div>
        <div id="fnPartnerChatError"></div>
        <form id="fnPartnerChatForm"><input id="fnPartnerChatInput" maxlength="1000" autocomplete="off" placeholder="Type a message" aria-label="Type a message"><button id="fnPartnerChatSend" type="submit" aria-label="Send"><i class="fa-solid fa-paper-plane"></i></button></form>
      </section>`;
    document.body.append(button,overlay);
    const panel=overlay.querySelector("#fnPartnerChatPanel");
    const list=overlay.querySelector("#fnPartnerChatMessages");
    const input=overlay.querySelector("#fnPartnerChatInput");
    const error=overlay.querySelector("#fnPartnerChatError");
    const send=overlay.querySelector("#fnPartnerChatSend");
    function render(order) {
      if (!order || !chatOpen) return;
      const loc=order.delivery_location || {};
      overlay.querySelector("#fnPartnerChatName").textContent=String(loc.recipient_name || order.customer_name || "Customer");
      overlay.querySelector("#fnPartnerChatMobile").textContent=String(loc.recipient_phone || order.mobile_number || order.customer_mobile || "");
      const chats=parseChats(order.order_chats);
      const signature=JSON.stringify(chats);
      if (signature===lastMessages) return;
      lastMessages=signature;
      const atBottom=list.scrollHeight-list.scrollTop-list.clientHeight<100;
      list.replaceChildren();
      if (!chats.length) {const empty=document.createElement("div");empty.id="fnPartnerChatEmpty";empty.textContent="No messages yet";list.append(empty);}
      chats.forEach(msg=>{
        if (!msg || typeof msg!=="object") return;
        const bubble=document.createElement("div");
        bubble.className="fn-partner-chat-bubble "+(msg.sender==="delivery_partner"?"delivery_partner":"customer");
        const body=document.createElement("span");body.textContent=String(msg.message ?? "");bubble.append(body);
        if(msg.sent_at){const time=document.createElement("small");time.className="fn-partner-chat-time";const d=new Date(msg.sent_at);if(!Number.isNaN(d.getTime()))time.textContent=d.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});bubble.append(time);}
        list.append(bubble);
      });
      if(atBottom)list.scrollTop=list.scrollHeight;
    }
    function close() {chatOpen=false;overlay.classList.remove("fn-visible");try{if(overlay.open)overlay.close();}catch(_){}overlay.style.display="none";error.style.display="none";updateBadge(activeChatOrder);}
    function openChat(){
      chatOpen=true;lastMessages="";
      overlay.classList.add("fn-visible");
      try { if(!overlay.open && typeof overlay.showModal==="function") overlay.showModal(); else if(!overlay.open) overlay.setAttribute("open",""); } catch(e) { console.warn("Chat dialog:",e); overlay.setAttribute("open",""); }
      overlay.style.display="block";
      // Keep the inner chat panel visible even if app-wide CSS overrides it.
      panel.style.animation="none";
      void panel.offsetWidth;
      panel.style.removeProperty("animation");
      panel.style.setProperty("display","flex","important");
      panel.style.setProperty("position","fixed","important");
      panel.style.setProperty("top","50%","important");
      panel.style.setProperty("left","50%","important");
      panel.style.setProperty("right","auto","important");
      panel.style.setProperty("bottom","auto","important");
      panel.style.setProperty("transform","translate(-50%, -50%)","important");
      panel.style.setProperty("width","min(440px, 90vw)","important");
      panel.style.setProperty("height","80dvh","important");
      panel.style.setProperty("background","#fff","important");
      panel.style.setProperty("z-index","2147483647","important");
      panel.style.setProperty("opacity","1","important");
      panel.style.setProperty("visibility","visible","important");
      panel.style.setProperty("animation","none","important");
      overlay.style.zIndex="2147483647";
      overlay.style.visibility="visible";
      overlay.style.pointerEvents="auto";
      overlay.style.opacity="1";
      button.style.zIndex="2147483646";
      if(activeChatOrder){render(activeChatOrder);markSeen(activeChatOrder);}
      requestAnimationFrame(()=>{list.scrollTop=list.scrollHeight;});
      refresh();
    }
    // Pointer interaction handles tapping AND dragging on mobile/WebView.
    let pointer=null, dragMoved=false, suppressClick=false;
    button.addEventListener("pointerdown",e=>{
      if(e.button!==0)return;
      const r=button.getBoundingClientRect();
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top};
      dragMoved=false;
      try{button.setPointerCapture(e.pointerId);}catch(_){}
    });
    button.addEventListener("pointermove",e=>{
      if(!pointer||pointer.id!==e.pointerId)return;
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
      if(Math.hypot(dx,dy)>7)dragMoved=true;
      if(!dragMoved)return;
      const x=Math.max(4,Math.min(window.innerWidth-button.offsetWidth-4,pointer.left+dx));
      const y=Math.max(4,Math.min(window.innerHeight-button.offsetHeight-4,pointer.top+dy));
      button.style.left=x+"px";button.style.top=y+"px";button.style.right="auto";button.style.bottom="auto";
      e.preventDefault();
    });
    button.addEventListener("pointerup",e=>{
      if(!pointer||pointer.id!==e.pointerId)return;
      const wasDrag=dragMoved;pointer=null;
      if(wasDrag){
        const rect=button.getBoundingClientRect();
        const edge=rect.left+rect.width/2 < window.innerWidth/2 ? 12 : Math.max(12,window.innerWidth-rect.width-12);
        button.style.transition="left .22s ease";
        button.style.left=edge+"px";
        setTimeout(()=>{button.style.transition="";},250);
        suppressClick=true;setTimeout(()=>suppressClick=false,300);
      }
      else{ /* Let the native click open the dialog; pointerup is for dragging only. */ }
    });
    button.addEventListener("pointercancel",()=>{pointer=null;});

    button.addEventListener("click",e=>{
      e.preventDefault();e.stopPropagation();
      if(suppressClick)return;
      openChat();
    });
    overlay.querySelector("#fnPartnerChatBack").addEventListener("click",close);
    overlay.addEventListener("cancel",e=>{e.preventDefault();close();});
    overlay.addEventListener("click",e=>{if(e.target===overlay)close();});
    function setOrder(order) {
      const valid=isAccepted(order);
      const key=valid?String(order.order_id??order.id):"";
      if(key!==lastOrderKey){lastMessages="";lastOrderKey=key;}
      activeChatOrder=valid?order:null;
      button.classList.toggle("fn-visible",valid);
      if(!valid){if(!chatOpen)close();}else {render(order);if(chatOpen)markSeen(order);else updateBadge(order);}
    }
    window.addEventListener("foodnati:order-map-data",e=>setOrder(e.detail?.order||null));
    document.addEventListener("foodnati:order-accept",()=>setTimeout(refresh,500));
    async function refresh() {
      if(document.hidden || !partnerMobile || !getClient())return;
      const locked=String(window.foodnatiLockedDisplayOrderId||"");
      if(!locked){if(fnMapCurrentOrder)setOrder(fnMapCurrentOrder);return;}
      try {
        const {data,error:dbError}=await getClient().from("foodnati_orders").select("*").eq("order_id",locked).limit(1).maybeSingle();
        if(dbError)throw dbError;
        setOrder(data);
      }catch(e){console.warn("Foodnati partner chat refresh:",e);}
    }
    setTimeout(refresh,300);
    setInterval(refresh,4000);
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh();});
    overlay.querySelector("#fnPartnerChatForm").addEventListener("submit",async e=>{
      e.preventDefault();
      const message=input.value.trim(),order=activeChatOrder;
      if(!message||chatBusy||!order)return;
      const key=order.id!=null?"id":"order_id";
      const value=order[key];
      if(value==null)return;
      chatBusy=true;send.disabled=true;error.style.display="none";
      try {
        const {error:rpcError}=await getClient().rpc("foodnati_append_order_chat",{
          p_order_key:key,p_order_value:String(value),p_sender:"delivery_partner",p_message:message
        });
        if(rpcError)throw rpcError;
        input.value="";
        await refresh();
      }catch(err){
        console.warn("Foodnati delivery chat:",err);
        error.textContent="Message not sent. "+String(err?.message||"Please try again.");
        error.style.display="block";
      }finally{chatBusy=false;send.disabled=false;}
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAcceptedOrderChat, { once: true });
  } else {
    initAcceptedOrderChat();
  }

})();
