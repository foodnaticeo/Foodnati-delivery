
(() => {
  "use strict";

  const screen = document.getElementById("locationScreen");
  const vehicleScreen = document.getElementById("vehicleScreen");
  const search = document.getElementById("locationSearch");
  const suggestions = document.getElementById("locationSuggestions");
  const spinner = document.getElementById("locationSpinner");
  const status = document.getElementById("locationStatus");
  const storeSection = document.getElementById("locationStoreSection");
  const storeLoading = document.getElementById("storeLoading");
  const storeResults = document.getElementById("storeResults");
  const storeMessage = document.getElementById("storeMessage");
  const next = document.getElementById("locationNext");
  const back = document.getElementById("locationBack");

  const TANUKU = {
    lat: 16.7544,
    lon: 81.6817
  };

  let debounceTimer = null;
  let controller = null;
  let requestId = 0;
  let storeRequestId = 0;

  let selectedLocation = null;
  let selectedStore = null;
  let stores = [];

  // LOADING

  function setSearchLoading(value) {
    spinner.hidden = !value;
  }

  function setStoreLoading(value) {
    storeLoading.hidden = !value;
  }

  function normalize(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }

  function containsWord(text, word) {
    const escaped = normalize(word).replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    if (!escaped) return false;

    return new RegExp(
      `(^|[^a-z0-9])${escaped}($|[^a-z0-9])`,
      "i"
    ).test(normalize(text));
  }

  function cancelSearch() {
    clearTimeout(debounceTimer);

    if (controller) {
      controller.abort();
      controller = null;
    }

    requestId++;
    setSearchLoading(false);
  }

  function resetStores() {
    storeRequestId++;
    selectedStore = null;
    stores = [];

    next.disabled = true;
    storeSection.hidden = true;
    storeResults.replaceChildren();
    storeMessage.textContent = "";

    setStoreLoading(false);
  }

  // LOCATION HELPERS

  function placeName(p) {
    return p.name ||
      p.street ||
      p.city ||
      p.town ||
      p.village ||
      p.locality ||
      "Location";
  }

  function placeAddress(p) {
    const parts = [
      p.street,
      p.locality,
      p.city || p.town || p.village,
      p.county,
      p.state,
      p.postcode,
      p.country
    ].filter(Boolean);

    return [...new Set(parts)].join(", ");
  }

  function getCity(p) {
    return p.city ||
      p.town ||
      p.village ||
      p.municipality ||
      p.locality ||
      "";
  }

  function getLocationText(p) {
    return normalize([
      p.name,
      p.street,
      p.locality,
      p.city,
      p.town,
      p.village,
      p.municipality,
      p.county,
      p.state,
      p.postcode
    ].filter(Boolean).join(" "));
  }

  function distanceKm(lat1, lon1, lat2, lon2) {
    const rad = value => value * Math.PI / 180;

    const dLat = rad(lat2 - lat1);
    const dLon = rad(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(lat1)) *
      Math.cos(rad(lat2)) *
      Math.sin(dLon / 2) ** 2;

    return 6371 * 2 * Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );
  }

  // LOCATION SUGGESTION

  function createSuggestion(feature) {
    const p = feature.properties || {};
    const coords = feature.geometry?.coordinates || [];

    const button = document.createElement("button");
    button.type = "button";
    button.className = "location-suggestion";

    const name = document.createElement("span");
    name.className = "location-suggestion-name";
    name.textContent = placeName(p);

    const address = document.createElement("span");
    address.className = "location-suggestion-address";
    address.textContent = placeAddress(p);

    button.append(name, address);

    button.addEventListener("click", async () => {
      cancelSearch();

      selectedLocation = {
        name: name.textContent,
        address: address.textContent,
        latitude: Number(coords[1]),
        longitude: Number(coords[0]),
        city: getCity(p),
        district: p.county || "",
        state: p.state || "",
        pincode: p.postcode || "",
        country: p.country || "India"
      };

      search.value = [
        selectedLocation.name,
        selectedLocation.address
      ].filter(Boolean).join(", ");

      suggestions.replaceChildren();
      status.textContent = "";

      resetStores();
      await loadStores();
    });

    return button;
  }

  // SEARCH LOCATIONS

  async function searchPlaces(query) {
    cancelSearch();

    const currentId = requestId;
    controller = new AbortController();

    setSearchLoading(true);
    status.textContent = "";

    try {
      const url = new URL(
        "https://photon.komoot.io/api/"
      );

      url.searchParams.set("q", query);
      url.searchParams.set("limit", "50");
      url.searchParams.set("lang", "en");

      const isTanukuSearch =
        containsWord(query, "tanuku");

      // Tanuku search gets nearby priority,
      // but other cities remain searchable.
      if (isTanukuSearch) {
        url.searchParams.set(
          "lat",
          String(TANUKU.lat)
        );

        url.searchParams.set(
          "lon",
          String(TANUKU.lon)
        );
      }

      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: "application/json"
        }
      });

      if (!response.ok) {
        throw new Error("Location search unavailable");
      }

      const data = await response.json();

      if (currentId !== requestId) return;

      const features = (data.features || []).filter(feature => {
        const p = feature.properties || {};
        const coords = feature.geometry?.coordinates || [];

        const lat = Number(coords[1]);
        const lon = Number(coords[0]);

        const validCoordinates =
          Number.isFinite(lat) &&
          Number.isFinite(lon);

        const inIndia =
          normalize(p.countrycode) === "in" ||
          normalize(p.country) === "india";

        return validCoordinates && inIndia;
      });

      const words = normalize(query)
        .split(" ")
        .filter(Boolean);

      const ranked = features.map(feature => {
        const p = feature.properties || {};
        const coords = feature.geometry.coordinates;
        const text = getLocationText(p);

        const matches = words.filter(word =>
          text.includes(word)
        ).length;

        const exactName =
          normalize(p.name) === normalize(query);

        let score = matches * 20;

        if (exactName) {
          score += 40;
        }

        if (isTanukuSearch) {
          const distance = distanceKm(
            TANUKU.lat,
            TANUKU.lon,
            Number(coords[1]),
            Number(coords[0])
          );

          if (containsWord(text, "tanuku")) {
            score += 50;
          }

          if (distance <= 15) {
            score += 20;
          }
        }

        return {
          feature,
          score
        };
      });

      ranked.sort((a, b) => b.score - a.score);

      suggestions.replaceChildren();

      if (!ranked.length) {
        status.textContent =
          "No matching locations found.";
        return;
      }

      ranked.slice(0, 20).forEach(item => {
        suggestions.appendChild(
          createSuggestion(item.feature)
        );
      });

    } catch (error) {
      if (
        error.name !== "AbortError" &&
        currentId === requestId
      ) {
        console.error("Location search:", error);

        status.textContent =
          "Unable to search locations. Please try again.";
      }
    } finally {
      if (currentId === requestId) {
        setSearchLoading(false);
      }
    }
  }

  // SEARCH INPUT

  search.addEventListener("input", () => {
    cancelSearch();

    selectedLocation = null;
    resetStores();

    suggestions.replaceChildren();
    status.textContent = "";

    const query = search.value.trim();

    if (query.length < 2) return;

    debounceTimer = setTimeout(() => {
      searchPlaces(query);
    }, 550);
  });

  // MATCH STORES BY LOCATION WORD

  function matchesStore(store) {
    const location = store.store_details?.location || {};

    const storeCity = normalize(location.city);

    const selectedText = normalize([
      selectedLocation?.name,
      selectedLocation?.address,
      selectedLocation?.city,
      selectedLocation?.district
    ].filter(Boolean).join(" "));

    if (!storeCity || !selectedText) {
      return false;
    }

    // MAIN FIX:
    // Tanuku word anywhere in selected location
    // means show stores assigned to Tanuku.
    if (
      storeCity === "tanuku" &&
      containsWord(selectedText, "tanuku")
    ) {
      return true;
    }

    // Same behavior for other cities.
    return containsWord(selectedText, storeCity);
  }

  // RENDER STORES

  function renderStores() {
    storeResults.replaceChildren();

    const filtered = stores.filter(matchesStore);

    if (!filtered.length) {
      storeMessage.textContent =
        "No Foodnati delivery stores available in this location.";
      return;
    }

    storeMessage.textContent = "";

    filtered.forEach(store => {
      const details = store.store_details || {};
      const location = details.location || {};

      const card = document.createElement("button");
      card.type = "button";
      card.className = "store-card";

      const info = document.createElement("span");
      info.className = "store-info";

      const nameElement = document.createElement("span");
      nameElement.className = "store-name";
      nameElement.textContent =
        details.store_name || "Store";

      const address = document.createElement("span");
      address.className = "store-address";
      address.textContent = [
        location.city,
        location.district,
        location.state,
        location.pincode
      ].filter(Boolean).join(", ");

      const radio = document.createElement("span");
      radio.className = "store-radio";

      info.append(nameElement, address);
      card.append(info, radio);

      const active =
        selectedStore?.id === store.id;

      card.classList.toggle("selected", active);

      card.setAttribute(
        "aria-pressed",
        String(active)
      );

      card.addEventListener("click", () => {
        selectedStore = store;
        next.disabled = false;
        renderStores();
      });

      storeResults.appendChild(card);
    });
  }

  // LOAD STORES FROM SUPABASE

  async function loadStores() {
    const currentId = ++storeRequestId;

    storeSection.hidden = false;
    storeResults.replaceChildren();
    storeMessage.textContent = "";

    setStoreLoading(true);
    next.disabled = true;

    try {
      if (!window.supabaseClient) {
        throw new Error("Supabase unavailable");
      }

      const { data, error } = await window.supabaseClient
        .from("stores")
        .select("id, store_details")
        .order("id", {
          ascending: true
        });

      if (currentId !== storeRequestId) return;

      if (error) throw error;

      stores = data || [];

      renderStores();

    } catch (error) {
      if (currentId !== storeRequestId) return;

      console.error("Store loading error:", error);

      storeMessage.textContent =
        "Unable to load stores. Please try again.";

    } finally {
      if (currentId === storeRequestId) {
        setStoreLoading(false);
      }
    }
  }

  // VEHICLE NEXT -> LOCATION

  window.addEventListener(
    "foodnati:vehicle-selected",
    () => {
      vehicleScreen.hidden = true;
      screen.hidden = false;

      document.body.classList.remove(
        "vehicle-active"
      );

      document.body.classList.add(
        "location-active"
      );
      localStorage.setItem("foodnati_onboarding_step", "location");

      window.scrollTo(0, 0);
    }
  );

  // BACK -> VEHICLE

  back.addEventListener("click", () => {
    cancelSearch();
    resetStores();

    screen.hidden = true;
    vehicleScreen.hidden = false;

    document.body.classList.remove(
      "location-active"
    );

    document.body.classList.add(
      "vehicle-active"
    );
    localStorage.setItem("foodnati_onboarding_step", "vehicle");

    window.scrollTo(0, 0);
  });

  // NEXT -> SAVE SELECTION

  next.addEventListener("click", () => {
    if (!selectedLocation || !selectedStore) {
      return;
    }

    const selection = {
      vehicle: localStorage.getItem(
        "foodnati_delivery_vehicle"
      ),
      location: selectedLocation,
      store_id: selectedStore.id,
      store_details: selectedStore.store_details
    };

    localStorage.setItem(
      "foodnati_delivery_selection",
      JSON.stringify(selection)
    );
    localStorage.setItem("foodnati_onboarding_step", "aadhaar");

    window.dispatchEvent(
      new CustomEvent(
        "foodnati:store-selected",
        {
          detail: selection
        }
      )
    );

    console.log(
      "Foodnati delivery selection:",
      selection
    );
  });

})();
