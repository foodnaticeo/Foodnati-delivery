(() => {
  "use strict";

  /* =====================================
     FOODNATI CONFIGURATION
  ===================================== */

  // Price typography only; preserve existing sizes and colors.
  const priceFontStyle = document.createElement("style");
  priceFontStyle.textContent = `
    #fnMapBottomSheet .fn-food-dot, #fn-customer-sheet-overlay .fn-sheet-food-dot {
      width:12px!important;height:12px!important;min-width:12px!important;min-height:12px!important;flex:0 0 12px!important;box-sizing:border-box!important;border-width:1px!important;border-radius:2px!important;
    }
    #fnMapBottomSheet .fn-food-dot::after, #fnMapBottomSheet .fn-food-dot::before, #fn-customer-sheet-overlay .fn-sheet-food-dot::after {width:6px!important;height:6px!important;}
    .fn-cutlery-check {color:#11884a;display:flex;align-items:center;gap:7px;font-size:13px;margin:8px 0;}
    .fn-delivery-instruction-detail {font-size:12px;line-height:1.5;overflow-wrap:anywhere;margin:8px 0;color:#333;}
    #fnSlideBottomLayer .fn-instruction-strip {display:flex;align-items:center;gap:8px;max-width:100%;min-width:0;box-sizing:border-box;overflow-x:auto;white-space:nowrap;scrollbar-width:none;touch-action:pan-x;overscroll-behavior-x:contain;padding:8px 10px;margin:0 0 7px;border-radius:8px;background:#edf7ef;color:#17643a;font-family:inherit;font-weight:500;font-size:12px;line-height:1.4;}
    .fn-instruction-strip::-webkit-scrollbar {display:none;}
    .fn-instruction-strip > * {flex-shrink:0;}
    .fn-order-money-value,
    .fn-total-collect-value,
    .fn-pay-amount,
    .fn-earn-amount {
      font-family: Arial, sans-serif !important;
      font-weight: 500 !important;
      font-style: normal !important;
    }
  `;
  document.head.appendChild(priceFontStyle);

  const ORDERS_TABLE = "foodnati_orders";
  const RESTAURANTS_TABLE = "patnersfoodnati";
  const FOOD_TABLE = "foodnati";

  // Change this only if your foodnati table
  // uses a different product-name column.
  const FOOD_NAME_COLUMN = "product_name";

  const REFRESH_MS = 3000;
  document.getElementById("fnOrderDebug")?.remove();

  let busy = false;
  let lastRendered = "";
  let activePartner = null;
  let claimedOrderId = null;
  // Shared display lock: one order stays on screen until it is completed/cancelled.
  function fnLockedOrder() { return String(window.foodnatiLockedDisplayOrderId || ""); }
  function fnSetLockedOrder(id) { window.foodnatiLockedDisplayOrderId = id == null ? "" : String(id); }

  let claimInProgress = false;
  let slideSubmissionInProgress = false;

  // FOODNATI NEW ORDER ALERT: 90% in-app bell gain, four seconds, once per order.
  // Browser/phone media volume remains under the user's control.
  const fnAlertedOrders = new Set();
  let fnAlertAudio = null;
  let fnAlertTimeout = null;
  let fnAlertOrderId = null;
  let fnAudioUnlocked = false;

  function fnStopNewOrderAlert() {
    if (fnAlertTimeout !== null) clearTimeout(fnAlertTimeout);
    fnAlertTimeout = null;
    fnAlertOrderId = null;
    try { window.FoodnatiAndroid?.stopNewOrderVibration?.(); } catch (_) {}
    try { navigator.vibrate?.(0); } catch (_) {}
    if (fnAlertAudio) {
      try { fnAlertAudio.close(); } catch (_) {}
      fnAlertAudio = null;
    }
  }

  // Unlock Web Audio on a genuine user gesture where the browser requires it.
  function fnUnlockOrderAudio() {
    if (fnAudioUnlocked) return;
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextType) return;
    try {
      const context = new AudioContextType();
      context.resume().then(() => {
        fnAudioUnlocked = context.state === "running";
        context.close();
      }).catch(() => context.close());
    } catch (_) {}
  }
  document.addEventListener("pointerdown", fnUnlockOrderAudio, { passive: true });
  document.addEventListener("keydown", fnUnlockOrderAudio);

  function fnNewOrderBell(orderId) {
    const id = String(orderId ?? "");
    if (!id || fnAlertedOrders.has(id)) return;
    fnAlertedOrders.add(id); // Never retrigger from the 3-second polling refresh.
    fnStopNewOrderAlert();
    fnAlertOrderId = id;
    // Audio and haptics only; do not trigger external new-order sheet motion.
    const duration = 4;
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (AudioContextType) {
      try {
        const ctx = new AudioContextType();
        fnAlertAudio = ctx;
        // 0.9 = 90% of the app's bell gain; cannot override hardware volume.
        const master = ctx.createGain();
        master.gain.value = 0.9;
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -9;
        limiter.knee.value = 12;
        limiter.ratio.value = 10;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.18;
        master.connect(limiter);
        limiter.connect(ctx.destination);
        const start = ctx.currentTime + 0.015;
        // Two bell strikes every 0.8s for 4 seconds.
        for (let n = 0; n < 5; n++) {
          for (const offset of [0, 0.26]) {
            const t = start + n * 0.8 + offset;
            for (const [frequency, level] of [[880, 0.28], [1320, 0.12], [1760, 0.065]]) {
              const osc = ctx.createOscillator();
              const env = ctx.createGain();
              osc.type = "sine";
              osc.frequency.setValueAtTime(frequency, t);
              env.gain.setValueAtTime(0.0001, t);
              env.gain.exponentialRampToValueAtTime(level, t + 0.012);
              env.gain.exponentialRampToValueAtTime(0.0001, Math.min(t + 0.38, start + duration));
              osc.connect(env);
              env.connect(master);
              osc.start(t);
              osc.stop(Math.min(t + 0.39, start + duration));
            }
          }
        }
        ctx.resume().catch(() => {});
      } catch (error) {
        console.warn("New order bell unavailable:", error);
      }
    }
    // Vibrate/pause pattern totalling exactly four seconds where supported.
    try {
      if (window.FoodnatiAndroid?.vibrateNewOrder) {
        window.FoodnatiAndroid.vibrateNewOrder();
      } else {
        navigator.vibrate?.([350, 150, 350, 150, 350, 150, 350, 150, 350, 150, 350, 150, 350, 150, 350, 150]);
      }
    } catch (_) {}
    fnAlertTimeout = setTimeout(fnStopNewOrderAlert, 4000);
  }

  document.addEventListener("foodnati:order-accept", fnStopNewOrderAlert);

  window.addEventListener("foodnati:delivery-login", event => {
    const d = event.detail || {};
    if (d.verified && String(d.verificationStatus).toLowerCase() === "accepted") {
      activePartner = { id: d.partnerId, mobile: String(d.mobile || "").replace(/\D/g, "").slice(-10) };
    }
  });

  function getPartner() {
    return activePartner || window.foodnatiVerifiedPartner || null;
  }

  let orderToastTimer;
  function orderToast(message) {
    let el = document.getElementById("fnOrderClaimToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "fnOrderClaimToast";
      el.setAttribute("role", "status");
      el.style.cssText = "position:fixed;top:calc(env(safe-area-inset-top) + 65px);left:50%;transform:translateX(-50%);width:max-content;max-width:85vw;box-sizing:border-box;background:#222;color:#fff;padding:12px 16px;border-radius:10px;font:500 13px Arial,sans-serif;text-align:center;z-index:1000000;pointer-events:none;opacity:0;transition:opacity .2s ease";
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.style.opacity = "1";
    clearTimeout(orderToastTimer);
    orderToastTimer = setTimeout(() => { el.style.opacity = "0"; }, 4000);
  }
  function discardOffer(orderId, message) {
    fnStopNewOrderAlert();
    if (fnLockedOrder() === String(orderId)) fnSetLockedOrder(null);
    showWaiting();
    window.dispatchEvent(new CustomEvent("foodnati:order-map-data", {detail:{order:null,restaurantRow:null}}));
    orderToast(message);
  }

  async function claimOrder(orderId) {
    if (claimInProgress) return false;
    claimInProgress = true;
    try {
      const db = getClient();
      const partner = getPartner();
      if (!db || !partner?.id || !partner?.mobile) throw new Error("Verified delivery partner login required");

      const { data: person, error: personError } = await db
        .from("delierypatner")
        .select("id, patner_details, delivery_boy_location, verification_status")
        .eq("id", partner.id)
        .eq("verification_status", "accepted")
        .single();
      if (personError) throw personError;
      const details = parseJSON(person.patner_details);
      const mobile = String(details.mobile_number || "").replace(/\D/g, "").slice(-10);
      if (mobile !== String(partner.mobile).replace(/\D/g, "").slice(-10)) throw new Error("Partner mobile mismatch");
      const name = getText(details.name) || getText(details.full_name) || getText(details.partner_name) || getText(details.owner_name);
      if (!name) throw new Error("Delivery partner name missing");
      const location = parseJSON(person.delivery_boy_location);
      if (!getCoordinates(location.latitude, location.longitude) || !Number.isFinite(Date.parse(location.updated_at)) || Date.now()-Date.parse(location.updated_at)>30000) throw new Error("Valid partner GPS location unavailable");

      // Conditional update: only one partner can claim an unassigned order.
      // Supabase RLS must additionally restrict updates to the verified partner.
      const { data: claimed, error } = await db.from(ORDERS_TABLE)
        .update({
          delivery_name: name,
          delivery_boy_mobile_number: mobile,
          delivery_partner_location: location,
          assignment_status: "assigned"
        })
        .eq("order_id", orderId)
        .eq("restaurant_accept_status", "accepted")
        .is("delivery_boy_mobile_number", null)
        .eq("assignment_status", "offered")
        .eq("offered_partner_id", String(partner.id))
        .gt("offer_expires_at", new Date().toISOString())
        .not("order_status", "in", '("delivered","cancelled")')
        .select("order_id")
        .maybeSingle();
      if (error) throw error;
      if (!claimed) {
        const result = await db.from(ORDERS_TABLE).select("delivery_boy_mobile_number,order_status").eq("order_id", orderId).maybeSingle();
        if (result.error) throw result.error;
        const assigned = String(result.data?.delivery_boy_mobile_number || "").replace(/\D/g, "").slice(-10);
        discardOffer(orderId, assigned && assigned !== mobile ? "Order already accepted by another delivery partner." : "This order is no longer available.");
        return false;
      }
      claimedOrderId = String(orderId);
      // Trip duration begins when the partner successfully accepts the order.
      try { sessionStorage.setItem("foodnati:accepted:" + orderId, new Date().toISOString()); } catch (_) {}
      fnSetLockedOrder(orderId);
      document.dispatchEvent(new CustomEvent("foodnati:order-accept", { detail: { orderId, partnerId: partner.id } }));
      return true;
    } catch (error) {
      console.error("Order acceptance failed:", error);
      orderToast("Unable to accept order. Please try again.");
      return false;
    } finally {
      claimInProgress = false;
    }
  }


  /* =====================================
     SUPABASE CLIENT
  ===================================== */

  function getClient() {
    return (
      window.supabaseClient ||
      window._supabaseClient
    );
  }

  function getContent() {
    return document.querySelector(
      "#fnMapBottomSheet .fn-map-sheet-content"
    );
  }

  function isOnline() {
    return document
      .getElementById("fnOnlineMapSection")
      ?.classList.contains("fn-map-visible") === true;
  }

  /* =====================================
     HELPERS
  ===================================== */

  function parseJSON(value) {
    if (!value) return {};

    if (typeof value === "object") {
      return value;
    }

    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch {
        return {};
      }
    }

    return {};
  }

  function getText(value) {
    if (value === null || value === undefined) {
      return "";
    }

    if (
      typeof value !== "string" &&
      typeof value !== "number"
    ) {
      return "";
    }

    return String(value).trim();
  }

  function createText(tag, className, value) {
    const element = document.createElement(tag);

    element.className = className;
    element.textContent = value;

    return element;
  }

  /* =====================================
     COORDINATES
  ===================================== */

  function getCoordinates(lat, lng) {
    if (
      lat === null ||
      lat === undefined ||
      lat === "" ||
      lng === null ||
      lng === undefined ||
      lng === ""
    ) {
      return null;
    }

    const latitude = Number(lat);
    const longitude = Number(lng);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      return null;
    }

    return {
      lat: latitude,
      lng: longitude
    };
  }

  /* =====================================
     DISTANCE CALCULATION
  ===================================== */

  function calculateDistance(start, end) {
    if (!start || !end) return null;

    const rad = value => value * Math.PI / 180;

    const R = 6371;

    const dLat = rad(end.lat - start.lat);
    const dLng = rad(end.lng - start.lng);

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(start.lat)) *
      Math.cos(rad(end.lat)) *
      Math.sin(dLng / 2) ** 2;

    return 2 * R * Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );
  }

  function formatDistance(km) {
    if (km === null) {
      return "Distance unavailable";
    }

    return km.toFixed(2) + " Kilometer";
  }

  /* First 3 km: ₹30 fixed; each additional started km: ₹12. */
  function calculateEarnings(distanceKm) {
    if (!Number.isFinite(distanceKm) || distanceKm < 0) return null;
    return 30 + Math.max(0, Math.ceil(distanceKm - 3)) * 12;
  }

  function formatEarnings(amount) {
    if (amount === null) {
      return "Earnings unavailable";
    }

    return "₹" + amount.toFixed(2);
  }

  /* =====================================
     ADDRESS BLOCK
  ===================================== */

  function createDetail(label, value, icon = false) {
    const block = document.createElement("div");

    block.className = "fn-order-address-block";

    const title = createText(
      "h4",
      "fn-order-address-label",
      label
    );

    const description = createText(
      "p",
      "fn-order-address-value",
      value
    );

    if (icon) {
      description.textContent = "";

      const iconElement = document.createElement("i");

      iconElement.className =
        "fa-solid fa-location-dot";

      iconElement.setAttribute(
        "aria-hidden",
        "true"
      );

      const valueSpan = document.createElement("span");

      valueSpan.textContent = value;

      description.append(
        iconElement,
        valueSpan
      );
    }

    block.append(title, description);

    return block;
  }

  /* =====================================
     GET ORDER ITEMS
  ===================================== */

  function getOrderItems(order) {
    const sources = [
      order.items,
      order.food_items,
      order.order_items,
      order.cart_items,
      order.products
    ];

    for (const source of sources) {
      const parsed = parseJSON(source);

      if (Array.isArray(parsed)) {
        return parsed;
      }

      if (Array.isArray(parsed.items)) {
        return parsed.items;
      }

      if (Array.isArray(parsed.food_items)) {
        return parsed.food_items;
      }

      if (Array.isArray(parsed.products)) {
        return parsed.products;
      }
    }

    return [];
  }

  /* =====================================
     PRODUCT NAME
  ===================================== */

  function getItemName(item) {
    const details = parseJSON(item);

    return (
      getText(details.product_name) ||
      getText(details.item_name) ||
      getText(details.food_name) ||
      getText(details.name) ||
      getText(details.product?.name)
    );
  }

  /* =====================================
     VEG / NON-VEG DETECTION

     veg_or_nonveg = Yes -> VEG
     veg_or_nonveg = No  -> NON-VEG
  ===================================== */

  function getFoodType(item) {
    const details = parseJSON(item);

    const rawValue =
      details.veg_or_nonveg ??
      details.product?.veg_or_nonveg ??
      details.food_type ??
      details.item_type ??
      details.veg_nonveg ??
      details.veg_non_veg ??
      details.category ??
      "";

    const value = String(rawValue)
      .trim()
      .toLowerCase()
      .replace(/[\s_-]/g, "");

    if (
      value === "yes" ||
      value === "veg" ||
      value === "vegetarian" ||
      value === "true"
    ) {
      return "veg";
    }

    if (
      value === "no" ||
      value === "nonveg" ||
      value === "nonvegetarian" ||
      value === "false"
    ) {
      return "nonveg";
    }

    if (details.is_veg === true) {
      return "veg";
    }

    if (details.is_veg === false) {
      return "nonveg";
    }

    return "unknown";
  }

  /* =====================================
     FETCH VEG / NON-VEG FROM FOODNATI

     Matches product_name in foodnati table.
  ===================================== */

  async function attachFoodTypes(db, items) {
    if (!items.length) {
      return [];
    }

    const names = [
      ...new Set(
        items
          .map(getItemName)
          .filter(Boolean)
      )
    ];

    if (!names.length) {
      return items;
    }

    try {
      const { data, error } = await db
        .from(FOOD_TABLE)
        .select(
          `${FOOD_NAME_COLUMN}, veg_or_nonveg`
        )
        .in(FOOD_NAME_COLUMN, names);

      if (error) {
        console.error(
          "Foodnati food type loading error:",
          error
        );

        return items;
      }

      const foodMap = new Map();

      (data || []).forEach(food => {
        const name = getText(
          food[FOOD_NAME_COLUMN]
        ).toLowerCase();

        if (!name) return;

        if (!foodMap.has(name)) {
          foodMap.set(
            name,
            food.veg_or_nonveg
          );
        }
      });

      return items.map(item => {
        const details = parseJSON(item);

        const name = getItemName(details)
          .toLowerCase();

        const foodType = foodMap.get(name);

        return {
          ...details,

          veg_or_nonveg:
            foodType ??
            details.veg_or_nonveg ??
            null
        };
      });

    } catch (error) {
      console.error(
        "Food type fetch failed:",
        error
      );

      return items;
    }
  }

  /* =====================================
     DASHED DIVIDER
  ===================================== */

  function createDashedLine() {
    const line = document.createElement("div");

    line.className =
      "fn-order-dashed-divider";

    line.setAttribute(
      "aria-hidden",
      "true"
    );

    return line;
  }

  /* =====================================
     ITEMS SECTION

     ITEMS HEADING OUTSIDE BOX
     ITEMS NAMES INSIDE BOX
  ===================================== */

  function createItemsBlock(items) {
    const section = document.createElement("section");

    section.className =
      "fn-order-items-section";

    const dashedLine = createDashedLine();

    const heading = createText(
      "h4",
      "fn-order-items-heading",
      "Items"
    );

    const itemsBox = document.createElement("div");

    itemsBox.className =
      "fn-order-items-box";

    if (!items.length) {
      itemsBox.appendChild(
        createText(
          "p",
          "fn-order-item-empty",
          "Items unavailable"
        )
      );
    } else {
      items.forEach(item => {
        const details = parseJSON(item);

        const name =
          getItemName(details) ||
          "Item";

        const quantity =
          details.quantity ??
          details.qty ??
          details.count ??
          1;

        const foodType =
          getFoodType(details);

        const row =
          document.createElement("div");

        row.className =
          "fn-order-item-row";

        /* VEG / NON-VEG DOT */

        const dot =
          document.createElement("span");

        dot.className =
          "fn-food-dot " +
          (
            foodType === "veg"
              ? "fn-food-dot-veg"
              : foodType === "nonveg"
                ? "fn-food-dot-nonveg"
                : "fn-food-dot-unknown"
          );

        dot.setAttribute(
          "aria-hidden",
          "true"
        );

        dot.setAttribute(
          "title",
          foodType === "veg"
            ? "Veg"
            : foodType === "nonveg"
              ? "Non-Veg"
              : "Food type unavailable"
        );

        /* ITEM NAME */

        const nameElement = createText(
          "span",
          "fn-order-item-name",
          name
        );

        /* QUANTITY */

        const quantityElement = createText(
          "span",
          "fn-order-item-quantity",
          "× " + quantity
        );

        row.append(
          dot,
          nameElement,
          quantityElement
        );

        itemsBox.appendChild(row);
      });
    }

    section.append(
      dashedLine,
      heading,
      itemsBox
    );

    return section;
  }

  /* =====================================
     YOUR EARNINGS SECTION
  ===================================== */

  function createEarningsBlock(amount) {
    const section = document.createElement("section");
    section.className = "fn-order-earnings-section fn-order-money-row";
    section.append(
      createText("span", "fn-order-money-label", "Your Earnings"),
      createText("strong", "fn-order-money-value", formatEarnings(amount))
    );
    return section;
  }

  /* SLIDER: stays at the bottom of the sheet, outside scrolling details */
  function removeAcceptSlider() {
    document.getElementById("fnMapBottomSheet")?.classList.remove("fn-slider-dragging");
    document.getElementById("fnSlideBottomLayer")?.remove();
  }

  function orderStage(order) {
    const status = getText(order.order_status).toLowerCase().replace(/[\s_-]+/g, "");
    if (["ontheway", "pickedup", "outfordelivery"].includes(status)) return "deliver";
    return order.delivery_boy_mobile_number ? "pickup" : "accept";
  }

  async function confirmPickup(orderId) {
    try {
      const db = getClient();
      const partner = getPartner();
      if (!db || !partner?.mobile) throw new Error("Partner login unavailable");
      const mobile = String(partner.mobile).replace(/\D/g, "").slice(-10);

      const { data: person, error: gpsError } = await db.from("delierypatner")
        .select("delivery_boy_location, patner_details")
        .eq("id", partner.id).eq("verification_status", "accepted").single();
      if (gpsError) throw gpsError;
      const savedMobile = String(parseJSON(person.patner_details).mobile_number || "")
        .replace(/\D/g, "").slice(-10);
      if (savedMobile !== mobile) throw new Error("Partner verification failed");

      const location = parseJSON(person.delivery_boy_location);
      if (!getCoordinates(location.latitude, location.longitude)) {
        throw new Error("Valid current GPS unavailable");
      }
      const { data, error } = await db.from(ORDERS_TABLE)
        .update({
          order_status: "on the way",
          delivery_partner_location: location
        })
        .eq("order_id", orderId)
        .eq("delivery_boy_mobile_number", mobile)
        .not("order_status", "in", '("delivered","cancelled")')
        .select("order_id").maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Order is not assigned to this partner");
      return true;
    } catch (error) {
      console.error("Pickup failed:", error);
      orderToast("Pickup failed: " + (error.message || "Try again"));
      return false;
    }
  }

  function createAssignedDetails(order) {
    const box = document.createElement("section");
    box.className = "fn-assigned-order-details";
    const location = parseJSON(order.delivery_location);
    const preferences = parseJSON(order.customer_preferences);

    box.appendChild(createText("h4", "fn-customer-details-heading", "Customer Details"));

    const addPlainRow = (label, value, telephone = false) => {
      const row = document.createElement("div");
      row.className = "fn-customer-simple-row";
      row.appendChild(createText("span", "fn-customer-simple-label", label + " - "));
      const text = getText(value) || "--";
      const digits = text.replace(/\D/g, "");
      if (telephone && digits.length >= 10 && digits.length <= 15) {
        const link = document.createElement("a");
        link.className = "fn-customer-simple-phone";
        link.href = "tel:" + digits;
        link.textContent = text;
        link.setAttribute("aria-label", "Call customer " + text);
        row.appendChild(link);
      } else {
        row.appendChild(createText("span", "fn-customer-simple-value", text));
      }
      box.appendChild(row);
    };

    addPlainRow("Name", getText(location.recipient_name) || getText(order.customer_name));
    addPlainRow("Mobile", getText(location.recipient_phone) || getText(order.mobile_number), true);
    if (preferences.cutlery_needed === true) {
      const row = document.createElement("div");
      row.className = "fn-cutlery-check";
      const tick = document.createElement("i");
      tick.className = "fa-solid fa-check";
      tick.setAttribute("aria-hidden", "true");
      row.append(tick, document.createTextNode("Cutlery needed"));
      box.appendChild(row);
    }
    const instruction = getText(preferences.delivery_instruction);
    if (instruction) {
      const row = document.createElement("div");
      row.className = "fn-delivery-instruction-detail";
      row.append(createText("strong", "", "Delivery Instructions"), createText("div", "", instruction));
      box.appendChild(row);
    }

    return box;
  }

  /* Fixed action row above slider: only for assigned orders. */
  function createOrderActionButtons(order, restaurantRow) {
    const bar = document.createElement("div");
    bar.className = "fn-order-action-bar";
    const customer = parseJSON(order.delivery_location);
    const restaurant = parseJSON(order.restaurant_details);
    const rawPhone = getText(customer.recipient_phone) || getText(order.mobile_number);
    const phone = rawPhone.replace(/[^\d+]/g, "");
    const restaurantCoords = getCoordinates(
      restaurantRow?.restaurant_latitude ?? restaurant.restaurant_latitude ?? restaurant.location?.latitude,
      restaurantRow?.restaurant_longitude ?? restaurant.restaurant_longitude ?? restaurant.location?.longitude
    );
    const customerCoords = getCoordinates(customer.latitude, customer.longitude);

    function button(icon, label, action, enabled) {
      const element = document.createElement("button");
      element.type = "button";
      element.className = "fn-order-action-btn";
      element.disabled = !enabled;
      element.setAttribute("aria-label", label);
      const i = document.createElement("i");
      i.className = icon;
      i.setAttribute("aria-hidden", "true");
      const span = document.createElement("span");
      span.textContent = label;
      element.append(i, span);
      if (enabled) element.addEventListener("click", action);
      return element;
    }
    function navigate(coords) {
      if (!coords) return;
      const destination = `${coords.lat},${coords.lng}`;
      // Android WebView must intercept this HTTPS Maps URL using ACTION_VIEW.
      const url = "https://www.google.com/maps/dir/?api=1&destination=" +
        encodeURIComponent(destination) + "&travelmode=driving";
      window.location.href = url;
    }
    bar.append(
      button("fa-solid fa-phone", "Call", () => { window.location.href = "tel:" + phone; }, /^\+?\d{10,15}$/.test(phone)),
      button("fa-solid fa-store", "Restaurant", () => navigate(restaurantCoords), Boolean(restaurantCoords)),
      button("fa-solid fa-location-dot", "Customer", () => navigate(customerCoords), Boolean(customerCoords))
    );
    return bar;
  }

  let currentDisplayedOrder = null;
  let currentRestaurantRow = null;
  function syncInstructionStrip(layer, order, stage) {
    const instruction = stage !== "accept" ? getText(parseJSON(order?.customer_preferences).delivery_instruction) : "";
    const old = layer.querySelector(".fn-instruction-strip");
    if (!instruction) { old?.remove(); return; }
    if (old?.dataset.instruction === instruction) return;
    const strip = old || document.createElement("div");
    strip.className = "fn-instruction-strip";
    strip.dataset.instruction = instruction;
    strip.setAttribute("aria-label", "Delivery instructions");
    const icon = document.createElement("i");
    icon.className = "fa-solid fa-circle-info";
    icon.setAttribute("aria-hidden", "true");
    strip.replaceChildren(icon, createText("span", "", instruction));
    if (!old) layer.prepend(strip);
  }
  function showAcceptSlider(orderId, stage = "accept", order = null, restaurantRow = null) {
    order = order || currentDisplayedOrder;
    restaurantRow = restaurantRow || currentRestaurantRow;
    const sheet = document.getElementById("fnMapBottomSheet");
    if (!sheet) return;
    const existing = document.getElementById("fnSlideBottomLayer");
    if (existing?.dataset.orderId === String(orderId) && existing.dataset.stage === stage) { syncInstructionStrip(existing, order, stage); return; }
    removeAcceptSlider();

    const layer = document.createElement("div");
    layer.id = "fnSlideBottomLayer";
    layer.dataset.orderId = String(orderId);
    layer.dataset.stage = stage;
    layer.innerHTML = `
      <div class="fn-slide-track" id="fnTrack">
        <div class="fn-slide-fill" id="fnFill"></div>
        <div class="fn-slide-text" id="fnText">${stage === "deliver" ? "Slide to Deliver" : stage === "pickup" ? "Slide to Pickup" : "Slide to Accept"}</div>
        <div class="fn-slide-thumb" id="fnThumb" role="slider" tabindex="0"
          aria-label="${stage === "deliver" ? "Slide to deliver" : stage === "pickup" ? "Slide to pickup" : "Slide to accept order"}" aria-valuemin="0"
          aria-valuemax="100" aria-valuenow="0">
          <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
        </div>
      </div>`;
    if (stage !== "accept" && order) layer.prepend(createOrderActionButtons(order, restaurantRow));
    syncInstructionStrip(layer, order, stage);
    // Main sheet footer, never inside the scrollable order details.
    sheet.appendChild(layer);

    const track = layer.querySelector("#fnTrack");
    const thumb = layer.querySelector("#fnThumb");
    const fill = layer.querySelector("#fnFill");
    const label = layer.querySelector("#fnText");
    let dragging = false;
    let accepted = false;
    let submitting = false;
    let currentX = 0;
    let pointerOffset = 0;
    let pointerId = null;
    let feedbackStep = 0;
    let slideAudio = null;
    function feedback(done = false) {
      try { navigator.vibrate?.(done ? 22 : 8); } catch (_) {}
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        if (!slideAudio || slideAudio.state === "closed") slideAudio = new Audio();
        const ctx = slideAudio;
        ctx.resume().catch(() => {});
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        const t = ctx.currentTime;
        osc.frequency.value = done ? 720 : 480;
        gain.gain.setValueAtTime(.035, t);
        gain.gain.exponentialRampToValueAtTime(.0001, t + .055);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(t); osc.stop(t + .06);
        osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      } catch (_) {}
    }
    function unlockSheet() {
      sheet.classList.remove("fn-slider-dragging");
      pointerId = null;
      if (slideAudio) { const ctx = slideAudio; slideAudio = null; setTimeout(() => ctx.close().catch(() => {}), 180); }
    }

    const maxX = () => Math.max(0, track.clientWidth - thumb.offsetWidth - 10);
    function moveThumb(x) {
      currentX = Math.max(0, Math.min(x, maxX()));
      thumb.style.left = (5 + currentX) + "px";
      fill.style.width = (currentX > 0 ? currentX + thumb.offsetWidth + 5 : 0) + "px";
      label.style.color = currentX > maxX() * .45 ? "#fff" : "#11884a";
      thumb.setAttribute("aria-valuenow", String(Math.round(currentX / (maxX() || 1) * 100)));
    }
    function showSubmitting() {
      submitting = true;
      slideSubmissionInProgress = true;
      layer.classList.add("fn-slide-loading");
      label.textContent = "";
      thumb.innerHTML = '<span class="fn-slide-spinner" aria-hidden="true"></span>';
      thumb.setAttribute("aria-busy", "true");
    }
    function stopSubmitting() {
      submitting = false;
      slideSubmissionInProgress = false;
      layer.classList.remove("fn-slide-loading");
      thumb.innerHTML = '<i class="fa-solid fa-arrow-right" aria-hidden="true"></i>';
      thumb.removeAttribute("aria-busy");
    }
    async function acceptOrder() {
      if (accepted || submitting) return;
      if (stage === "deliver") {
        if (!order || String(order.order_id) !== String(orderId)) { moveThumb(0); return; }
        window.FoodnatiDeliveryCompletion.open({ order, restaurantRow, items: getOrderItems(order) });
        moveThumb(0);
        return;
      }
      if (stage === "pickup") {
        showSubmitting();
        const success = await confirmPickup(orderId);
        stopSubmitting();
        if (success) {
          accepted = true;
          try { sessionStorage.setItem("foodnati:pickup:" + orderId, new Date().toISOString()); } catch (_) {}
          window.FoodnatiDeliveryCompletion?.beginTrip(orderId);
          window.dispatchEvent(new CustomEvent("foodnati:order-pickup", { detail: { orderId } }));
          window.dispatchEvent(new CustomEvent("foodnati:order-map-data", {detail:{order:{...order,order_status:"on the way"},restaurantRow}}));
          // Refresh after loading guard is released; otherwise checkOrders() exits early.
          lastRendered = "";
          showAcceptSlider(orderId, "deliver", { ...order, order_status: "on the way" }, restaurantRow);
          await checkOrders();
        } else {
          label.textContent = "Slide to Pickup";
          moveThumb(0);
        }
        return;
      }
      showSubmitting();
      const success = await claimOrder(orderId);
      stopSubmitting();
      if (success) {
        accepted = true;
        stopOfferTimer();
        showNewOrder({ ...order, delivery_boy_mobile_number: getPartner()?.mobile, assignment_status: "assigned" }, restaurantRow, getOrderItems(order));
        sheet.dataset.orderStage = "pickup";
        window.dispatchEvent(new CustomEvent("foodnati:collapse-order-sheet"));
        checkOrders();
      } else {
        label.textContent = "Slide to Accept";
        moveThumb(0);
        await checkOrders();
      }
    }
    thumb.addEventListener("pointerdown", e => {
      e.stopPropagation(); // Do not drag the parent order sheet.
      if (accepted || submitting || (e.pointerType === "mouse" && e.button !== 0)) return;
      dragging = true;
      pointerId = e.pointerId;
      feedbackStep = 0;
      sheet.classList.add("fn-slider-dragging");
      thumb.style.transition = fill.style.transition = "none";
      feedback();
      pointerOffset = e.clientX - thumb.getBoundingClientRect().left;
      thumb.setPointerCapture(e.pointerId);
    });
    thumb.addEventListener("pointermove", e => {
      e.stopPropagation();
      if (!dragging || accepted || submitting || e.pointerId !== pointerId) return;
      const rect = track.getBoundingClientRect();
      moveThumb(e.clientX - rect.left - pointerOffset - 5);
      const step = Math.floor(currentX / (maxX() || 1) * 4);
      if (step > feedbackStep) { feedbackStep = step; feedback(); }
    });
    function endDrag() {
      if (!dragging || accepted || submitting) return;
      dragging = false;
      if (currentX >= maxX() * 0.9 && maxX() > 0) { feedback(true); unlockSheet(); acceptOrder(); }
      else {
        unlockSheet();
        thumb.style.transition = "left .25s ease";
        fill.style.transition = "width .25s ease";
        moveThumb(0);
        setTimeout(() => {
          thumb.style.transition = "";
          fill.style.transition = "";
        }, 250);
      }
    }
    thumb.addEventListener("pointerup", e => { e.stopPropagation(); if (e.pointerId === pointerId) endDrag(); });
    function cancelDrag(e) { e.stopPropagation(); if (!dragging || e.pointerId !== pointerId) return; dragging = false; unlockSheet(); moveThumb(0); }
    thumb.addEventListener("pointercancel", cancelDrag);
    thumb.addEventListener("lostpointercapture", cancelDrag);
    // Keep legacy touch/mouse sheet handlers from receiving slider gestures.
    for (const type of ["touchstart", "touchmove", "touchend", "touchcancel", "mousedown", "mousemove", "mouseup"]) {
      track.addEventListener(type, e => e.stopPropagation(), {passive:true});
    }
    thumb.addEventListener("keydown", e => {
      if (accepted || submitting) return;
      if (e.key === "ArrowRight") { e.preventDefault(); moveThumb(currentX + maxX()/10); }
      if (e.key === "ArrowLeft") { e.preventDefault(); moveThumb(currentX - maxX()/10); }
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); acceptOrder(); }
    });
    window.addEventListener("resize", () => {
      if (layer.isConnected) moveThumb(accepted ? maxX() : 0);
    });
  }

  /* =====================================
     WAITING SCREEN
  ===================================== */

  let offerFrame = 0;
  let offerGeneration = 0;
  function stopOfferTimer() { cancelAnimationFrame(offerFrame); offerGeneration++; }
  function startOfferTimer(order, icon) {
    stopOfferTimer();
    const generation = offerGeneration;
    const expiry = Date.parse(order.offer_expires_at);
    const start = Date.parse(order.offer_started_at);
    const duration = Number.isFinite(start) && expiry > start ? expiry - start : 40000;
    if (!Number.isFinite(expiry)) return;
    icon.classList.add("fnOfferCountdown");
    const ring = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    ring.setAttribute("viewBox", "0 0 52 52");
    ring.setAttribute("aria-hidden", "true");
    ring.innerHTML = '<circle cx="26" cy="26" r="24" fill="none" stroke="#dceee3" stroke-width="3"/><circle cx="26" cy="26" r="24" fill="none" stroke="#11884a" stroke-width="3" stroke-linecap="round" pathLength="100" transform="rotate(-90 26 26)"/>';
    icon.append(ring);
    const progress = ring.lastElementChild;
    function frame() {
      if (generation !== offerGeneration || !icon.isConnected) return;
      const remaining = Math.max(0, expiry - Date.now());
      progress.setAttribute("stroke-dasharray", `${Math.min(100, remaining / duration * 100)} 100`);
      icon.setAttribute("aria-label", Math.ceil(remaining / 1000) + " seconds remaining");
      if (remaining > 0) { offerFrame = requestAnimationFrame(frame); return; }
      if (claimInProgress || slideSubmissionInProgress) { offerFrame = requestAnimationFrame(frame); return; }
      if (currentDisplayedOrder && orderStage(currentDisplayedOrder) === "accept" && String(currentDisplayedOrder.order_id) === String(order.order_id)) {
        fnStopNewOrderAlert(); fnSetLockedOrder(null); showWaiting();
        window.dispatchEvent(new CustomEvent("foodnati:order-map-data", {detail:{order:null,restaurantRow:null}}));
        checkOrders();
      }
    }
    offerFrame = requestAnimationFrame(frame);
  }
  const offerStyle = document.createElement("style");
  offerStyle.textContent = `.fnOfferCountdown{position:relative;isolation:isolate}.fnOfferCountdown svg{position:absolute;inset:-5px;width:calc(100% + 10px);height:calc(100% + 10px);pointer-events:none;z-index:2}.fn-order-wait-enter{animation:fnWaitEnter .18s ease-out both}@keyframes fnWaitEnter{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}@media(prefers-reduced-motion:reduce){.fn-order-wait-enter{animation:none}}`;
  document.head.appendChild(offerStyle);

  const bagSearchStyle = document.createElement("style");
  bagSearchStyle.textContent = `
    #fnMapBottomSheet .fn-bag-search {position:relative;width:120px;height:100px;flex:0 0 100px;margin:0 auto;display:grid;place-items:center;overflow:hidden;pointer-events:none;}
    #fnMapBottomSheet .fn-bag-search-image {width:88px;height:88px;object-fit:contain;display:block;}
    #fnMapBottomSheet .fn-bag-search-orbit {position:absolute;inset:0;display:grid;place-items:center;}
    #fnMapBottomSheet .fn-bag-search-orbit svg {width:42px;height:42px;animation:fnBagSearchOrbit 2.8s linear infinite;filter:drop-shadow(0 2px 2px #0002);}
    @keyframes fnBagSearchOrbit {from{transform:rotate(0deg) translateX(25px) rotate(0deg)}to{transform:rotate(360deg) translateX(25px) rotate(-360deg)}}
    @media(prefers-reduced-motion:reduce){#fnMapBottomSheet .fn-bag-search-orbit svg{animation:none;transform:translateX(20px)}}
  `;
  document.head.appendChild(bagSearchStyle);
  function showWaiting() {
    stopOfferTimer();
    removeAcceptSlider();
    const mainSheet = document.getElementById("fnMapBottomSheet");
    if (mainSheet?.dataset.orderStage) { delete mainSheet.dataset.orderStage; window.dispatchEvent(new CustomEvent("foodnati:collapse-order-sheet")); }
    mainSheet?.classList.remove("fn-compact-order-sheet");
    currentDisplayedOrder = null;
    currentRestaurantRow = null;
    const content = getContent();

    if (!content) return;

    if (
      content.dataset.mode === "waiting" && content.querySelector(".fn-bag-search")
    ) {
      return;
    }

    lastRendered = "";

    content.dataset.mode = "waiting";

    content.innerHTML = `
      <div class="fn-bag-search" role="status" aria-label="Searching for orders">
        <img alt="" class="fn-bag-search-image" decoding="async">
        <div class="fn-bag-search-orbit" aria-hidden="true">
          <svg viewBox="0 0 48 48" fill="none"><circle cx="20" cy="20" r="13" fill="white" fill-opacity=".55" stroke="#11884a" stroke-width="4"/><path d="M30 30L42 42" stroke="#11884a" stroke-width="6" stroke-linecap="round"/></svg>
        </div>
      </div>
    `;
    const bag = content.querySelector(".fn-bag-search-image");
    // Android WebView intercepts these same-origin paths and serves bundled assets first.
    const bagSources = ["/images/bag2.png", "/bag2.png"];
    let bagSourceIndex = 0;
    bag.addEventListener("error", () => {
      bagSourceIndex++;
      if (bagSourceIndex < bagSources.length) bag.src = bagSources[bagSourceIndex];
      else bag.style.visibility = "hidden";
    });
    bag.src = bagSources[0];
  }

  /* =====================================
     NEW ORDER SCREEN
  ===================================== */

  function showNewOrder(
    order,
    restaurantRow,
    items
  ) {
    const content = getContent();

    if (!content) return;

    const restaurantDetails =
      parseJSON(order.restaurant_details);

    const deliveryLocation =
      parseJSON(order.delivery_location);

    /* RESTAURANT NAME */

    const restaurantName =
      getText(
        restaurantDetails.restaurant_name
      ) ||
      getText(
        restaurantDetails.name
      ) ||
      "Restaurant";

    /* RESTAURANT ADDRESS */

    const restaurantAddress =
      getText(
        restaurantRow?.restaurant_address
      ) ||
      "Restaurant address unavailable";

    /* CUSTOMER ADDRESS */

    const customerAddress =
      getText(
        deliveryLocation.address
      ) ||
      "Customer address unavailable";

    /* RESTAURANT GPS */

    const restaurantCoords =
      getCoordinates(
        restaurantRow?.restaurant_latitude,
        restaurantRow?.restaurant_longitude
      );

    /* CUSTOMER GPS */

    const customerCoords =
      getCoordinates(
        deliveryLocation.latitude,
        deliveryLocation.longitude
      );

    /* DISTANCE */

    const distance = calculateDistance(
      restaurantCoords,
      customerCoords
    );

    const distanceText =
      formatDistance(distance);

    /* AUTOMATIC EARNINGS */

    const earnings =
      calculateEarnings(distance);

    /* PREVENT UNNECESSARY RENDER */

    const renderKey = JSON.stringify({
      orderId: order.order_id,
      stage: orderStage(order),
      customerName: order.customer_name,
      customerMobile: order.mobile_number,
      customerPreferences: order.customer_preferences,
      deliveryLocation: order.delivery_location,
      restaurantName,
      restaurantAddress,
      customerAddress,
      distanceText,
      earnings,
      offerExpiry: order.offer_expires_at,
      billDetails: order.bill_details,
      items,
      assigned: Boolean(order.delivery_boy_mobile_number)
    });

    if (
      content.dataset.mode === "new-order" &&
      lastRendered === renderKey
    ) {
      return;
    }

    lastRendered = renderKey;

    content.dataset.mode = "new-order";

    const stage = orderStage(order);
    const card = document.createElement("div");
    card.className = "fnCompactOrder";
    const header = document.createElement("div");
    header.className = "fnAcceptedOrder";
    header.innerHTML = `<div class="fnAcceptedIcon"><i class="fa-solid ${stage === "accept" ? "fa-bell" : "fa-check"}"></i></div><div class="fnAcceptedInfo"><h3>${stage === "accept" ? "New Order" : stage === "pickup" ? "Accepted Order" : "Picked Up Order"}</h3><p>${stage === "accept" ? "You have a new order!" : "You're ready to go!"}</p></div><div class="fnAcceptedNumber"><span>ORDER</span><strong></strong></div>`;
    header.querySelector("strong").textContent = "#" + order.order_id;
    const locations = document.createElement("div");
    locations.className = "fnOrderLocations";
    function locationBlock(side, icon, label, name, address) {
      const box = document.createElement("div"); box.className = side;
      const tag = document.createElement("div"); tag.className = "fnLocationLabel";
      tag.innerHTML = `<i class="fa-solid ${icon}"></i>`;
      tag.append(createText("span", "", label));
      box.append(tag, createText("h4", "fnLocationName", name), createText("p", "fnLocationAddress", address));
      return box;
    }
    locations.append(locationBlock("fnRestaurantDetails", "fa-store", "PICKUP", restaurantName, restaurantAddress), locationBlock("fnCustomerDetails", "fa-location-dot", "DELIVERY", "Customer Address", customerAddress));
    const summary = document.createElement("div"); summary.className = "fnOrderSummary";
    function summaryRow(label, value, money = false) {
      const row = document.createElement("div"); row.className = "fnOrderSummaryRow";
      row.append(createText("span", "fnOrderSummaryLabel", label), createText("span", "fnOrderSummaryValue" + (money ? " fnOrderEarningsValue" : ""), value));
      summary.append(row);
    }
    summaryRow("Distance", distance === null ? "Unavailable" : Number(distance.toFixed(2)) + " km");
    summaryRow("Your Earnings", earnings === null ? "Unavailable" : "₹" + earnings, true);
    card.append(header, locations);
    if (stage === "accept") card.append(summary);
    if (stage !== "accept") {
      const total = parseJSON(order.bill_details).final_total;
      const details = document.createElement("section");
      details.className = "fnExpandedOrderDetails";
      const payment = document.createElement("div");
      payment.className = "fnOrderSummary";
      payment.append(createText("h4", "fnLocationName", "Payment Details"));
      const row = document.createElement("div");
      row.className = "fnOrderSummaryRow";
      row.append(createText("span", "fnOrderSummaryLabel", "Total to Collect Amount"), createText("span", "fnOrderSummaryValue fnOrderEarningsValue", total != null && total !== "" && Number.isFinite(Number(total)) ? "₹" + Number(total).toFixed(2) : "Unavailable"));
      payment.append(row);
      details.append(summary, createItemsBlock(items), payment, createAssignedDetails(order));
      card.append(details);
    }
    content.replaceChildren(card);
    stopOfferTimer();
    if (stage === "accept") startOfferTimer(order, header.querySelector(".fnAcceptedIcon"));
    const mainSheet = content.closest("#fnMapBottomSheet");
    const previousStage = mainSheet?.dataset.orderStage;
    if (mainSheet) { mainSheet.classList.add("fn-compact-order-sheet"); mainSheet.dataset.orderStage = stage; }
    if (stage !== "accept" && (!previousStage || previousStage === "accept")) window.dispatchEvent(new CustomEvent("foodnati:collapse-order-sheet"));
    removeAcceptSlider();
    currentDisplayedOrder = order;
    currentRestaurantRow = restaurantRow;
    showAcceptSlider(order.order_id, stage, order, restaurantRow);
  }

  /* =====================================
     FETCH ACCEPTED ORDERS
  ===================================== */

  async function checkOrders() {
    if (busy || slideSubmissionInProgress || window.FoodnatiDeliveryCompletion?.isShowing) return;
    if (!isOnline()) { return; }
    const initialContent = getContent();
    if (initialContent && initialContent.dataset.mode !== "new-order" && !initialContent.querySelector(".fn-bag-search")) showWaiting();

    const db = getClient();

    if (!db) { return; }

    busy = true;


    try {
      /* FETCH ACCEPTED ORDER */

      const partner = getPartner();
      if (!partner?.id || !partner?.mobile) { return; }
      const mobile = String(partner.mobile).replace(/\D/g, "").slice(-10);
      // Always honor the currently displayed order, even when new orders arrive.
      // Revalidate it against Supabase before retaining the lock.
      let order = null;
      const lockedId = fnLockedOrder();
      if (lockedId) {

        const locked = await db.from(ORDERS_TABLE).select("*")
          .eq("order_id", lockedId)
          .eq("restaurant_accept_status", "accepted")
          .not("order_status", "in", '("delivered","cancelled")')
          .limit(1);
        if (locked.error) throw locked.error;
        const candidate = locked.data?.[0];
        const assigned = String(candidate?.delivery_boy_mobile_number || "").replace(/\D/g, "").slice(-10);
        if (candidate && (assigned === mobile || (!assigned && candidate.assignment_status === "offered" && String(candidate.offered_partner_id) === String(partner.id) && Date.parse(candidate.offer_expires_at)>Date.now()))) order = candidate;
        else {
          fnSetLockedOrder(null);
          if (assigned && assigned !== mobile && currentDisplayedOrder && !currentDisplayedOrder.delivery_boy_mobile_number) {
            discardOffer(lockedId, "Order already accepted by another delivery partner.");
          }
        }
      }
      if (!order) {

        const own = await db.from(ORDERS_TABLE).select("*")
          .eq("restaurant_accept_status", "accepted")
          .eq("delivery_boy_mobile_number", mobile)
          .not("order_status", "in", '("delivered","cancelled")')
          .order("order_id", { ascending: true }).limit(1);
        if (own.error) throw own.error;
        order = own.data?.[0];
      }
      if (!order) {

        const gpsResult = await db.from("delierypatner")
          .select("delivery_boy_location").eq("id", partner.id).single();
        if (gpsResult.error) throw gpsResult.error;
        const gps = parseJSON(gpsResult.data?.delivery_boy_location);
        const gpsAge = Date.now() - Date.parse(gps.updated_at);
        const gpsReady = Boolean(getCoordinates(gps.latitude, gps.longitude)) &&
          Number.isFinite(gpsAge) && gpsAge >= -5000 && gpsAge <= 30000 &&
          window.foodnatiGpsDeviceOff !== true;
        if (gpsReady && isOnline()) {

          const dispatch = await db.rpc("foodnati_dispatch_tick");
          if (dispatch.error) throw dispatch.error;
        }

        const open = await db.from(ORDERS_TABLE).select("*")
          .eq("restaurant_accept_status", "accepted")
          .is("delivery_boy_mobile_number", null)
          .eq("assignment_status", "offered")
          .eq("offered_partner_id", String(partner.id))
          .gt("offer_expires_at", new Date().toISOString())
          .not("order_status", "in", '("delivered","cancelled")')
          .order("order_id", { ascending: true }).limit(1);
        if (open.error) throw open.error;
        order = open.data?.[0];
      }

      if (order && !order.delivery_boy_mobile_number) {

        const {data:p,error:e}=await db.from("delierypatner").select("delivery_boy_location").eq("id",partner.id).single();
        const age=Date.now()-Date.parse(parseJSON(p?.delivery_boy_location).updated_at);
        if(e || !Number.isFinite(age) || age>30000 || age< -5000 || window.foodnatiGpsDeviceOff === true) {

          order=null;fnSetLockedOrder(null);
        }
      }
      if (order) fnSetLockedOrder(order.order_id);
      if (!order) {
        fnStopNewOrderAlert();
        showWaiting();

        window.dispatchEvent(new CustomEvent("foodnati:order-map-data", { detail: { order: null, restaurantRow: null } }));
        return;
      }

      if (!order.delivery_boy_mobile_number) {
        fnNewOrderBell(order.order_id);
      } else if (fnAlertOrderId === String(order.order_id)) {
        fnStopNewOrderAlert();
      }

      /* RESTAURANT ID */

      const restaurantDetails =
        parseJSON(order.restaurant_details);

      const restaurantId =
        restaurantDetails.restaurant_id;

      const itemsPromise = order.delivery_boy_mobile_number ? attachFoodTypes(db, getOrderItems(order)) : Promise.resolve(getOrderItems(order));
      let restaurantRow = null;

      /* FETCH RESTAURANT DETAILS */

      if (
        restaurantId !== null &&
        restaurantId !== undefined &&
        restaurantId !== ""
      ) {
        const {
          data,
          error
        } = await db
          .from(RESTAURANTS_TABLE)
          .select(
            "*"
          )
          .eq(
            "restaurant_id",
            restaurantId
          )
          .limit(1)
          .maybeSingle();

        if (error) {
          console.error(
            "Restaurant loading error:",
            error
          );
        } else {
          restaurantRow = data;
        }
      }

      /* FETCH ORDER ITEMS */

      const orderItems =
        getOrderItems(order);

      /* GET VEG/NON-VEG FROM FOODNATI */

      const updatedItems =
        await itemsPromise;

      /* DISPLAY ORDER */
      if (slideSubmissionInProgress || claimInProgress || !isOnline()) return;
      if (!order.delivery_boy_mobile_number && (claimedOrderId === String(order.order_id) || Date.parse(order.offer_expires_at) <= Date.now() || window.foodnatiGpsDeviceOff === true)) return;

      if (!getContent()) { return; }
      showNewOrder(
        order,
        restaurantRow,
        updatedItems
      );

      window.dispatchEvent(new CustomEvent("foodnati:order-map-data", {
        detail: { order, restaurantRow }
      }));

    } catch (error) {

      console.error(
        "Foodnati orders error:",
        error
      );
    } finally {
      busy = false
    }
  }

  window.FoodnatiOrderFeed = {
    refresh: async () => { lastRendered = ""; await checkOrders(); },
    toast: orderToast,
    getPartner: () => getPartner(),
    getClient: () => getClient()
  };

  /* =====================================
     AUTO REFRESH
  ===================================== */

  setInterval(
    checkOrders,
    REFRESH_MS
  );

  if (
    document.readyState === "loading"
  ) {
    document.addEventListener(
      "DOMContentLoaded",
      checkOrders
    );
  } else {
    checkOrders();
  }

})();

