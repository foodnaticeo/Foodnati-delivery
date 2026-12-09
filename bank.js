
/* ================================================
   FOODNATI - BANK DETAILS + TRANSACTIONS
   FULL PAGE - HTML/CSS THROUGH JAVASCRIPT

   REAL SUPABASE DATA
   BANK DETAILS DROPDOWN
   RECENT TRANSACTIONS
   SMOOTH ACCORDIONS
   LOADING SPINNER
   SAFE AREA TOP/BOTTOM
   LEFT & RIGHT EDGE SWIPE BACK
================================================ */

(function () {
  "use strict";

  const bankButton =
    document.getElementById("fnBankDetailsBtn");

  if (!bankButton) return;

  if (document.getElementById("fnBankDetailsFullPage")) {
    return;
  }

  const TABLE_NAME = "delierypatner";

  let bankData = null;
  let transactions = [];
  let isLoading = false;
  let fetchVersion = 0;
  let openTransactionKey = null;

  /* ==========================================
     SUPABASE CLIENT
  ========================================== */

  function getSupabaseClient() {
    return [
      window.supabaseClient,
      window.supabaseDB,
      window.sb
    ].find(
      client => client &&
        typeof client.from === "function"
    ) || null;
  }

  /* ==========================================
     PARTNER MOBILE
  ========================================== */

  function getPartnerMobile() {
    const raw =
      localStorage.getItem("foodnati_session_mobile") ||
      localStorage.getItem("mobile_number") ||
      window.foodnatiPartnerMobile ||
      "";

    return String(raw).replace(/\D/g, "").slice(-10);
  }

  /* ==========================================
     HELPERS
  ========================================== */

  function parseJSON(value, fallback) {
    if (value == null || value === "") return fallback;

    if (typeof value === "object") return value;

    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }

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

  function first(obj, keys, fallback = "") {
    if (!obj || typeof obj !== "object") {
      return fallback;
    }

    for (const key of keys) {
      if (
        obj[key] !== undefined &&
        obj[key] !== null &&
        obj[key] !== ""
      ) {
        return obj[key];
      }
    }

    return fallback;
  }

  function display(value) {
    return escapeHTML(
      value == null || value === ""
        ? "Not available"
        : value
    );
  }

  function formatAmount(value) {
    if (value == null || value === "") {
      return "—";
    }

    const amount = Number(value);

    if (!Number.isFinite(amount)) return "—";

    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(amount);
  }

  function formatDate(value) {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric"
    }).format(date);
  }

  function formatDateTime(value) {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Not available";
    }

    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    }).format(date);
  }

  function getTransactionDate(tx) {
    return first(tx, [
      "created_at",
      "transaction_date",
      "date",
      "paid_at"
    ]);
  }

  /* ==========================================
     CREATE PAGE
  ========================================== */

  const bankPage = document.createElement("div");

  bankPage.id = "fnBankDetailsFullPage";
  bankPage.setAttribute("aria-hidden", "true");

  bankPage.innerHTML = `

    <!-- FIXED TOP NAV -->

    <div id="fnBankDetailsTopNav">

      <button
        type="button"
        id="fnBankDetailsBackBtn"
        aria-label="Go back"
      >
        <i class="fa-solid fa-arrow-left"></i>
      </button>

      <span id="fnBankDetailsNavTitle">
        Bank Details
      </span>

    </div>

    <!-- SCROLLABLE BODY -->

    <div id="fnBankDetailsBody">

      <div id="fnBankDetailsContent"></div>

    </div>

  `;

  document.body.appendChild(bankPage);

  /* ==========================================
     CSS
  ========================================== */

  const style = document.createElement("style");

  style.id = "fnBankDetailsStyles";

  style.textContent = `

    #fnBankDetailsFullPage,
    #fnBankDetailsFullPage *,
    #fnBankDetailsFullPage *::before,
    #fnBankDetailsFullPage *::after {
      box-sizing: border-box;
    }

    #fnBankDetailsFullPage {
      position: fixed;
      inset: 0;

      width: 100%;
      height: 100vh;
      height: 100dvh;

      display: none;
      flex-direction: column;

      background: #ffffff;

      z-index: 2147483001;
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

    #fnBankDetailsFullPage.fn-bank-visible {
      display: flex;
    }

    /* TOP NAVBAR */

    #fnBankDetailsTopNav {
      width: 100%;

      height: calc(
        60px + env(safe-area-inset-top, 0px)
      );

      min-height: calc(
        60px + env(safe-area-inset-top, 0px)
      );

      padding:
        env(safe-area-inset-top, 0px)
        16px 0;

      display: flex;
      align-items: center;

      gap: 16px;

      background: #ffffff;
      border-bottom: 1px solid #eeeeee;

      flex-shrink: 0;
      z-index: 10;
    }

    #fnBankDetailsBackBtn {
      width: 36px;
      height: 36px;

      padding: 0;
      margin: 0;

      display: flex;
      align-items: center;
      justify-content: center;

      border: none;
      border-radius: 50%;

      background: transparent;

      color: #171717;
      font-size: 19px;

      cursor: pointer;
      flex-shrink: 0;

      -webkit-tap-highlight-color: transparent;
    }

    #fnBankDetailsBackBtn:active {
      background: #f5f5f5;
    }

    #fnBankDetailsNavTitle {
      font-size: 18px;
      font-weight: 700;

      color: #171717;
      white-space: nowrap;
    }

    /* BODY */

    #fnBankDetailsBody {
      flex: 1;
      min-height: 0;
      width: 100%;

      overflow-y: auto;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;

      padding:
        18px 14px
        calc(28px + env(safe-area-inset-bottom, 0px));
    }

    #fnBankDetailsContent {
      width: 100%;
      max-width: 720px;
      margin: 0 auto;
    }

    /* LOADER */

    .fn-bank-loader-wrap {
      min-height: 260px;

      display: flex;
      align-items: center;
      justify-content: center;
    }

    .fn-bank-spinner {
      width: 34px;
      height: 34px;

      border: 3px solid #ffe0ec;
      border-top-color: #ed4083;

      border-radius: 50%;

      animation:
        fnBankSpinnerRotate 0.75s linear infinite;
    }

    @keyframes fnBankSpinnerRotate {
      to {
        transform: rotate(360deg);
      }
    }

    /* BANK CARD */

    .fn-bank-card,
    .fn-bank-transaction-card {
      width: 100%;

      background: #ffffff;

      border: 1px solid #e9e9e9;
      border-radius: 14px;

      overflow: hidden;
    }

    .fn-bank-card-header,
    .fn-bank-tx-header {
      width: 100%;
      min-height: 72px;

      padding: 15px 14px;

      display: flex;
      align-items: center;
      justify-content: space-between;

      gap: 12px;

      border: none;
      background: transparent;

      font-family: inherit;
      text-align: left;

      cursor: pointer;

      -webkit-tap-highlight-color: transparent;
    }

    .fn-bank-card-left,
    .fn-bank-tx-left {
      display: flex;
      flex-direction: column;
      gap: 5px;

      min-width: 0;
    }

    .fn-bank-card-label {
      font-size: 15px;
      font-weight: 700;
      color: #222222;
    }

    .fn-bank-card-right,
    .fn-bank-tx-right {
      display: flex;
      align-items: center;
      gap: 12px;

      min-width: 0;
    }

    .fn-bank-holder-name {
      font-size: 13px;
      font-weight: 600;

      color: #444444;
      text-align: right;

      overflow-wrap: anywhere;
    }

    .fn-bank-chevron {
      color: #777777;
      font-size: 12px;

      flex-shrink: 0;

      transition: transform 0.3s ease;
    }

    .fn-bank-expanded .fn-bank-chevron {
      transform: rotate(180deg);
    }

    /* SMOOTH DROPDOWN */

    .fn-bank-dropdown {
      display: grid;
      grid-template-rows: 0fr;
      opacity: 0;

      transition:
        grid-template-rows 0.35s ease,
        opacity 0.3s ease;
    }

    .fn-bank-expanded .fn-bank-dropdown {
      grid-template-rows: 1fr;
      opacity: 1;
    }

    .fn-bank-dropdown-clip {
      min-height: 0;
      overflow: hidden;
    }

    .fn-bank-dropdown-inner {
      padding: 0 14px;

      transition: padding 0.3s ease;
    }

    .fn-bank-expanded .fn-bank-dropdown-inner {
      padding: 13px 14px 15px;

      border-top: 1px solid #eeeeee;
    }

    /* DETAIL ROWS */

    .fn-bank-detail-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;

      gap: 14px;

      padding: 10px 0;

      border-bottom: 1px solid #f3f3f3;
    }

    .fn-bank-detail-row:last-child {
      border-bottom: none;
    }

    .fn-bank-detail-label {
      font-size: 12px;
      font-weight: 500;
      color: #777777;
    }

    .fn-bank-detail-value {
      font-size: 12px;
      font-weight: 700;

      color: #252525;
      text-align: right;

      overflow-wrap: anywhere;
    }

    /* TRANSACTION HEADINGS */

    .fn-bank-section-title {
      margin: 27px 2px 6px;

      font-size: 18px;
      font-weight: 700;

      color: #171717;
    }

    .fn-bank-section-subtitle {
      margin: 0 2px 16px;

      font-size: 13px;
      font-weight: 500;

      color: #858585;
    }

    .fn-bank-transactions-list {
      display: flex;
      flex-direction: column;

      gap: 11px;
    }

    /* TRANSACTION CARD */

    .fn-bank-tx-date {
      font-size: 14px;
      font-weight: 600;

      color: #252525;
    }

    .fn-bank-tx-type {
      font-size: 12px;
      font-weight: 500;

      color: #888888;
      text-transform: capitalize;
    }

    .fn-bank-tx-amount {
      font-size: 15px;
      font-weight: 700;

      color: #202020;

      white-space: nowrap;
    }

    .fn-bank-tx-amount.earning {
      color: #188846;
    }

    .fn-bank-tx-amount.debit {
      color: #d34343;
    }

    /* STATUS */

    .fn-bank-status-success {
      color: #188846;
    }

    .fn-bank-status-pending {
      color: #bd841d;
    }

    .fn-bank-status-failed {
      color: #d34343;
    }

    /* NO TRANSACTIONS - CENTERED IMAGE + SMALL TEXT */

    .fn-no-transactions {
      width: 100%;
      min-height: 300px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      gap: 9px;
      padding: 22px 12px;
      background: #ffffff;
      text-align: center;
    }

    .fn-no-transactions-image {
      display: block;
      width: 170px;
      max-width: 65%;
      height: auto;
      object-fit: contain;
    }

    .fn-no-transactions-text {
      color: #888888;
      font-size: 12px;
      font-weight: 500;
      line-height: 1.4;
    }

    /* EMPTY / ERROR */

    .fn-bank-empty {
      padding: 26px 14px;

      border: 1px solid #ededed;
      border-radius: 13px;

      background: #fafafa;

      font-size: 13px;
      color: #888888;

      text-align: center;
    }

    .fn-bank-error {
      padding: 24px 14px;

      display: flex;
      flex-direction: column;
      align-items: center;

      gap: 13px;

      color: #c62828;
      text-align: center;

      font-size: 13px;
    }

    .fn-bank-retry {
      padding: 9px 18px;

      border: 1px solid #dedede;
      border-radius: 9px;

      background: #ffffff;

      color: #222222;

      font-family: inherit;
      font-weight: 700;

      cursor: pointer;
    }

    /* MOBILE */

    @media (max-width: 480px) {

      #fnBankDetailsTopNav {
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

      #fnBankDetailsNavTitle {
        font-size: 17px;
      }

      #fnBankDetailsBody {
        padding-left: 12px;
        padding-right: 12px;
      }

      .fn-bank-holder-name {
        font-size: 12px;
      }
    }

    @media (prefers-reduced-motion: reduce) {

      .fn-bank-dropdown,
      .fn-bank-chevron,
      .fn-bank-dropdown-inner {
        transition: none;
      }
    }

  `;

  document.head.appendChild(style);

  /* ==========================================
     CONTENT ELEMENT
  ========================================== */

  const content =
    document.getElementById("fnBankDetailsContent");

  /* ==========================================
     LOADING SPINNER
  ========================================== */

  function showLoader() {
    content.innerHTML = `
      <div
        class="fn-bank-loader-wrap"
        role="status"
        aria-label="Loading bank details"
      >
        <div class="fn-bank-spinner"></div>
      </div>
    `;
  }

  /* ==========================================
     BANK DETAILS CARD
  ========================================== */

  function renderBankCard() {
    if (!bankData || !Object.keys(bankData).length) {
      return `
        <div class="fn-bank-empty">
          Bank details not available.
        </div>
      `;
    }

    const holder = first(
      bankData,
      ["account_holder_name", "holder_name"]
    );

    const bankName = first(
      bankData,
      ["bank_name"]
    );

    const accountNumber = first(
      bankData,
      ["account_number"]
    );

    const ifsc = first(
      bankData,
      ["ifsc_code", "ifsc"]
    );

    return `

      <div class="fn-bank-card" id="fnBankAccountCard">

        <button
          type="button"
          class="fn-bank-card-header"
          data-bank-toggle="account"
          aria-expanded="false"
        >

          <div class="fn-bank-card-left">
            <span class="fn-bank-card-label">
              Bank Details
            </span>
          </div>

          <div class="fn-bank-card-right">

            <span class="fn-bank-holder-name">
              ${display(holder)}
            </span>

            <i
              class="fa-solid fa-chevron-down fn-bank-chevron"
            ></i>

          </div>

        </button>

        <div class="fn-bank-dropdown">

          <div class="fn-bank-dropdown-clip">

            <div class="fn-bank-dropdown-inner">

              ${detailRow("Account Holder Name", holder)}

              ${detailRow("Bank Name", bankName)}

              ${detailRow("Account Number", accountNumber)}

              ${detailRow("IFSC Code", ifsc)}

            </div>

          </div>

        </div>

      </div>

    `;
  }

  function detailRow(label, value, className = "") {
    return `
      <div class="fn-bank-detail-row">

        <span class="fn-bank-detail-label">
          ${escapeHTML(label)}
        </span>

        <span class="fn-bank-detail-value ${className}">
          ${display(value)}
        </span>

      </div>
    `;
  }

  /* ==========================================
     TRANSACTION CARD
  ========================================== */

  function renderTransaction(tx, index) {
    const key = String(index);

    const date = getTransactionDate(tx);

    const type = String(
      first(
        tx,
        ["transaction_type", "type"],
        "Transaction"
      )
    );

    const amount = formatAmount(
      first(tx, ["amount"], null)
    );

    const normalizedType = type.toLowerCase();

    const amountClass =
      normalizedType.includes("earning") ||
      normalizedType.includes("credit")
        ? "earning"
        : normalizedType.includes("debit") ||
          normalizedType.includes("withdraw") ||
          normalizedType.includes("deduct")
          ? "debit"
          : "";

    const status = String(
      first(
        tx,
        ["payment_status", "status"],
        ""
      )
    );

    const statusText = status.toLowerCase();

    const statusClass =
      statusText.includes("success") ||
      statusText.includes("complete") ||
      statusText.includes("paid")
        ? "fn-bank-status-success"
        : statusText.includes("fail") ||
          statusText.includes("reject")
          ? "fn-bank-status-failed"
          : "fn-bank-status-pending";

    const rows = [
      detailRow(
        "Transaction ID",
        first(tx, ["transaction_id", "id"])
      ),
      detailRow(
        "Order ID",
        first(tx, ["order_id"])
      ),
      detailRow(
        "Transaction Type",
        type
      ),
      detailRow(
        "Amount",
        amount
      ),
      detailRow(
        "Payment Method",
        first(tx, ["payment_method"])
      ),
      detailRow(
        "Payment Status",
        status || "Not available",
        statusClass
      ),
      detailRow(
        "Description",
        first(tx, ["description"])
      ),
      detailRow(
        "Date & Time",
        formatDateTime(date)
      )
    ].join("");

    return `

      <div
        class="fn-bank-transaction-card"
        data-tx-card="${escapeHTML(key)}"
      >

        <button
          type="button"
          class="fn-bank-tx-header"
          data-tx-toggle="${escapeHTML(key)}"
          aria-expanded="false"
        >

          <!-- LEFT DATE -->

          <div class="fn-bank-tx-left">

            <span class="fn-bank-tx-date">
              ${escapeHTML(formatDate(date))}
            </span>

            <span class="fn-bank-tx-type">
              ${escapeHTML(type.replace(/_/g, " "))}
            </span>

          </div>

          <!-- RIGHT AMOUNT -->

          <div class="fn-bank-tx-right">

            <strong class="fn-bank-tx-amount ${amountClass}">
              ${escapeHTML(amount)}
            </strong>

            <i
              class="fa-solid fa-chevron-down fn-bank-chevron"
            ></i>

          </div>

        </button>

        <!-- TRANSACTION DROPDOWN -->

        <div class="fn-bank-dropdown">

          <div class="fn-bank-dropdown-clip">

            <div class="fn-bank-dropdown-inner">
              ${rows}
            </div>

          </div>

        </div>

      </div>

    `;
  }

  /* ==========================================
     RENDER COMPLETE PAGE
  ========================================== */

  function renderContent() {
    content.innerHTML = `

      <!-- BANK DETAILS -->

      ${renderBankCard()}

      <!-- TRANSACTIONS HEADING -->

      <h2 class="fn-bank-section-title">
        Transactions
      </h2>

      <p class="fn-bank-section-subtitle">
        Recent Transactions
      </p>

      <!-- TRANSACTIONS LIST -->

      <div class="fn-bank-transactions-list">

        ${
          transactions.length
            ? transactions.map(renderTransaction).join("")
            : `
              <div class="fn-no-transactions">
                <img
                  src="no-transactions.png"
                  alt=""
                  class="fn-no-transactions-image"
                >
                <span class="fn-no-transactions-text">
                  No transactions
                </span>
              </div>
            `
        }

      </div>

    `;
  }

  /* ==========================================
     FETCH SUPABASE
  ========================================== */

  async function fetchBankDetails() {
    if (isLoading) return;

    const supabase = getSupabaseClient();
    const mobile = getPartnerMobile();

    if (!supabase) {
      showError("Supabase client not found.");
      return;
    }

    if (mobile.length !== 10) {
      showError(
        "Delivery partner mobile number not found."
      );
      return;
    }

    isLoading = true;

    const currentFetch = ++fetchVersion;

    showLoader();

    try {

      const { data, error } = await supabase
        .from(TABLE_NAME)
        .select("bank_details, transactions")
        .eq(
          "patner_details->>mobile_number",
          mobile
        )
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      if (currentFetch !== fetchVersion) return;

      const parsedBank = parseJSON(
        data?.bank_details,
        {}
      );

      bankData =
        parsedBank &&
        typeof parsedBank === "object" &&
        !Array.isArray(parsedBank)
          ? parsedBank
          : null;

      const parsedTransactions = parseJSON(
        data?.transactions,
        []
      );

      transactions = Array.isArray(parsedTransactions)
        ? parsedTransactions.filter(
            tx =>
              tx &&
              typeof tx === "object" &&
              !Array.isArray(tx)
          )
        : [];

      /* LATEST TRANSACTIONS FIRST */

      transactions.sort((a, b) => {
        const aTime = new Date(
          getTransactionDate(a)
        ).getTime();

        const bTime = new Date(
          getTransactionDate(b)
        ).getTime();

        return (
          (Number.isFinite(bTime) ? bTime : 0) -
          (Number.isFinite(aTime) ? aTime : 0)
        );
      });

      openTransactionKey = null;

      renderContent();

    } catch (error) {

      console.error(
        "Foodnati Bank Details Error:",
        error
      );

      showError(
        error.message ||
        "Unable to load bank details."
      );

    } finally {
      isLoading = false;
    }
  }

  /* ==========================================
     ERROR
  ========================================== */

  function showError(message) {
    content.innerHTML = `

      <div class="fn-bank-error">

        <i class="fa-solid fa-circle-exclamation"></i>

        <span>
          ${escapeHTML(message)}
        </span>

        <button
          type="button"
          class="fn-bank-retry"
          id="fnBankRetryBtn"
        >
          Try Again
        </button>

      </div>

    `;
  }

  /* ==========================================
     ACCORDION CLICK HANDLING
  ========================================== */

  content.addEventListener("click", event => {

    const retry = event.target.closest(
      "#fnBankRetryBtn"
    );

    if (retry) {
      fetchBankDetails();
      return;
    }

    /* BANK DETAILS DROPDOWN */

    const bankToggle = event.target.closest(
      '[data-bank-toggle="account"]'
    );

    if (bankToggle) {
      const card = bankToggle.closest(
        ".fn-bank-card"
      );

      const willOpen =
        !card.classList.contains(
          "fn-bank-expanded"
        );

      card.classList.toggle(
        "fn-bank-expanded",
        willOpen
      );

      bankToggle.setAttribute(
        "aria-expanded",
        String(willOpen)
      );

      return;
    }

    /* TRANSACTION DROPDOWN */

    const txToggle = event.target.closest(
      "[data-tx-toggle]"
    );

    if (!txToggle) return;

    const card = txToggle.closest(
      ".fn-bank-transaction-card"
    );

    const key = txToggle.dataset.txToggle;

    const wasOpen = card.classList.contains(
      "fn-bank-expanded"
    );

    /* CLOSE OTHER TRANSACTIONS */

    content.querySelectorAll(
      ".fn-bank-transaction-card.fn-bank-expanded"
    ).forEach(otherCard => {

      if (otherCard === card) return;

      otherCard.classList.remove(
        "fn-bank-expanded"
      );

      const header = otherCard.querySelector(
        ".fn-bank-tx-header"
      );

      if (header) {
        header.setAttribute(
          "aria-expanded",
          "false"
        );
      }

    });

    const willOpen = !wasOpen;

    card.classList.toggle(
      "fn-bank-expanded",
      willOpen
    );

    txToggle.setAttribute(
      "aria-expanded",
      String(willOpen)
    );

    openTransactionKey =
      willOpen ? key : null;

  });

  /* ==========================================
     OPEN / CLOSE
  ========================================== */

  function openBankDetailsPage() {
    bankPage.classList.add(
      "fn-bank-visible"
    );

    bankPage.setAttribute(
      "aria-hidden",
      "false"
    );

    fetchBankDetails();
  }

  function closeBankDetailsPage() {
    bankPage.classList.remove(
      "fn-bank-visible"
    );

    bankPage.setAttribute(
      "aria-hidden",
      "true"
    );
  }

  /* ==========================================
     PROFILE BUTTON
  ========================================== */

  bankButton.addEventListener(
    "click",
    event => {

      event.preventDefault();
      event.stopImmediatePropagation();

      openBankDetailsPage();

    },
    true
  );

  /* ==========================================
     BACK BUTTON
  ========================================== */

  document.getElementById(
    "fnBankDetailsBackBtn"
  ).addEventListener(
    "click",
    closeBankDetailsPage
  );

  /* ==========================================
     BOTH SIDE EDGE SWIPE BACK
  ========================================== */

  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let swipeEdge = "";

  bankPage.addEventListener(
    "touchstart",
    event => {

      if (event.touches.length !== 1) return;

      const touch = event.touches[0];

      startX = touch.clientX;
      startY = touch.clientY;
      startTime = Date.now();

      const width = window.innerWidth;

      if (startX <= 40) {
        swipeEdge = "left";
      } else if (startX >= width - 40) {
        swipeEdge = "right";
      } else {
        swipeEdge = "";
      }

    },
    { passive: true }
  );

  bankPage.addEventListener(
    "touchend",
    event => {

      if (!swipeEdge) return;
      if (!event.changedTouches.length) return;

      const touch = event.changedTouches[0];

      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;
      const elapsed = Date.now() - startTime;

      if (
        Math.abs(deltaY) >= Math.abs(deltaX) ||
        Math.abs(deltaX) < 70 ||
        elapsed > 1200
      ) {
        swipeEdge = "";
        return;
      }

      if (
        (swipeEdge === "left" && deltaX > 70) ||
        (swipeEdge === "right" && deltaX < -70)
      ) {
        closeBankDetailsPage();
      }

      swipeEdge = "";

    },
    { passive: true }
  );

  bankPage.addEventListener(
    "touchcancel",
    () => {
      swipeEdge = "";
    },
    { passive: true }
  );

  /* ==========================================
     EXTERNAL FUNCTIONS
  ========================================== */

  window.foodnatiOpenBankDetails =
    openBankDetailsPage;

  window.foodnatiCloseBankDetails =
    closeBankDetailsPage;

  window.foodnatiRefreshBankDetails =
    fetchBankDetails;

})();
