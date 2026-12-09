
(() => {
  "use strict";

  // Post-submission screen. No separate HTML file required.
  function showAccountCreated() {
    if (document.getElementById("foodnatiAccountCreated")) return;
    const style = document.createElement("style");
    style.id = "foodnati-account-created-styles";
    style.textContent = `
      #foodnatiAccountCreated{position:fixed;inset:0;z-index:2147483647;background:#fff;color:#222;font-family:Poppins,Arial,sans-serif;min-height:100dvh}
      #foodnatiAccountCreated *{box-sizing:border-box}
      .fn-ac-nav{position:fixed;top:0;left:0;right:0;z-index:2;height:calc(58px + max(29px, env(safe-area-inset-top, 0px)));padding:max(29px, env(safe-area-inset-top, 0px)) max(16px,env(safe-area-inset-right, 0px)) 0 max(16px,env(safe-area-inset-left, 0px));display:flex;align-items:center;justify-content:space-between;gap:12px;background:#fff;border-bottom:1px solid #f0f0f0}
      .fn-ac-title{font-family:Poppins,Arial,sans-serif;font-size:16px;font-weight:600;color:#202124;white-space:nowrap}
      
      .fn-ac-right{display:flex;align-items:center;gap:12px}
      
      .fn-ac-logout{background:#fff;border:1px solid #e8e8e8;border-radius:9px;padding:9px 12px;font:600 12px Poppins,Arial,sans-serif;color:#333;cursor:pointer}
      .fn-ac-main{min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;text-align:center;padding:calc(58px + max(29px, env(safe-area-inset-top, 0px)) + 24px) 24px 48px}
      .fn-ac-check{width:75px;height:75px;max-width:25vw;margin-bottom:22px}
      .fn-ac-check svg{width:100%;height:100%;display:block}
      .fn-ac-badge{transform-origin:center;animation:fn-ac-pop .5s ease-out both}
      .fn-ac-tick{stroke-dasharray:410;stroke-dashoffset:410;animation:fn-ac-draw .65s .25s cubic-bezier(.25,.8,.3,1) forwards}
      .fn-ac-main h1{font-family:Fredoka,Poppins,Arial,sans-serif;font-size:clamp(25px,5vw,32px);font-weight:600;margin:0 0 11px;color:#222}
      .fn-ac-main p{margin:0;color:#6b7280;font-size:14px;line-height:1.75;max-width:350px}
      .fn-ac-thanks{margin-top:16px!important;font-weight:600;color:#f5478e!important}
      @keyframes fn-ac-pop{0%{transform:scale(.65) rotate(-18deg);opacity:0}65%{transform:scale(1.1) rotate(4deg);opacity:1}100%{transform:scale(1) rotate(0);opacity:1}}
      @keyframes fn-ac-draw{to{stroke-dashoffset:0}}
      @media(max-width:375px){.fn-ac-check{width:65px;height:65px}.fn-ac-title{font-size:14px}.fn-ac-right{gap:7px}.fn-ac-logout{padding:8px}}
      @media(min-width:768px){.fn-ac-check{width:90px;height:90px}}
    `;
    document.head.appendChild(style);
    const screen = document.createElement("section");
    screen.id = "foodnatiAccountCreated";
    screen.setAttribute("aria-label", "Foodnati onboarding completed");
    screen.innerHTML = `
      <header class="fn-ac-nav">
        <div class="fn-ac-title">Account Created</div>
        <div class="fn-ac-right"><button type="button" class="fn-ac-logout" id="foodnatiAccountLogout">Logout</button></div>
      </header>
      <main class="fn-ac-main">
        <div class="fn-ac-check" id="foodnatiSuccessLoader" aria-hidden="true">
          <svg viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg">
            <circle cx="500" cy="500" r="425" fill="#36d960"/>
            <path d="M305 505 L432 632 L694 371" fill="none" stroke="#f0fff3" stroke-width="80" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <h1>Onboarding Completed</h1>
        <p>We will verify your details.</p>
        <p class="fn-ac-thanks">Thank you,<br>Foodnati Team</p>
      </main>
    `;
    document.body.appendChild(screen);
    document.documentElement.style.scrollPaddingTop = "0px";
    // Match the provided success-loader timing: 30 fps, 41 frames,
    // badge rotation / squash and check stroke drawing.
    const mount = document.getElementById("foodnatiSuccessLoader");
    const successData = {
      v:"5.9.6",fr:30,ip:0,op:41,w:1000,h:1000,nm:"Success 2",ddd:0,assets:[],
      layers:[
        {ddd:0,ind:1,ty:4,nm:"Tick",parent:2,sr:1,
          ks:{o:{a:0,k:100},r:{a:0,k:0},p:{a:0,k:[0,-21.457,0]},a:{a:0,k:[0,0,0]},s:{a:0,k:[100,100,100]}},ao:0,
          shapes:[
            {ty:"gr",it:[
              {ty:"sh",ks:{a:0,k:{i:[[0,0],[0,0],[0,0]],o:[[0,0],[0,0],[0,0]],v:[[-194.087,4.07],[-67.58,130.578],[194.087,-130.578]],c:false}}},
              {ty:"st",c:{a:0,k:[.941176,1,.952941,1]},o:{a:0,k:100},w:{a:0,k:80},lc:2,lj:2},
              {ty:"tr",p:{a:0,k:[0,0]},a:{a:0,k:[0,0]},s:{a:0,k:[100,100]},r:{a:0,k:0},o:{a:0,k:100}}
            ]},
            {ty:"tm",s:{a:1,k:[{t:0,s:[0],i:{x:[.667],y:[1]},o:{x:[.333],y:[0]}},{t:20,s:[100]}]},e:{a:0,k:0},o:{a:0,k:0},m:1}
          ],ip:0,op:151,st:0,bm:0},
        {ddd:0,ind:2,ty:4,nm:"Badge",sr:1,
          ks:{o:{a:0,k:100},r:{a:0,k:0},p:{a:0,k:[500,502.062,0]},a:{a:0,k:[0,0,0]},
          s:{a:1,k:[{t:0,s:[100,100,100],i:{x:[.667,.667,.667],y:[1,1,1]},o:{x:[.333,.333,.333],y:[0,0,0]}},{t:10,s:[80,80,100],i:{x:[.667,.667,.667],y:[1,1,1]},o:{x:[.333,.333,.333],y:[0,0,0]}},{t:20,s:[100,100,100]}]}},ao:0,
          shapes:[{ty:"gr",it:[
            {ty:"sh",ks:{a:0,k:{i:[[0,-48.107],[42.066,-23.338],[28.292,-38.92],[47.765,5.908],[45.783,-14.874],[35.131,32.929],[45.793,14.877],[9.079,47.277],[28.298,38.929],[-20.342,43.607],[0,48.107],[-42.066,23.338],[-28.292,38.92],[-47.765,-5.908],[-45.783,14.874],[-35.131,-32.929],[-45.793,-14.877],[-9.079,-47.277],[-28.298,-38.929],[20.342,-43.607]],o:[[0,48.107],[20.342,43.607],[-28.298,38.929],[-9.079,47.276],[-45.793,14.877],[-35.131,32.929],[-45.783,-14.874],[-47.765,5.908],[-28.292,-38.919],[-42.066,-23.338],[0,-48.107],[-20.342,-43.607],[28.298,-38.929],[9.079,-47.276],[45.793,-14.874],[35.131,-32.929],[45.783,14.874],[47.765,-5.908],[28.292,38.919],[42.067,23.338]],v:[[425,0],[356.747,115.92],[343.848,249.836],[220.414,303.42],[131.361,404.303],[0,375],[-131.361,404.303],[-220.414,303.42],[-343.848,249.836],[-356.747,115.92],[-425,0],[-356.747,-115.92],[-343.848,-249.836],[-220.414,-303.42],[-131.361,-404.303],[0,-375],[131.361,-404.303],[220.414,-303.42],[343.848,-249.836],[356.747,-115.92]],c:true}}},
            {ty:"fl",c:{a:0,k:[.2117647,.8509804,.3764706,1]},o:{a:0,k:100},r:1},
            {ty:"tr",p:{a:0,k:[0,0]},a:{a:0,k:[0,0]},s:{a:0,k:[100,100]},r:{a:1,k:[{t:0,s:[0],i:{x:[.667],y:[1]},o:{x:[.333],y:[0]}},{t:20,s:[72]}]},o:{a:0,k:100}}
          ]}],ip:0,op:151,st:0,bm:0}
      ],markers:[]
    };
    const play = () => {
      if (window.lottie?.loadAnimation) {
        mount.innerHTML = "";
        window.lottie.loadAnimation({container:mount,renderer:"svg",loop:false,autoplay:true,animationData:successData});
      }
    };
    if (window.lottie?.loadAnimation) play();
    else {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js";
      script.onload = play;
      document.head.appendChild(script);
    }
    document.getElementById("foodnatiAccountLogout").addEventListener("click", async () => {
      const logout = document.getElementById("foodnatiAccountLogout");
      logout.disabled = true;
      try {
        if (window.firebase?.apps?.length) {
          const app = window.firebase.apps.find(a => a.name === "foodnati-delivery-otp") || window.firebase.apps[0];
          await app.auth().signOut();
        }
        // Preserve submitted state: the application remains submitted.
        window.location.reload();
      } catch (e) {
        console.error("Logout failed:", e);
        logout.disabled = false;
        alert("Logout failed. Please try again.");
      }
    });
  }

  // Restore screen on refresh only for the same signed-in partner.
  if (localStorage.getItem("foodnati_onboarding_step") === "submitted" && window.firebase?.apps?.length) {
    const authApp = window.firebase.apps.find(a => a.name === "foodnati-delivery-otp") || window.firebase.apps[0];
    authApp.auth().onAuthStateChanged(user => {
      if (user?.phoneNumber) showAccountCreated();
      else document.getElementById("foodnatiAccountCreated")?.remove();
    });
  }

  const btn = document.getElementById("submitBtn");

  if (!btn) {
    console.error("Foodnati: Submit button missing");
    return;
  }

  const label = btn.querySelector(".submit-label");
  const fill = btn.querySelector(".submit-progress-fill");

  if (!label || !fill) {
    console.error("Foodnati: Progress elements missing");
    return;
  }

  let submitting = false;
  let completed = false;
  let cachedDetails = null;
  let cachedAddress = null;

  const finalScreen = document.getElementById("finalScreen");
  const lockedControls = new Map();
  const submitError = document.createElement("div");
  submitError.id = "foodnatiSubmitError";
  submitError.setAttribute("role", "alert");
  submitError.style.cssText = "display:none;width:100%;min-width:0;box-sizing:border-box;color:#dc2626;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;line-height:1.5;margin-top:6px";
  btn.insertAdjacentElement("afterend", submitError);

  function fitSubmitError() {
    if (submitError.style.display === "none") return;
    submitError.style.fontSize = "12px";
    for (let size = 12; size > 9 && submitError.scrollWidth > submitError.clientWidth; ) {
      size -= 0.5;
      submitError.style.fontSize = size + "px";
    }
  }
  window.addEventListener("resize", fitSubmitError);
  function showSubmitError(error) {
    const message = String(error?.message || "Submission failed. Please try again.")
      .replace(/Bearer\s+[^\s]+/gi, "[redacted]")
      .replace(/\beyJ[\w.-]+/g, "[redacted]")
      .replace(/\b\d{10,18}\b/g, "[redacted]")
      .replace(/\s+/g, " ").trim();
    submitError.textContent = message;
    submitError.title = message;
    submitError.style.display = "block";
    fitSubmitError();
  }
  function lockSubmission() {
    document.activeElement?.blur?.();
    const controls = finalScreen?.querySelectorAll("input, textarea, select, button") || [];
    for (const control of controls) {
      if (control === btn) continue;
      lockedControls.set(control, control.disabled);
      control.disabled = true;
    }
    finalScreen?.setAttribute("aria-busy", "true");
  }
  function unlockSubmission() {
    for (const [control, disabled] of lockedControls) control.disabled = disabled;
    lockedControls.clear();
    finalScreen?.removeAttribute("aria-busy");
  }
  // Also block synthetic clicks on the back button during upload.
  document.getElementById("finalBackBtn")?.addEventListener("click", event => {
    if (submitting || completed) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);


  window.addEventListener("foodnati:details-completed", e => {
    cachedDetails = e.detail || null;
  });

  // Keep existing documents.js integration.
  window.addEventListener("foodnati:final-submit", e => {
    cachedAddress = e.detail?.home_address || null;
  });

  function get(id) {
    return document.getElementById(id)?.value?.trim() || "";
  }

  function setProgress(percent) {
    const value = Math.max(
      0,
      Math.min(100, Math.round(percent))
    );

    fill.style.width = value + "%";
    label.textContent = value + "%";

    console.log("Foodnati upload:", value + "%");
  }

  function getFirebaseUser() {
    const firebase = window.firebase;

    if (!firebase?.apps?.length) return null;

    const app = firebase.apps.find(
      item => item.name === "foodnati-delivery-otp"
    ) || firebase.apps[0];

    return app.auth().currentUser;
  }

  function getSelection() {
    try {
      return JSON.parse(
        localStorage.getItem(
          "foodnati_delivery_selection"
        ) || "{}"
      );
    } catch {
      return {};
    }
  }

  function getBankDetails() {
    return {
      account_holder_name: get("bankHolder"),
      bank_name: get("bankName"),
      account_number: get("bankAccount"),
      ifsc_code: get("bankIFSC").toUpperCase()
    };
  }

  function getHomeAddress() {
    return {
      house_number: get("homeHouseNumber"),
      building_name: get("homeBuildingName"),
      street: get("homeStreetName"),
      landmark: get("homeLandmark"),
      area: get("homeArea"),
      city: get("homeCity"),
      district: get("homeDistrict"),
      state: get("homeState"),
      pincode: get("homePincode")
    };
  }

  function getVehicle() {
    const selection = getSelection();

    return (
      selection.vehicle ||
      localStorage.getItem("foodnati_delivery_vehicle") ||
      ""
    );
  }

  function getPhotosForVehicle(vehicle) {
    const photos = [
      {
        id: "profilePhoto",
        folder: "selfie",
        column: "profile_photo",
        required: true
      }
    ];

    if (vehicle !== "no-vehicle") {
      photos.push({
        id: "vehiclePhoto",
        folder: "vehicle",
        column: "vehicle_photo",
        required: true
      });
    }

    if (vehicle === "bike") {
      photos.push({
        id: "rcPhoto",
        folder: "rc",
        column: "bike_rc_photo",
        required: false
      });

      photos.push({
        id: "licencePhoto",
        folder: "licence",
        column: "driving_licence_photo",
        required: true
      });
    }

    if (vehicle === "electric-scooter") {
      photos.push({
        id: "licencePhoto",
        folder: "licence",
        column: "driving_licence_photo",
        required: true
      });
    }

    return photos;
  }

  // Read a saved photo from IndexedDB without
  // creating or modifying any database.
  async function getSavedPhoto(id) {
    if (!window.indexedDB) return null;

    return new Promise(resolve => {
      const request = indexedDB.open(
        "foodnati_partner_photo_draft_v1"
      );

      request.onerror = () => resolve(null);

      request.onsuccess = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains("photos")) {
          db.close();
          resolve(null);
          return;
        }

        const tx = db.transaction("photos", "readonly");
        const item = tx.objectStore("photos").get(id);

        item.onsuccess = () => {
          const result = item.result;

          db.close();

          if (result instanceof Blob) {
            resolve(result);
          } else if (result?.file instanceof Blob) {
            resolve(result.file);
          } else if (result?.blob instanceof Blob) {
            resolve(result.blob);
          } else {
            resolve(null);
          }
        };

        item.onerror = () => {
          db.close();
          resolve(null);
        };
      };

      request.onupgradeneeded = () => {
        request.transaction.abort();
        resolve(null);
      };
    });
  }

  async function getPhoto(id) {
    const input = document.getElementById(id);

    if (input?.files?.length) {
      return input.files[0];
    }

    return await getSavedPhoto(id);
  }

  function getExtension(file) {
    const formats = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "image/heic": "heic",
      "image/heif": "heif"
    };

    return formats[file.type] || null;
  }

  async function uploadPhoto(
    client,
    file,
    folder,
    mobile
  ) {
    if (!(file instanceof Blob)) {
      throw new Error(
        "Invalid image selected: " + folder
      );
    }

    const extension = getExtension(file);

    if (!extension) {
      throw new Error(
        "Unsupported image format: " + folder
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      throw new Error(
        "Image must be below 10 MB: " + folder
      );
    }

    const path = [
      "partners",
      mobile,
      folder + "-" + crypto.randomUUID() +
        "." + extension
    ].join("/");

    console.log("Uploading:", folder);

    const { error } = await client.storage
      .from("documents")
      .upload(path, file, {
        contentType: file.type,
        upsert: false
      });

    if (error) {
      console.error("Storage error:", error);
      throw new Error(
        "Photo upload failed (" +
        folder + "): " + error.message
      );
    }

    // Store a full public URL rather than only the storage object path.
    // IMPORTANT: this URL opens only when the documents bucket is public.
    const { data: urlData } = client.storage
      .from("documents")
      .getPublicUrl(path);

    if (!urlData?.publicUrl) {
      throw new Error("Unable to generate image URL: " + folder);
    }

    return urlData.publicUrl;
  }

  function validateDetails(vehicle, photos) {
    const name = get("aadhaarName");
    const bank = getBankDetails();
    const address = getHomeAddress();

    if (!name) {
      throw new Error("Please enter your full name.");
    }

    if (!vehicle) {
      throw new Error("Please select your vehicle.");
    }

    if (
      !bank.account_holder_name ||
      !bank.bank_name ||
      !bank.account_number ||
      !bank.ifsc_code
    ) {
      throw new Error(
        "Please complete your bank details."
      );
    }

    if (
      bank.account_number !== get("bankConfirm")
    ) {
      throw new Error(
        "Bank account numbers do not match."
      );
    }

    if (
      !address.house_number ||
      !address.street ||
      !address.area ||
      !address.city ||
      !address.district ||
      !address.state ||
      !/^\d{6}$/.test(address.pincode)
    ) {
      throw new Error(
        "Please complete your home address."
      );
    }

    return { name, bank, address };
  }

  async function submitApplication() {
    if (submitting || completed) return;
    submitError.style.display = "none";
    submitError.textContent = "";

    try {
      const client = window.supabaseClient;

      if (!client) {
        throw new Error(
          "Supabase connection unavailable."
        );
      }

      const user = getFirebaseUser();

      if (!user?.phoneNumber) {
        throw new Error(
          "Please verify your mobile number again."
        );
      }

      const consent =
        document.getElementById("uploadConsent");

      if (!consent?.checked) {
        throw new Error(
          "Please agree before submitting."
        );
      }

      const mobile =
        user.phoneNumber.replace(/^\+91/, "");

      const vehicle = getVehicle();
      const selection = getSelection();
      const photos = getPhotosForVehicle(vehicle);

      const { name, bank, address } =
        validateDetails(vehicle, photos);

      submitting = true;
      btn.disabled = true;
      btn.classList.add("uploading");
      lockSubmission();

      setProgress(1);

      // Check duplicate application before uploads.
      const { data: existing, error: lookupError } =
        await client
          .from("delierypatner")
          .select("id,verification_status")
          .eq("mobile_number", mobile)
          .limit(1);

      if (lookupError) {
        throw new Error(
          "Unable to check application: " +
          lookupError.message
        );
      }

      if (existing?.length) {
        throw new Error(
          "Application already submitted. Status: " +
          existing[0].verification_status
        );
      }

      setProgress(8);

      // Read and validate photos first.
      const preparedPhotos = [];

      for (const item of photos) {
        const file = await getPhoto(item.id);

        if (!file && item.required) {
          throw new Error(
            "Please upload " + item.folder + " photo."
          );
        }

        if (file) {
          preparedPhotos.push({
            ...item,
            file
          });
        }
      }

      setProgress(12);

      const imagePaths = {};

      for (
        let i = 0;
        i < preparedPhotos.length;
        i++
      ) {
        const item = preparedPhotos[i];

        imagePaths[item.column] =
          await uploadPhoto(
            client,
            item.file,
            item.folder,
            mobile
          );

        // Stage-based progress.
        // Not a byte-level network measurement.
        setProgress(
          12 +
          ((i + 1) / preparedPhotos.length) * 78
        );
      }

      setProgress(94);

      if (!await window.foodnatiCheckDigiLocker?.()) throw new Error("DigiLocker verification required");
      const identity = window.foodnatiGetVerifiedIdentity?.();
      if (!identity) throw new Error("DigiLocker verification required");
      const { verification_session_id, ...verifiedDetails } = identity;
      const record = {
        digilocker: { ...verifiedDetails, verified: true },
        mobile_number: mobile,
        vehicle_type: vehicle,

        patner_details: {
          name: name,
          mobile_number: mobile,
          vehicle_type: vehicle,
          selected_location:
            selection.location || {},
          selected_store:
            selection.store_details || {},
          store_id:
            selection.store_id || null
        },

        selected_store: {
          id: selection.store_id || null,
          details: selection.store_details || {}
        },

        bank_details: bank,

        home_address:
          cachedAddress || address,

        ...imagePaths,

        verification_status: "pending",

        submitted_at:
          new Date().toISOString()
      };

      console.log(
        "Saving Foodnati application..."
      );

      // Use the existing Supabase client.
      const { error: insertError } =
        await client
          .from("delierypatner")
          .insert(record);

      if (insertError) {
        console.error(
          "Supabase insert error:",
          insertError
        );

        throw new Error(
          "Database save failed: " +
          insertError.message
        );
      }

      setProgress(100);

      submitting = false;
      completed = true;

      btn.classList.remove("uploading");
      btn.classList.add("success");

      label.textContent =
        "Submitted Successfully ✓";

      localStorage.setItem(
        "foodnati_onboarding_step",
        "submitted"
      );

      console.log(
        "Foodnati application submitted successfully"
      );
      showAccountCreated();

    } catch (error) {
      console.error(
        "FOODNATI SUBMIT ERROR:",
        error
      );

      submitting = false;
      unlockSubmission();
      btn.disabled = !document.getElementById("uploadConsent")?.checked;

      btn.classList.remove(
        "uploading",
        "success"
      );

      fill.style.width = "0%";
      label.textContent = "Try Again";
      showSubmitError(error);

      // No browser popup. Highlight the related field for 4 seconds.
      const message = String(error?.message || "").toLowerCase();
      const targetId = message.includes("address") ? "homeHouseNumber" :
        message.includes("bank") ? "bankHolder" :
        message.includes("name") ? "aadhaarName" :
        message.includes("photo") || message.includes("image") ? "profilePhoto" :
        message.includes("agree") ? "uploadConsent" : "submitBtn";
      const input = document.getElementById(targetId);
      if (input) {
        const box = input.type === "file" ? (input.parentElement || input) : input;
        box.style.setProperty("outline", "2px solid #ef4444", "important");
        box.style.setProperty("border-color", "#ef4444", "important");
        setTimeout(() => {
          box.style.removeProperty("outline");
          box.style.removeProperty("border-color");
        }, 4000);
      }
    }
  }

  // Direct button listener.
  btn.addEventListener(
    "click",
    submitApplication
  );

  console.log(
    "Foodnati submit handler ready"
  );

})();
