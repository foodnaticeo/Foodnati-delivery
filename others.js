
(function () {
  "use strict";

  /* ================= CSS ================= */

  const style = document.createElement("style");

  style.textContent = `
    .fni-page, .fni-page *,
    .fni-overlay, .fni-overlay * {
      box-sizing: border-box;
    }

    .fni-page {
      position: fixed;
      inset: 0;
      z-index: 99999;
      display: none;
      background: #ffffff;
      overflow-y: auto;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
      font-family: Arial, sans-serif;
      color: #222;
    }

    .fni-page.active {
      display: block;
    }

    /* STICKY TOP HEADER */
    .fni-header {
      position: sticky;
      top: 0;
      z-index: 100;
      min-height: calc(62px + env(safe-area-inset-top, 0px));
      display: flex;
      align-items: center;
      gap: 18px;
      padding: env(safe-area-inset-top, 0px) 20px 0;
      border-bottom: 1px solid #eee;
      background: #ffffff;
    }

    .fni-back {
      border: none;
      background: transparent;
      color: #222;
      font-size: 19px;
      cursor: pointer;
      padding: 5px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .fni-heading {
      font-size: 19px;
      font-weight: 600;
    }

    /* MENU */
    .fni-menu {
      padding: 10px 18px calc(28px + env(safe-area-inset-bottom, 0px));
    }

    .fni-item {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 15px;
      padding: 20px 5px;
      border: none;
      border-bottom: 1px solid #f0f0f0;
      background: #fff;
      text-align: left;
      cursor: pointer;
      font-family: inherit;
    }

    .fni-icon {
      width: 26px;
      flex-shrink: 0;
      font-size: 19px;
      color: #333;
      text-align: center;
    }

    .fni-text {
      flex: 1;
      font-size: 14px;
      font-weight: 500;
      color: #222;
    }

    .fni-arrow {
      font-size: 13px;
      color: #aaa;
    }

    .fni-danger .fni-icon,
    .fni-danger .fni-text {
      color: #e53935;
    }

    /* PRIVACY AND TERMS CONTENT */
    .fni-content {
      padding: 22px 20px 50px;
      font-size: 13px;
      line-height: 1.85;
      color: #555;
    }

    /* PINK FOODNATI HEADING */
    .fni-brand-heading {
      font-size: 23px;
      font-weight: 700;
      color: #f42b75;
      margin: 0 0 12px;
      line-height: 1.4;
    }

    .fni-intro {
      font-size: 13px;
      line-height: 1.9;
      margin-bottom: 22px;
      color: #555;
    }

    .fni-content h3 {
      font-size: 15px;
      color: #222;
      margin: 24px 0 9px;
      line-height: 1.5;
      font-weight: 600;
    }

    .fni-content p {
      margin: 0 0 13px;
    }

    .fni-content ul {
      padding-left: 21px;
      margin: 6px 0 17px;
    }

    .fni-content li {
      margin-bottom: 9px;
      padding-left: 2px;
      line-height: 1.8;
    }

    .fni-content li::marker {
      color: #444;
    }

    .fni-content strong {
      color: #333;
      font-weight: 600;
    }

    .fni-brand-text {
      color: #f42b75;
      font-weight: 600;
    }

    .fni-footer-brand {
      margin-top: 30px;
      padding-top: 15px;
      border-top: 1px solid #eee;
    }

    /* DELETE / LOGOUT BOTTOM SHEET */
    .fni-overlay {
      position: fixed;
      inset: 0;
      z-index: 100000;
      display: none;
      align-items: flex-end;
      justify-content: center;
      background: rgba(0,0,0,.43);
      font-family: Arial, sans-serif;
    }
    .fni-overlay.show { display: flex; }
    .fni-dialog {
      width: 100%;
      max-width: 560px;
      background: #fff;
      border-radius: 22px 22px 0 0;
      padding: 12px 22px calc(22px + env(safe-area-inset-bottom, 0px));
      text-align: center;
      animation: fniSlideUp .28s ease-out;
    }
    @keyframes fniSlideUp {
      from { transform: translateY(100%); }
      to { transform: translateY(0); }
    }
    .fni-sheet-handle {
      width: 38px; height: 4px; border-radius: 9px;
      background: #dedede; margin: 0 auto 22px;
    }
    .fni-dialog-icon {
      font-size: 31px; color: #e53935; margin-bottom: 14px;
    }
    .fni-dialog h3 {
      font-size: 18px; color: #222; margin: 0 0 10px;
    }
    .fni-dialog p {
      font-size: 12px; color: #777; line-height: 1.8;
      margin: 0 0 22px;
    }
    .fni-actions { display: flex; gap: 12px; }
    .fni-actions button {
      flex: 1; min-height: 48px; padding: 12px;
      border: none; border-radius: 11px;
      font-size: 13px; font-weight: 600;
      cursor: pointer; position: relative; overflow: hidden;
    }
    .fni-cancel { background: #f3f3f3; color: #333; }
    .fni-confirm { background: #e53935; color: #fff; }
    .fni-confirm:disabled, .fni-cancel:disabled { cursor: default; }
    .fni-progress-fill {
      position: absolute; inset: 0 auto 0 0; width: 0%;
      background: rgba(0,0,0,.15);
      transition: width .08s linear;
    }
    .fni-progress-label { position: relative; z-index: 1; }
    .fni-logout-error { color: #c62828; font-size: 12px; margin-top: 12px; }
    .fni-logout-error[hidden] { display: none; }
    .fni-menu .fni-danger { margin-top: 12px; }

    /* MOBILE */
    @media (max-width: 480px) {
      .fni-header {
        min-height: calc(58px + env(safe-area-inset-top, 0px));
        padding: env(safe-area-inset-top, 0px) 18px 0;
      }

      .fni-heading {
        font-size: 18px;
      }

      .fni-menu {
        padding: 10px 16px;
      }

      .fni-item {
        padding: 19px 5px;
      }

      .fni-brand-heading {
        font-size: 22px;
      }
    }
  `;

  document.head.appendChild(style);

  /* ================= PAGES ================= */

  const root = document.createElement("div");

  root.innerHTML = `

    <!-- OTHER INFORMATION -->
    <div id="fniOther" class="fni-page">

      <div class="fni-header">
        <button type="button"
                class="fni-back"
                data-action="close"
                aria-label="Back">
          <i class="fa-solid fa-arrow-left"></i>
        </button>

        <span class="fni-heading">
          Other Information
        </span>
      </div>

      <div class="fni-menu">

        <!-- PRIVACY POLICY -->
        <button type="button"
                class="fni-item"
                data-action="privacy">

          <span class="fni-icon">
            <i class="fa-solid fa-shield-halved"></i>
          </span>

          <span class="fni-text">
            Privacy Policy
          </span>

          <span class="fni-arrow">
            <i class="fa-solid fa-chevron-right"></i>
          </span>
        </button>

        <!-- TERMS AND CONDITIONS -->
        <button type="button"
                class="fni-item"
                data-action="terms">

          <span class="fni-icon">
            <i class="fa-regular fa-file-lines"></i>
          </span>

          <span class="fni-text">
            Terms and Conditions
          </span>

          <span class="fni-arrow">
            <i class="fa-solid fa-chevron-right"></i>
          </span>
        </button>

        <!-- PAYMENT POLICY -->
        <button type="button" class="fni-item" data-action="payment">
          <span class="fni-icon"><i class="fa-solid fa-wallet"></i></span>
          <span class="fni-text">Payment Policy</span>
          <span class="fni-arrow"><i class="fa-solid fa-chevron-right"></i></span>
        </button>

        <!-- DELETE ACCOUNT -->
        <button type="button"
                class="fni-item fni-danger"
                data-action="delete">

          <span class="fni-icon">
            <i class="fa-regular fa-trash-can"></i>
          </span>

          <span class="fni-text">
            Delete Account
          </span>

          <span class="fni-arrow">
            <i class="fa-solid fa-chevron-right"></i>
          </span>
        </button>

      </div>
    </div>

    <!-- PRIVACY POLICY PAGE -->
    <div id="fniPrivacy" class="fni-page">

      <div class="fni-header">
        <button type="button"
                class="fni-back"
                data-action="back"
                aria-label="Back">
          <i class="fa-solid fa-arrow-left"></i>
        </button>

        <span class="fni-heading">
          Privacy Policy
        </span>
      </div>

      <div class="fni-content">

        <h2 class="fni-brand-heading">
          Foodnati
        </h2>

        <p class="fni-intro">
          Welcome to <span class="fni-brand-text">Foodnati</span>
          Delivery Partner. Your privacy is important to us.
          This Privacy Policy explains how Cezonal Solutions
          Private Limited collects, uses, processes and
          protects information relating to delivery partners
          using the Foodnati platform.
        </p>

        <h3>1. Information We Collect</h3>
        <p>
          To register and provide delivery services through
          Foodnati, we may collect the following information:
        </p>

        <ul>
          <li>Full name and mobile number.</li>
          <li>Profile photograph and identity details.</li>
          <li>Aadhaar-related verification information.</li>
          <li>Bike registration certificate (RC).</li>
          <li>Front and rear vehicle photographs.</li>
          <li>Bank account number and IFSC code.</li>
          <li>Delivery and order activity.</li>
        </ul>

        <h3>2. Identity and Document Verification</h3>
        <p>
          <span class="fni-brand-text">Foodnati</span>
          may collect identification documents and
          vehicle-related information to verify delivery
          partners, review applications, prevent fraudulent
          registrations and maintain platform safety.
        </p>

        <h3>3. Location Information</h3>
        <p>
          Location information may be used to assign
          nearby orders, provide navigation, estimate
          delivery times and track active deliveries.
        </p>

        <ul>
          <li>Current GPS location while online.</li>
          <li>Restaurant pickup location.</li>
          <li>Customer delivery destination.</li>
          <li>Delivery route and status information.</li>
        </ul>

        <p>
          If background location access is enabled and
          permitted, location may also be processed when
          the application is not actively displayed.
        </p>

        <h3>4. Order and Delivery Information</h3>
        <p>
          We may maintain records of order assignments,
          restaurant details, pickup confirmations,
          delivery timestamps, delivery status and
          completed or cancelled deliveries to support
          order management and resolve disputes.
        </p>

        <h3>5. Earnings and Payment Information</h3>
        <p>
          <span class="fni-brand-text">Foodnati</span>
          may process payment-related information to
          calculate delivery earnings and facilitate
          payouts to delivery partners.
        </p>

        <ul>
          <li>Bank account details and IFSC code.</li>
          <li>Total completed delivery orders.</li>
          <li>Delivery earnings and incentives.</li>
          <li>Payment transactions and payout history.</li>
        </ul>

        <h3>6. Attendance and Online Activity</h3>
        <p>
          We may record online and offline status,
          login activity, attendance, working sessions,
          accepted orders, completed deliveries and
          cancellations for operational management.
        </p>

        <h3>7. How We Use Your Information</h3>
        <ul>
          <li>To review and verify delivery partner applications.</li>
          <li>To assign and manage delivery orders.</li>
          <li>To facilitate navigation and delivery tracking.</li>
          <li>To calculate and process delivery earnings.</li>
          <li>To provide partner support.</li>
          <li>To prevent fraud and platform misuse.</li>
          <li>To comply with applicable legal requirements.</li>
        </ul>

        <h3>8. Information Sharing</h3>
        <p>
          Necessary delivery-related information may be
          shared with customers, restaurants, payment
          service providers, technology service providers
          and authorised authorities when appropriate
          or legally required.
        </p>

        <h3>9. Data Security</h3>
        <p>
          <span class="fni-brand-text">Foodnati</span>
          takes reasonable technical and organisational
          measures to protect partner information from
          unauthorised access, misuse, loss and disclosure.
          However, no electronic system is completely secure.
        </p>

        <h3>10. Camera and Photo Permissions</h3>
        <p>
          Camera and photo library access may be requested
          to upload required verification photographs
          and documents.
        </p>

        <ul>
          <li>Delivery partner profile photograph.</li>
          <li>Identity verification documents.</li>
          <li>Vehicle RC photograph.</li>
          <li>Vehicle front and rear photographs.</li>
        </ul>

        <h3>11. Notifications</h3>
        <p>
          Foodnati may send notifications relating to
          new delivery orders, order status, earnings,
          payment updates, verification status and
          important platform announcements.
        </p>

        <h3>12. Data Retention</h3>
        <p>
          Personal information may be retained for
          as long as reasonably necessary for service
          operations, verification, financial records,
          dispute resolution, security and applicable
          legal requirements.
        </p>

        <h3>13. Account Deletion</h3>
        <p>
          Delivery partners may request account deletion
          through an available deletion process or official
          support channels. Eligible personal information
          may be deleted or anonymised following verification,
          subject to applicable retention requirements.
        </p>

        <h3>14. Your Privacy Rights</h3>
        <ul>
          <li>Request access to eligible personal information.</li>
          <li>Request correction of inaccurate information.</li>
          <li>Request deletion where permitted by law.</li>
          <li>Manage device permissions through device settings.</li>
        </ul>

        <h3>15. Changes to Privacy Policy</h3>
        <p>
          Foodnati may update this Privacy Policy when
          its services, data practices or legal requirements
          change. Material updates may be communicated
          through the app or other appropriate channels.
        </p>

        <h3>16. Contact Us</h3>
        <p>
          For privacy questions or requests relating
          to your personal information, please contact
          Foodnati through its official support channels.
        </p>

        <div class="fni-footer-brand">
          <p>
            <strong class="fni-brand-text">
              Foodnati Delivery Partner
            </strong>
          </p>
          <p>
            Operated by Cezonal Solutions Private Limited.
          </p>
        </div>

      </div>
    </div>

    <!-- TERMS AND CONDITIONS PAGE -->
    <div id="fniTerms" class="fni-page">

      <div class="fni-header">
        <button type="button"
                class="fni-back"
                data-action="back"
                aria-label="Back">
          <i class="fa-solid fa-arrow-left"></i>
        </button>

        <span class="fni-heading">
          Terms and Conditions
        </span>
      </div>

      <div class="fni-content">

        <h2 class="fni-brand-heading">
          Foodnati
        </h2>

        <p class="fni-intro">
          Welcome to <span class="fni-brand-text">Foodnati</span>
          Delivery Partner. These Terms and Conditions
          explain the responsibilities, platform rules
          and service requirements applicable to delivery
          partners using the Foodnati application,
          operated by Cezonal Solutions Private Limited.
        </p>

        <h3>1. Delivery Partner Eligibility</h3>
        <p>
          To register as a delivery partner, applicants
          must satisfy the applicable eligibility and
          verification requirements.
        </p>

        <ul>
          <li>Must be at least 18 years old.</li>
          <li>Must provide accurate registration details.</li>
          <li>Must submit required verification documents.</li>
          <li>Must hold a valid driving licence where required.</li>
          <li>Must use a legally compliant, roadworthy vehicle.</li>
        </ul>

        <h3>2. Registration and Verification</h3>
        <p>
          Foodnati may review identity information,
          profile photographs, vehicle registration
          documents, vehicle photographs and bank
          details before approving a delivery partner
          application.
        </p>

        <h3>3. Account Responsibility</h3>
        <ul>
          <li>Provide correct and current account information.</li>
          <li>Keep login credentials secure.</li>
          <li>Do not share accounts with unauthorised persons.</li>
          <li>Report suspicious account activity.</li>
          <li>Do not submit false or misleading documents.</li>
        </ul>

        <h3>4. Order Acceptance</h3>
        <p>
          Delivery partners may receive order assignments
          through the Foodnati application. Partners
          should review available order details before
          accepting assignments and follow applicable
          order acceptance and cancellation procedures.
        </p>

        <h3>5. Restaurant Pickup</h3>
        <ul>
          <li>Reach the assigned restaurant safely.</li>
          <li>Verify the correct order details.</li>
          <li>Collect the appropriate food package.</li>
          <li>Handle the order carefully.</li>
          <li>Confirm pickup through the application when required.</li>
        </ul>

        <h3>6. Customer Delivery</h3>
        <p>
          Delivery partners should make reasonable efforts
          to deliver orders safely and promptly to the
          correct destination. Delivery instructions
          should be followed, and order status should
          be updated accurately.
        </p>

        <h3>7. Food Safety and Handling</h3>
        <ul>
          <li>Keep delivery bags and equipment clean.</li>
          <li>Handle food packages with care.</li>
          <li>Do not open or tamper with sealed packages.</li>
          <li>Do not consume customer food.</li>
          <li>Report damaged or incorrect orders.</li>
        </ul>

        <h3>8. Vehicle and Road Safety</h3>
        <p>
          Delivery partners must follow applicable traffic
          laws, maintain roadworthy vehicles and use
          appropriate safety equipment. Dangerous driving
          and driving under the influence of alcohol
          or drugs are prohibited.
        </p>

        <h3>9. Location and GPS</h3>
        <ul>
          <li>Allow required location access for delivery features.</li>
          <li>Use accurate location information.</li>
          <li>Do not manipulate GPS tracking.</li>
          <li>Follow appropriate navigation and delivery routes.</li>
        </ul>

        <h3>10. Online and Offline Status</h3>
        <p>
          Delivery partners should use the available
          online and offline controls to indicate their
          availability and complete accepted deliveries
          according to applicable platform procedures.
        </p>

        <h3>11. Earnings and Payments</h3>
        <p>
          Delivery earnings may be calculated based on
          completed orders, applicable delivery rates,
          incentives and adjustments. Payment terms
          and payout schedules are governed by the
          applicable partner agreement.
        </p>

        <ul>
          <li>Provide accurate bank account information.</li>
          <li>Review earnings and payout records.</li>
          <li>Report incorrect payment details.</li>
          <li>Do not manipulate delivery or earnings records.</li>
        </ul>

        <h3>12. Attendance and Performance</h3>
        <p>
          Foodnati may maintain records of online activity,
          attendance, accepted orders, completed orders,
          cancellations and delivery performance for
          operational management and reporting.
        </p>

        <h3>13. Order Cancellation</h3>
        <ul>
          <li>Follow permitted order cancellation procedures.</li>
          <li>Provide accurate cancellation reasons.</li>
          <li>Do not intentionally misuse cancellation features.</li>
          <li>Contact support when delivery problems occur.</li>
        </ul>

        <h3>14. Customer and Restaurant Conduct</h3>
        <p>
          Delivery partners must behave respectfully
          toward customers, restaurant employees and
          other delivery partners. Harassment, threats,
          discrimination, abusive behaviour and
          fraudulent conduct are prohibited.
        </p>

        <h3>15. Customer Privacy</h3>
        <p>
          Customer names, contact numbers, addresses
          and order details must be used only for
          legitimate delivery purposes. Unauthorised
          sharing or misuse of customer information
          is prohibited.
        </p>

        <h3>16. Fraud and Misconduct</h3>
        <ul>
          <li>Do not mark undelivered orders as delivered.</li>
          <li>Do not falsify pickup or delivery confirmations.</li>
          <li>Do not manipulate GPS information.</li>
          <li>Do not use another partner's account.</li>
          <li>Do not engage in payment fraud.</li>
        </ul>

        <h3>17. Account Suspension</h3>
        <p>
          Foodnati may review, restrict or suspend
          accounts in cases involving suspected fraud,
          serious safety violations, invalid documents
          or material breaches of applicable platform
          terms, subject to applicable law and
          review procedures.
        </p>

        <h3>18. Delivery Equipment</h3>
        <p>
          Partners should use suitable equipment for
          safe food transportation. Any Foodnati-branded
          bag, clothing or other equipment supplied
          to partners is subject to the applicable
          equipment arrangement.
        </p>

        <h3>19. Technical Issues and Support</h3>
        <ul>
          <li>Report app errors through official support channels.</li>
          <li>Report incorrect order assignments.</li>
          <li>Report earnings or payout problems.</li>
          <li>Follow support instructions for unresolved deliveries.</li>
        </ul>

        <h3>20. Account Deletion</h3>
        <p>
          Delivery partners may request deletion of
          their accounts through the available account
          deletion process or official Foodnati support.
          Certain records may be retained where legally
          required or necessary for legitimate
          payment and dispute resolution purposes.
        </p>

        <h3>21. Changes to Terms</h3>
        <p>
          Foodnati may update these Terms and Conditions
          when its services, operational procedures
          or legal obligations change. Material changes
          will be communicated through appropriate channels.
        </p>

        <h3>22. Contact and Support</h3>
        <p>
          For registration, delivery, earnings, account
          or policy questions, contact Foodnati through
          its official support channels.
        </p>

        <div class="fni-footer-brand">
          <p>
            <strong class="fni-brand-text">
              Foodnati Delivery Partner
            </strong>
          </p>
          <p>
            Operated by Cezonal Solutions Private Limited.
          </p>
        </div>

      </div>
    </div>

    <!-- PAYMENT POLICY PAGE -->
    <div id="fniPayment" class="fni-page">
      <div class="fni-header">
        <button type="button" class="fni-back" data-action="back" aria-label="Back">
          <i class="fa-solid fa-arrow-left"></i>
        </button>
        <span class="fni-heading">Payment Policy</span>
      </div>
      <div class="fni-content">
        <h2 class="fni-brand-heading">Foodnati</h2>
        <p class="fni-intro">
          This Payment Policy describes cash collection and settlement
          responsibilities for Foodnati Delivery Partners, operated by
          Cezonal Solutions Private Limited.
        </p>
        <h3>1. Customer Payments</h3>
        <p>When a customer pays cash for a delivery, the delivery partner must
          record the amount accurately and safeguard the collected funds.</p>
        <h3>2. Settlement to Foodnati</h3>
        <p>Amounts collected on behalf of Foodnati must be settled to Foodnati
          using the approved payment method within the applicable settlement period.</p>
        <h3>3. Outstanding Cash Collections</h3>
        <p>If a collected amount remains unpaid, it may be treated as an outstanding
          settlement balance. The partner should be able to review the order and
          payment records and raise a dispute if the balance is incorrect.</p>
        <h3>4. Adjustment Against Earnings</h3>
        <p>Where permitted by the partner agreement and applicable law, confirmed
          outstanding amounts may be adjusted against future delivery earnings or
          payouts, with a clear record of the adjustment.</p>
        <h3>5. New Order Eligibility</h3>
        <p>Unsettled amounts relating to an order may temporarily affect eligibility
          for further order assignments, subject to the applicable partner agreement,
          advance notice, and a way to resolve or dispute the outstanding amount.</p>
        <h3>6. Payment Records</h3>
        <ul>
          <li>Check each order's collection and settlement status.</li>
          <li>Use only approved Foodnati settlement channels.</li>
          <li>Keep transaction receipts for completed settlements.</li>
          <li>Report incorrect amounts or failed payments to support.</li>
        </ul>
        <h3>7. Payment Support</h3>
        <p>Contact Foodnati support for settlement discrepancies or payment disputes.</p>
        <div class="fni-footer-brand">
          <p><strong class="fni-brand-text">Foodnati Delivery Partner</strong></p>
          <p>Operated by Cezonal Solutions Private Limited.</p>
        </div>
      </div>
    </div>

    <!-- LOGOUT CONFIRMATION BOTTOM SHEET -->
    <div id="fniDeleteModal" class="fni-overlay" aria-hidden="true">
      <div class="fni-dialog" role="dialog" aria-modal="true"
           aria-labelledby="fniDeleteTitle">
        <div class="fni-sheet-handle"></div>
        <div class="fni-dialog-icon"><i class="fa-regular fa-trash-can"></i></div>
        <h3 id="fniDeleteTitle">Delete Account?</h3>
        <p>Are you sure you want to delete your account?<br>
          Selecting Yes will only log you out. Your account and all saved data will remain unchanged.</p>
        <div class="fni-actions">
          <button type="button" class="fni-cancel" data-action="cancel">No</button>
          <button type="button" class="fni-confirm" data-action="confirm"
                  id="fniLogoutConfirm">
            <span class="fni-progress-fill" id="fniProgressFill"></span>
            <span class="fni-progress-label" id="fniProgressLabel">Yes</span>
          </button>
        </div>
        <div id="fniLogoutError" class="fni-logout-error" hidden></div>
      </div>
    </div>

  `;

  document.body.appendChild(root);

  /* ================= JAVASCRIPT ================= */

  const other = document.getElementById("fniOther");
  const privacy = document.getElementById("fniPrivacy");
  const terms = document.getElementById("fniTerms");
  const modal = document.getElementById("fniDeleteModal");
  const payment = document.getElementById("fniPayment");

  const pages = [other, privacy, terms, payment];

  let previousOverflow = "";

  function showPage(page) {
    pages.forEach(p => p.classList.remove("active"));
    page.classList.add("active");
    page.scrollTop = 0;
  }

  function openOther() {
    if (!pages.some(p => p.classList.contains("active"))) {
      previousOverflow = document.body.style.overflow;
    }

    document.body.style.overflow = "hidden";
    showPage(other);
  }

  function closeOther() {
    pages.forEach(p => p.classList.remove("active"));
    if (!logoutRunning) hideSheet();
    document.body.style.overflow = previousOverflow;
  }

  /* OPEN USING ID */

  const trigger = document.getElementById(
    "foodnatiOtherInfo"
  );

  if (trigger) {
    const parentButton = trigger.closest("button");

    if (parentButton) {
      parentButton.addEventListener("click", function(e) {
        e.preventDefault();
        openOther();
      });
    } else {
      trigger.style.cursor = "pointer";
      trigger.setAttribute("role", "button");
      trigger.setAttribute("tabindex", "0");

      trigger.addEventListener("click", openOther);

      trigger.addEventListener("keydown", function(e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openOther();
        }
      });
    }
  }

  /* LOGOUT ONLY - NEVER DELETE DATABASE DATA */
  let logoutRunning = false;
  let progressTimer = null;

  const confirmBtn = document.getElementById("fniLogoutConfirm");
  const progressFill = document.getElementById("fniProgressFill");
  const progressLabel = document.getElementById("fniProgressLabel");
  const cancelBtn = modal.querySelector('[data-action="cancel"]');
  const logoutError = document.getElementById("fniLogoutError");

  function showSheet() {
    if (logoutRunning) return;
    modal.classList.add("show");
    modal.setAttribute("aria-hidden", "false");
    logoutError.hidden = true;
    progressFill.style.width = "0%";
    progressLabel.textContent = "Yes";
  }

  function hideSheet() {
    if (logoutRunning) return;
    modal.classList.remove("show");
    modal.setAttribute("aria-hidden", "true");
  }

  function clearPartnerSession() {
    // Remove only known session keys, never stored partner or order data.
    const keys = [
      "foodnati_session_mobile", "mobile_number",
      "foodnatiPartnerMobile", "foodnati_partner_session",
      "foodnati_partner_logged_in", "foodnati_logged_in",
      "foodnati_session", "partner_mobile", "partner_session"
    ];
    keys.forEach(key => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });
    try { delete window.foodnatiPartnerMobile; } catch (_) {}
  }

  async function runLogout() {
    if (logoutRunning) return;
    logoutRunning = true;
    confirmBtn.disabled = true;
    cancelBtn.disabled = true;
    logoutError.hidden = true;

    let percent = 1;
    progressFill.style.width = "1%";
    progressLabel.textContent = "1%";

    // Progress reflects the UI sequence, not database deletion.
    const progressPromise = new Promise(resolve => {
      progressTimer = setInterval(() => {
        percent = Math.min(99, percent + 1);
        progressFill.style.width = percent + "%";
        progressLabel.textContent = percent + "%";
        if (percent >= 99) {
          clearInterval(progressTimer);
          progressTimer = null;
          resolve();
        }
      }, 18);
    });

    try {
      // Sign out of Supabase Auth if it is used by this app.
      const client = [window.supabaseClient, window.supabaseDB, window.sb]
        .find(x => x && x.auth && typeof x.auth.signOut === "function");
      if (client) {
        const result = await client.auth.signOut();
        if (result && result.error) throw result.error;
      }
      await progressPromise;
      clearPartnerSession();
      progressFill.style.width = "100%";
      progressLabel.textContent = "100%";
      // Reload shows the logged-out state if your app checks session on startup.
      setTimeout(() => window.location.reload(), 250);
    } catch (error) {
      if (progressTimer) clearInterval(progressTimer);
      progressTimer = null;
      logoutRunning = false;
      confirmBtn.disabled = false;
      cancelBtn.disabled = false;
      progressFill.style.width = "0%";
      progressLabel.textContent = "Try again";
      logoutError.textContent = error?.message || "Unable to log out. Please try again.";
      logoutError.hidden = false;
    }
  }

  /* BUTTON ACTIONS */
  root.addEventListener("click", function(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    switch (action) {
      case "close": closeOther(); break;
      case "privacy": showPage(privacy); break;
      case "terms": showPage(terms); break;
      case "payment": showPage(payment); break;
      case "back": showPage(other); break;
      case "delete": showSheet(); break;
      case "cancel": hideSheet(); break;
      case "confirm": runLogout(); break;
    }
  });

  modal.addEventListener("click", function(e) {
    if (e.target === modal) hideSheet();
  });

  /* LEFT EDGE -> RIGHT SWIPE / RIGHT EDGE -> LEFT SWIPE */
  let startX = 0, startY = 0, edge = "", startTime = 0;
  root.addEventListener("touchstart", function(e) {
    if (e.touches.length !== 1 || !pages.some(p => p.classList.contains("active"))) return;
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    startTime = Date.now();
    edge = startX <= 40 ? "left" : startX >= innerWidth - 40 ? "right" : "";
  }, {passive:true});

  root.addEventListener("touchend", function(e) {
    if (!edge || !e.changedTouches.length || logoutRunning) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - startX, dy = t.clientY - startY;
    const valid = Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) && Date.now() - startTime < 1200;
    const back = (edge === "left" && dx > 70) || (edge === "right" && dx < -70);
    edge = "";
    if (!valid || !back) return;
    if (modal.classList.contains("show")) hideSheet();
    else if (other.classList.contains("active")) closeOther();
    else showPage(other);
  }, {passive:true});
  root.addEventListener("touchcancel", () => { edge = ""; }, {passive:true});

  document.addEventListener("keydown", function(e) {
    if (e.key !== "Escape" || logoutRunning) return;
    if (modal.classList.contains("show")) hideSheet();
    else if (other.classList.contains("active")) closeOther();
    else if (pages.some(p => p.classList.contains("active"))) showPage(other);
  });

})();
