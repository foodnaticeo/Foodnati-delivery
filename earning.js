
/* ============================================
   FOODNATI - COMPLETE EARNINGS
   DAY / WEEK / MONTH
   INCENTIVES + OTHER EARNINGS
============================================ */

(function () {
  "use strict";

  /* ============================================
     HTML ELEMENTS
  ============================================ */

  const page =
    document.getElementById("acceptedEarningsPage");

  const card =
    document.getElementById("fnDayEarningsCard");

  if (!page || !card) return;

  const filters = page.querySelectorAll(
    ".fn-earnings-filter"
  );

  const dateButton =
    document.getElementById("fnDayDateButton");

  const dateText =
    document.getElementById("fnDayDateText");

  const dayPicker =
    document.getElementById("fnDayDatePicker");

  const weekPicker =
    document.getElementById("fnWeekDatePicker");

  const monthPicker =
    document.getElementById("fnMonthDatePicker");

  const previousButton =
    document.getElementById("fnDayPrevious");

  const nextButton =
    document.getElementById("fnDayNext");

  const amountText =
    document.getElementById("fnDayEarningsAmount");

  const countElement =
    document.getElementById("fnDayOrderCount");

  const timeElement =
    document.getElementById("fnDayDeliveryTime");

  const orderEarningsBox =
    document.getElementById("fnOrderEarnings");

  const orderEarningsToggle =
    document.getElementById("fnOrderEarningsToggle");

  const orderEarningsDetails =
    document.getElementById("fnOrderEarningsDetails");

  const orderEarningsAmount =
    document.getElementById("fnOrderEarningsAmount");

  const orderEarningsList =
    document.getElementById("fnOrderEarningsList");

  /* NEW CARDS */

  const incentivesBox =
    document.getElementById("fnIncentivesBox");

  const incentivesAmount =
    document.getElementById("fnIncentivesAmount");

  const otherEarningsBox =
    document.getElementById("fnOtherEarningsRow");

  const otherEarningsAmount =
    document.getElementById("fnOtherEarningsAmount");

  if (
    !dateButton ||
    !dateText ||
    !dayPicker ||
    !previousButton ||
    !nextButton ||
    !amountText
  ) {
    console.error(
      "Foodnati: Earnings HTML elements missing"
    );
    return;
  }

  /* ============================================
     SUPABASE CLIENT
  ============================================ */

  const priceStyle = document.createElement("style");
  priceStyle.textContent = `
    #fnDayEarningsAmount, #fnOrderEarningsAmount,
    #fnIncentivesAmount, #fnOtherEarningsAmount,
    #acceptedEarningsPage .fn-order-earnings-item-amount {
      font-family: Arial, sans-serif !important;
      font-weight: 500 !important;
      font-style: normal !important;
    }
  `;
  document.head.appendChild(priceStyle);

  function getSupabaseClient() {
    return (
      window.supabaseClient ||
      window.supabaseDB ||
      window.sb ||
      null
    );
  }

  /* ============================================
     LOGGED-IN PARTNER MOBILE
  ============================================ */

  function getPartnerMobile() {

    const raw =
      localStorage.getItem(
        "foodnati_session_mobile"
      ) ||
      localStorage.getItem(
        "mobile_number"
      ) ||
      window.foodnatiPartnerMobile ||
      "";

    return String(raw)
      .replace(/\D/g, "")
      .slice(-10);
  }

  /* ============================================
     INDIA DATE HELPERS
  ============================================ */

  const INDIA_TIME_ZONE = "Asia/Kolkata";

  function toIndiaDateKey(date) {

    const parts = new Intl.DateTimeFormat(
      "en-GB",
      {
        timeZone: INDIA_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }
    ).formatToParts(date);

    const values = {};

    parts.forEach(part => {
      values[part.type] = part.value;
    });

    return (
      values.year + "-" +
      values.month + "-" +
      values.day
    );
  }

  function parseDateKey(key) {

    const [year, month, day] =
      key.split("-").map(Number);

    return new Date(
      year,
      month - 1,
      day
    );
  }

  function toDateKey(date) {

    const year = date.getFullYear();

    const month = String(
      date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function todayKey() {
    return toIndiaDateKey(new Date());
  }

  function addDays(key, days) {

    const date = parseDateKey(key);

    date.setDate(
      date.getDate() + days
    );

    return toDateKey(date);
  }

  function addMonths(key, months) {

    const date = parseDateKey(key);

    date.setDate(1);

    date.setMonth(
      date.getMonth() + months
    );

    return toDateKey(date);
  }

  /* ============================================
     WEEK - MONDAY TO SUNDAY
  ============================================ */

  function getWeekStart(key) {

    const date = parseDateKey(key);

    const mondayOffset =
      (date.getDay() + 6) % 7;

    date.setDate(
      date.getDate() - mondayOffset
    );

    return toDateKey(date);
  }

  function getWeekEnd(key) {
    return addDays(
      getWeekStart(key),
      6
    );
  }

  /* ============================================
     MONTH HELPERS
  ============================================ */

  function getMonthStart(key) {
    return key.slice(0, 7) + "-01";
  }

  function getMonthEnd(key) {

    const date = parseDateKey(
      getMonthStart(key)
    );

    date.setMonth(
      date.getMonth() + 1
    );

    date.setDate(0);

    return toDateKey(date);
  }

  /* ============================================
     ACTIVE FILTER
  ============================================ */

  let activeFilter = "day";

  let selectedDate = todayKey();

  function getSelectedPeriod() {

    if (activeFilter === "week") {
      return {
        start: getWeekStart(selectedDate),
        end: getWeekEnd(selectedDate)
      };
    }

    if (activeFilter === "month") {
      return {
        start: getMonthStart(selectedDate),
        end: getMonthEnd(selectedDate)
      };
    }

    return {
      start: selectedDate,
      end: selectedDate
    };
  }

  /* ============================================
     DATE FORMATTING
  ============================================ */

  function formatDate(key) {

    return parseDateKey(key)
      .toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
      });
  }

  function formatShortDate(key) {

    return parseDateKey(key)
      .toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short"
      });
  }

  function formatMonth(key) {

    return parseDateKey(key)
      .toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
      });
  }

  function getPeriodLabel() {

    if (activeFilter === "day") {
      return formatDate(selectedDate);
    }

    if (activeFilter === "week") {

      const period = getSelectedPeriod();

      const startYear =
        period.start.slice(0, 4);

      const endYear =
        period.end.slice(0, 4);

      if (startYear !== endYear) {
        return (
          formatShortDate(period.start) +
          " " + startYear +
          " – " +
          formatShortDate(period.end) +
          " " + endYear
        );
      }

      return (
        formatShortDate(period.start) +
        " – " +
        formatShortDate(period.end) +
        " " + endYear
      );
    }

    return formatMonth(selectedDate);
  }

  /* ============================================
     FORMAT MONEY
  ============================================ */

  function formatAmount(amount) {

    const value = Number(amount);

    return "₹" + (
      Number.isFinite(value)
        ? value
        : 0
    ).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  /* ============================================
     FORMAT DELIVERY TIME
  ============================================ */

  function formatDeliveryTime(totalSeconds) {

    const totalMinutes =
      Math.floor(totalSeconds / 60);

    const hours =
      Math.floor(totalMinutes / 60);

    const minutes =
      totalMinutes % 60;

    if (hours > 0) {
      return `${hours} hr ${minutes} min`;
    }

    if (totalMinutes > 0) {
      return `${totalMinutes} min`;
    }

    return totalSeconds > 0
      ? "<1 min"
      : "0 min";
  }

  /* ============================================
     SHIMMER
  ============================================ */

  function setText(element, value) {
    const next = String(value);
    if (element && element.textContent !== next) element.textContent = next;
  }

  function showShimmer() {

    setText(amountText, "");

    amountText.classList.add(
      "fn-earnings-loading"
    );

    amountText.setAttribute(
      "aria-busy",
      "true"
    );
  }

  function hideShimmer() {

    amountText.classList.remove(
      "fn-earnings-loading"
    );

    amountText.removeAttribute(
      "aria-busy"
    );
  }

  function setEarnings(amount) {

    hideShimmer();

    setText(amountText, formatAmount(amount));
  }

  /* ============================================
     DELIVERED ORDERS BY PERIOD
  ============================================ */

  function getPeriodOrders(
    orderDetails,
    period
  ) {

    if (!Array.isArray(orderDetails)) {
      return [];
    }

    return orderDetails.filter(order => {

      if (
        !order ||
        !order.delivered_at
      ) {
        return false;
      }

      const deliveredDate =
        new Date(order.delivered_at);

      if (
        Number.isNaN(
          deliveredDate.getTime()
        )
      ) {
        return false;
      }

      const deliveredDay =
        toIndiaDateKey(deliveredDate);

      return (
        deliveredDay >= period.start &&
        deliveredDay <= period.end
      );
    });
  }

  /* ============================================
     ORDER EARNINGS CALCULATION
  ============================================ */

  function calculatePeriodEarnings(orders) {

    return orders.reduce(
      (total, order) => {

        const earning =
          Number(order.earnings);

        return total + (
          Number.isFinite(earning)
            ? earning
            : 0
        );

      },
      0
    );
  }

  /* ============================================
     TOTAL ORDERS + DELIVERY TIME
  ============================================ */

  function updatePeriodStats(orders) {

    let totalSeconds = 0;
    let validTimeCount = 0;

    orders.forEach(order => {

      const tripStartedAt =
        order.trip_started_at;

      const deliveredAt =
        order.delivered_at;

      if (
        !tripStartedAt ||
        !deliveredAt
      ) {
        return;
      }

      const startDate =
        new Date(tripStartedAt);

      const endDate =
        new Date(deliveredAt);

      if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime())
      ) {
        return;
      }

      const seconds = (
        endDate.getTime() -
        startDate.getTime()
      ) / 1000;

      if (
        Number.isFinite(seconds) &&
        seconds >= 0
      ) {
        totalSeconds += seconds;
        validTimeCount++;
      }
    });

    if (countElement) {
      setText(countElement, orders.length);
    }

    if (timeElement) {

      if (orders.length === 0) {
        setText(timeElement, "0 min");
      } else if (validTimeCount === 0) {
        setText(timeElement, "—");
      } else {
        setText(timeElement, formatDeliveryTime(totalSeconds));
      }
    }
  }

  /* ============================================
     ORDER EARNINGS DROPDOWN
  ============================================ */

  if (
    orderEarningsToggle &&
    orderEarningsDetails
  ) {

    orderEarningsToggle.addEventListener(
      "click",
      function () {

        const isOpen =
          !orderEarningsDetails.hidden;

        orderEarningsDetails.hidden =
          isOpen;

        orderEarningsBox?.classList.toggle(
          "fn-order-earnings-open",
          !isOpen
        );

        orderEarningsToggle.setAttribute(
          "aria-expanded",
          String(!isOpen)
        );
      }
    );
  }

  /* ============================================
     ORDER ID LEFT + MONEY RIGHT
  ============================================ */

  let renderedOrdersKey = null;
  function updateOrderEarnings(orders) {

    if (
      !orderEarningsAmount ||
      !orderEarningsList
    ) {
      return;
    }

    const total =
      calculatePeriodEarnings(orders);

    setText(orderEarningsAmount, formatAmount(total));

    const key = JSON.stringify(orders.map(order => [order.order_id, order.earnings]));
    if (key === renderedOrdersKey) return;
    renderedOrdersKey = key;
    orderEarningsList.replaceChildren();

    if (orders.length === 0) {

      const empty =
        document.createElement("div");

      empty.className =
        "fn-order-earnings-empty";

      empty.textContent =
        "No delivered orders";

      orderEarningsList.appendChild(empty);

      return;
    }

    orders.forEach(order => {

      const item =
        document.createElement("div");

      item.className =
        "fn-order-earnings-item";

      const orderId =
        document.createElement("span");

      orderId.className =
        "fn-order-earnings-item-name";

      orderId.textContent =
        "Order ID: " +
        (order.order_id ?? "—");

      const earning =
        document.createElement("strong");

      earning.className =
        "fn-order-earnings-item-amount";

      earning.textContent =
        formatAmount(order.earnings);

      item.append(orderId, earning);

      orderEarningsList.appendChild(item);
    });
  }

  /* ============================================
     INCENTIVES + OTHER EARNINGS
     WEEK / MONTH ONLY
  ============================================ */

  function updateExtraCardsVisibility() {

    const showExtraCards =
      activeFilter === "week" ||
      activeFilter === "month";

    if (incentivesBox) {
      incentivesBox.hidden =
        !showExtraCards;
    }

    if (otherEarningsBox) {
      otherEarningsBox.hidden =
        !showExtraCards;
    }
  }

  function updateExtraEarnings(
    incentives = 0,
    other = 0
  ) {

    if (incentivesAmount) {
      setText(incentivesAmount, formatAmount(incentives));
    }

    if (otherEarningsAmount) {
      setText(otherEarningsAmount, formatAmount(other));
    }
  }

  /* ============================================
     FETCH SUPABASE PARTNER DETAILS
  ============================================ */

  let cachedPartnerData = null;
  let loadingPromise = null;
  let requestVersion = 0;
  let renderedPeriod = null;
  let refreshRunning = false;
  let refreshQueued = false;
  let cachedMobile = null;

  async function fetchPartnerData() {

    const client =
      getSupabaseClient();

    const mobile =
      getPartnerMobile();

    if (
      !client ||
      typeof client.from !== "function"
    ) {
      throw new Error(
        "Supabase client not connected"
      );
    }

    if (!/^\d{10}$/.test(mobile)) {
      throw new Error(
        "Valid partner mobile unavailable"
      );
    }

    const { data, error } =
      await client
        .from("delierypatner")
        .select(
          "order_details,incentives,other_earnings"
        )
        .eq(
          "patner_details->>mobile_number",
          mobile
        )
        .limit(1);

    if (error) {
      throw error;
    }

    if (
      !Array.isArray(data) ||
      data.length === 0
    ) {
      throw new Error(
        "Partner record not found or not accessible"
      );
    }

    const partner = data[0];

    let orders = partner.order_details;

    if (typeof orders === "string") {

      try {
        orders = JSON.parse(orders);
      } catch (error) {
        throw new Error(
          "Invalid order_details JSON"
        );
      }
    }

    return {
      orders: Array.isArray(orders)
        ? orders
        : [],

      incentives:
        Number(partner.incentives) || 0,

      otherEarnings:
        Number(partner.other_earnings) || 0
    };
  }

  /* ============================================
     CACHE PARTNER DATA
  ============================================ */

  function loadPartnerData(
    forceRefresh = false
  ) {

    const mobile = getPartnerMobile();
    if (cachedMobile !== mobile) { cachedPartnerData = null; cachedMobile = mobile; }
    if (
      !forceRefresh &&
      cachedPartnerData !== null
    ) {
      return Promise.resolve(
        cachedPartnerData
      );
    }

    if (loadingPromise) {
      return loadingPromise;
    }

    loadingPromise =
      fetchPartnerData()
        .then(result => {

          if (getPartnerMobile() === mobile) cachedPartnerData = result;

          return result;
        })
        .finally(() => {
          loadingPromise = null;
          if (refreshQueued && !refreshRunning) { refreshQueued = false; setTimeout(refreshLive, 0); }
        });

    return loadingPromise;
  }

  /* ============================================
     UPDATE EARNINGS
  ============================================ */

  async function updateEarnings(
    forceRefresh = false
  ) {

    const currentRequest =
      ++requestVersion;

    const requestedFilter =
      activeFilter;

    const requestedDate =
      selectedDate;

    const period =
      getSelectedPeriod();

    const periodKey = JSON.stringify([getPartnerMobile(), requestedFilter, period.start, period.end]);
    const background = renderedPeriod === periodKey;
    if (renderedPeriod === null) showShimmer();

    try {

      const partnerData =
        await loadPartnerData(
          forceRefresh
        );

      if (
        currentRequest !== requestVersion ||
        requestedFilter !== activeFilter ||
        requestedDate !== selectedDate
      ) {
        return;
      }

      const periodOrders =
        getPeriodOrders(
          partnerData.orders,
          period
        );

      const orderTotal =
        calculatePeriodEarnings(
          periodOrders
        );

      renderedPeriod = periodKey;

      // Existing Total Earnings:
      // Order earnings only.
      setEarnings(orderTotal);

      updatePeriodStats(
        periodOrders
      );

      updateOrderEarnings(
        periodOrders
      );

      // Show database incentive totals
      // in Week and Month modes.
      if (activeFilter !== "day") {

        updateExtraEarnings(
          partnerData.incentives,
          partnerData.otherEarnings
        );
      }

    } catch (error) {

      if (
        currentRequest !== requestVersion
      ) {
        return;
      }

      console.error(
        "Foodnati earnings load failed:",
        error
      );

      hideShimmer();
      if (background) return;
      renderedPeriod = null;
      renderedOrdersKey = null;

      setText(amountText, "—");

      if (countElement) {
        setText(countElement, "—");
      }

      if (timeElement) {
        setText(timeElement, "—");
      }

      if (orderEarningsAmount) {
        setText(orderEarningsAmount, "—");
      }

      if (orderEarningsList) {
        orderEarningsList.replaceChildren();
      }

      if (activeFilter !== "day") {

        if (incentivesAmount) {
          setText(incentivesAmount, "—");
        }

        if (otherEarningsAmount) {
          setText(otherEarningsAmount, "—");
        }
      }
    }
  }

  /* ============================================
     UPDATE PERIOD UI
  ============================================ */

  function updatePeriod() {

    const today = todayKey();

    if (selectedDate > today) {
      selectedDate = today;
    }

    const period =
      getSelectedPeriod();

    dateText.textContent =
      getPeriodLabel();

    dayPicker.hidden =
      activeFilter !== "day";

    if (weekPicker) {
      weekPicker.hidden =
        activeFilter !== "week";
    }

    if (monthPicker) {
      monthPicker.hidden =
        activeFilter !== "month";
    }

    dayPicker.max = today;
    dayPicker.value = selectedDate;

    if (weekPicker) {
      weekPicker.max = today;
      weekPicker.value = selectedDate;
    }

    if (monthPicker) {
      monthPicker.max =
        today.slice(0, 7);

      monthPicker.value =
        selectedDate.slice(0, 7);
    }

    nextButton.disabled =
      period.end >= today;

    previousButton.setAttribute(
      "aria-label",
      "Previous " + activeFilter
    );

    nextButton.setAttribute(
      "aria-label",
      "Next " + activeFilter
    );

    // NEW: SHOW / HIDE EXTRA CARDS
    updateExtraCardsVisibility();

    document.dispatchEvent(
      new CustomEvent(
        "foodnati:earnings-date-change",
        {
          detail: {
            date: selectedDate,
            filter: activeFilter,
            start: period.start,
            end: period.end
          }
        }
      )
    );

    updateEarnings(true);
  }

  /* ============================================
     DAY / WEEK / MONTH BUTTONS
  ============================================ */

  filters.forEach(button => {

    button.addEventListener(
      "click",
      function () {

        const filter =
          this.dataset.earningsFilter;

        if (
          !["day", "week", "month"].includes(filter)
        ) {
          return;
        }

        activeFilter = filter;

        filters.forEach(item => {
          item.classList.toggle(
            "active",
            item === this
          );
        });

        updatePeriod();
      }
    );
  });

  /* ============================================
     OPEN CALENDAR
  ============================================ */

  function openPicker(picker) {

    if (!picker) return;

    if (
      typeof picker.showPicker === "function"
    ) {

      try {
        picker.showPicker();
        return;
      } catch (error) {
        // Fallback
      }
    }

    picker.focus();
    picker.click();
  }

  dateButton.addEventListener(
    "click",
    function () {

      if (activeFilter === "month") {
        openPicker(monthPicker);
        return;
      }

      if (activeFilter === "week") {
        openPicker(weekPicker);
        return;
      }

      openPicker(dayPicker);
    }
  );

  /* ============================================
     DAY DATE CHANGE
  ============================================ */

  dayPicker.addEventListener(
    "change",
    function () {

      if (!this.value) return;

      selectedDate =
        this.value > todayKey()
          ? todayKey()
          : this.value;

      updatePeriod();
    }
  );

  /* ============================================
     WEEK DATE CHANGE
  ============================================ */

  if (weekPicker) {

    weekPicker.addEventListener(
      "change",
      function () {

        if (!this.value) return;

        selectedDate =
          this.value > todayKey()
            ? todayKey()
            : this.value;

        updatePeriod();
      }
    );
  }

  /* ============================================
     MONTH DATE CHANGE
  ============================================ */

  if (monthPicker) {

    monthPicker.addEventListener(
      "change",
      function () {

        if (!this.value) return;

        const selectedMonth =
          this.value;

        const currentMonth =
          todayKey().slice(0, 7);

        if (selectedMonth > currentMonth) {
          selectedDate = todayKey();
        } else {
          selectedDate =
            selectedMonth + "-01";
        }

        updatePeriod();
      }
    );
  }

  /* ============================================
     PREVIOUS PERIOD
  ============================================ */

  previousButton.addEventListener(
    "click",
    function () {

      if (activeFilter === "week") {

        selectedDate =
          addDays(selectedDate, -7);

      } else if (activeFilter === "month") {

        selectedDate =
          addMonths(selectedDate, -1);

      } else {

        selectedDate =
          addDays(selectedDate, -1);
      }

      updatePeriod();
    }
  );

  /* ============================================
     NEXT PERIOD
  ============================================ */

  nextButton.addEventListener(
    "click",
    function () {

      if (nextButton.disabled) {
        return;
      }

      if (activeFilter === "week") {

        selectedDate =
          addDays(selectedDate, 7);

      } else if (activeFilter === "month") {

        selectedDate =
          addMonths(selectedDate, 1);

      } else {

        selectedDate =
          addDays(selectedDate, 1);
      }

      if (selectedDate > todayKey()) {
        selectedDate = todayKey();
      }

      updatePeriod();
    }
  );

  /* ============================================
     EXTERNAL DAY EARNINGS UPDATE
  ============================================ */

  window.foodnatiSetDayEarnings =
    function (date, amount) {

      if (
        activeFilter === "day" &&
        date === selectedDate
      ) {

        ++requestVersion;

        setEarnings(amount);
      }
    };

  /* ============================================
     REFRESH AFTER DELIVERY
  ============================================ */

  window.foodnatiRefreshEarnings =
    function () {

      return refreshLive();
    };

  /* ============================================
     INITIAL PRELOAD
  ============================================ */

  // Silent polling works even when Supabase Realtime is not enabled.
  async function refreshLive() {
    if (refreshRunning || loadingPromise) { refreshQueued = true; return; }
    if (!getPartnerMobile() || !getSupabaseClient()) return;
    refreshRunning = true;
    try { await updateEarnings(true); }
    finally {
      refreshRunning = false;
      if (refreshQueued) { refreshQueued = false; setTimeout(refreshLive, 0); }
    }
  }
  function earningsVisible() {
    return !document.hidden && page.getClientRects().length > 0 &&
      getComputedStyle(page).visibility !== "hidden";
  }
  let wasVisible = false;
  setInterval(() => {
    const visible = earningsVisible();
    if (visible && !wasVisible) refreshLive();
    wasVisible = visible;
  }, 500);
  setInterval(() => { if (earningsVisible()) refreshLive(); }, 3000);
  document.addEventListener("visibilitychange", () => {
    if (earningsVisible()) refreshLive();
  });
  window.addEventListener("foodnati:delivery-login", () => refreshLive());

  updateExtraEarnings(0, 0);

  updatePeriod();

})();