/* Foodnati delivery completion UI + Supabase client-side sync (no server.js) */
(() => {
  "use strict";
  const ORDERS = "foodnati_orders", PARTNERS = "delierypatner";
  const $ = id => document.getElementById(id);
  const json = v => { if (!v) return {}; if (typeof v === "object") return v; try { return JSON.parse(v); } catch { return {}; } };
  const num = v => v === null || v === undefined || v === "" ? NaN : Number(v);
  const text = v => v === null || v === undefined ? "" : String(v).trim();
  const money = n => "₹" + Number(n).toLocaleString("en-IN", {maximumFractionDigits:2});
  const mobile10 = v => text(v).replace(/\D/g, "").slice(-10);
  const coords = v => {
    v=json(v); const lat=num(v.latitude??v.lat), lng=num(v.longitude??v.lng??v.long);
    return Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180&&(lat||lng)?{lat,lng}:null;
  };
  const haversine=(a,b)=>{
    if(!a||!b)return null;
    const r=Math.PI/180, dLat=(b.lat-a.lat)*r,dLon=(b.lng-a.lng)*r;
    const h=Math.sin(dLat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLon/2)**2;
    return 12742*Math.asin(Math.min(1,Math.sqrt(h)));
  };
  const db=()=>window.supabaseClient||window._supabaseClient;
  const partner=()=>window.FoodnatiOrderFeed?.getPartner?.()||window.foodnatiVerifiedPartner;
  let current=null, busy=false, isShowing=false, watchId=null, lastFix=null, traveledKm=0;
  let pickupAt=null, paidConfirmed=false, trackingOrderId=null;
  const trackingKey=id=>"foodnati:trip:"+id;
  function persistTrip(){
    if(!trackingOrderId)return;
    try {sessionStorage.setItem(trackingKey(trackingOrderId),JSON.stringify({traveledKm,pickupAt,lastFix}));}catch(_){}
  }
  function stopTracking(){if(watchId!==null){try{navigator.geolocation.clearWatch(watchId)}catch(_){}watchId=null;}lastFix=null;}
  function startTracking(orderId){
    stopTracking(); trackingOrderId=orderId; traveledKm=0; pickupAt=null;
    try {
      const saved=json(sessionStorage.getItem(trackingKey(orderId)));
      traveledKm=Math.max(0,Number(saved.traveledKm)||0);
      pickupAt=sessionStorage.getItem("foodnati:accepted:"+orderId)||saved.pickupAt||sessionStorage.getItem("foodnati:pickup:"+orderId)||null;
      lastFix=saved.lastFix||null;
    }catch(_){}
    if(!pickupAt)pickupAt=new Date().toISOString();
    persistTrip();
    if(!navigator.geolocation)return;
    try{
      watchId=navigator.geolocation.watchPosition(pos=>{
        const fix={lat:pos.coords.latitude,lng:pos.coords.longitude,at:pos.timestamp,accuracy:pos.coords.accuracy};
        if(!Number.isFinite(fix.accuracy)||fix.accuracy>65)return;
        if(lastFix){
          const delta=(fix.at-lastFix.at)/1000, km=haversine(lastFix,fix);
          // Exclude stationary GPS jitter and impossible jumps (> 110 km/h).
          if(delta>0&&delta<300&&km>=0.025&&km/delta*3600<=110)traveledKm+=km;
        }
        lastFix=fix;persistTrip();
      },()=>{}, {enableHighAccuracy:true,maximumAge:2000,timeout:15000});
    }catch(_){}
  }
  function css(){
    if($("fn-delivery-style"))return;
    const s=document.createElement("style");s.id="fn-delivery-style";
    s.textContent=`
      #fn-delivery-overlay,#fn-confirm-overlay{position:fixed;inset:0;z-index:999990;background:#0007;display:none;align-items:flex-end;font-family:Poppins,Arial,sans-serif}
      #fn-delivery-overlay.open,#fn-confirm-overlay.open{display:flex}
      .fn-payment-sheet{width:100%;height:80dvh;display:flex;flex-direction:column;padding:14px 18px calc(20px + env(safe-area-inset-bottom));background:#fff;border-radius:24px 24px 0 0;box-sizing:border-box}
      .fn-payment-head{display:flex;justify-content:flex-end}.fn-payment-close{border:0;background:#f1f2f3;border-radius:50%;width:32px;height:32px}
      .fn-payment-scanner{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}.fn-payment-scanner img{max-width:min(94vw,440px);max-height:100%;object-fit:contain}
      .fn-pay-amount{text-align:center;font-size:23px;font-weight:600;margin:12px 0}.fn-paid-btn{width:100%;height:46px;border:0;border-radius:11px;background:#16a34a;color:white;font-weight:600}
      #fn-confirm-overlay{z-index:999991}.fn-confirm-sheet{background:white;width:100%;border-radius:24px 24px 0 0;padding:17px 20px calc(24px + env(safe-area-inset-bottom));box-sizing:border-box;text-align:center}
      .fn-confirm-handle{height:4px;width:38px;background:#e4e4e7;border-radius:10px;margin:0 auto 25px}.fn-confirm-title{font-size:16px;font-weight:600;line-height:1.65;margin:0 auto 25px;max-width:330px}
      .fn-confirm-actions{display:flex;gap:12px}.fn-confirm-actions button{flex:1;height:46px;border:0;border-radius:11px;font-weight:600;position:relative;overflow:hidden}.fn-no{background:#f2f3f5}.fn-yes{background:#171717;color:white}.fn-progress{position:absolute;inset:0 auto 0 0;background:#16a34a;width:0}.fn-yes-label{position:relative;z-index:1}
      #fn-delivery-success{position:fixed;inset:0;z-index:999992;background:white;display:none;overflow:hidden;font-family:Poppins,Arial,sans-serif;color:#171717}
      #fn-delivery-success.open{display:flex;flex-direction:column;padding-bottom:env(safe-area-inset-bottom);box-sizing:border-box}
      .fn-complete-header{position:relative;flex:0 0 27%;min-height:0;background:linear-gradient(145deg,#004d32,#087b4e);border-radius:0 0 50% 50% / 0 0 17% 17%}
      .fn-complete-tick{position:absolute;bottom:-37px;left:50%;transform:translateX(-50%);width:92px;height:92px;border:8px solid white;border-radius:50%;box-sizing:border-box;background:#d9fbe6;display:grid;place-items:center;color:#087843;font-size:38px}
      .fn-complete-summary{flex-shrink:0;padding:52px 18px 0;text-align:center}.fn-complete-title{margin:0;font-size:clamp(13px,3.8vw,19px);font-weight:600}.fn-earn-label{margin:9px 0 2px;font-size:13px;color:#555}.fn-earn-amount{font-size:clamp(26px,7vw,36px);font-weight:700;color:#138a52}
      .fn-trip-stats{flex-shrink:0;margin:17px 18px 0;padding:5px 15px;border:1px solid #e4e8e5;border-radius:13px;background:#fafcfb}.fn-trip-row{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:44px;font-size:12px}.fn-trip-row+.fn-trip-row{border-top:1px solid #edf0ee}.fn-trip-row i{color:#138a52;margin-right:8px}
      /* Separate customer rating card, directly below trip stats */
      .fn-rate-card{flex-shrink:0;margin:12px 18px 0;padding:13px 15px;border:1px solid #e4e8e5;border-radius:13px;background:#fff;font-family:Poppins,Arial,sans-serif}
      .fn-rate-title{font-size:15px;font-weight:600;margin:0 0 3px}.fn-rate-subtitle{font-size:11px;color:#777;margin:0 0 9px}
      .fn-rate-row{display:flex;justify-content:center;align-items:center;gap:7px;position:relative;isolation:isolate}
      .fn-rate-star{border:0;background:transparent;color:#c7cbd1;font-size:clamp(25px,7vw,31px);line-height:1;padding:4px;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .22s ease,color .22s ease}
      .fn-rate-star i{pointer-events:none}.fn-rate-star.selected{color:#f5b301;animation:fnRatePop .36s both}.fn-rate-star:active{transform:scale(.84)}
      @keyframes fnRatePop{0%{transform:scale(.75)}60%{transform:scale(1.22)}100%{transform:scale(1)}}
      .fn-rate-burst{position:absolute;inset:0;pointer-events:none;overflow:visible;z-index:2}
      .fn-rate-ribbon{position:absolute;top:50%;left:var(--start);width:var(--w);height:var(--h);background:var(--color);border-radius:2px;opacity:0;transform:translate(-50%,-50%) rotate(0);animation:fnRibbonBlast 850ms cubic-bezier(.16,.75,.27,1) forwards;animation-delay:var(--delay)}
      @keyframes fnRibbonBlast{0%{opacity:0;transform:translate(-50%,-50%) translateX(0) scale(.35) rotate(0deg)}12%{opacity:1}65%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) translate(var(--dx),var(--dy)) scale(.75) rotate(var(--rot))}}
      @media(prefers-reduced-motion:reduce){.fn-rate-ribbon{animation:none;opacity:0}.fn-rate-star.selected{animation:none}}
      .fn-rate-feedback{text-align:center;font-size:12px;min-height:19px;margin-top:5px;color:#666}.fn-rate-feedback.saved{color:#138a52;font-weight:600}.fn-rate-feedback.error{color:#c62828}
      .fn-complete-spacer{flex:1;min-height:0}.fn-customer-details{width:100%;border:0;border-top:1px dashed #bfc8c1;border-bottom:1px dashed #bfc8c1;background:white;padding:15px 20px;display:flex;align-items:center;gap:12px;text-align:left;color:#171717}.fn-customer-details>i:first-child{color:#138a52;font-size:20px}.fn-customer-details span{flex:1}.fn-customer-details strong{display:block;font-size:12px}.fn-customer-details small{display:block;color:#777;font-size:10px;margin-top:2px}
      .fn-customer-extra{display:none;padding:9px 20px;font-size:11px}.fn-customer-extra.open{display:block}.fn-next-order{display:block;width:100%;height:54px;margin-top:22px;border:0;background:#087b4e;color:white;font-size:14px;font-weight:600}

      /* Completion-screen visual refinements */
      /* Circle remains completely still; the check draws itself and stars sparkle. */
      .fn-complete-tick{animation:none!important;scale:1!important;box-shadow:0 8px 26px #064e3b22;overflow:visible}
      .fn-complete-tick .fn-check-draw{width:43px;height:43px;display:block;overflow:visible}
      .fn-check-draw path{fill:none;stroke:#087843;stroke-width:6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:64;stroke-dashoffset:64;animation:fnDrawCheck 2.8s ease-in-out infinite}
      @keyframes fnDrawCheck{0%,8%{stroke-dashoffset:64}38%,82%{stroke-dashoffset:0}100%{stroke-dashoffset:64}}
      .fn-tick-star{position:absolute;left:50%;top:50%;font-size:17px;line-height:1;color:#ffd75e;pointer-events:none;opacity:0;transform:translate(-50%,-50%) scale(.2);animation:fnStarBurst 2.8s ease-out infinite}
      .fn-tick-star.s1{--sx:-63px;--sy:-53px;animation-delay:.6s}
      .fn-tick-star.s2{--sx:65px;--sy:-42px;animation-delay:.7s;color:#ffe991;font-size:13px}
      .fn-tick-star.s3{--sx:-61px;--sy:34px;animation-delay:.8s;font-size:12px}
      .fn-tick-star.s4{--sx:59px;--sy:43px;animation-delay:.9s;color:#fff1a0;font-size:15px}
      .fn-tick-star.s5{--sx:0px;--sy:-74px;animation-delay:.75s;font-size:11px}
      @keyframes fnStarBurst{0%,8%{opacity:0;transform:translate(-50%,-50%) scale(.15) rotate(-30deg)}18%{opacity:1}32%{opacity:1;transform:translate(calc(-50% + var(--sx)),calc(-50% + var(--sy))) scale(1.2) rotate(18deg)}48%,100%{opacity:0;transform:translate(calc(-50% + var(--sx)),calc(-50% + var(--sy))) scale(.35) rotate(48deg)}}
      .fn-complete-title{font-size:clamp(19px,5vw,25px);line-height:1.35}
      .fn-earn-label{font-size:15px}.fn-earn-amount{font-size:clamp(32px,8vw,43px)}
      .fn-trip-row{font-size:14px}.fn-customer-details strong{font-size:15px}.fn-customer-details small{font-size:12px}
      #fn-customer-sheet-overlay{position:fixed;inset:0;z-index:999993;background:#0008;display:none;align-items:flex-end;font-family:Poppins,Arial,sans-serif}
      #fn-customer-sheet-overlay.open{display:flex}
      .fn-customer-sheet{background:#fff;width:100%;max-height:82dvh;border-radius:24px 24px 0 0;display:flex;flex-direction:column;padding:12px 20px calc(24px + env(safe-area-inset-bottom));box-sizing:border-box;animation:fnSheetRise .28s ease-out}
      @keyframes fnSheetRise{from{transform:translateY(100%)}to{transform:translateY(0)}}
      .fn-sheet-handle{width:40px;height:5px;border-radius:8px;background:#dedede;margin:0 auto 15px}
      .fn-sheet-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}
      .fn-sheet-heading h3{font-size:19px;margin:0;font-weight:650}
      .fn-sheet-close{width:34px;height:34px;border:0;border-radius:50%;background:#f3f4f6;font-size:19px}
      #fn-customer-sheet-body{overflow-y:auto;overscroll-behavior:contain}
      .fn-sheet-info{padding:11px 0;border-bottom:1px solid #eee}
      .fn-sheet-info-label{font-size:12px;color:#777;margin-bottom:4px}
      .fn-sheet-info-value{font-size:15px;font-weight:550;overflow-wrap:anywhere}
      .fn-sheet-items-title{font-size:16px;font-weight:650;margin:20px 0 10px}
      .fn-sheet-item{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid #f1f1f1;font-size:14px}
      .fn-sheet-item-name{flex:1}.fn-sheet-item-qty{font-weight:600}
      .fn-sheet-food-dot{display:inline-grid;place-items:center;flex:none;width:17px;height:17px;border:1.6px solid currentColor;border-radius:3px;color:#999}
      .fn-sheet-food-dot:after{content:"";width:8px;height:8px;background:currentColor;border-radius:50%}
      .fn-sheet-food-dot.veg,.fn-sheet-food-dot.fn-food-dot-veg{color:#18884b!important}.fn-sheet-food-dot.nonveg,.fn-sheet-food-dot.fn-food-dot-nonveg{color:#d03939!important}
      @media(prefers-reduced-motion:reduce){.fn-check-draw path,.fn-tick-star,.fn-customer-sheet{animation:none}.fn-check-draw path{stroke-dashoffset:0}.fn-tick-star{display:none}}
      .fn-delivery-error{color:#b91c1c;font-size:12px;text-align:center;min-height:18px;margin:5px 0}.fn-delivery-overlay button{font-family:inherit}
    `;
    document.head.appendChild(s);
  }
  function mount(){
    if($("fn-delivery-overlay"))return;
    css();
    const div=document.createElement("div");
    div.innerHTML=`
      <div id="fn-delivery-overlay"><section class="fn-payment-sheet" role="dialog" aria-modal="true" aria-label="Collect payment">
        <div class="fn-payment-head"><button id="fn-payment-close" class="fn-payment-close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div>
        <div class="fn-payment-scanner"><img src="scanner.png" alt="UPI scanner"></div>
        <div class="fn-pay-amount" id="fn-pay-amount">Pay: --</div>
        <p id="fn-payment-note" style="font-size:11px;text-align:center;color:#666;margin:0 0 8px"></p>
        <button class="fn-paid-btn" id="fn-paid-btn">Paid</button>
      </section></div>
      <div id="fn-confirm-overlay"><section class="fn-confirm-sheet" role="dialog" aria-modal="true">
        <div class="fn-confirm-handle"></div><p class="fn-confirm-title">Are you sure you want to deliver the order?</p>
        <div class="fn-delivery-error" id="fn-delivery-error"></div>
        <div class="fn-confirm-actions"><button class="fn-no" id="fn-confirm-no">No</button><button class="fn-yes" id="fn-confirm-yes"><span class="fn-progress" id="fn-confirm-progress"></span><span class="fn-yes-label" id="fn-confirm-label">Yes</span></button></div>
      </section></div>
      <div id="fn-customer-sheet-overlay"><section class="fn-customer-sheet" role="dialog" aria-modal="true" aria-label="Customer details"><div class="fn-sheet-handle"></div><div class="fn-sheet-heading"><h3>Customer details</h3><button class="fn-sheet-close" id="fn-customer-sheet-close" aria-label="Close customer details">&times;</button></div><div id="fn-customer-sheet-body"></div></section></div>
      <div id="fn-delivery-success"><div class="fn-complete-header"><div class="fn-complete-tick"><svg class="fn-check-draw" viewBox="0 0 48 48" aria-label="Completed" role="img"><path d="M9 25 L20 35 L40 13"/></svg><span class="fn-tick-star s1">✦</span><span class="fn-tick-star s2">✦</span><span class="fn-tick-star s3">✦</span><span class="fn-tick-star s4">✦</span><span class="fn-tick-star s5">✦</span></div></div>
        <div class="fn-complete-summary"><h2 class="fn-complete-title">Great job! Delivery complete</h2><div class="fn-earn-label">Trip earnings</div><div class="fn-earn-amount" id="fn-success-earnings">--</div></div>
        <div class="fn-trip-stats"><div class="fn-trip-row"><span><i class="fa-solid fa-route"></i>Trip distance</span><span id="fn-success-distance">--</span></div><div class="fn-trip-row"><span><i class="fa-regular fa-clock"></i>Trip time</span><span id="fn-success-duration">--</span></div></div>
        <section class="fn-rate-card" id="fn-rate-card" aria-label="Rate customer"><h3 class="fn-rate-title">Rate Customer</h3><p class="fn-rate-subtitle">How was your experience?</p><div class="fn-rate-row" id="fn-rate-stars"><button class="fn-rate-star" data-rating="1" aria-label="1 star"><i class="fa-regular fa-star" aria-hidden="true"></i></button><button class="fn-rate-star" data-rating="2" aria-label="2 stars"><i class="fa-regular fa-star" aria-hidden="true"></i></button><button class="fn-rate-star" data-rating="3" aria-label="3 stars"><i class="fa-regular fa-star" aria-hidden="true"></i></button><button class="fn-rate-star" data-rating="4" aria-label="4 stars"><i class="fa-regular fa-star" aria-hidden="true"></i></button><button class="fn-rate-star" data-rating="5" aria-label="5 stars"><i class="fa-regular fa-star" aria-hidden="true"></i></button><span class="fn-rate-burst" id="fn-rate-burst" aria-hidden="true"></span></div><div class="fn-rate-feedback" id="fn-rate-feedback">Tap a star to rate</div></section>
        <div class="fn-complete-spacer"></div><div><button id="fn-customer-button" class="fn-customer-details" aria-expanded="false"><i class="fa-solid fa-circle-info"></i><span><strong>Customer details</strong><small id="fn-success-time">--</small></span><i class="fa-solid fa-chevron-right"></i></button>
          <div class="fn-customer-extra" id="fn-customer-extra"></div><button id="fn-next-order" class="fn-next-order">Get next order</button></div></div>`;
    while(div.firstChild)document.body.appendChild(div.firstChild);
    $("fn-payment-close").onclick=()=>{if(!busy)$("fn-delivery-overlay").classList.remove("open")};
    $("fn-paid-btn").onclick=()=>{paidConfirmed=true;$("fn-confirm-overlay").classList.add("open")};
    $("fn-confirm-no").onclick=()=>{if(!busy)$("fn-confirm-overlay").classList.remove("open")};
    $("fn-confirm-yes").onclick=submit;
    $("fn-customer-button").onclick=()=>{$("fn-customer-sheet-overlay").classList.add("open");$("fn-customer-button").setAttribute("aria-expanded","true")};
    const closeCustomerSheet=()=>{$("fn-customer-sheet-overlay").classList.remove("open");$("fn-customer-button").setAttribute("aria-expanded","false")};
    $("fn-customer-sheet-close").onclick=closeCustomerSheet;
    $("fn-customer-sheet-overlay").addEventListener("click",e=>{if(e.target.id==="fn-customer-sheet-overlay")closeCustomerSheet()});
    $("fn-rate-stars").addEventListener("click",event=>{
      const star=event.target.closest(".fn-rate-star");
      if(!star||!ratingOrderId)return;
      saveCustomerRating(ratingOrderId,Number(star.dataset.rating));
    });
    $("fn-next-order").onclick=()=>{
      $("fn-customer-sheet-overlay").classList.remove("open");$("fn-delivery-success").classList.remove("open");isShowing=false;current=null;stopTracking();
      window.FoodnatiOrderFeed?.refresh?.();
    };
  }
  function calculateEarnings(distanceKm) {
    if (!Number.isFinite(distanceKm) || distanceKm < 0) return null;
    return 30 + Math.max(0, Math.ceil(distanceKm - 3)) * 12;
  }
  function calcTrip(order,restaurantRow){
    const restaurant=json(order.restaurant_details),customer=json(order.delivery_location),bill=json(order.bill_details);
    const a=coords({latitude:restaurantRow?.restaurant_latitude??restaurant.restaurant_latitude??restaurant.location?.latitude,longitude:restaurantRow?.restaurant_longitude??restaurant.restaurant_longitude??restaurant.location?.longitude});
    const b=coords(customer);
    const estimatedKm=haversine(a,b);
    const earnings=calculateEarnings(estimatedKm);
    const amount=num(bill.final_total);
    return {estimatedKm,earnings,amount:Number.isFinite(amount)?amount:null};
  }
  async function open(info){
    if(busy)return;
    mount();
    const p=partner(), client=db();
    if(!client||!p?.id||!p?.mobile){window.FoodnatiOrderFeed.toast("Verified delivery partner login required");return;}
    const order=info?.order;
    if(!order?.order_id||mobile10(order.delivery_boy_mobile_number)!==mobile10(p.mobile)||!['ontheway','pickedup','outfordelivery'].includes(text(order.order_status).toLowerCase().replace(/[\s_-]/g,''))){window.FoodnatiOrderFeed.toast("This order is not ready for delivery");return;}
    current={...info,trip:calcTrip(order,info.restaurantRow)};
    startTracking(order.order_id);
    paidConfirmed=false;
    $("fn-delivery-error").textContent="";
    $("fn-confirm-progress").style.width="0%";
    $("fn-confirm-label").textContent="Yes";
    $("fn-confirm-yes").disabled=false;
    $("fn-confirm-no").disabled=false;
    $("fn-pay-amount").textContent=current.trip.amount===null?"Amount unavailable":"Pay: "+money(current.trip.amount);
    const payment=text(order.payment_method||json(order.bill_details).payment_method).toLowerCase();
    $("fn-payment-note").textContent=payment.includes("online")||payment.includes("upi")?"Confirm payment in your payment system before marking Paid.":"Confirm that you have collected the payment.";
    $("fn-delivery-overlay").classList.add("open");
  }
  async function syncPartnerStats(client, p, entry){
    const {data:record,error:readError}=await client.from(PARTNERS).select("id,patner_details,verification_status,order_details,total_earnings,total_orders")
      .eq("id",p.id).eq("verification_status","accepted").single();
    if(readError)throw readError;
    if(mobile10(json(record.patner_details).mobile_number)!==mobile10(p.mobile))throw Error("Partner mobile mismatch");
    const existing=Array.isArray(json(record.order_details))?json(record.order_details):[];
    const index=existing.findIndex(x=>String(x.order_id)===String(entry.order_id));
    if(index===-1)existing.push(entry);
    // Derive totals from saved delivery entries. Existing historical totals may be larger;
    // preserve them when initializing migration (cannot infer missing historical order rows).
    const sum=existing.reduce((n,x)=>n+(Number(x.earnings)||0),0);
    const count=existing.length;
    const oldTotal=Number(record.total_earnings)||0,oldCount=Number(record.total_orders)||0;
    const newTotal=index===-1?Math.max(sum,oldTotal+(Number(entry.earnings)||0)):Math.max(sum,oldTotal);
    const newCount=index===-1?Math.max(count,oldCount+1):Math.max(count,oldCount);
    const {data:saved,error:writeError}=await client.from(PARTNERS)
      .update({order_details:existing,total_earnings:Number(newTotal.toFixed(2)),total_orders:newCount})
      .eq("id",p.id).eq("verification_status","accepted").select("id").maybeSingle();
    if(writeError)throw writeError;
    if(!saved)throw Error("Partner earnings update was not permitted");
  }
  function foodType(item){
    const v=text(item.veg_or_nonveg??item.product?.veg_or_nonveg??item.food_type??item.item_type??item.veg_nonveg).toLowerCase().replace(/[\s_-]/g,"");
    if(["yes","veg","vegetarian","true"].includes(v)||item.is_veg===true)return "veg";
    if(["no","nonveg","nonvegetarian","false"].includes(v)||item.is_veg===false)return "nonveg";
    return "unknown";
  }
  function updateCustomerItemDots(entry){
    const rows=$("fn-customer-sheet-body").querySelectorAll(".fn-sheet-item");
    rows.forEach((row,i)=>{
      const item=entry.items[i],dot=row.querySelector(".fn-sheet-food-dot");
      if(!item||!dot)return;
      dot.className="fn-sheet-food-dot "+item.food_type;
      dot.title=item.food_type==="veg"?"Veg":item.food_type==="nonveg"?"Non-Veg":"Food type unavailable";
    });
  }
  // Customer rating is stored on the matching order inside existing partner order_details JSONB.
  let ratingOrderId=null,ratingBusy=false;
  function paintRating(value){
    document.querySelectorAll("#fn-rate-stars .fn-rate-star").forEach(star=>{
      const active=Number(star.dataset.rating)<=value;
      star.classList.toggle("selected",active);
      const icon=star.querySelector("i");if(icon)icon.className=active?"fa-solid fa-star":"fa-regular fa-star";
      star.setAttribute("aria-pressed",String(Number(star.dataset.rating)===value));
    });
  }
  function setupRating(entry){
    ratingOrderId=String(entry.order_id);ratingBusy=false;paintRating(0);
    const feedback=$("fn-rate-feedback"),burst=$("fn-rate-burst");
    feedback.textContent="Tap a star to rate";feedback.className="fn-rate-feedback";
    burst.className="fn-rate-burst";burst.replaceChildren();
    document.querySelectorAll("#fn-rate-stars .fn-rate-star").forEach(star=>{star.disabled=false});
  }
  async function saveCustomerRating(orderId,rating){
    if(ratingBusy||ratingOrderId!==String(orderId))return;
    ratingBusy=true;paintRating(rating);
    const feedback=$("fn-rate-feedback"),burst=$("fn-rate-burst");
    feedback.className="fn-rate-feedback";feedback.textContent="";
    document.querySelectorAll("#fn-rate-stars .fn-rate-star").forEach(star=>{star.disabled=true});
    try{
      const client=db(),p=partner();
      if(!client||!p?.id||!p?.mobile)throw Error("Partner login unavailable");
      const {data:record,error:readError}=await client.from(PARTNERS)
        .select("id,patner_details,verification_status,order_details")
        .eq("id",p.id).eq("verification_status","accepted").single();
      if(readError)throw readError;
      if(mobile10(json(record.patner_details).mobile_number)!==mobile10(p.mobile))throw Error("Partner verification failed");
      const orders=json(record.order_details);
      if(!Array.isArray(orders))throw Error("Order history unavailable");
      const index=orders.findIndex(item=>String(item.order_id)===String(orderId));
      if(index<0)throw Error("Delivered order not found in partner history");
      // Never insert a second order or alter earnings, counts, or unrelated orders.
      orders[index]={...orders[index],customer_rating_by_partner:rating,customer_rated_at:new Date().toISOString()};
      const {data:saved,error:writeError}=await client.from(PARTNERS)
        .update({order_details:orders}).eq("id",p.id).eq("verification_status","accepted")
        .select("id").maybeSingle();
      if(writeError)throw writeError;
      if(!saved)throw Error("Rating update not permitted");
      if(ratingOrderId!==String(orderId))return;
      feedback.className="fn-rate-feedback saved";
      feedback.textContent="Thank you for your rating!";
      // Ribbon pieces blast inward and outward from both edges, no emojis.
      burst.replaceChildren();
      const colors=["#f5b301","#e83e76","#28b7b1","#9b6ee8","#ff914d"];
      const count=rating>=4?28:rating===3?20:14;
      for(let i=0;i<count;i++){
        const side=i%2===0?-1:1;
        const piece=document.createElement("span");piece.className="fn-rate-ribbon";
        piece.style.setProperty("--start",side<0?"0%":"100%");
        piece.style.setProperty("--dx",(side<0?1:-1)*(18+Math.random()*115)+"px");
        piece.style.setProperty("--dy",(-58+Math.random()*116)+"px");
        piece.style.setProperty("--rot",(-360+Math.random()*720)+"deg");
        piece.style.setProperty("--delay",Math.floor(Math.random()*130)+"ms");
        piece.style.setProperty("--color",colors[i%colors.length]);
        piece.style.setProperty("--w",(4+Math.random()*5)+"px");
        piece.style.setProperty("--h",(9+Math.random()*9)+"px");
        burst.appendChild(piece);
      }
      setTimeout(()=>{if(ratingOrderId===String(orderId))burst.replaceChildren()},1200);
    }catch(error){
      console.error("Customer rating save failed:",error);
      feedback.className="fn-rate-feedback error";
      feedback.textContent="Rating not saved. Tap a star to retry.";
    }finally{
      ratingBusy=false;
      document.querySelectorAll("#fn-rate-stars .fn-rate-star").forEach(star=>{star.disabled=false});
    }
  }
  function renderSuccess(entry){
    setupRating(entry);
    $("fn-success-earnings").textContent=entry.earnings===null?"--":money(entry.earnings);
    $("fn-success-distance").textContent=entry.distance_traveled_km!==null?entry.distance_traveled_km.toFixed(2)+" km":entry.estimated_distance_km!==null?entry.estimated_distance_km.toFixed(2)+" km (est.)":"Unavailable";
    $("fn-success-duration").textContent=entry.trip_minutes!==null?entry.trip_minutes+" mins":"Unavailable";
    $("fn-success-time").textContent="Order delivered at "+new Date(entry.delivered_at).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit",hour12:true});
    const details=$("fn-customer-sheet-body");details.replaceChildren();
    const info=(label,value)=>{
      const row=document.createElement("div");row.className="fn-sheet-info";
      const a=document.createElement("div");a.className="fn-sheet-info-label";a.textContent=label;
      const b=document.createElement("div");b.className="fn-sheet-info-value";b.textContent=text(value)||"--";
      row.append(a,b);details.appendChild(row);
    };
    info("Customer name",entry.customer_name);
    info("Mobile number",entry.customer_mobile);
    info("Delivery address",entry.customer_address);
    info("Order ID",entry.order_id);
    info("Restaurant",entry.restaurant_name);
    const heading=document.createElement("h4");heading.className="fn-sheet-items-title";heading.textContent="Ordered items";details.appendChild(heading);
    if(!entry.items.length){const empty=document.createElement("p");empty.textContent="Items unavailable";details.appendChild(empty)}
    entry.items.forEach(item=>{
      const row=document.createElement("div");row.className="fn-sheet-item";
      const dot=document.createElement("span");dot.className="fn-sheet-food-dot "+(item.food_type||"unknown");
      dot.title=item.food_type==="veg"?"Veg":item.food_type==="nonveg"?"Non-Veg":"Food type unavailable";
      const name=document.createElement("span");name.className="fn-sheet-item-name";name.textContent=item.name;
      const qty=document.createElement("span");qty.className="fn-sheet-item-qty";qty.textContent="× "+item.quantity;
      row.append(dot,name,qty);details.appendChild(row);
    });
    // Enrich food type after displaying success; never block Checking on this optional lookup.
    const unknown=entry.items.filter(x=>x.food_type==="unknown");
    if(unknown.length){
      const client=db();
      if(client){
        const names=[...new Set(unknown.map(x=>x.name).filter(Boolean))];
        Promise.race([
          client.from("foodnati").select("product_name,veg_or_nonveg").in("product_name",names),
          new Promise(resolve=>setTimeout(()=>resolve({data:[]}),1800))
        ]).then(({data,error})=>{
          if(error||!data?.length)return;
          const types=new Map(data.map(x=>[text(x.product_name).trim().toLowerCase(),foodType(x)]));
          let changed=false;
          entry.items.forEach(item=>{const type=types.get(item.name.trim().toLowerCase());if(item.food_type==="unknown"&&type&&type!=="unknown"){item.food_type=type;changed=true;}});
          if(changed&&isShowing)updateCustomerItemDots(entry);
        }).catch(err=>console.warn("Optional food type lookup failed:",err));
      }
    }
    $("fn-customer-sheet-overlay").classList.remove("open");
    $("fn-customer-button").setAttribute("aria-expanded","false");

    $("fn-confirm-overlay").classList.remove("open");$("fn-delivery-overlay").classList.remove("open");
    $("fn-delivery-success").classList.add("open");isShowing=true;stopTracking();
    if (String(window.foodnatiLockedDisplayOrderId || "") === String(entry.order_id)) window.foodnatiLockedDisplayOrderId = "";
    window.dispatchEvent(new CustomEvent("foodnati:order-delivered",{detail:{orderId:entry.order_id}}));
    window.dispatchEvent(new CustomEvent("foodnati:order-map-data",{detail:{order:null,restaurantRow:null}}));
  }
  async function submit(){
    if(busy||!current||!paidConfirmed)return;
    const retryRequested=$("fn-confirm-label").textContent.trim()==="Try Again";
    busy=true;
    $("fn-delivery-error").textContent="";
    $("fn-confirm-yes").disabled=true;$("fn-confirm-no").disabled=true;
    $("fn-confirm-label").innerHTML='<i class="fa-solid fa-spinner fa-spin" aria-label="Waiting for approval"></i>';
    $("fn-confirm-progress").style.width="0%";
    const client=db(),p=partner(),orderId=current.order.order_id;
    try{
      if(!client||!p?.id||!p?.mobile)throw Error("Partner session unavailable");
      const {data:record,error:fetchError}=await client.from(ORDERS).select("*").eq("order_id",orderId).single();
      if(fetchError)throw fetchError;
      if(mobile10(record.delivery_boy_mobile_number)!==mobile10(p.mobile))throw Error("Order belongs to another partner");
      const {data:person,error:personError}=await client.from(PARTNERS).select("id,patner_details,verification_status").eq("id",p.id).eq("verification_status","accepted").single();
      if(personError)throw personError;
      if(mobile10(json(person.patner_details).mobile_number)!==mobile10(p.mobile))throw Error("Partner verification failed");
      const status=text(record.order_status).toLowerCase().replace(/[\s_-]/g,'');
      if(!['ontheway','pickedup','outfordelivery','delivered'].includes(status))throw Error("Order is not in delivery stage");
      const trip=calcTrip(record,current.restaurantRow);
      if(trip.earnings===null)throw Error("Restaurant/customer coordinates missing: cannot calculate earnings");
      if(trip.amount===null || !Number.isFinite(trip.amount) || trip.amount<=0)throw Error("Invalid payment amount");
      const amount=Math.round(trip.amount*100)/100;
      const qrTable=client.from("qrpayments");
      const {error:requestError}=await qrTable.upsert({order_id:String(orderId),payment:amount,status:"Checking"},{onConflict:"order_id",ignoreDuplicates:true});
      if(requestError)throw requestError;
      const readApproval=async()=>{
        const {data,error}=await client.from("qrpayments").select("order_id,payment,status").eq("order_id",String(orderId)).single();
        if(error)throw error;
        if(Math.round(Number(data.payment)*100)!==Math.round(amount*100))throw Error("Payment amount mismatch");
        return data;
      };
      let approval=await readApproval();
      // Retry only on a deliberate second submission after a rejection.
      if(approval.status==="No" && retryRequested){
        const {error}=await client.from("qrpayments").update({status:"Retrying"}).eq("order_id",String(orderId)).eq("status","No").eq("payment",amount);
        if(error)throw error;
        approval=await readApproval();
      }
      while(true){
        if(approval.status==="Yes")break;
        if(approval.status==="No"){
          $("fn-delivery-error").textContent="Payment Not Received";
          $("fn-confirm-label").textContent="Try Again";
          return;
        }
        if(!["Checking","Retrying"].includes(approval.status))throw Error("Unknown payment status");
        await new Promise(resolve=>setTimeout(resolve,2000));
        approval=await readApproval();
      }
      const deliveredAt=new Date().toISOString();
      const start=pickupAt?Date.parse(pickupAt):NaN;
      const minutes=Number.isFinite(start)&&start<=Date.now()?Math.round((Date.now()-start)/60000):null;
      const items=Array.isArray(current.items)?current.items:[];
      const itemRows=items.map(x=>{x=json(x);return {name:text(x.product_name||x.item_name||x.food_name||x.name||x.product?.name)||"Item",quantity:Number(x.quantity??x.qty??x.count??1)||1,price:Number(x.price??x.unit_price)||null,food_type:foodType(x)};});
      const rest=json(record.restaurant_details),customer=json(record.delivery_location);
      const entry={order_id:String(orderId),restaurant_id:rest.restaurant_id??null,restaurant_name:text(rest.restaurant_name||rest.name||current.restaurantRow?.restaurant_name),customer_name:text(customer.recipient_name||record.customer_name),customer_mobile:text(customer.recipient_phone||record.mobile_number),customer_address:text(customer.address),items:itemRows,order_amount:trip.amount,earnings:trip.earnings,estimated_distance_km:trip.estimatedKm===null?null:Number(trip.estimatedKm.toFixed(3)),distance_traveled_km:traveledKm>0?Number(traveledKm.toFixed(3)):null,trip_started_at:pickupAt,trip_minutes:minutes,delivered_at:status==='delivered'?(record.delivered_at||deliveredAt):deliveredAt,payment_confirmation:"admin_approved"};
      if(status!=='delivered'){
        const {data:updated,error:updateError}=await client.from(ORDERS)
          .update({order_status:"delivered"})
          .eq("order_id",orderId).eq("delivery_boy_mobile_number",mobile10(p.mobile))
          .eq("order_status",record.order_status).select("order_id").maybeSingle();
        if(updateError)throw updateError;
        if(!updated)throw Error("Order changed on another device. Refresh and try again.");
      }
      $("fn-confirm-progress").style.width="0%";
      // A retry after order status changed to delivered can repair a missed partner update.
      await syncPartnerStats(client,p,entry);
      $("fn-confirm-progress").style.width="100%";
      $("fn-confirm-label").innerHTML='<i class="fa-solid fa-check"></i>';

      await new Promise(resolve=>setTimeout(resolve,450));
      renderSuccess(entry);
    }catch(error){
      console.error("Delivery completion failed:",error);
      $("fn-delivery-error").textContent="Save failed: "+(error.message||"Try again");
      $("fn-confirm-progress").style.width="0%";
      $("fn-confirm-label").textContent="Try Again";
    }finally{
      busy=false;$("fn-confirm-yes").disabled=false;$("fn-confirm-no").disabled=false;
    }
  }
  window.FoodnatiDeliveryCompletion={open,beginTrip:orderId=>{current={order:{order_id:orderId}};startTracking(orderId);current=null;},get isShowing(){return isShowing;}};
  window.addEventListener("foodnati:order-pickup",e=>{if(e.detail?.orderId)window.FoodnatiDeliveryCompletion.beginTrip(e.detail.orderId)});
})();
