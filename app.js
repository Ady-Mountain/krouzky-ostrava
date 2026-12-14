// ==========================================
// 1. INICIALIZACE MAPY A MOTIVŮ (Ostrava)
// ==========================================
const OSTRAVA_CENTER = [49.8209, 18.2625];
const map = L.map("map").setView(OSTRAVA_CENTER, 12);

// Světlá minimalistická mapa (podklad + popisky ulic)
const lightMapLayer = L.layerGroup([
  L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    {
      attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ",
      maxNativeZoom: 16,
      maxZoom: 19
    }
  ),
  L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    {
      maxNativeZoom: 16,
      maxZoom: 19
    }
  )
]);

// Tmavá minimalistická mapa (podklad + popisky ulic)
const darkMapLayer = L.layerGroup([
  L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    {
      attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ",
      maxNativeZoom: 16,
      maxZoom: 19
    }
  ),
  L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    {
      maxNativeZoom: 16,
      maxZoom: 19
    }
  )
]);

const THEME_STORAGE_KEY = "krouzky_ostrava_theme";
const themeToggleBtn = document.getElementById("themeToggleBtn");

const THEME_ICONS = {
  moon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`,
  sun: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`
};

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.setAttribute("data-theme", theme);

  if (isDark) {
    if (map.hasLayer(lightMapLayer)) map.removeLayer(lightMapLayer);
    if (!map.hasLayer(darkMapLayer)) darkMapLayer.addTo(map);
  } else {
    if (map.hasLayer(darkMapLayer)) map.removeLayer(darkMapLayer);
    if (!map.hasLayer(lightMapLayer)) lightMapLayer.addTo(map);
  }

  if (themeToggleBtn) {
    themeToggleBtn.innerHTML = isDark ? THEME_ICONS.sun : THEME_ICONS.moon;
    themeToggleBtn.title = isDark ? "Přepnout na denní režim" : "Přepnout na noční režim";
  }

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (e) {}
}

function initTheme() {
  let savedTheme = "light";
  try {
    savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || "light";
  } catch (e) {}
  applyTheme(savedTheme);
}

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });
}

initTheme();

// Shlukování bodů (s pojistkou, kdyby se plugin nenačetl)
const hasCluster = typeof L.markerClusterGroup === "function";

const markersCluster = hasCluster
  ? L.markerClusterGroup({
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      spiderfyDistanceMultiplier: 1.45,
      maxClusterRadius: 35,
      iconCreateFunction: function (cluster) {
        const count = cluster.getChildCount();
        return L.divIcon({
          html: `<div class="cluster-badge">${count}</div>`,
          className: "custom-cluster-icon",
          iconSize: [38, 38]
        });
      }
    }).addTo(map)
  : L.layerGroup().addTo(map);

if (hasCluster) {
  markersCluster.on("clustermouseover", function (event) {
    const childMarkers = event.layer.getAllChildMarkers();
    const count = childMarkers.length;
    const previewNames = childMarkers
      .slice(0, 4)
      .map((m) => `• ${m.options.krouzekTitle}`)
      .join("<br>");
    const moreText = count > 4 ? `<br><em>...a dalších ${count - 4}</em>` : "";

    event.layer
      .bindTooltip(
        `
        <div class="hover-card-title">${count} aktivit na tomto místě</div>
        <div class="hover-card-meta" style="margin-top: 4px;">${previewNames}${moreText}</div>
        <div class="hover-card-footer">
          <span class="hover-hint">Klikněte pro rozbalení bodů</span>
        </div>
        `,
        {
          direction: "top",
          offset: [0, -18],
          opacity: 1,
          className: "krouzek-hover-card"
        }
      )
      .openTooltip();
  });
}

let markersById = {};

// Emoji podle kategorie a typu
function getKrouzekEmoji(item) {
  if (item.typ === "tabor") return "🏕️";
  const emojiMap = {
    "Sport": "⚽",
    "Umění a hudba": "🎨",
    "Technika a IT": "🤖",
    "Příroda a věda": "🌿",
    "Jazyky": "🌍"
  };
  return emojiMap[item.kategorie] || "📍";
}

