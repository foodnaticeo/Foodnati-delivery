
(() => {
  'use strict';

  const CONFIG_URL =
    'https://cezooooo-backend.onrender.com/firebase-config';

  const $ = id => document.getElementById(id);
  const mobile = $('mobile');
  const digits = [...document.querySelectorAll('.otp-digit')];

  let auth = null;
  let initPromise = null;
  let captcha = null;
  let confirmation = null;
  let number = '';
  let busy = false;
  let resendUntil = 0;
  let resendInterval = null;
  let requestVersion = 0;
  let routeVersion = 0;
  let routedMobile = null;
  let otpConfirming = false;
  const MOBILE_KEY = 'foodnati_delivery_mobile';
  const SESSION_MOBILE_KEY = 'foodnati_session_mobile';

  const spinner =
    '<span class="spinner" aria-label="Loading" role="status"></span>';

  function setBusy(button, isBusy, label) {
    button.disabled = isBusy || (button.id === 'continueBtn' && !/^[6-9]\d{9}$/.test(mobile.value)) || (button.id === 'verifyBtn' && !/^\d{6}$/.test(digits.map(d => d.value).join('')));
    button.innerHTML = isBusy
      ? spinner
      : '<span>' + label + '</span>';
  }

  function setError(id, msg) {
    const el = $(id);
    el.textContent = '';
    el.classList.remove('show');
    if (id === 'otpError') $('otpBoxes').classList.toggle('invalid', /invalid OTP/i.test(msg));

    if (id === 'mobileError') {
      $('mobileBox').classList.toggle('invalid', !!msg);
    }
  }

  function refreshButtons() {
    if (busy || $('verifiedMessage').classList.contains('show')) return;
    $('continueBtn').disabled = !/^[6-9]\d{9}$/.test(mobile.value);
    $('verifyBtn').disabled = !/^\d{6}$/.test(digits.map(d => d.value).join(''));
  }

  function otpError(err) {
    const code = String(err?.code || '');

    if (
      code.includes('too-many-requests') ||
      code.includes('quota-exceeded')
    ) {
      return 'Too many OTP requests. Please try later.';
    }

    if (code.includes('unauthorized-domain')) {
      return 'Add this website to Firebase authorized domains.';
    }

    if (code.includes('invalid-phone-number')) {
      return 'Invalid mobile number.';
    }

    if (code.includes('invalid-verification-code')) {
      return 'Invalid OTP. Please try again.';
    }

    if (
      code.includes('session-expired') ||
      code.includes('code-expired')
    ) {
      return 'OTP expired. Please request a new OTP.';
    }

    if (/failed to fetch|load failed|networkerror/i.test(String(err?.message || ''))) {
      return 'Connection unavailable. Please try again.';
    }
    return err?.message || 'OTP service error. Please retry.';
  }

  function script(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () =>
        reject(new Error('Firebase SDK could not load'));
      document.head.appendChild(s);
    });
  }

  async function ensureFirebase() {
    if (auth) return auth;

    if (!initPromise) {
      initPromise = (async () => {
        if (!window.firebase?.initializeApp) {
          await script(
            'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js'
          );
        }

        if (!window.firebase?.auth) {
          await script(
            'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js'
          );
        }

        // Wake Render and retry until a valid configuration is available.
        let cfg;
        while (true) {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 45000);
          try {
            const r = await fetch(CONFIG_URL, {
              cache: 'no-store',
              signal: controller.signal
            });
            if (!r.ok) throw new Error('Render HTTP ' + r.status);
            cfg = await r.json();
            if (!cfg?.apiKey || !cfg.authDomain || !cfg.projectId) {
              throw new Error('Firebase configuration not ready');
            }
            break;
          } catch (error) {
            console.warn('Waiting for Render server:', error);
          } finally {
            clearTimeout(timeout);
          }
          await new Promise(resolve => setTimeout(resolve, 3000));
        }

        if (!cfg.apiKey || !cfg.authDomain || !cfg.projectId) {
          throw new Error('Invalid Firebase configuration');
        }

        const app =
          firebase.apps.find(
            a => a.options.projectId === cfg.projectId
          ) ||
          firebase.initializeApp(
            cfg,
            'foodnati-delivery-otp'
          );

        auth = app.auth();

        await auth.setPersistence(
          firebase.auth.Auth.Persistence.LOCAL
        );

        return auth;
      })().catch(error => {
        initPromise = null;
        throw error;
      });
    }

    return initPromise;
  }

  function resetCaptcha() {
    requestVersion++;
    confirmation = null;

    if (captcha) {
      try {
        captcha.clear();
      } catch (e) {}

      captcha = null;
    }

    const old = $('recaptcha-container');

    if (old) {
      const fresh = document.createElement('div');
      fresh.id = 'recaptcha-container';
      old.replaceWith(fresh);
    }
  }

  async function sendOTP() {
    const a = await ensureFirebase();

    resetCaptcha();

    const version = requestVersion;

    captcha = new firebase.auth.RecaptchaVerifier(
      'recaptcha-container',
      { size: 'invisible' },
      a.app
    );

    const result = await a.signInWithPhoneNumber(
      '+91' + number,
      captcha
    );

    if (version !== requestVersion) return false;

    confirmation = result;
    return true;
  }

  function countdown() {
    if (resendInterval) clearInterval(resendInterval);

    const update = () => {
      const left = Math.max(
        0,
        Math.ceil((resendUntil - Date.now()) / 1000)
      );

      $('countdown').textContent = left ? left + 's' : '';
      $('resendBtn').disabled = left > 0 || busy;
    };

    update();
    resendInterval = setInterval(update, 500);
  }

  function showOTP() {
    document.body.classList.add('otp-active');

    digits.forEach(d => d.value = '');

    setError('otpError', '');

    $('sentNumber').textContent = '+91 ' + number;
    $('mobileView').hidden = true;
    $('otpView').hidden = false;

    resendUntil = Date.now() + 59000;
    countdown();

    refreshButtons();
    digits[0].focus();
  }

  function showMobile() {
    document.body.classList.remove('otp-active');

    resetCaptcha();

    if (resendInterval) {
      clearInterval(resendInterval);
      resendInterval = null;
    }

    $('otpView').hidden = true;
    $('mobileView').hidden = false;

    setError('mobileError', '');
    refreshButtons();
    mobile.focus();
  }

  // SUPABASE APPLICATION CHECK
  async function checkApplication(verifiedMobile) {
    const client = window.supabaseClient;

    if (!client) {
      throw new Error(
        'Supabase connection unavailable. Please try again.'
      );
    }

    const { data, error } = await client
      .from('delierypatner')
      .select('id, verification_status')
      .eq('mobile_number', verifiedMobile)
      .limit(1);

    if (error) {
      console.error('Foodnati application check:', error);

      throw new Error(
        'Unable to check application: ' + error.message
      );
    }

    return data?.[0] || null;
  }

  // ROUTE AFTER OTP OR RESTORED SESSION
  async function routeVerifiedUser(
    verifiedMobile,
    restored = false
  ) {
    const version = ++routeVersion;

    const priorMobile = localStorage.getItem(SESSION_MOBILE_KEY);
    // Bound network wait: no infinite loader when Supabase is unreachable.
    const partner = await Promise.race([
      checkApplication(verifiedMobile),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Connection timed out. Please retry.')), 12000))
    ]);

    if (version !== routeVersion) return;
    if (auth?.currentUser?.phoneNumber !== '+91' + verifiedMobile) return;

    const status = String(partner?.verification_status || '').trim().toLowerCase();
    const isPending = status === 'pending';
    const isAccepted = status === 'accepted';

    let savedStep;
    if (isPending || isAccepted) {
      savedStep = isAccepted ? 'accepted' : 'submitted';
      localStorage.setItem('foodnati_onboarding_step', savedStep);
    } else if (!partner) {
      const previousStep = localStorage.getItem('foodnati_onboarding_step');
      savedStep = previousStep && !['submitted', 'accepted', 'declined'].includes(previousStep)
        ? previousStep : 'vehicle';
      localStorage.setItem('foodnati_onboarding_step', savedStep);
    } else {
      savedStep = 'declined';
      localStorage.setItem('foodnati_onboarding_step', savedStep);
    }

    routedMobile = verifiedMobile;
    localStorage.setItem(SESSION_MOBILE_KEY, verifiedMobile);
    localStorage.setItem('foodnati_verified_session', '1');
    document.documentElement.classList.remove('fn-booting', 'fn-boot-error');

    window.dispatchEvent(
      new CustomEvent('foodnati:delivery-login', {
        detail: {
          mobile: verifiedMobile,
          verified: true,
          restored,
          savedStep,
          applicationSubmitted: isPending,
          partnerId: partner?.id || null,
          verificationStatus:
            partner?.verification_status || null
        }
      })
    );

    if (isAccepted) {
      // index.html already contains <section id="acceptedScreen" hidden>.
      const acceptedScreen = $('acceptedScreen');
      if (acceptedScreen) {
        // Keep the existing header/navbar, hide other page sections.
        document.querySelectorAll('body section').forEach(section => {
          if (section !== acceptedScreen && !section.contains(acceptedScreen)) {
            section.hidden = true;
            section.style.display = 'none';
          }
        });
        ['mobileView', 'otpView', 'foodnatiAccountCreated'].forEach(id => {
          const el = $(id);
          if (el && el !== acceptedScreen) {
            el.hidden = true;
            el.style.display = 'none';
          }
        });
        let parent = acceptedScreen.parentElement;
        while (parent && parent !== document.body) {
          parent.hidden = false;
          if (parent.style.display === 'none') parent.style.removeProperty('display');
          parent = parent.parentElement;
        }
        acceptedScreen.hidden = false;
        acceptedScreen.style.removeProperty('display');
        document.body.classList.remove('otp-active');
      } else {
        console.error('Add <section id="acceptedScreen" hidden> to index.html');
      }
    }

    console.log('Foodnati route:', savedStep);
  }

  mobile.value = '';
  localStorage.removeItem(MOBILE_KEY);
  refreshButtons();

  mobile.addEventListener('input', () => {
    mobile.value = mobile.value
      .replace(/\D/g, '')
      .slice(0, 10);

    setError('mobileError', '');
    refreshButtons();
  });

  $('mobileForm').addEventListener('submit', async e => {
    e.preventDefault();

    if (busy) return;

    number = mobile.value.trim();
    // Mobile field stays empty on future login visits.

    if (!/^[6-9]\d{9}$/.test(number)) {
      setError(
        'mobileError',
        'Please enter a valid 10-digit mobile number.'
      );

      mobile.focus();
      return;
    }

    busy = true;
    setBusy($('continueBtn'), true, 'Continue');
    setError('mobileError', '');

    try {
      const existingAuth = await ensureFirebase();
      const signedIn = existingAuth.currentUser;
      if (signedIn?.phoneNumber === '+91' + number) {
        await routeVerifiedUser(number, true);
        return;
      }
      const ok = await sendOTP();

      if (ok) showOTP();
    } catch (err) {
      console.error('Foodnati OTP send:', err);
      setError('mobileError', otpError(err));
      resetCaptcha();
    } finally {
      busy = false;
      setBusy($('continueBtn'), false, 'Continue');
    }
  });

  function distribute(value, start) {
    const clean = String(value)
      .replace(/\D/g, '')
      .slice(0, 6 - start);

    for (let i = 0; i < clean.length; i++) {
      digits[start + i].value = clean[i];
    }

    const next = Math.min(5, start + clean.length);
    digits[next].focus();
    setError('otpError', '');
    refreshButtons();
  }

  digits.forEach((d, i) => {
    d.addEventListener('input', () => {
      setError('otpError', '');

      const value = d.value.replace(/\D/g, '');

      if (value.length > 1) {
        d.value = '';
        distribute(value, i);
      } else {
        d.value = value;

        if (value && i < 5) {
          digits[i + 1].focus();
        }
      }
    });

    d.addEventListener('input', refreshButtons);
    d.addEventListener('keydown', e => {
      if (e.key === 'Backspace' && !d.value && i > 0) {
        digits[i - 1].value = '';
        digits[i - 1].focus();
        refreshButtons();
      }

      if (e.key === 'ArrowLeft' && i > 0) {
        digits[i - 1].focus();
      }

      if (e.key === 'ArrowRight' && i < 5) {
        digits[i + 1].focus();
      }
    });

    d.addEventListener('paste', e => {
      const text =
        e.clipboardData?.getData('text') || '';

      if (/\d/.test(text)) {
        e.preventDefault();
        distribute(text, i);
      }
    });
  });

  $('changeNumber').addEventListener('click', () => {
    if (!busy) showMobile();
  });

  $('resendBtn').addEventListener('click', async () => {
    if (busy || Date.now() < resendUntil) return;

    busy = true;
    $('resendBtn').disabled = true;

    setError('otpError', '');
    setBusy($('verifyBtn'), true, 'Verify');

    try {
      const ok = await sendOTP();

      if (ok) {
        digits.forEach(d => d.value = '');
        digits[0].focus();

        resendUntil = Date.now() + 59000;
        countdown();
      }
    } catch (err) {
      console.error('Foodnati resend:', err);
      setError('otpError', otpError(err));

      resetCaptcha();

      resendUntil = Date.now() + 59000;
      countdown();
    } finally {
      busy = false;
      setBusy($('verifyBtn'), false, 'Verify');
    }
  });

  // OTP VERIFICATION
  $('otpForm').addEventListener('submit', async e => {
    e.preventDefault();

    if (busy) return;

    const code = digits.map(d => d.value).join('');

    if (!/^\d{6}$/.test(code)) {
      setError('otpError', 'Please enter the 6-digit OTP.');
      digits.find(d => !d.value)?.focus();
      return;
    }

    if (!confirmation) {
      setError('otpError', 'Please request a new OTP.');
      return;
    }

    busy = true;
    otpConfirming = true;

    setBusy($('verifyBtn'), true, 'Verify');
    setError('otpError', '');

    try {
      const result = await confirmation.confirm(code);

      if (result.user?.phoneNumber !== '+91' + number) {
        throw new Error(
          'Verified number mismatch. Please retry.'
        );
      }

      await routeVerifiedUser(number, false);

      $('verifiedMessage').classList.add('show');
      $('verifyBtn').innerHTML = '<span>Verified</span>';
      $('verifyBtn').disabled = true;

      digits.forEach(d => d.disabled = true);
      $('changeNumber').disabled = true;
      $('resendBtn').disabled = true;

      if (resendInterval) {
        clearInterval(resendInterval);
      }

    } catch (err) {
      console.error('Foodnati OTP verify:', err);
      setError('otpError', otpError(err));
    } finally {
      otpConfirming = false;
      busy = false;

      if (!$('verifiedMessage').classList.contains('show')) {
        setBusy($('verifyBtn'), false, 'Verify');
      }
    }
  });

  // RESTORE FIREBASE SESSION
  ensureFirebase()
    .then(firebaseAuth => {
      firebaseAuth.onAuthStateChanged(async user => {
        if (!user?.phoneNumber) {
          routedMobile = null;
          localStorage.removeItem('foodnati_verified_session');
          localStorage.removeItem(SESSION_MOBILE_KEY);
          document.documentElement.classList.remove('fn-booting', 'fn-boot-error');
          mobile.value = '';
          refreshButtons();
          console.log('No saved Firebase login session');
          return;
        }

        const verifiedMobile =
          user.phoneNumber.replace(/^\+91/, '');

        if (!/^[6-9]\d{9}$/.test(verifiedMobile)) {
          return;
        }

        // OTP confirmation itself triggers auth state change.
        if (otpConfirming || (confirmation && !$('otpView').hidden)) return;

        // Avoid routing twice for the same active session.
        if (routedMobile === verifiedMobile) return;

        number = verifiedMobile;
    mobile.value = '';

        try {
          await routeVerifiedUser(verifiedMobile, true);
        } catch (error) {
          console.error(
            'Foodnati session restore:',
            error
          );

          document.documentElement.classList.remove('fn-booting');
          document.documentElement.classList.add('fn-boot-error');
          setError('mobileError', error.message);
        }
      });
    })
    .catch(error => {
      if (localStorage.getItem('foodnati_verified_session') === '1') {
        document.documentElement.classList.add('fn-boot-error');
      }
      document.documentElement.classList.remove('fn-booting');
      console.error('Firebase session restore:', error);
    });

  // FIREBASE LOGOUT
  window.foodnatiFirebaseLogout = async function () {
    routeVersion++;

    const firebaseAuth = await ensureFirebase();

    await firebaseAuth.signOut();

    routedMobile = null;
    number = '';
    localStorage.removeItem(MOBILE_KEY);
    localStorage.removeItem('foodnati_verified_session');
    localStorage.removeItem(SESSION_MOBILE_KEY);
    mobile.value = '';
    document.documentElement.classList.remove('fn-booting');

    localStorage.removeItem(
      'foodnati_onboarding_step'
    );

    console.log('Foodnati Firebase logout successful');
  };



  // FCM TOKEN SYNC (added only; existing OTP/login/routing logic unchanged)
  let foodnatiFcmToken = '';
  let foodnatiFcmPartnerId = null;
  let foodnatiFcmMobile = '';
  let foodnatiFcmSyncing = false;
  let foodnatiFcmLastSaved = '';

  async function foodnatiSyncFcmToken() {
    if (foodnatiFcmSyncing || !foodnatiFcmToken || !foodnatiFcmPartnerId) return;
    if (auth?.currentUser?.phoneNumber !== '+91' + foodnatiFcmMobile) return;
    const client = window.supabaseClient;
    if (!client) return;
    const signature = foodnatiFcmPartnerId + ':' + foodnatiFcmToken;
    if (foodnatiFcmLastSaved === signature) return;
    foodnatiFcmSyncing = true;
    try {
      const { data, error } = await client
        .from('delierypatner')
        .update({
          device_token: foodnatiFcmToken,
          device_token_updated_at: new Date().toISOString()
        })
        .eq('id', foodnatiFcmPartnerId)
        .eq('mobile_number', foodnatiFcmMobile)
        .select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('FCM token update not permitted or no matching partner');
      foodnatiFcmLastSaved = signature;
      console.log('Foodnati FCM token saved for partner', foodnatiFcmPartnerId);
    } catch (error) {
      console.error('Foodnati FCM token save failed:', error);
    } finally {
      foodnatiFcmSyncing = false;
    }
  }

  function foodnatiReceiveFcmToken(token) {
    if (typeof token !== 'string' || !token.trim()) return;
    foodnatiFcmToken = token.trim();
    void foodnatiSyncFcmToken();
  }

  const previousFcmHandler = window.onFoodnatiFCMToken;
  window.onFoodnatiFCMToken = function(token) {
    foodnatiReceiveFcmToken(token);
    if (typeof previousFcmHandler === 'function') previousFcmHandler(token);
  };

  window.addEventListener('foodnatiFCMToken', event => {
    foodnatiReceiveFcmToken(event.detail?.token || event.detail);
  });

  window.addEventListener('foodnati:delivery-login', event => {
    const detail = event.detail || {};
    if (!detail.verified || !detail.partnerId || !detail.mobile) return;
    foodnatiFcmPartnerId = detail.partnerId;
    foodnatiFcmMobile = detail.mobile;
    void foodnatiSyncFcmToken();
    try { window.FoodnatiAndroid?.requestFcmToken?.(); }
    catch (error) { console.warn('FCM token request unavailable:', error); }
  });

  // Stop associating a cached token with the old partner on logout.
  // No changes to existing Firebase logout implementation.
  const originalFoodnatiFirebaseLogout = window.foodnatiFirebaseLogout;
  window.foodnatiFirebaseLogout = async function(...args) {
    const result = await originalFoodnatiFirebaseLogout.apply(this, args);
    foodnatiFcmPartnerId = null;
    foodnatiFcmMobile = '';
    foodnatiFcmLastSaved = '';
    return result;
  };

})();
