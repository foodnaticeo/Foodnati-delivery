(() => {
    "use strict";

    const API = "https://digilocker-vch8.onrender.com";

    const button = document.getElementById("fnDigiLockerBtn");
    const status = document.getElementById("fnDigiLockerStatus");
    const name = document.getElementById("aadhaarName");
    const number = document.getElementById("aadhaarNumber");

    if (!button || !status || !name || !number) {
        console.error("[DigiLocker] Required HTML elements missing", {
            button: !!button,
            status: !!status,
            name: !!name,
            number: !!number
        });
        return;
    }

    const originalButton = '<i class="fa-solid fa-shield-halved"></i> Verify Aadhaar with DigiLocker';
    button.innerHTML = originalButton;
    button.style.textDecoration = "none";
    const wrap = button.parentElement;
    wrap.style.alignItems = "center";
    const card = document.createElement("div");
    card.style.cssText = "width:100%;border:1px solid #dcece1;border-radius:12px;padding:14px;display:none;text-align:left;font-size:13px";
    const verifiedName = document.createElement("div");
    const verifiedNumber = document.createElement("div");
    const remove = document.createElement("button");
    remove.type = "button"; remove.textContent = "Remove";
    remove.style.cssText = "border:0;background:none;color:#dc2626;cursor:pointer;float:right;text-decoration:none";
    const tick = document.createElement("i"); tick.className = "fa-solid fa-circle-check"; tick.style.color = "#16a34a";
    card.append(remove, verifiedName, verifiedNumber, tick); wrap.append(card);
    const next = document.getElementById("detailsNext");
    let removed = false;
    function validInputs(){ return !!name.value.trim() && /^\d{12}$/.test(number.value.trim()); }
    function syncNext(){ button.style.display = validInputs() ? "" : "none"; if (!document.getElementById("aadhaarPanel").hidden) next.disabled = busy || (removed && !verified); }
    window.foodnatiSyncDigiLockerNext = syncNext;
    window.foodnatiShakeDigiLocker = () => button.animate([{transform:"translateX(0)"},{transform:"translateX(-7px)"},{transform:"translateX(7px)"},{transform:"translateX(0)"}],{duration:300,iterations:2});

    let sessionId = null;
    let verified = false;
    let busy = false;
    let attempt = 0;
    const redirectKey = "foodnati_digilocker_redirect_v1";
    let activePopup = null;
    let identity = null;

    function closePopup() {
        try { if (activePopup && !activePopup.closed) activePopup.close(); } catch (_) {}
        activePopup = null;
    }

    function showStatus(message, color = "#666") {
        status.textContent = "";
        status.style.color = color;
    }

    function setLoading(loading) {

        busy = loading;
        name.readOnly = loading || verified;
        number.readOnly = loading || verified;
        button.disabled = loading;

        button.innerHTML = loading
            ? `<i class="fa-solid fa-spinner fa-spin"></i>
               `
            : originalButton;
        syncNext();
    }

    // FIREBASE TOKEN - NAMED APP FIX
    async function getFirebaseToken() {

        console.log("[DigiLocker] Checking Firebase session");

        // Existing login.js bridge
        if (
            typeof window.foodnatiGetFirebaseToken === "function"
        ) {
            const token =
                await window.foodnatiGetFirebaseToken();

            if (!token) {
                throw new Error("Firebase token unavailable.");
            }

            console.log("[DigiLocker] Firebase token ready");

            return token;
        }

        // Existing named Firebase app fallback
        if (
            window.firebase &&
            Array.isArray(window.firebase.apps)
        ) {

            const app = window.firebase.apps.find(
                item => item.name === "foodnati-delivery-otp"
            );

            if (!app) {
                throw new Error(
                    "Foodnati Firebase app not initialized."
                );
            }

            const auth = app.auth();

            if (!auth.currentUser) {
                throw new Error(
                    "Login session expired. Please login again."
                );
            }

            const token =
                await auth.currentUser.getIdToken();

            console.log("[DigiLocker] Firebase token ready");

            return token;
        }

        throw new Error(
            "Firebase login session not available."
        );
    }

    // BACKEND REQUEST
    async function request(path, method = "GET", body) {

        const token = await getFirebaseToken();

        const options = {
            method,
            cache: "no-store",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            }
        };

        if (body !== undefined) {
            options.body = JSON.stringify(body);
        }

        console.log(
            "[DigiLocker] Request:",
            method,
            path
        );

        let response;

        try {

            response = await fetch(API + path, options);

        } catch (_) {

            throw new Error(
                "Unable to connect to DigiLocker server."
            );
        }

        const data = await response.json().catch(() => ({}));

        console.log(
            "[DigiLocker] HTTP Status:",
            response.status
        );

        if (!response.ok) {

            throw new Error(
                data.message ||
                data.error ||
                `Server error (${response.status})`
            );
        }

        return data;
    }

    // RESET VERIFICATION
    function resetVerification() {

        attempt++;
        restoring = false;
        sessionStorage.removeItem(redirectKey);
        closePopup();

        card.style.display = "none";
        identity = null;
        
        verified = false;
        sessionId = null;

        setLoading(false);

        button.style.color = "#2855c5";

        showStatus("");
    }

    // SUCCESS UI
    function showVerified(data) {
        const value = data.identity;
        if (!value || typeof value.full_name !== "string" || !value.full_name.trim() || !/^XXXXXXXX\d{4}$/.test(value.masked_aadhaar)) throw new Error("Verified profile details unavailable.");
        if (!validInputs() || value.masked_aadhaar.slice(-3) !== number.value.trim().slice(-3)) throw new Error("AADHAAR_LAST3_MISMATCH");
        identity = {...value};
        verifiedName.textContent = value.full_name;
        verifiedNumber.textContent = value.masked_aadhaar;
        card.style.display = "block";
        removed = false;
        verified = true;
        closePopup();

        setLoading(false);

        button.innerHTML = `
            <i class="fa-solid fa-circle-check"></i>
            Aadhaar Verified
        `;

        button.style.color = "#16a34a";
        button.disabled = true;
        syncNext();

        showStatus(
            "Aadhaar verification successful.",
            "#16a34a"
        );
    }

    // CHECK BACKEND STATUS
    async function checkStatus(id) {

        return await request(
            "/digilocker/status/" +
            encodeURIComponent(id)
        );
    }

    function retry() {
        const old = sessionId;
        removed = true;
        resetVerification();
        if (old) request("/digilocker/remove/" + encodeURIComponent(old), "POST", {}).catch(() => {});
        button.textContent = "Try Again";
    }
    button.addEventListener("click", async event => {
        event.preventDefault();
        if (busy || verified || !validInputs()) return;
        resetVerification();
        const currentAttempt = ++attempt;
        setLoading(true);
        try {
            const returnUrl = new URL(location.href);
            returnUrl.searchParams.delete("dl_return");
            returnUrl.searchParams.delete("dl_session");
            const data = await request("/digilocker/start", "POST", {returnUrl: returnUrl.href, androidReturn: !!window.FoodnatiAndroid, last3: number.value.trim().slice(-3)});
            if (currentAttempt !== attempt) return;
            const url = new URL(data.authorizationUrl);
            if (url.origin !== "https://digilocker.meripehchaan.gov.in" || !data.sessionId) throw new Error("Invalid authorization");
            sessionId = data.sessionId;
            sessionStorage.setItem(redirectKey, JSON.stringify({id: sessionId, time: Date.now()}));
            location.assign(url.href);
        } catch (_) { if (currentAttempt === attempt) retry(); }
    });
    let restoring = false;
    async function restoreRedirect(callbackId) {
        if (restoring || verified) return;
        let saved;
        try { saved = JSON.parse(sessionStorage.getItem(redirectKey) || "null"); } catch (_) { retry(); return; }
        if (!saved || (typeof callbackId === "string" && callbackId !== saved.id)) return;
        restoring = true;
        const currentAttempt = ++attempt;
        setLoading(true);
        try {
            if (Date.now() - saved.time > 20 * 60 * 1000) throw new Error("Expired");
            sessionId = saved.id;
            let data;
            for (let i = 0; i < 8; i++) {
                data = await checkStatus(saved.id);
                if (currentAttempt !== attempt) return;
                if (!["pending", "processing"].includes(data.status)) break;
                await new Promise(resolve => setTimeout(resolve, 1500));
            }
            if (currentAttempt !== attempt) return;
            if (data.verified !== true) {
                await request("/digilocker/remove/" + encodeURIComponent(saved.id), "POST", {}).catch(() => {});
                throw new Error("Incomplete");
            }
            showVerified(data);
            const url = new URL(location.href);
            url.searchParams.delete("dl_return");
            url.searchParams.delete("dl_session");
            history.replaceState(history.state, "", url.href);
        } catch (_) { if (currentAttempt === attempt) retry(); }
        finally { if (currentAttempt === attempt) restoring = false; }
    }
    window.foodnatiDigiLockerReturn = restoreRedirect;
    window.foodnatiDigiLockerBrowserFailed = retry;
    window.foodnatiDigiLockerResume = async () => {
        if (!sessionId || verified || restoring || !busy) return;
        const id = sessionId, generation = attempt;
        try {
            const data = await checkStatus(id);
            if (generation !== attempt || restoring || verified) return;
            if (data.verified === true || data.status === "processing") await restoreRedirect(id);
            else retry();
        } catch (_) { if (generation === attempt && !restoring) retry(); }
    };
    for (const input of [name, number]) input.addEventListener("input", () => {
        if (sessionId || verified || busy) {
            const old = sessionId;
            removed = true;
            resetVerification();
            if (old) request("/digilocker/remove/" + encodeURIComponent(old), "POST", {}).catch(() => {});
        }
        syncNext();
    });
    syncNext();
    window.addEventListener("foodnati:delivery-login", () => { if (!window.FoodnatiAndroid) restoreRedirect(new URL(location.href).searchParams.get("dl_session") || undefined); });
    window.addEventListener("pageshow", () => {
        if (!window.FoodnatiAndroid && sessionStorage.getItem(redirectKey)) {
            const app = window.firebase?.apps?.find(a => a.name === "foodnati-delivery-otp");
            if (app?.auth().currentUser) restoreRedirect();
        }
    });

    // RESET IF USER CHANGES DETAILS
    remove.addEventListener("click", async () => {
        const id = sessionId;
        removed = true;
        resetVerification();
        setLoading(true);
        try { if(id) await request("/digilocker/remove/" + encodeURIComponent(id), "POST", {}); }
        catch (_) { setLoading(false); button.textContent = "Try Again"; return; }
        setLoading(false);
    });

    // DOCUMENTS.JS NEXT BUTTON CHECK
    window.foodnatiCheckDigiLocker = async function () {

        if (!sessionId || !verified) {
            window.foodnatiShakeDigiLocker();

            showStatus(
                "Please verify your Aadhaar with DigiLocker.",
                "#ef4444"
            );

            return false;
        }

        const id = sessionId;
        const currentAttempt = attempt;
        try {

            const data = await checkStatus(id);

            if (currentAttempt !== attempt || sessionId !== id) return false;
            if (data.verified === true) { showVerified(data); return true; }
            resetVerification();
            button.textContent = "Try Again";
            showStatus("Please try again.", "#ef4444");
            return false;

        } catch (_) {

            if (currentAttempt !== attempt) return false;
            resetVerification();
            button.textContent = "Try Again";
            showStatus(
                "Please try again.",
                "#ef4444"
            );

            return false;
        }
    };

    window.foodnatiGetVerifiedIdentity = () => verified && identity ? { ...identity, verification_session_id: sessionId } : null;
    window.foodnatiResetDigiLocker = resetVerification;
    console.log(
        "[DigiLocker] Integration loaded successfully"
    );

})();