// Čisté minimalistické SVG ikony pro karty
const ICONS = {
  user: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  calendar: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  pin: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
  bookmark: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
  bookmarkFilled: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
  arrowUpRight: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>`
};

// ==========================================
// 2. ULOŽENÉ KROUŽKY (Srovnávač)
// ==========================================
const FAV_STORAGE_KEY = "krouzky_ostrava_ulozene";

function loadFavorites() {
  try {
    const saved = localStorage.getItem(FAV_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    return [];
  }
}

function saveFavorites(favs) {
  try {
    localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(favs));
  } catch (e) {}
}

let favorites = loadFavorites();

function updateFavCounter() {
  const countEl = document.getElementById("favCount");
  if (countEl) {
    countEl.textContent = favorites.length;
  }
}

function toggleFavorite(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter((item) => item !== id);
  } else {
    favorites.push(id);
  }
  saveFavorites(favorites);
  updateFavCounter();
  applyFilters();
}

// ==========================================
// 3. PRVKY FILTRŮ
// ==========================================
const searchInput = document.getElementById("searchInput");
const ageInput = document.getElementById("ageInput");
const districtSelect = document.getElementById("districtSelect");
const daySelect = document.getElementById("daySelect");
const categorySelect = document.getElementById("categorySelect");
const typeSelect = document.getElementById("typeSelect");
const priceSelect = document.getElementById("priceSelect");

const pickupCheckbox = document.getElementById("pickupCheckbox");
const availableCheckbox = document.getElementById("availableCheckbox");
const favoritesOnlyCheckbox = document.getElementById("favoritesOnlyCheckbox");

const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const favToggleBtn = document.getElementById("favToggleBtn");
const resultsCountEl = document.getElementById("resultsCount");
const cardsContainer = document.getElementById("cardsContainer");
const categoryTabs = document.querySelectorAll(".cat-tab");

function syncCategoryTabs(selectedCategory) {
  categoryTabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.category === selectedCategory);
  });
}

categoryTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const cat = tab.dataset.category;
    categorySelect.value = cat;
    syncCategoryTabs(cat);
    applyFilters();
  });
});

// ==========================================
// 4. FILTROVÁNÍ
// ==========================================
function applyFilters() {
  const searchText = searchInput.value.trim().toLowerCase();
  const ageVal = ageInput.value !== "" ? parseFloat(ageInput.value) : null;
  const districtVal = districtSelect.value;
  const dayVal = daySelect.value;
  const categoryVal = categorySelect.value;
  const typeVal = typeSelect.value;
  const maxPriceVal = priceSelect.value !== "" ? parseInt(priceSelect.value, 10) : null;

  const onlyPickup = pickupCheckbox.checked;
  const onlyAvailable = availableCheckbox.checked;
  const onlyFavorites = favoritesOnlyCheckbox.checked;

  syncCategoryTabs(categoryVal);
  favToggleBtn.classList.toggle("active", onlyFavorites);

  const filtered = KROUZKY_DATA.filter((item) => {
    if (searchText) {
      const haystack = `${item.nazev} ${item.organizator} ${item.popis} ${item.adresa} ${item.kategorie}`.toLowerCase();
      if (!haystack.includes(searchText)) return false;
    }

    if (ageVal !== null && !isNaN(ageVal)) {
      if (ageVal < item.vek_od || ageVal > item.vek_do) return false;
    }

    if (districtVal && item.obvod !== districtVal) return false;
    if (dayVal && !item.dny.includes(dayVal)) return false;
    if (categoryVal && item.kategorie !== categoryVal) return false;
    if (typeVal && item.typ !== typeVal) return false;
    if (maxPriceVal !== null && item.cena > maxPriceVal) return false;
    if (onlyPickup && !item.vyzvedavani_druzina) return false;
    if (onlyAvailable && !item.volna_mista) return false;
    if (onlyFavorites && !favorites.includes(item.id)) return false;

    return true;
  });

  renderCards(filtered);
  renderMarkers(filtered);
}

// ==========================================
// 5. VYKRESLENÍ KARET
// ==========================================
function formatResultLabel(count) {
  if (count === 1) return "1 aktivita";
  if (count >= 2 && count <= 4) return `${count} aktivity`;
  return `${count} aktivit`;
}

function renderCards(items) {
  resultsCountEl.textContent = formatResultLabel(items.length);

  if (items.length === 0) {
    cardsContainer.innerHTML = `
      <div class="card">
        <h2>Žádné výsledky</h2>
        <p class="card-desc" style="margin-top: 6px; margin-bottom: 0;">
          Pro zadanou kombinaci filtrů jsme nic nenašli. Zkuste upravit věk, den v týdnu nebo vymazat filtry.
        </p>
      </div>
    `;
    return;
  }

  cardsContainer.innerHTML = items
    .map((item) => {
      const isFav = favorites.includes(item.id);
      const isTabor = item.typ === "tabor";
      const typLabel = isTabor ? "Příměstský tábor" : "Kroužek";
      const typClass = isTabor ? "tag-camp" : "tag-club";
      const dnyText = item.dny.join(", ");
      const cenaText = item.cena === 0 ? "Zdarma" : `${item.cena.toLocaleString("cs-CZ")} Kč`;

      return `
        <article class="card" onmouseenter="highlightMarker('${item.id}', true)" onmouseleave="highlightMarker('${item.id}', false)">
          <div class="card-header">
            <div>
              <div class="tags-row">
                <span class="tag ${typClass}">${typLabel}</span>
                <span class="tag">${item.kategorie}</span>
                ${
                  item.vyzvedavani_druzina
                    ? `<span class="tag tag-pickup">Vyzvedávání ze družiny</span>`
                    : ""
                }
                ${
                  item.volna_mista
                    ? `<span class="tag tag-open">Volná místa</span>`
                    : `<span class="tag tag-closed">Obsazeno</span>`
                }
              </div>
              <h2>${item.nazev}</h2>
              <div class="card-subtitle">${item.organizator} · <strong>${item.obvod}</strong></div>
            </div>

            <button
              class="btn-bookmark ${isFav ? "saved" : ""}"
              type="button"
              onclick="toggleFavorite('${item.id}')"
              title="${isFav ? "Odebrat z uložených" : "Uložit pro srovnání"}"
            >
              ${isFav ? ICONS.bookmarkFilled : ICONS.bookmark}
            </button>
          </div>

          <p class="card-desc">${item.popis}</p>

          <div class="card-specs">
            <span class="spec-item">${ICONS.user} <strong>${item.vek_od}–${item.vek_do} let</strong></span>
            <span class="spec-item">${ICONS.calendar} <strong>${dnyText}</strong> (${item.cas})</span>
            <span class="spec-item">${ICONS.pin} <a href="#map" onclick="focusOnMap('${item.id}'); return false;" class="address-btn">${item.adresa}</a></span>
          </div>

          <div class="card-bottom">
            <div class="price-block">
              ${cenaText} <span>/ ${item.cena_obdobi}</span>
            </div>
            <a href="${item.url}"
               target="_blank"
               rel="noopener noreferrer"
               class="btn-visit"
               data-umami-event="proklik-organizator"
               data-umami-event-klub="${item.nazev}">
              <span>Web organizátora</span>
              ${ICONS.arrowUpRight}
            </a>
          </div>
        </article>
      `;
    })
    .join("");
}

// ==========================================
// 6. VYKRESLENÍ EMOJI BODŮ + HOVER + SHLUKOVÁNÍ
// ==========================================
function renderMarkers(items) {
  markersCluster.clearLayers();
  markersById = {};

  const bounds = [];

  items.forEach((item) => {
    if (typeof item.lat !== "number" || typeof item.lng !== "number") return;

    const isTabor = item.typ === "tabor";
    const emoji = getKrouzekEmoji(item);
    const pinClass = isTabor ? "pin-camp" : "pin-club";

    const customIcon = L.divIcon({
      className: "custom-emoji-marker",
      html: `<div id="dot-${item.id}" class="emoji-pin ${pinClass}">${emoji}</div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      popupAnchor: [0, -16]
    });

    const cenaText = item.cena === 0 ? "Zdarma" : `${item.cena.toLocaleString("cs-CZ")} Kč / ${item.cena_obdobi}`;
    const stavHtml = item.volna_mista
      ? `<span class="hover-badge hover-badge-open">Volná místa</span>`
      : `<span class="hover-badge hover-badge-closed">Obsazeno</span>`;

    // Hover kartička (zobrazí se bez kliknutí)
    const tooltipHtml = `
      <div class="hover-card-title">${emoji} ${item.nazev}</div>
      <div class="hover-card-sub">${item.organizator} · ${item.obvod}</div>
      <div class="hover-card-meta">
        Věk: <strong>${item.vek_od}–${item.vek_do} let</strong><br>
        Kdy: <strong>${item.dny.join(", ")}</strong> (${item.cas})<br>
        Cena: <strong>${cenaText}</strong>
      </div>
      <div class="hover-card-footer">
        ${stavHtml}
        <span class="hover-hint">Klikněte pro odkaz</span>
      </div>
    `;

    // Popup po kliknutí (s proklikem na web)
    const popupHtml = `
      <div class="map-popup">
        <strong class="map-popup-title">${emoji} ${item.nazev}</strong>
        <span class="map-popup-sub">${item.organizator} · ${item.obvod}</span>
        <div class="map-popup-meta">
          Věk: <strong>${item.vek_od}–${item.vek_do} let</strong><br>
          Kdy: <strong>${item.dny.join(", ")}</strong> (${item.cas})<br>
          Cena: <strong>${cenaText}</strong>
        </div>
        <a href="${item.url}"
           target="_blank"
           rel="noopener noreferrer"
           data-umami-event="proklik-organizator"
           data-umami-event-klub="${item.nazev}"
           class="map-popup-btn">
          Web organizátora
        </a>
      </div>
    `;

    const marker = L.marker([item.lat, item.lng], {
      icon: customIcon,
      krouzekTitle: item.nazev
    });

    marker.bindTooltip(tooltipHtml, {
      direction: "top",
      offset: [0, -16],
      opacity: 1,
      className: "krouzek-hover-card"
    });

    marker.bindPopup(popupHtml);
    marker.on("popupopen", () => marker.closeTooltip());

    markersCluster.addLayer(marker);
    markersById[item.id] = marker;
    bounds.push([item.lat, item.lng]);
  });

  if (bounds.length > 0) {
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
  } else {
    map.setView(OSTRAVA_CENTER, 12);
  }
}

