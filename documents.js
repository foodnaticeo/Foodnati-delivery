
(() => {
  "use strict";

  const field = id => document.getElementById(id);

  const screen = field("detailsScreen");
  const locationScreen = field("locationScreen");
  const back = field("detailsBack");
  const next = field("detailsNext");
  const errorBox = field("detailsError");

  const panels = [
    field("aadhaarPanel"),
    field("bankPanel"),
    field("photoPanel")
  ];

  let currentStep = 0;
  let photoChecking = false;
  let photoCheckGeneration = 0;
  function fitPhotoError() {
    if (!errorBox.textContent) return;
    Object.assign(errorBox.style, {whiteSpace:'pre-line', lineHeight:'1.35', fontSize:'13px', textAlign:'center', overflowWrap:'normal'});
    const width = errorBox.clientWidth - 12;
    if (width <= 0) return;
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return;
    const style = getComputedStyle(errorBox);
    let size = 13;
    const lines = errorBox.textContent.split('\n');
    while (size > 9) {
      ctx.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
      if (lines.every(line => ctx.measureText(line).width <= width)) break;
      size -= 0.25;
    }
    errorBox.style.fontSize = `${size}px`;
  }
  window.addEventListener('resize', fitPhotoError);

  const STEP_KEY = "foodnati_onboarding_step";
  const stepNames = ["aadhaar", "bank", "photos"];
  function saveStep(step) {
    localStorage.setItem(STEP_KEY, step);
  }

const uploadConsent = document.getElementById("uploadConsent");


  let profileFile = null;
  let vehiclePhotoFile = null;
  let rcPhotoFile = null;
  let licencePhotoFile = null;

  let previewUrl = null;
  let vehiclePreviewUrl = null;
  let rcPreviewUrl = null;
  let licencePreviewUrl = null;

  let pendingPhotoInput = null;

  const guidelinesPopup = field("photoGuidelinesPopup");
  const guidelinesImage = field("photoGuidelinesImage");

  // ========================================
  // SELECTED VEHICLE
  // ========================================

  function getSelectedVehicle() {
    return localStorage.getItem(
      "foodnati_delivery_vehicle"
    ) || "";
  }

  function updateVehiclePhotoSection() {
    const vehicle = getSelectedVehicle();
    const section = field("vehiclePhotoSection");

    section.hidden = vehicle === "no-vehicle";
    field("rcPhotoSection").hidden = vehicle !== "bike";
    field("licencePhotoSection").hidden =
      vehicle !== "bike" && vehicle !== "electric-scooter";

    const titles = {
      bike: "2. Take a picture with your bike",
      cycle: "2. Take a picture with your cycle",
      "electric-scooter":
        "2. Take a picture with your electric scooter"
    };

    field("vehiclePhotoTitle").textContent =
      titles[vehicle] ||
      "2. Take a picture with your vehicle";
  }

  function addRequiredPhotoStars() {
    for (const id of ["selfieDropdown", "vehicleDropdown", "licenceDropdown"]) {
      const title = document.querySelector('[aria-controls="' + id + '"] span:first-child');
      if (!title || title.querySelector(".fn-required-star")) continue;
      const star = document.createElement("span");
      star.className = "fn-required-star";
      star.textContent = " *";
      star.style.cssText = "color:#ef4444;font-weight:700";
      star.setAttribute("aria-label", "required");
      title.appendChild(star);
    }
  }

  // ========================================
  // SHOW STEP
  // ========================================

  function showStep(index) {
    photoCheckGeneration++;
    photoChecking = false;
    currentStep = index;
    saveStep(stepNames[index]);

    panels.forEach((panel, i) => {
      panel.hidden = i !== index;
    });

    errorBox.textContent = "";

    next.removeAttribute("aria-busy");
    next.textContent =
      index === 2 ? "Continue" : "Next";

    next.disabled = false;
    if(index === 0) window.foodnatiSyncDigiLockerNext?.();

    if (index === 2) {
      updateVehiclePhotoSection();
      addRequiredPhotoStars();
    }

    const detailsScroll = screen.querySelector(".details-content");
    if (detailsScroll) detailsScroll.scrollTop = 0;
  }

  // ========================================
  // LOCATION -> DETAILS
  // ========================================

  window.addEventListener(
    "foodnati:store-selected",
    () => {
      locationScreen.hidden = true;
      screen.hidden = false;

      document.body.classList.remove(
        "location-active"
      );

      document.body.classList.add(
        "details-active"
      );

      showStep(0);
    }
  );

  // ========================================
  // BACK BUTTON
  // ========================================

  back.addEventListener("click", () => {
    if (!guidelinesPopup.hidden) {
      closeGuidelines();
      return;
    }

    if (currentStep > 0) {
      showStep(currentStep - 1);
      return;
    }

    screen.hidden = true;
    locationScreen.hidden = false;

    document.body.classList.remove(
      "details-active"
    );

    document.body.classList.add(
      "location-active"
    );

    document.body.style.overflow = "";
    saveStep("location");
  });

  // ========================================
  // AADHAAR - NUMBERS ONLY
  // ========================================

  field("aadhaarNumber").addEventListener(
    "input",
    e => {
      e.target.value = e.target.value
        .replace(/\D/g, "")
        .slice(0, 12);
    }
  );

  // ========================================
  // BANK ACCOUNT - NUMBERS ONLY
  // ========================================

  ["bankAccount", "bankConfirm"].forEach(id => {
    field(id).addEventListener("input", e => {
      e.target.value =
        e.target.value.replace(/\D/g, "");
    });
  });

  // ========================================
  // IFSC
  // ========================================

  // Keep typed IFSC characters stable while entering the code.
  // Normalize only after leaving the field to avoid cursor jumps/deletions.
  const bankIFSCInput = field("bankIFSC");
  bankIFSCInput.addEventListener("blur", () => {
    bankIFSCInput.value = bankIFSCInput.value.trim().toUpperCase();
  });

  // ========================================
  // PROFILE DROPDOWN
  // ========================================

  function toggleDropdown(id, button) {
    const content = field(id);
    const isOpen = !content.hidden;

    content.hidden = isOpen;

    button.setAttribute(
      "aria-expanded",
      String(!isOpen)
    );
  }

  window.toggleProfileDropdown = toggleDropdown;

  // ========================================
  // PHOTO GUIDELINES
  // DIFFERENT IMAGE FOR EACH PHOTO
  // ========================================

  function openGuidelines(inputId) {
    pendingPhotoInput = field(inputId);

    const imageSource =
      inputId === "vehiclePhoto"
        ? "vehicle-guidelines.webp"
        : "selfie-guidelines.webp";

    // Set correct guidelines image
    if (guidelinesImage) {
      guidelinesImage.src = imageSource;
      guidelinesImage.alt =
        inputId === "vehiclePhoto"
          ? "Vehicle Photo Guidelines"
          : "Selfie Photo Guidelines";
    }

    guidelinesPopup.hidden = false;

    document.body.classList.add(
      "photo-guidelines-open"
    );
  }

  function closeGuidelines() {
    guidelinesPopup.hidden = true;

    document.body.classList.remove(
      "photo-guidelines-open"
    );
  }

  // ========================================
  // TAKE SELFIE
  // ========================================

  field("takeSelfieBtn").addEventListener(
    "click",
    () => {
      openGuidelines("profilePhoto");
    }
  );

  // ========================================
  // TAKE VEHICLE PHOTO
  // ========================================

  field("takeVehiclePhotoBtn").addEventListener(
    "click",
    () => {
      openGuidelines("vehiclePhoto");
    }
  );

  // ========================================
  // UNDERSTOOD -> OPEN CAMERA
  // ========================================

  field("photoGuidelinesUnderstood")
    .addEventListener("click", () => {

      const input = pendingPhotoInput;

      pendingPhotoInput = null;

      closeGuidelines();

      if (input) {
        input.click();
      }
    });

  // ========================================
  // CLOSE GUIDELINES WITH ESC
  // ========================================

  document.addEventListener("keydown", e => {
    if (
      e.key === "Escape" &&
      !guidelinesPopup.hidden
    ) {
      pendingPhotoInput = null;
      closeGuidelines();
    }
  });

  // ========================================
  // PHOTO PREVIEW
  // ========================================

  function updatePhotoPreview(
    file,
    imageId,
    oldUrl
  ) {
    if (oldUrl) {
      URL.revokeObjectURL(oldUrl);
    }

    const preview = field(imageId);

    if (
      !file ||
      !file.type.startsWith("image/")
    ) {
      preview.hidden = true;
      preview.removeAttribute("src");
      return null;
    }

    const url = URL.createObjectURL(file);

    preview.src = url;
    preview.hidden = false;

    return url;
  }

  // ========================================
  // SELFIE PHOTO CHANGE
  // ========================================

  field("profilePhoto").addEventListener(
    "change",
    e => {
      const file = e.target.files?.[0] || null;

      profileFile =
        file?.type.startsWith("image/")
          ? file
          : null;

      previewUrl = updatePhotoPreview(
        profileFile,
        "profilePreview",
        previewUrl
      );
    }
  );

  // ========================================
  // VEHICLE PHOTO CHANGE
  // ========================================

  field("vehiclePhoto").addEventListener(
    "change",
    e => {
      const file = e.target.files?.[0] || null;

      vehiclePhotoFile =
        file?.type.startsWith("image/")
          ? file
          : null;

      vehiclePreviewUrl = updatePhotoPreview(
        vehiclePhotoFile,
        "vehiclePhotoPreview",
        vehiclePreviewUrl
      );
    }
  );

  // RC AND DRIVING LICENCE: DIRECT CAMERA (NO GUIDELINES)
  function attachDocumentPhoto(buttonId, inputId, previewId, saveFile) {
    const input = field(inputId);
    field(buttonId).addEventListener("click", () => input.click());
    input.addEventListener("change", e => {
      const file = e.target.files?.[0] || null;
      saveFile(file && file.type.startsWith("image/") ? file : null);
    });
  }

  attachDocumentPhoto("takeRcPhotoBtn", "rcPhoto", "rcPhotoPreview", file => {
    rcPhotoFile = file;
    rcPreviewUrl = updatePhotoPreview(file, "rcPhotoPreview", rcPreviewUrl);
  });

  attachDocumentPhoto("takeLicencePhotoBtn", "licencePhoto", "licencePhotoPreview", file => {
    licencePhotoFile = file;
    licencePreviewUrl = updatePhotoPreview(file, "licencePhotoPreview", licencePreviewUrl);
  });

  // Restore stored image Blobs into the existing upload state and previews.
  window.addEventListener('foodnati:draft-photos-restored', event => {
    const files = event.detail || {};
    const restored = (id) => files[id] instanceof Blob ? files[id] : null;
    profileFile = restored('profilePhoto');
    vehiclePhotoFile = restored('vehiclePhoto');
    rcPhotoFile = restored('rcPhoto');
    licencePhotoFile = restored('licencePhoto');
    previewUrl = updatePhotoPreview(profileFile, 'profilePreview', previewUrl);
    vehiclePreviewUrl = updatePhotoPreview(vehiclePhotoFile, 'vehiclePhotoPreview', vehiclePreviewUrl);
    rcPreviewUrl = updatePhotoPreview(rcPhotoFile, 'rcPhotoPreview', rcPreviewUrl);
    licencePreviewUrl = updatePhotoPreview(licencePhotoFile, 'licencePhotoPreview', licencePreviewUrl);
  });

  // ========================================
  // ERROR MESSAGE
  // ========================================

  // Highlight the relevant input only; no browser alerts or error text.
  const fieldErrorTimers = new WeakMap();
  function markInvalid(id) {
    const input = field(id);
    if (!input) return;
    const target = input.type === "file"
      ? (input.closest(".profile-upload-card, .photo-upload-card, .photo-card, .upload-box, .photo-section, .form-group, .field-group") ||
         input.parentElement || input)
      : input;
    clearTimeout(fieldErrorTimers.get(target));
    const oldOutline = target.style.outline;
    const oldBorder = target.style.borderColor;
    target.style.setProperty("border-color", "#ef4444", "important");
    target.style.setProperty("outline", "2px solid #ef4444", "important");
    target.style.outlineOffset = "2px";
    target.setAttribute("aria-invalid", "true");
    if (input.type !== "file") input.focus({preventScroll:false});
    fieldErrorTimers.set(target, setTimeout(() => {
      target.style.removeProperty("border-color");
      target.style.removeProperty("outline");
      target.style.removeProperty("outline-offset");
      if (oldBorder) target.style.borderColor = oldBorder;
      if (oldOutline) target.style.outline = oldOutline;
      target.removeAttribute("aria-invalid");
    }, 4000));
  }
  function showError(message) {
    errorBox.textContent = "";
    const targets = {
      "Please enter your full name.": "aadhaarName",
      "Please enter a valid 12-digit Aadhaar number.": "aadhaarNumber",
      "Please complete bank details.": !field("bankHolder").value.trim() ? "bankHolder" : "bankName",
      "Please enter a valid account number.": "bankAccount",
      "Account numbers do not match.": "bankConfirm",
      "Please enter a valid IFSC code.": "bankIFSC",
      "Please take a picture of yourself.": "profilePhoto",
      "Please take a picture with your vehicle.": "vehiclePhoto",
      "Please upload your bike RC photo.": "rcPhoto",
      "Please upload your driving licence photo.": "licencePhoto"
    };
    markInvalid(targets[message]);
  }

  // ========================================
  // NEXT BUTTON
  // ========================================

  next.addEventListener("click", async () => {
    if (photoChecking) return;
    errorBox.textContent = "";

    // AADHAAR DETAILS
    if (currentStep === 0) {
      if (!window.foodnatiGetVerifiedIdentity?.()) { window.foodnatiShakeDigiLocker?.(); return; }
      if (!field("aadhaarName").value.trim()) { markInvalid("aadhaarName"); return; }
      if (!/^\d{12}$/.test(field("aadhaarNumber").value.trim())) { markInvalid("aadhaarNumber"); return; }
      next.disabled = true;
      next.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
      const ok = await window.foodnatiCheckDigiLocker?.();
      next.textContent = "Next";
      next.disabled = false;
      window.foodnatiSyncDigiLockerNext?.();
      if (!ok || currentStep !== 0 || screen.hidden) return;
      showStep(1);
      return;
    }

    // BANK DETAILS
    if (currentStep === 1) {
      const holder =
        field("bankHolder").value.trim();

      const bank =
        field("bankName").value.trim();

      const account =
        field("bankAccount").value.trim();

      const confirm =
        field("bankConfirm").value.trim();

      const ifsc =
        field("bankIFSC").value.trim();

      if (!holder || !bank) {
        showError(
          "Please complete bank details."
        );
        return;
      }

      if (!/^\d{6,18}$/.test(account)) {
        showError(
          "Please enter a valid account number."
        );
        return;
      }

      if (account !== confirm) {
        showError(
          "Account numbers do not match."
        );
        return;
      }

      if (
        !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)
      ) {
        showError(
          "Please enter a valid IFSC code."
        );
        return;
      }

      showStep(2);
      return;
    }

    // PROFILE PHOTOS
    if (currentStep === 2) {
      const vehicle = getSelectedVehicle();

      const missing = [];
      if (!profileFile) missing.push(["profilePhoto", "Your selfie"]);
      if (vehicle !== "no-vehicle" && !vehiclePhotoFile)
        missing.push(["vehiclePhoto", "Vehicle photo"]);
      if ((vehicle === "bike" || vehicle === "electric-scooter") && !licencePhotoFile)
        missing.push(["licencePhoto", "Driving licence photo"]);

      if (missing.length) {
        missing.forEach(([id]) => markInvalid(id));
        errorBox.textContent = "Please upload the following photos:\n" +
          missing.map(([, label]) => label).join(", ") + ".";
        errorBox.setAttribute("role", "alert");
        errorBox.hidden = false;
        fitPhotoError();
        return;
      }

      photoChecking = true;
      const generation = ++photoCheckGeneration;
      next.disabled = true;
      next.innerHTML = '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>';
      next.setAttribute('aria-busy', 'true');
      let ok = false;
      let timer;
      try {
        ok = await Promise.race([
          Promise.resolve().then(() => window.foodnatiCheckDigiLocker?.()),
          new Promise(resolve => { timer = setTimeout(() => resolve(false), 20000); })
        ]);
      } catch (_) { ok = false; }
      finally {
        clearTimeout(timer);
        if (generation === photoCheckGeneration) {
          photoChecking = false;
          next.disabled = false;
          next.textContent = 'Continue';
          next.removeAttribute('aria-busy');
        }
      }
      if (generation !== photoCheckGeneration || currentStep !== 2 || screen.hidden) return;
      if (!ok) { showStep(0); return; }
      const identity = window.foodnatiGetVerifiedIdentity?.();
      if (!identity) { showStep(0); return; }
      const details = {
        full_name:
          identity.full_name,

        aadhaar_number:
          identity.masked_aadhaar,
        aadhaar_masked: true,
        verification_session_id: identity.verification_session_id,

        bank_details: {
          account_holder_name:
            field("bankHolder").value.trim(),

          bank_name:
            field("bankName").value.trim(),

          account_number:
            field("bankAccount").value.trim(),

          ifsc_code:
            field("bankIFSC").value.trim()
        },

        vehicle_type: vehicle,

        bike_rc_photo: vehicle === "bike" ? rcPhotoFile : null,
        driving_licence_photo:
          (vehicle === "bike" || vehicle === "electric-scooter")
            ? licencePhotoFile : null,

        profile_photo: profileFile,

        vehicle_photo:
          vehicle === "no-vehicle"
            ? null
            : vehiclePhotoFile
      };

      window.dispatchEvent(
        new CustomEvent(
          "foodnati:details-completed",
          {
            detail: details
          }
        )
      );

   showFinalScreen();
    }
  });

const finalScreen = document.getElementById("finalScreen");
const finalBackBtn = document.getElementById("finalBackBtn");
const finalSubmitBtn = document.getElementById("submitBtn");
const finalBannerTrack = document.getElementById("finalBannerTrack");
const finalBannerDots = document.querySelectorAll(".final-banner-dots span");

let finalBannerIndex = 0;
let finalBannerTimer = null;

function updateFinalBanner() {
  if (!finalBannerTrack) return;

  finalBannerTrack.style.transform =
    `translateX(-${finalBannerIndex * 100}%)`;

  finalBannerDots.forEach((dot, index) => {
    dot.classList.toggle("active", index === finalBannerIndex);
  });
}

function showFinalScreen() {
  saveStep("final");
  screen.hidden = true;
  finalScreen.hidden = false;

  document.body.classList.remove("details-active");
  document.body.classList.add("final-active");

  finalBannerIndex = 0;
  updateFinalBanner();

  clearInterval(finalBannerTimer);

  finalBannerTimer = setInterval(() => {
    finalBannerIndex = (finalBannerIndex + 1) % 2;
    updateFinalBanner();
  }, 3000);
}

// Called after Firebase confirms the existing authenticated session.
// Do not restore sensitive form values or file inputs from localStorage.
window.addEventListener("foodnati:restore-details", event => {
  let step = event.detail?.step;
  if (!["aadhaar", "bank", "photos", "final"].includes(step)) return;

  document.getElementById("vehicleScreen").hidden = true;
  locationScreen.hidden = true;
  document.querySelector(".login-page").hidden = true;
  document.body.classList.remove("vehicle-active", "location-active", "details-active", "final-active", "otp-active");

  if (!window.foodnatiGetVerifiedIdentity?.()) step = "aadhaar";
  if (step === "final") {
    showFinalScreen();
  } else {
    finalScreen.hidden = true;
    screen.hidden = false;
    document.body.classList.add("details-active");
    showStep(stepNames.indexOf(step));
  }
  window.scrollTo(0, 0);
});

finalBackBtn.addEventListener("click", () => {
  clearInterval(finalBannerTimer);

  finalScreen.hidden = true;
  screen.hidden = false;

  document.body.classList.remove("final-active");
  document.body.classList.add("details-active");

  showStep(2);
});

// Consent belongs only to the final submission step.
if (uploadConsent && finalSubmitBtn) {
  const updateFinalConsent = () => {
    finalSubmitBtn.disabled = !uploadConsent.checked;
  };
  uploadConsent.addEventListener("change", updateFinalConsent);
  updateFinalConsent();
}

 // Validate address before any submission handler runs (including submit.js).
 // No alert: only a red border for four seconds.
 finalSubmitBtn.addEventListener("click", event => {
   const ids = ["homeHouseNumber", "homeStreetName", "homeArea", "homeCity",
                "homeDistrict", "homeState", "homePincode"];
   const invalid = ids.find(id => !field(id)?.value?.trim()) ||
      (!/^\d{6}$/.test(field("homePincode")?.value?.trim() || "") ? "homePincode" : null);
   if (invalid) {
     event.preventDefault();
     event.stopImmediatePropagation();
     markInvalid(invalid);
   }
 }, true);

finalSubmitBtn.addEventListener("click", () => {
  if (uploadConsent && !uploadConsent.checked) return;
  const requiredIds = [
    "homeHouseNumber",
    "homeStreetName",
    "homeArea",
    "homeCity",
    "homeDistrict",
    "homeState",
    "homePincode"
  ];

  for (const id of requiredIds) {
    const input = field(id);
    if (!input.value.trim()) {
      input.focus();
      return;
    }
  }

  const pincode = field("homePincode").value.trim();

  if (!/^\d{6}$/.test(pincode)) {
    field("homePincode").focus();
    return;
  }

  const homeAddress = {
    house_number: field("homeHouseNumber").value.trim(),
    building_name: field("homeBuildingName").value.trim(),
    street_name: field("homeStreetName").value.trim(),
    landmark: field("homeLandmark").value.trim(),
    area: field("homeArea").value.trim(),
    city: field("homeCity").value.trim(),
    district: field("homeDistrict").value.trim(),
    state: field("homeState").value.trim(),
    pincode
  };

  window.dispatchEvent(
    new CustomEvent("foodnati:final-submit", {
      detail: { home_address: homeAddress }
    })
  );
});

})();
