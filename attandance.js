
/* ==========================================
   FOODNATI - MY ATTENDANCE FULL PAGE

   TODAY / WEEK / MONTH
   LOGIN / LOGOUT HISTORY
   TOTAL WORKING HOURS
   SMOOTH DROPDOWN ANIMATION
   LEFT / RIGHT SWIPE
   EDGE SWIPE BACK
   SUPABASE INTEGRATION

   FULL JAVASCRIPT + CSS
========================================== */

(function () {
  "use strict";

  /* ==========================================
     BUTTON
  ========================================== */

  const attendanceButton =
    document.getElementById("fnMyAttendanceBtn");

  if (!attendanceButton) return;

  if (document.getElementById("fnAttendanceFullPage")) {
    return;
  }

  /* ==========================================
     SETTINGS
  ========================================== */

  const TIME_ZONE = "Asia/Kolkata";

  let activeFilter = "day";
  let selectedDate = todayIST();

  let attendanceHistory = null;

  let detailsExpanded = false;

  let expandedDays = new Set();

  let isLoading = false;
  let fetchPromise = null;

  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTime = 0;

  let touchStartedAtEdge = false;

  /* ==========================================
     SUPABASE CLIENT
  ========================================== */

  function getSupabaseClient() {
    return (
      window.supabaseClient ||
      window.supabaseDB ||
      window.sb ||
      null
    );
  }

  /* ==========================================
     PARTNER MOBILE
  ========================================== */

  function getPartnerMobile() {
    const mobile =
      localStorage.getItem("foodnati_session_mobile") ||
      localStorage.getItem("mobile_number") ||
      window.foodnatiPartnerMobile ||
      "";

    return String(mobile)
      .replace(/\D/g, "")
      .slice(-10);
  }

  /* ==========================================
     JSON PARSER
  ========================================== */

  function parseJSON(value) {
    if (!value) return {};

    if (typeof value === "object") {
      return value;
    }

    try {
      return JSON.parse(value);
    } catch (error) {
      return {};
    }
  }

  /* ==========================================
     IST DATE HELPERS
  ========================================== */

  function todayIST() {
    const parts = new Intl.DateTimeFormat(
      "en-GB",
      {
        timeZone: TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }
    ).formatToParts(new Date());

    const get = type =>
      parts.find(p => p.type === type)?.value || "";

    return `${get("year")}-${get("month")}-${get("day")}`;
  }

  function dateFromKey(key) {
    return new Date(key + "T12:00:00Z");
  }

  function keyFromDate(date) {
    return [
      date.getUTCFullYear(),
      String(date.getUTCMonth() + 1).padStart(2, "0"),
      String(date.getUTCDate()).padStart(2, "0")
    ].join("-");
  }

  function addDays(key, amount) {
    const date = dateFromKey(key);

    date.setUTCDate(
      date.getUTCDate() + amount
    );

    return keyFromDate(date);
  }

  function addMonths(key, amount) {
    const date = dateFromKey(key);

    const originalDay = date.getUTCDate();

    date.setUTCDate(1);

    date.setUTCMonth(
      date.getUTCMonth() + amount
    );

    const lastDay = new Date(
      Date.UTC(
        date.getUTCFullYear(),
        date.getUTCMonth() + 1,
        0
      )
    ).getUTCDate();

    date.setUTCDate(
      Math.min(originalDay, lastDay)
    );

    return keyFromDate(date);
  }

  function getWeekStart(key) {
    const date = dateFromKey(key);

    const weekday = date.getUTCDay();

    return addDays(
      key,
      -((weekday + 6) % 7)
    );
  }

  /* ==========================================
     SELECTED PERIOD
  ========================================== */

  function getPeriod() {
    if (activeFilter === "day") {
      return {
        start: selectedDate,
        end: selectedDate
      };
    }

    if (activeFilter === "week") {
      const start = getWeekStart(selectedDate);

      return {
        start,
        end: addDays(start, 6)
      };
    }

    const date = dateFromKey(selectedDate);

    const start = keyFromDate(
      new Date(
        Date.UTC(
          date.getUTCFullYear(),
          date.getUTCMonth(),
          1
        )
      )
    );

    const end = keyFromDate(
      new Date(
        Date.UTC(
          date.getUTCFullYear(),
          date.getUTCMonth() + 1,
          0
        )
      )
    );

    return { start, end };
  }

  /* ==========================================
     DATE FORMAT
  ========================================== */

  function formatDate(key, options) {
    return new Intl.DateTimeFormat(
      "en-IN",
      {
        timeZone: "UTC",
        ...options
      }
    ).format(dateFromKey(key));
  }

  function formatPeriod() {
    const period = getPeriod();

    if (activeFilter === "day") {
      return formatDate(
        period.start,
        {
          day: "numeric",
          month: "long",
          year: "numeric"
        }
      );
    }

    if (activeFilter === "week") {
      return (
        formatDate(
          period.start,
          {
            day: "numeric",
            month: "short"
          }
        ) +
        " - " +
        formatDate(
          period.end,
          {
            day: "numeric",
            month: "short",
            year: "numeric"
          }
        )
      );
    }

    return formatDate(
      period.start,
      {
        month: "long",
        year: "numeric"
      }
    );
  }

  /* ==========================================
     LOGIN / LOGOUT TIME FORMAT
  ========================================== */

  function formatTime(value) {
    if (!value) return "--:--";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "--:--";
    }

    return new Intl.DateTimeFormat(
      "en-IN",
      {
        timeZone: TIME_ZONE,
        hour: "numeric",
        minute: "2-digit",
        hour12: true
      }
    ).format(date);
  }

  /* ==========================================
     DURATION FORMAT
  ========================================== */

  function formatDuration(seconds) {
    const total = Math.max(
      0,
      Math.floor(Number(seconds) || 0)
    );

    const hours = Math.floor(total / 3600);

    const minutes = Math.floor(
      (total % 3600) / 60
    );

    const secs = total % 60;

    if (hours > 0) {
      return `${hours} hr ${minutes} min`;
    }

    if (minutes > 0) {
      return `${minutes} min ${secs} sec`;
    }

    return `${secs} sec`;
  }

  /* ==========================================
     ESCAPE HTML
  ========================================== */

  function escapeHTML(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[char]
    );
  }

  /* ==========================================
     CREATE ATTENDANCE PAGE
  ========================================== */

  const attendancePage =
    document.createElement("div");

  attendancePage.id = "fnAttendanceFullPage";

  attendancePage.setAttribute(
    "aria-hidden",
    "true"
  );

  attendancePage.innerHTML = `

    <!-- FIXED TOP NAVBAR -->

    <div id="fnAttendanceTopNav">

      <button
        type="button"
        id="fnAttendanceBackBtn"
        aria-label="Go back"
      >
        <i class="fa-solid fa-arrow-left"></i>
      </button>

      <span id="fnAttendanceNavTitle">
        My Attendance
      </span>

    </div>

    <!-- PAGE BODY -->

    <div id="fnAttendanceBody">

      <!-- TODAY / WEEK / MONTH -->

      <div class="fn-attendance-filters">

        <button
          type="button"
          class="fn-attendance-filter active"
          data-attendance-filter="day"
        >
          Today
        </button>

        <button
          type="button"
          class="fn-attendance-filter"
          data-attendance-filter="week"
        >
          Week
        </button>

        <button
          type="button"
          class="fn-attendance-filter"
          data-attendance-filter="month"
        >
          Month
        </button>

      </div>

      <!-- TOTAL HOURS CARD -->

      <div class="fn-attendance-summary">

        <div class="fn-attendance-date-wrap">

          <button
            type="button"
            id="fnAttendanceDateButton"
          >
            <i class="fa-regular fa-calendar"></i>

            <span id="fnAttendanceDateText"></span>

            <i class="fa-solid fa-chevron-down"></i>
          </button>

          <input
            type="date"
            id="fnAttendanceDayPicker"
            class="fn-attendance-date-picker"
          >

          <input
            type="date"
            id="fnAttendanceWeekPicker"
            class="fn-attendance-date-picker"
          >

          <input
            type="month"
            id="fnAttendanceMonthPicker"
            class="fn-attendance-date-picker"
          >

        </div>

        <div class="fn-attendance-total-row">

          <button
            type="button"
            id="fnAttendancePrevious"
            class="fn-attendance-arrow"
            aria-label="Previous period"
          >
            <i class="fa-solid fa-chevron-left"></i>
          </button>

          <div class="fn-attendance-total-center">

            <span>
              Total Working Hours
            </span>

            <strong id="fnAttendanceTotalHours">
              0 hr 0 min
            </strong>

          </div>

          <button
            type="button"
            id="fnAttendanceNext"
            class="fn-attendance-arrow"
            aria-label="Next period"
          >
            <i class="fa-solid fa-chevron-right"></i>
          </button>

        </div>

      </div>

      <!-- WORKING DAYS / SESSIONS -->

      <div class="fn-attendance-stats">

        <div class="fn-attendance-stat">
          <span>Working Days</span>

          <strong id="fnAttendanceWorkingDays">
            0
          </strong>
        </div>

        <div class="fn-attendance-stat">
          <span>Total Sessions</span>

          <strong id="fnAttendanceSessionCount">
            0
          </strong>
        </div>

      </div>

      <!-- ATTENDANCE DETAILS DROPDOWN -->

      <div class="fn-attendance-details-card">

        <button
          type="button"
          id="fnAttendanceDetailsToggle"
          class="fn-attendance-details-toggle"
          aria-expanded="false"
          aria-controls="fnAttendanceDetailsContent"
        >

          <span>
            Attendance Details
          </span>

          <i
            id="fnAttendanceDetailsArrow"
            class="fa-solid fa-chevron-down"
          ></i>

        </button>

        <div
          id="fnAttendanceDetailsContent"
          class="fn-attendance-details-content"
        >

          <div
            id="fnAttendanceDetailsInner"
            class="fn-attendance-details-inner"
          ></div>

        </div>

      </div>

      <!-- ERROR -->

      <div
        id="fnAttendanceError"
        class="fn-attendance-error"
        hidden
      ></div>

    </div>
  `;

  document.body.appendChild(attendancePage);

  /* ==========================================
     FULL CSS
  ========================================== */

  const style = document.createElement("style");

  style.id = "fnAttendancePageStyles";

  style.textContent = `

    #fnAttendanceFullPage,
    #fnAttendanceFullPage * {
      box-sizing: border-box;
    }

    /* FULL PAGE */

    #fnAttendanceFullPage {
      position: fixed;
      inset: 0;

      width: 100%;

      height: 100vh;
      height: 100dvh;

      display: none;
      flex-direction: column;

      background: #ffffff;

      z-index: 2147483000;

      overflow: hidden;

      font-family:
        -apple-system,
        BlinkMacSystemFont,
        "Segoe UI",
        Arial,
        sans-serif;

      color: #171717;

      -webkit-font-smoothing: antialiased;
    }

    #fnAttendanceFullPage.fn-attendance-visible {
      display: flex;
    }

    /* =====================================
       SAFE AREA TOP NAVBAR
    ===================================== */

    #fnAttendanceTopNav {
      position: relative;

      width: 100%;

      height: calc(
        60px + env(safe-area-inset-top, 0px)
      );

      min-height: calc(
        60px + env(safe-area-inset-top, 0px)
      );

      padding-top:
        env(safe-area-inset-top, 0px);

      padding-left: 16px;
      padding-right: 16px;
      padding-bottom: 0;

      display: flex;
      align-items: center;

      gap: 16px;

      background: #ffffff;

      border-bottom: 1px solid #eeeeee;

      flex-shrink: 0;

      z-index: 10;
    }

    /* BACK BUTTON */

    #fnAttendanceBackBtn {
      width: 36px;
      height: 36px;

      padding: 0;

      border: none;
      border-radius: 50%;

      background: transparent;

      display: flex;
      align-items: center;
      justify-content: center;

      color: #171717;

      font-size: 19px;

      cursor: pointer;

      -webkit-tap-highlight-color: transparent;
    }

    #fnAttendanceBackBtn:active {
      background: #f5f5f5;
    }

    /* NAV TITLE */

    #fnAttendanceNavTitle {
      font-size: 18px;
      font-weight: 700;

      color: #171717;

      line-height: 1.3;
      white-space: nowrap;
    }

    /* =====================================
       BODY
    ===================================== */

    #fnAttendanceBody {
      flex: 1;

      min-height: 0;
      width: 100%;

      padding:
        16px
        15px
        calc(
          24px + env(safe-area-inset-bottom, 0px)
        );

      overflow-y: auto;

      overscroll-behavior: contain;

      background: #ffffff;

      -webkit-overflow-scrolling: touch;
    }

    /* =====================================
       FILTERS
    ===================================== */

    .fn-attendance-filters {
      display: flex;
      gap: 8px;

      padding: 5px;

      border-radius: 13px;

      background: #f4f5f7;

      margin-bottom: 16px;
    }

    .fn-attendance-filter {
      flex: 1;

      height: 40px;

      border: none;
      border-radius: 10px;

      background: transparent;

      color: #555555;

      font-family: inherit;
      font-size: 14px;
      font-weight: 700;

      cursor: pointer;

      transition:
        background 0.2s ease,
        color 0.2s ease,
        box-shadow 0.2s ease;
    }

    .fn-attendance-filter.active {
      background: #dff3ff;

      color: #1577aa;

      box-shadow:
        0 1px 4px rgba(0,0,0,0.05);
    }

    /* =====================================
       SUMMARY CARD
    ===================================== */

    .fn-attendance-summary {
      width: 100%;

      background: #ffffff;

      border: 1px solid #eaeaea;

      border-radius: 15px;

      padding: 16px 12px 20px;

      margin-bottom: 12px;
    }

    /* DATE */

    .fn-attendance-date-wrap {
      position: relative;

      display: flex;
      justify-content: center;

      margin-bottom: 23px;
    }

    #fnAttendanceDateButton {
      display: flex;
      align-items: center;
      justify-content: center;

      gap: 9px;

      max-width: 100%;

      background: #f5f6f8;

      border: none;
      border-radius: 9px;

      padding: 10px 12px;

      font-family: inherit;

      font-size: 13px;
      font-weight: 600;

      color: #333333;

      cursor: pointer;
    }

    #fnAttendanceDateText {
      white-space: nowrap;

      overflow: hidden;
      text-overflow: ellipsis;
    }

    .fn-attendance-date-picker {
      position: absolute;

      left: 50%;
      top: 0;

      width: 1px;
      height: 1px;

      opacity: 0;

      pointer-events: none;
    }

    /* TOTAL HOURS */

    .fn-attendance-total-row {
      display: flex;

      align-items: center;
      justify-content: space-between;

      gap: 8px;
    }

    .fn-attendance-arrow {
      width: 36px;
      height: 40px;

      display: flex;
      align-items: center;
      justify-content: center;

      flex-shrink: 0;

      border: none;
      background: transparent;

      font-size: 17px;

      color: #333333;

      cursor: pointer;
    }

    .fn-attendance-total-center {
      display: flex;
      flex-direction: column;

      align-items: center;

      gap: 8px;

      text-align: center;

      min-width: 0;
    }

    .fn-attendance-total-center > span {
      font-size: 15px;
      font-weight: 700;

      color: #252525;
    }

    #fnAttendanceTotalHours {
      font-size: 30px;
      font-weight: 600;

      letter-spacing: -0.8px;

      color: #171717;

      font-variant-numeric: tabular-nums;
    }

    /* =====================================
       STATS
    ===================================== */

    .fn-attendance-stats {
      display: grid;

      grid-template-columns: 1fr 1fr;

      gap: 12px;

      margin-bottom: 12px;
    }

    .fn-attendance-stat {
      display: flex;
      flex-direction: column;

      gap: 9px;

      padding: 16px 13px;

      border: 1px solid #eaeaea;

      border-radius: 13px;

      background: #ffffff;
    }

    .fn-attendance-stat span {
      font-size: 13px;
      font-weight: 600;

      color: #666666;
    }

    .fn-attendance-stat strong {
      font-size: 21px;
      font-weight: 700;

      color: #171717;
    }

    /* =====================================
       MAIN ATTENDANCE DROPDOWN
    ===================================== */

    .fn-attendance-details-card {
      width: 100%;

      border: 1px solid #eaeaea;

      border-radius: 14px;

      background: #ffffff;

      overflow: hidden;
    }

    .fn-attendance-details-toggle {
      width: 100%;
      min-height: 60px;

      padding: 16px;

      display: flex;

      align-items: center;
      justify-content: space-between;

      border: none;

      background: transparent;

      font-family: inherit;

      font-size: 15px;
      font-weight: 700;

      color: #252525;

      text-align: left;

      cursor: pointer;
    }

    #fnAttendanceDetailsArrow {
      font-size: 13px;

      transition:
        transform 0.3s ease;
    }

    .fn-attendance-details-toggle[aria-expanded="true"]
    #fnAttendanceDetailsArrow {
      transform: rotate(180deg);
    }

    /* SMOOTH SLIDE DOWN / UP */

    .fn-attendance-details-content {
      display: grid;

      grid-template-rows: 0fr;

      opacity: 0;

      transition:
        grid-template-rows 0.35s ease,
        opacity 0.3s ease;

      border-top: 0 solid transparent;
    }

    .fn-attendance-details-content.fn-expanded {
      grid-template-rows: 1fr;

      opacity: 1;

      border-top: 1px solid #eeeeee;
    }

    .fn-attendance-details-inner {
      min-height: 0;

      overflow: hidden;

      padding: 0 12px;

      transition: padding 0.3s ease;
    }

    .fn-attendance-details-content.fn-expanded
    .fn-attendance-details-inner {
      padding-top: 12px;
      padding-bottom: 12px;
    }

    /* =====================================
       DAY DROPDOWN
    ===================================== */

    .fn-attendance-day-group {
      border: 1px solid #ededed;

      border-radius: 11px;

      overflow: hidden;

      margin-bottom: 10px;

      background: #ffffff;
    }

    .fn-attendance-day-group:last-child {
      margin-bottom: 0;
    }

    .fn-attendance-day-header {
      width: 100%;

      padding: 13px 12px;

      display: flex;

      align-items: center;
      justify-content: space-between;

      gap: 8px;

      border: none;

      background: #fafafa;

      font-family: inherit;

      cursor: pointer;
    }

    .fn-attendance-day-left {
      display: flex;
      flex-direction: column;

      gap: 5px;

      text-align: left;
    }

    .fn-attendance-day-date {
      font-size: 13px;
      font-weight: 700;

      color: #222222;
    }

    .fn-attendance-day-count {
      font-size: 11px;
      font-weight: 500;

      color: #777777;
    }

    .fn-attendance-day-right {
      display: flex;

      align-items: center;

      gap: 10px;
    }

    .fn-attendance-day-hours {
      font-size: 13px;
      font-weight: 700;

      color: #222222;

      white-space: nowrap;
    }

    .fn-attendance-day-right i {
      font-size: 11px;

      color: #666666;

      transition:
        transform 0.3s ease;
    }

    .fn-attendance-day-header[aria-expanded="true"]
    .fn-attendance-day-right i {
      transform: rotate(180deg);
    }

    /* DAY SLIDE ANIMATION */

    .fn-attendance-day-content {
      display: grid;

      grid-template-rows: 0fr;

      opacity: 0;

      transition:
        grid-template-rows 0.35s ease,
        opacity 0.3s ease;
    }

    .fn-attendance-day-content.fn-day-expanded {
      grid-template-rows: 1fr;

      opacity: 1;
    }

    .fn-attendance-day-content-inner {
      min-height: 0;

      overflow: hidden;
    }

    .fn-attendance-sessions {
      padding: 0 12px;

      background: #ffffff;
    }

    /* =====================================
       LOGIN / LOGOUT SESSION
    ===================================== */

    .fn-attendance-session {
      padding: 14px 0;

      border-bottom: 1px solid #f0f0f0;
    }

    .fn-attendance-session:last-child {
      border-bottom: none;
    }

    .fn-attendance-session-heading {
      font-size: 12px;
      font-weight: 700;

      color: #333333;

      margin-bottom: 11px;
    }

    .fn-attendance-session-row {
      display: flex;

      align-items: center;
      justify-content: space-between;

      gap: 10px;

      margin-top: 9px;
    }

    .fn-attendance-session-label {
      font-size: 12px;

      color: #666666;
    }

    .fn-attendance-session-value {
      font-size: 12px;
      font-weight: 700;

      color: #222222;

      text-align: right;
    }

    .fn-attendance-login {
      color: #159447;
    }

    .fn-attendance-logout {
      color: #d04b4b;
    }

    /* EMPTY */

    .fn-attendance-empty {
      padding: 22px 10px;

      text-align: center;

      font-size: 13px;

      color: #777777;
    }

    /* ERROR */

    .fn-attendance-error {
      margin-top: 12px;

      padding: 12px;

      background: #fff4f4;

      border-radius: 10px;

      color: #c62828;

      font-size: 13px;

      line-height: 1.5;
    }

    .fn-attendance-error[hidden] {
      display: none !important;
    }

    /* =====================================
       MOBILE
    ===================================== */

    @media (max-width: 480px) {

      #fnAttendanceTopNav {
        height: calc(
          56px + env(safe-area-inset-top, 0px)
        );

        min-height: calc(
          56px + env(safe-area-inset-top, 0px)
        );

        padding-left: 14px;
        padding-right: 14px;

        gap: 12px;
      }

      #fnAttendanceNavTitle {
        font-size: 17px;
      }

      #fnAttendanceBody {
        padding-left: 12px;
        padding-right: 12px;
      }

      #fnAttendanceTotalHours {
        font-size: 27px;
      }
    }

    @media (max-width: 350px) {

      .fn-attendance-stat {
        padding: 13px 10px;
      }

      .fn-attendance-stat span {
        font-size: 12px;
      }

      #fnAttendanceTotalHours {
        font-size: 24px;
      }
    }

    @media (prefers-reduced-motion: reduce) {

      .fn-attendance-details-content,
      .fn-attendance-day-content,
      #fnAttendanceDetailsArrow,
      .fn-attendance-day-right i {
        transition: none;
      }
    }

  `;

  document.head.appendChild(style);

  /* ==========================================
     ELEMENTS
  ========================================== */

  const dateText =
    document.getElementById("fnAttendanceDateText");

  const totalHours =
    document.getElementById("fnAttendanceTotalHours");

  const workingDays =
    document.getElementById("fnAttendanceWorkingDays");

  const sessionCount =
    document.getElementById("fnAttendanceSessionCount");

  const detailsToggle =
    document.getElementById("fnAttendanceDetailsToggle");

  const detailsContent =
    document.getElementById("fnAttendanceDetailsContent");

  const detailsInner =
    document.getElementById("fnAttendanceDetailsInner");

  const errorBox =
    document.getElementById("fnAttendanceError");

  const dayPicker =
    document.getElementById("fnAttendanceDayPicker");

  const weekPicker =
    document.getElementById("fnAttendanceWeekPicker");

  const monthPicker =
    document.getElementById("fnAttendanceMonthPicker");

  const previousButton =
    document.getElementById("fnAttendancePrevious");

  const nextButton =
    document.getElementById("fnAttendanceNext");

  /* ==========================================
     ERROR
  ========================================== */

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  /* ==========================================
     SUPABASE FETCH
  ========================================== */

  async function fetchAttendance() {
    if (fetchPromise) return fetchPromise;

    fetchPromise = (async () => {

      const supabase = getSupabaseClient();
      const mobile = getPartnerMobile();

      if (!supabase) {
        showError("Supabase client not found.");
        return;
      }

      if (mobile.length !== 10) {
        showError("Delivery partner mobile number not found.");
        return;
      }

      isLoading = true;
      errorBox.hidden = true;

      try {

        const { data, error } = await supabase
          .from("delierypatner")
          .select("online_offline_history")
          .eq(
            "patner_details->>mobile_number",
            mobile
          )
          .limit(1)
          .maybeSingle();

        if (error) throw error;

        attendanceHistory = parseJSON(
          data?.online_offline_history
        );

        renderAttendance();

      } catch (error) {

        console.error(
          "Attendance fetch error:",
          error
        );

        showError(
          error.message ||
          "Unable to load attendance."
        );

      } finally {
        isLoading = false;
      }

    })();

    try {
      await fetchPromise;
    } finally {
      fetchPromise = null;
    }
  }

  /* ==========================================
     GET SELECTED DAYS
  ========================================== */

  function getSelectedDays() {
    const period = getPeriod();

    const days =
      attendanceHistory?.days || {};

    return Object.keys(days)
      .filter(key =>
        key >= period.start &&
        key <= period.end
      )
      .sort((a, b) =>
        b.localeCompare(a)
      )
      .map(key => ({
        key,
        ...days[key]
      }));
  }

  /* ==========================================
     SESSION SECONDS
  ========================================== */

  function getSessionSeconds(session) {
    if (!session) return 0;

    if (
      session.duration_seconds != null &&
      Number.isFinite(
        Number(session.duration_seconds)
      )
    ) {
      return Math.max(
        0,
        Number(session.duration_seconds)
      );
    }

    if (
      session.on_time &&
      session.off_time
    ) {
      const start =
        new Date(session.on_time).getTime();

      const end =
        new Date(session.off_time).getTime();

      if (
        Number.isFinite(start) &&
        Number.isFinite(end)
      ) {
        return Math.max(
          0,
          (end - start) / 1000
        );
      }
    }

    return 0;
  }

  /* ==========================================
     ONGOING SESSION
  ========================================== */

  function getOngoingSession() {
    if (
      !attendanceHistory?.is_online ||
      !attendanceHistory?.current_session?.on_time
    ) {
      return null;
    }

    return attendanceHistory.current_session;
  }

  function getCurrentSessionDayKey() {
    const ongoing = getOngoingSession();

    if (!ongoing) return null;

    return todayIST();
  }

  function getOngoingSeconds() {
    const ongoing = getOngoingSession();

    if (!ongoing) return 0;

    const start =
      new Date(ongoing.on_time).getTime();

    if (!Number.isFinite(start)) {
      return 0;
    }

    return Math.max(
      0,
      (Date.now() - start) / 1000
    );
  }

  /* ==========================================
     PERIOD SUMMARY
  ========================================== */

  function calculateSummary() {
    const selectedDays = getSelectedDays();

    let totalSeconds = 0;
    let sessions = 0;

    const workedKeys = new Set();

    selectedDays.forEach(day => {

      const list =
        Array.isArray(day.sessions)
          ? day.sessions
          : [];

      let daySeconds = 0;

      list.forEach(session => {
        daySeconds +=
          getSessionSeconds(session);
      });

      totalSeconds += daySeconds;
      sessions += list.length;

      if (
        daySeconds > 0 ||
        list.length > 0
      ) {
        workedKeys.add(day.key);
      }

    });

    const ongoing = getOngoingSession();

    const ongoingKey =
      getCurrentSessionDayKey();

    const period = getPeriod();

    if (
      ongoing &&
      ongoingKey &&
      ongoingKey >= period.start &&
      ongoingKey <= period.end
    ) {
      totalSeconds +=
        getOngoingSeconds();

      sessions += 1;

      workedKeys.add(ongoingKey);
    }

    return {
      totalSeconds,
      sessions,
      daysWorked: workedKeys.size
    };
  }

  /* ==========================================
     RENDER SESSION
  ========================================== */

  function renderSession(
    session,
    index,
    ongoing = false
  ) {

    const duration = ongoing
      ? getOngoingSeconds()
      : getSessionSeconds(session);

    return `

      <div class="fn-attendance-session">

        <div class="fn-attendance-session-heading">
          Session ${index + 1}
        </div>

        <!-- LOGIN TIME -->

        <div class="fn-attendance-session-row">

          <span class="fn-attendance-session-label">
            Login Time
          </span>

          <strong
            class="fn-attendance-session-value fn-attendance-login"
          >
            ${escapeHTML(
              formatTime(session.on_time)
            )}
          </strong>

        </div>

        <!-- LOGOUT TIME -->

        <div class="fn-attendance-session-row">

          <span class="fn-attendance-session-label">
            Logout Time
          </span>

          <strong
            class="fn-attendance-session-value ${
              ongoing
                ? "fn-attendance-login"
                : "fn-attendance-logout"
            }"
          >
            ${
              ongoing
                ? "Currently Logged In"
                : escapeHTML(
                    formatTime(session.off_time)
                  )
            }
          </strong>

        </div>

        <!-- TOTAL HOURS -->

        <div class="fn-attendance-session-row">

          <span class="fn-attendance-session-label">
            Total Hours
          </span>

          <strong class="fn-attendance-session-value">
            ${escapeHTML(
              formatDuration(duration)
            )}
          </strong>

        </div>

      </div>
    `;
  }

  /* ==========================================
     RENDER ATTENDANCE DETAILS
  ========================================== */

  function renderDetails() {
    const selectedDays = getSelectedDays();

    const ongoing = getOngoingSession();

    const ongoingKey =
      getCurrentSessionDayKey();

    const period = getPeriod();

    const dayMap = new Map();

    selectedDays.forEach(day => {
      dayMap.set(day.key, {
        key: day.key,

        sessions:
          Array.isArray(day.sessions)
            ? [...day.sessions]
            : []
      });
    });

    if (
      ongoing &&
      ongoingKey &&
      ongoingKey >= period.start &&
      ongoingKey <= period.end
    ) {
      if (!dayMap.has(ongoingKey)) {
        dayMap.set(ongoingKey, {
          key: ongoingKey,
          sessions: []
        });
      }

      dayMap.get(ongoingKey).sessions.push({
        ...ongoing,
        __ongoing: true
      });
    }

    const displayDays =
      Array.from(dayMap.values())
        .sort((a, b) =>
          b.key.localeCompare(a.key)
        );

    if (!displayDays.length) {
      detailsInner.innerHTML = `
        <div class="fn-attendance-empty">
          No attendance records for this period.
        </div>
      `;
      return;
    }

    detailsInner.innerHTML =
      displayDays.map(day => {

        const seconds =
          day.sessions.reduce(
            (sum, session) =>
              sum + (
                session.__ongoing
                  ? getOngoingSeconds()
                  : getSessionSeconds(session)
              ),
            0
          );

        const expanded =
          activeFilter === "day" ||
          expandedDays.has(day.key);

        const sessionsHTML =
          day.sessions.length
            ? day.sessions.map(
                (session, index) =>
                  renderSession(
                    session,
                    index,
                    !!session.__ongoing
                  )
              ).join("")
            : `
              <div class="fn-attendance-empty">
                No sessions recorded.
              </div>
            `;

        return `

          <div class="fn-attendance-day-group">

            <!-- DAY HEADER -->

            <button
              type="button"
              class="fn-attendance-day-header"
              data-attendance-day="${escapeHTML(day.key)}"
              aria-expanded="${expanded}"
            >

              <div class="fn-attendance-day-left">

                <span class="fn-attendance-day-date">
                  ${escapeHTML(
                    formatDate(
                      day.key,
                      {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        year: "numeric"
                      }
                    )
                  )}
                </span>

                <span class="fn-attendance-day-count">
                  ${day.sessions.length} Sessions
                </span>

              </div>

              <div class="fn-attendance-day-right">

                <span class="fn-attendance-day-hours">
                  ${escapeHTML(
                    formatDuration(seconds)
                  )}
                </span>

                <i class="fa-solid fa-chevron-down"></i>

              </div>

            </button>

            <!-- SMOOTH DAY DROPDOWN -->

            <div
              class="fn-attendance-day-content ${
                expanded
                  ? "fn-day-expanded"
                  : ""
              }"
            >

              <div class="fn-attendance-day-content-inner">

                <div class="fn-attendance-sessions">
                  ${sessionsHTML}
                </div>

              </div>

            </div>

          </div>
        `;
      }).join("");
  }

  /* ==========================================
     DATE PICKERS
  ========================================== */

  function updatePickers() {
    const today = todayIST();

    dayPicker.value = selectedDate;

    weekPicker.value = selectedDate;

    monthPicker.value =
      selectedDate.slice(0, 7);

    dayPicker.max = today;
    weekPicker.max = today;

    monthPicker.max =
      today.slice(0, 7);
  }

  /* ==========================================
     RENDER FULL PAGE
  ========================================== */

  function renderAttendance() {
    dateText.textContent =
      formatPeriod();

    attendancePage.querySelectorAll(
      ".fn-attendance-filter"
    ).forEach(button => {

      button.classList.toggle(
        "active",
        button.dataset.attendanceFilter ===
          activeFilter
      );

    });

    updatePickers();

    const summary =
      calculateSummary();

    totalHours.textContent =
      formatDuration(
        summary.totalSeconds
      );

    workingDays.textContent =
      summary.daysWorked;

    sessionCount.textContent =
      summary.sessions;

    detailsToggle.setAttribute(
      "aria-expanded",
      String(detailsExpanded)
    );

    detailsContent.classList.toggle(
      "fn-expanded",
      detailsExpanded
    );

    if (detailsExpanded) {
      renderDetails();
    }
  }

  /* ==========================================
     FILTER BUTTONS
  ========================================== */

  attendancePage.querySelectorAll(
    ".fn-attendance-filter"
  ).forEach(button => {

    button.addEventListener(
      "click",
      function () {

        activeFilter =
          this.dataset.attendanceFilter;

        selectedDate = todayIST();

        expandedDays.clear();

        detailsExpanded = false;

        renderAttendance();

      }
    );

  });

  /* ==========================================
     CHANGE PERIOD
  ========================================== */

  function changePeriod(direction) {
    let nextDate;

    if (activeFilter === "day") {
      nextDate = addDays(
        selectedDate,
        direction
      );
    } else if (activeFilter === "week") {
      nextDate = addDays(
        selectedDate,
        direction * 7
      );
    } else {
      nextDate = addMonths(
        selectedDate,
        direction
      );
    }

    if (nextDate > todayIST()) {
      return;
    }

    selectedDate = nextDate;

    expandedDays.clear();

    renderAttendance();
  }

  /* ==========================================
     PREVIOUS / NEXT BUTTONS
  ========================================== */

  previousButton.addEventListener(
    "click",
    () => changePeriod(-1)
  );

  nextButton.addEventListener(
    "click",
    () => changePeriod(1)
  );

  /* ==========================================
     DATE PICKER OPEN
  ========================================== */

  document.getElementById(
    "fnAttendanceDateButton"
  ).addEventListener(
    "click",
    () => {

      const picker =
        activeFilter === "day"
          ? dayPicker
          : activeFilter === "week"
            ? weekPicker
            : monthPicker;

      if (
        typeof picker.showPicker ===
        "function"
      ) {
        try {
          picker.showPicker();
        } catch (error) {
          picker.click();
        }
      } else {
        picker.click();
      }

    }
  );

  /* ==========================================
     DATE PICKER CHANGES
  ========================================== */

  dayPicker.addEventListener(
    "change",
    () => {

      if (!dayPicker.value) return;

      if (dayPicker.value > todayIST()) return;

      selectedDate = dayPicker.value;

      expandedDays.clear();

      renderAttendance();

    }
  );

  weekPicker.addEventListener(
    "change",
    () => {

      if (!weekPicker.value) return;

      if (weekPicker.value > todayIST()) return;

      selectedDate = weekPicker.value;

      expandedDays.clear();

      renderAttendance();

    }
  );

  monthPicker.addEventListener(
    "change",
    () => {

      if (!monthPicker.value) return;

      if (
        monthPicker.value >
        todayIST().slice(0, 7)
      ) {
        return;
      }

      selectedDate =
        monthPicker.value + "-01";

      expandedDays.clear();

      renderAttendance();

    }
  );

  /* ==========================================
     MAIN DROPDOWN ANIMATION
  ========================================== */

  detailsToggle.addEventListener(
    "click",
    () => {

      detailsExpanded =
        !detailsExpanded;

      renderAttendance();

    }
  );

  /* ==========================================
     DAY DROPDOWN ANIMATION
  ========================================== */

  detailsInner.addEventListener(
    "click",
    event => {

      const button =
        event.target.closest(
          "[data-attendance-day]"
        );

      if (!button) return;

      const key =
        button.dataset.attendanceDay;

      if (expandedDays.has(key)) {
        expandedDays.delete(key);
      } else {
        expandedDays.add(key);
      }

      const group =
        button.closest(
          ".fn-attendance-day-group"
        );

      const content =
        group.querySelector(
          ".fn-attendance-day-content"
        );

      const expanded =
        expandedDays.has(key);

      button.setAttribute(
        "aria-expanded",
        String(expanded)
      );

      content.classList.toggle(
        "fn-day-expanded",
        expanded
      );

    }
  );

  /* ==========================================
     SWIPE GESTURES

     LEFT SWIPE  -> PREVIOUS PERIOD
     RIGHT SWIPE -> NEXT PERIOD

     EDGE SWIPE -> BACK
  ========================================== */

  attendancePage.addEventListener(
    "touchstart",
    event => {

      if (
        !attendancePage.classList.contains(
          "fn-attendance-visible"
        )
      ) {
        return;
      }

      if (event.touches.length !== 1) {
        return;
      }

      const touch = event.touches[0];

      touchStartX = touch.clientX;
      touchStartY = touch.clientY;

      touchStartTime = Date.now();

      touchStartedAtEdge =
        touchStartX <= 24 ||
        touchStartX >=
          window.innerWidth - 24;

    },
    { passive: true }
  );

  attendancePage.addEventListener(
    "touchend",
    event => {

      if (
        !attendancePage.classList.contains(
          "fn-attendance-visible"
        )
      ) {
        return;
      }

      if (!event.changedTouches.length) {
        return;
      }

      const touch =
        event.changedTouches[0];

      const deltaX =
        touch.clientX - touchStartX;

      const deltaY =
        touch.clientY - touchStartY;

      const elapsed =
        Date.now() - touchStartTime;

      /* IGNORE VERTICAL SCROLL */

      if (
        Math.abs(deltaY) >
        Math.abs(deltaX)
      ) {
        return;
      }

      /* MINIMUM SWIPE DISTANCE */

      if (Math.abs(deltaX) < 70) {
        return;
      }

      /* IGNORE VERY SLOW DRAGS */

      if (elapsed > 1200) {
        return;
      }

      /* EDGE SWIPE BACK */

      if (touchStartedAtEdge) {

        if (
          (touchStartX <= 24 && deltaX > 70) ||
          (
            touchStartX >=
              window.innerWidth - 24 &&
            deltaX < -70
          )
        ) {
          closeAttendancePage();
          return;
        }
      }

      /* LEFT SWIPE */

      if (deltaX < -70) {
        changePeriod(-1);
      }

      /* RIGHT SWIPE */

      if (deltaX > 70) {
        changePeriod(1);
      }

    },
    { passive: true }
  );

  /* ==========================================
     OPEN ATTENDANCE PAGE
  ========================================== */

  function openAttendancePage() {
    attendancePage.classList.add(
      "fn-attendance-visible"
    );

    attendancePage.setAttribute(
      "aria-hidden",
      "false"
    );

    selectedDate = todayIST();

    renderAttendance();

    fetchAttendance();
  }

  /* ==========================================
     CLOSE ATTENDANCE PAGE
  ========================================== */

  function closeAttendancePage() {
    attendancePage.classList.remove(
      "fn-attendance-visible"
    );

    attendancePage.setAttribute(
      "aria-hidden",
      "true"
    );
  }

  /* ==========================================
     PROFILE BUTTON
  ========================================== */

  attendanceButton.addEventListener(
    "click",
    event => {

      event.preventDefault();

      event.stopImmediatePropagation();

      openAttendancePage();

    },
    true
  );

  /* ==========================================
     BACK BUTTON
  ========================================== */

  document.getElementById(
    "fnAttendanceBackBtn"
  ).addEventListener(
    "click",
    closeAttendancePage
  );

  /* ==========================================
     AUTO UPDATE CURRENT SESSION
  ========================================== */

  setInterval(() => {

    if (
      attendancePage.classList.contains(
        "fn-attendance-visible"
      ) &&
      attendanceHistory?.is_online
    ) {
      renderAttendance();
    }

  }, 30000);

  /* ==========================================
     EXTERNAL FUNCTIONS
  ========================================== */

  window.foodnatiOpenAttendance =
    openAttendancePage;

  window.foodnatiCloseAttendance =
    closeAttendancePage;

  window.foodnatiRefreshAttendance =
    fetchAttendance;

  /* INITIAL RENDER */

  renderAttendance();

})();