// Zvýraznění bodu (nebo jeho shluku) při najetí myší na kartu
function highlightMarker(id, isHighlighted) {
  const dotEl = document.getElementById(`dot-${id}`);
  if (dotEl) {
    dotEl.classList.toggle("highlighted", isHighlighted);
    return;
  }

  const marker = markersById[id];
  if (hasCluster && marker && markersCluster.hasLayer(marker)) {
    const parent = markersCluster.getVisibleParent(marker);
    if (parent && parent !== marker && parent.getElement) {
      const badge = parent.getElement().querySelector(".cluster-badge");
      if (badge) badge.classList.toggle("highlighted", isHighlighted);
    }
  }
}

// Kliknutí na adresu v kartě rozbalí shluk a otevře detail na mapě
function focusOnMap(id) {
  const marker = markersById[id];
  if (marker) {
    const mapEl = document.getElementById("map");
    if (mapEl && window.innerWidth <= 860) {
      mapEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    if (hasCluster && typeof markersCluster.zoomToShowLayer === "function") {
      markersCluster.zoomToShowLayer(marker, () => marker.openPopup());
    } else {
      map.setView(marker.getLatLng(), 15);
      marker.openPopup();
    }
  }
}

// ==========================================
// 7. UDÁLOSTI A START
// ==========================================
searchInput.addEventListener("input", applyFilters);
ageInput.addEventListener("input", applyFilters);
districtSelect.addEventListener("change", applyFilters);
daySelect.addEventListener("change", applyFilters);
categorySelect.addEventListener("change", applyFilters);
typeSelect.addEventListener("change", applyFilters);
priceSelect.addEventListener("change", applyFilters);

pickupCheckbox.addEventListener("change", applyFilters);
availableCheckbox.addEventListener("change", applyFilters);
favoritesOnlyCheckbox.addEventListener("change", applyFilters);

favToggleBtn.addEventListener("click", () => {
  favoritesOnlyCheckbox.checked = !favoritesOnlyCheckbox.checked;
  applyFilters();
});

resetFiltersBtn.addEventListener("click", () => {
  searchInput.value = "";
  ageInput.value = "";
  districtSelect.value = "";
  daySelect.value = "";
  categorySelect.value = "";
  typeSelect.value = "";
  priceSelect.value = "";
  pickupCheckbox.checked = false;
  availableCheckbox.checked = false;
  favoritesOnlyCheckbox.checked = false;
  applyFilters();
});

updateFavCounter();
applyFilters();
