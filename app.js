/* ==========================================================================
   The Flying Carbon Rescuer — app.js
   Core interface, 3D inspector bridge, product CTA preselect, mailto form.
   ========================================================================== */

import { AR_TEXT, EN_UI, PARTS_AR, BINDINGS, INQUIRY_LABELS_AR } from "./i18n.js";

const PARTS = [
  {
    id: "frame",
    order: 1,
    accent: "green",
    badge: "01 · Frame & Propulsion",
    title: "750 mm Carbon-Fiber / PLA Quad · 5–8 kg Payload Class",
    what: "750 mm carbon-fiber/PLA quadcopter frame with brushless motors, propellers, a 6S LiPo battery and BMS, sized for a 5–8 kg payload class.",
    why: "Carbon fiber / PLA gives high strength-to-weight for stable, low-vibration flight, and the 6S LiPo + BMS powers the payload safely. The airframe is sized around V4 payload mass.",
    note: "750 mm quad · 5–8 kg payload class · 6S LiPo + BMS",
  },
  {
    id: "mof",
    order: 2,
    accent: "sky",
    badge: "02 · Biogenic Capture Core",
    title: "0.75 kg MOF Cartridge (ZIF-8 / HKUST-1 fallback)",
    what: "0.75 kg MOF cartridge in the capture chamber, sized for 1,000–5,000 ppm biogenic CO₂ intake at compost, manure and soil-boundary air.",
    why: "Porous MOFs concentrate CO₂ in a compact payload. Base plan: 20 g CO₂/cycle (range 8–37 g); 100 g/cycle is a stretch target pending lab TGA. ZIF-8 (synthesized 28 Dec 2026) is the primary candidate; HKUST-1 is the blue comparator and fallback.",
    note: "20 g/cycle base · 100 g/cycle stretch target pending TGA · ZIF-8 (synthesized 28 Dec 2026) / HKUST-1 fallback",
  },
  {
    id: "fan",
    order: 3,
    accent: "sky",
    badge: "03 · Airflow",
    title: "Propeller-Wash Venturi Intake",
    what: "Venturi intake that uses rotor propeller wash to draw biogenic air through the 0.75 kg MOF cartridge.",
    why: "V4 drops the heavy high-static fan; rotor downwash moves air through a venturi with less mass and less power draw.",
    note: "V4: propeller-wash venturi intake — no heavy high-static fan",
  },
  {
    id: "coil",
    order: 4,
    accent: "sky",
    badge: "04 · Thermal Desorption",
    title: "Low-Power Photothermal / Resistive Desorption Sleeve",
    what: "Low-power photothermal/resistive heating sleeve wrapped around the 0.75 kg MOF cartridge.",
    why: "Releases captured CO₂ with far less mass and power than a heavy copper coil; temperature sensing supports Wh/g energy measurement and helps prevent overheating.",
    note: "V4: low-power photothermal/resistive sleeve — no heavy copper coil",
  },
  {
    id: "water",
    order: 5,
    accent: "sky",
    badge: "05 · Tanks & Nozzles",
    title: "Twin 1.5 L Saddle Tanks & Coarse Downwash Nozzles",
    what: "Two 1.5 L saddle tanks (3 bar vessel) feeding two coarse centrifugal nozzles with VMD 200–300 µm, gated by a belly ultrasonic/LiDAR ≤1 m interlock.",
    why: "Scaled-DJI spraying architecture puts coarse droplets into rotor downwash for local soil delivery, while the altitude interlock keeps dosing close to the ground. The bulky Peltier condenser is removed in V4.",
    note: "Twin 1.5 L @ 3 bar · 2 coarse nozzles, VMD 200–300 µm · ≤1 m interlock",
  },
  {
    id: "reactor",
    order: 6,
    accent: "sky",
    badge: "06 · Reaction & Storage",
    title: "Carbonic-Acid Micro-Reactor",
    what: "3 L carbonic-acid micro-reactor operating at 3 bar with a pH sensor.",
    why: "Dissolves desorbed CO₂ into a measured carbonic-acid dose—12.6 g CO₂ delivered/cycle on the base model—and logs solution pH before agricultural application.",
    note: "3 L @ 3 bar · 12.6 g delivered/cycle base · pH sensor",
  },
  {
    id: "agriculture",
    order: 7,
    accent: "green",
    badge: "07 · Precision Dosing",
    title: "SeedPod Dispenser (Legume + Rhizobium Hydrogel)",
    what: "SeedPod dispenser that drops legume + Rhizobium hydrogel capsules into the mapped soil hotspot—200 capsules per feddan.",
    why: "Pairs carbonic-acid soil conditioning with legumes and Rhizobium nitrogen-fixing bacteria in one pass, targeting micro-local root zones instead of broadcasting.",
    note: "200 legume/Rhizobium hydrogel capsules per feddan",
  },
  {
    id: "control",
    order: 8,
    accent: "green",
    badge: "08 · Avionics & Sensing",
    title: "Sealed ESP32 / PCB Bay & Sensors",
    what: "Sealed ESP32/PCB sensing bay with an NDIR CO₂ sensor (0–10,000 ppm), DHT22, pH/EC/moisture sensing and a camera.",
    why: "Acts as the avionics brain—automating capture/desorption cycles, logging CO₂ ppm, energy and soil indicators, and guiding precision treatment during controlled validation.",
    note: "NDIR 0–10,000 ppm · DHT22 · pH/EC/moisture · camera",
  },
  {
    id: "solar",
    order: 9,
    accent: "green",
    badge: "09 · Auxiliary Energy",
    title: "2 × 30 W Flush Top Solar Panels",
    what: "Two 30 W flush-mounted photovoltaic panels on top of the airframe.",
    why: "Battery/heater assist only—never lift. Energy is measured against payload mass and power demand rather than assumed to power flight.",
    note: "2 × 30 W flush top panels · battery/heater assist only, never lift",
  },
  {
    id: "soil",
    order: 10,
    accent: "green",
    badge: "10 · Field Sensing",
    title: "Soil Probe & Camera Pod",
    what: "Bottom-mounted soil probe and camera pod for hotspot mapping and before/after proof.",
    why: "Records pH, EC and moisture plus visual before/after evidence so each cycle can be validated against bypass controls.",
    note: "Hotspot mapping · before/after proof (pH, EC, moisture)",
  },
];

const PART_BY_ID = new Map(PARTS.map((part) => [part.id, part]));
const RECIPIENT_EMAIL = "joenasr.business@gmail.com";
const PARTNER_EMAIL = "jojo.magog10@gmail.com";
const INQUIRY_VALUES = new Set([
  "Early-Stage Investment / Pre-Seed",
  "Agricultural Pilot / Monitoring",
  "Soil Sensor Kit / Hardware",
  "R&D Partnership / Lab Validation",
  "Lab / Synthesis Collaboration",
  "Manufacturing / Electronics Partner",
  "General Inquiry",
]);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- Small helpers ---------- */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const pad2 = (number) => String(number).padStart(2, "0");

const announcer = document.createElement("div");
announcer.className = "visually-hidden";
announcer.setAttribute("role", "status");
announcer.setAttribute("aria-live", "polite");
document.body.appendChild(announcer);
let announceTimer = 0;
function announce(message) {
  window.clearTimeout(announceTimer);
  announcer.textContent = "";
  announceTimer = window.setTimeout(() => {
    announcer.textContent = message;
  }, 40);
}

/* ==========================================================================
   Language state, dictionary lookup, static bindings and switcher
   ========================================================================== */

const LANG_STORAGE_KEY = "fcr_lang";
const languageListeners = new Set();
const missingKeys = new Set();

function readInitialLanguage() {
  const rootLang = document.documentElement.dataset.lang;
  if (rootLang === "ar" || rootLang === "en") return rootLang;
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === "ar" || stored === "en") return stored;
  } catch (error) {
    /* localStorage may be unavailable in private or restricted contexts. */
  }
  return "en";
}

let currentLang = readInitialLanguage();

function onLanguageChange(listener) {
  languageListeners.add(listener);
  return () => languageListeners.delete(listener);
}

function warnMissingKey(key) {
  if (missingKeys.has(key)) return;
  missingKeys.add(key);
  console.warn(`[i18n] Missing translation for "${key}".`);
}

function t(key, vars) {
  const primary = currentLang === "ar" ? AR_TEXT : EN_UI;
  const fallback = currentLang === "ar" ? EN_UI : AR_TEXT;
  let value = primary[key];
  if (value == null) {
    warnMissingKey(`${currentLang}:${key}`);
    value = fallback[key];
  }
  if (value == null) return key;
  if (!vars) return value;
  return value.replace(/\{(\w+)\}/g, (match, name) => (vars[name] != null ? String(vars[name]) : ""));
}

const inquiryLabel = (value) => (currentLang === "ar" ? INQUIRY_LABELS_AR[value] || value : value);

/* ---------- Static bindings: snapshot English, apply Arabic ---------- */

const bindingSnapshots = new Map();

function collectBindings() {
  BINDINGS.forEach((binding) => {
    const elements = binding.all ? $$(binding.sel) : [$(binding.sel)].filter(Boolean);
    if (!elements.length) {
      console.warn(`[i18n] Binding selector not found: ${binding.sel}`);
      return;
    }
    const keys = binding.keys || elements.map(() => binding.key);
    elements.forEach((element, index) => {
      const key = keys[index] || binding.key;
      if (!key) {
        console.warn(`[i18n] Missing binding key for: ${binding.sel} [${index}]`);
        return;
      }
      let snapshot = bindingSnapshots.get(element);
      if (!snapshot) {
        snapshot = { html: element.innerHTML, attrs: new Map(), firstText: null };
        bindingSnapshots.set(element, snapshot);
      }
      if (binding.firstText && snapshot.firstText == null) {
        snapshot.firstText = getFirstText(element);
      }
      if (binding.attr) snapshot.attrs.set(binding.attr, element.getAttribute(binding.attr));
    });
  });
}

function getFirstText(element) {
  for (const node of element.childNodes) {
    if (node.nodeType === 3 && node.nodeValue.trim()) return node.nodeValue.trim();
  }
  return element.textContent.trim();
}

function setFirstText(element, value) {
  for (const node of element.childNodes) {
    if (node.nodeType === 3 && node.nodeValue.trim()) {
      const leading = node.nodeValue.match(/^\s*/)[0];
      const trailing = node.nodeValue.match(/\s*$/)[0];
      node.nodeValue = `${leading}${value}${trailing}`;
      return;
    }
  }
  element.textContent = value;
}

function applyBindings(lang) {
  BINDINGS.forEach((binding) => {
    const elements = binding.all ? $$(binding.sel) : [$(binding.sel)].filter(Boolean);
    const keys = binding.keys || elements.map(() => binding.key);
    elements.forEach((element, index) => {
      const key = keys[index] || binding.key;
      if (!key) return;
      const snapshot = bindingSnapshots.get(element);
      if (!snapshot) return;

      if (lang === "en") {
        if (binding.attr) {
          const original = snapshot.attrs.get(binding.attr);
          if (original == null) element.removeAttribute(binding.attr);
          else element.setAttribute(binding.attr, original);
        } else if (binding.firstText) {
          // Restore only the text node so children with their own bindings
          // (e.g. the "(optional)" span) stay attached.
          if (snapshot.firstText != null) setFirstText(element, snapshot.firstText);
        } else {
          element.innerHTML = snapshot.html;
        }
        return;
      }

      const value = AR_TEXT[key];
      if (value == null) {
        warnMissingKey(key);
        return;
      }
      if (binding.attr) element.setAttribute(binding.attr, value);
      else if (binding.html) element.innerHTML = value;
      else if (binding.firstText) setFirstText(element, value);
      else element.textContent = value;
    });
  });
}

function updateLanguageControls() {
  $$(".lang-btn[data-lang]").forEach((button) => {
    const active = button.dataset.lang === currentLang;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  const toggle = $("#lang-toggle-mobile");
  if (toggle) {
    const targetLang = currentLang === "ar" ? "en" : "ar";
    toggle.dataset.langToggle = targetLang;
    toggle.setAttribute("aria-label", targetLang === "ar" ? t("lang.switchToAr") : t("lang.switchToEn"));
    const label = toggle.querySelector(".lang-toggle-label");
    if (label) {
      label.textContent = targetLang === "ar" ? "العربية" : "EN";
      label.setAttribute("lang", targetLang);
    }
  }

  const navToggle = $("#nav-toggle");
  if (navToggle) {
    const open = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-label", open ? t("nav.closeMenu") : t("nav.openMenu"));
  }
}

function setLanguage(lang, options = {}) {
  const next = lang === "ar" ? "ar" : "en";
  const { persist = true, notify = true } = options;
  currentLang = next;

  const root = document.documentElement;
  root.lang = next;
  root.dir = next === "ar" ? "rtl" : "ltr";
  root.dataset.lang = next;

  if (persist) {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch (error) {
      /* Persisting is best-effort only. */
    }
  }

  applyBindings(next);
  updateLanguageControls();
  languageListeners.forEach((listener) => listener(next));
  root.classList.remove("lang-loading");
  if (notify) announce(t("lang.changed"));
}

collectBindings();

/* ==========================================================================
   Header, mobile navigation, scroll state, scroll-spy
   ========================================================================== */

function initHeader() {
  const header = $("#site-header");
  const navToggle = $("#nav-toggle");
  const mobileMenu = $("#mobile-menu");
  const desktopQuery = window.matchMedia("(min-width: 1200px)");
  let ticking = false;

  const updateHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 8);
    ticking = false;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateHeader);
      }
    },
    { passive: true }
  );
  updateHeader();

  const isMenuOpen = () => navToggle.getAttribute("aria-expanded") === "true";
  const setMenu = (open) => {
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? t("nav.closeMenu") : t("nav.openMenu"));
    mobileMenu.hidden = !open;
    document.body.classList.toggle("nav-open", open);
  };

  navToggle.addEventListener("click", () => setMenu(!isMenuOpen()));
  mobileMenu.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("click", (event) => {
    if (isMenuOpen() && !event.target.closest("#site-header")) setMenu(false);
  });
  desktopQuery.addEventListener("change", (event) => {
    if (event.matches) setMenu(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isMenuOpen()) {
      setMenu(false);
      navToggle.focus();
    }
  });

  // Scroll-spy: highlight the current section in the header nav.
  const navLinks = $$(".nav-link");
  const sections = $$("main section[id]");
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            const active = link.getAttribute("href") === `#${id}`;
            link.classList.toggle("is-active", active);
            if (active) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
    );
    sections.forEach((section) => spy.observe(section));
  }
}

/* ==========================================================================
   Language switcher controls (header segmented + mobile toggle + drawer)
   ========================================================================== */

function initLanguageControls() {
  $$(".lang-btn[data-lang]").forEach((button) => {
    button.addEventListener("click", () => {
      const next = button.dataset.lang === "ar" ? "ar" : "en";
      if (next === currentLang) return;
      setLanguage(next);
    });
  });

  const mobileToggle = $("#lang-toggle-mobile");
  if (mobileToggle) {
    mobileToggle.addEventListener("click", () => {
      setLanguage(currentLang === "ar" ? "en" : "ar");
    });
  }
}

/* ==========================================================================
   Scroll reveal
   ========================================================================== */

function initReveal() {
  if (!("IntersectionObserver" in window)) return;
  let revealObserver = null;

  const disconnect = () => {
    if (revealObserver) {
      revealObserver.disconnect();
      revealObserver = null;
    }
    $$(".reveal-pending").forEach((element) => element.classList.remove("reveal-pending"));
  };

  const connect = () => {
    if (reduceMotion.matches) return;
    revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.remove("reveal-pending");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -7% 0px", threshold: 0.08 }
    );
    $$("[data-reveal]").forEach((element) => {
      const rect = element.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.94) {
        element.classList.add("reveal-pending");
        revealObserver.observe(element);
      }
    });
  };

  connect();
  reduceMotion.addEventListener("change", (event) => {
    if (event.matches) disconnect();
    else connect();
  });
}

/* ==========================================================================
   Inspector UI (pills, prev/next, panel transition) + 3D bridge
   ========================================================================== */

function initInspector() {
  const shell = $(".inspector-shell");
  const canvas = $("#drone-canvas");
  const canvasWrap = $("#canvas-wrap");
  const loader = $("#canvas-loader");
  const fallback = $("#canvas-fallback");
  const statusLabel = $("#viewer-status-label");
  const autoRotateBtn = $("#auto-rotate-btn");
  const autoRotateState = $("#auto-rotate-state");
  const resetViewBtn = $("#reset-view-btn");
  const content = $("#inspector-content");
  const badge = $("#inspector-badge");
  const title = $("#inspector-title");
  const what = $("#inspector-what");
  const why = $("#inspector-why");
  const noteValue = $("#inspector-note-value");
  const counter = $("#inspector-counter");
  const pills = $$(".part-pill", shell);
  const prevBtn = $("#prev-part-btn");
  const nextBtn = $("#next-part-btn");

  const state = {
    selectedId: "mof",
    activeId: "mof",
    drone: null,
    droneUnavailable: false,
  };

  let swapTimer = 0;
  let focusTimer = 0;
  let highlightTimer = 0;
  let viewerFallback = false;

  /* ---------- Inspector panel ---------- */

  // Arabic inspector records override the English fields; accent/order stay.
  const localizedPart = (part) => {
    if (currentLang !== "ar") return part;
    const translated = PARTS_AR[part.id];
    if (!translated) {
      warnMissingKey(`parts.${part.id}`);
      return part;
    }
    return { ...part, ...translated };
  };

  const applyInspector = (part) => {
    const copy = localizedPart(part);
    badge.textContent = copy.badge;
    badge.dataset.accent = copy.accent;
    title.textContent = copy.title;
    what.textContent = copy.what;
    why.textContent = copy.why;
    noteValue.textContent = copy.note;
    counter.textContent = `${pad2(copy.order)} / ${pad2(PARTS.length)}`;
  };

  // Keep the viewer status line truthful in both languages (normal vs fallback).
  const syncViewerStatus = () => {
    if (viewerFallback) {
      statusLabel.textContent = t("viewer.fallbackStatus");
    } else if (currentLang === "ar") {
      statusLabel.textContent = t("viewer.status");
    } else {
      statusLabel.textContent = "3D concept model · V2 payload";
    }
  };

  const syncPills = (partId) => {
    pills.forEach((pill) => {
      pill.setAttribute("aria-pressed", String(pill.dataset.part === partId));
    });
  };

  const renderPart = (partId, source = "click") => {
    const part = PART_BY_ID.get(partId) || PART_BY_ID.get(state.selectedId) || PARTS[0];
    syncPills(part.id);
    state.activeId = part.id;

    const liveMode = source === "hover" ? "off" : "polite";
    content.setAttribute("aria-live", liveMode);

    window.clearTimeout(swapTimer);
    const instant = source === "init" || reduceMotion.matches;
    if (instant) {
      content.classList.remove("is-swapping");
      applyInspector(part);
      return;
    }

    content.classList.add("is-swapping");
    swapTimer = window.setTimeout(() => {
      applyInspector(part);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => content.classList.remove("is-swapping"));
      });
    }, 130);
  };

  /* drand3d calls this on hover, click, leave and init. */
  const handle3DSelect = (partId, meta = {}) => {
    if (meta.lockedId && PART_BY_ID.has(meta.lockedId)) state.selectedId = meta.lockedId;
    if (partId && PART_BY_ID.has(partId)) state.activeId = partId;
    renderPart(state.activeId, meta.source || "click");
  };

  const updateAutoRotateUI = (enabled) => {
    const on = Boolean(enabled) && !reduceMotion.matches;
    autoRotateBtn.setAttribute("aria-pressed", String(on));
    autoRotateState.textContent = on ? t("viewer.autoOn") : t("viewer.autoOff");
  };

  const applyMotionPreference = () => {
    if (!state.drone) return;
    autoRotateBtn.disabled = reduceMotion.matches;
    if (reduceMotion.matches) updateAutoRotateUI(false);
    autoRotateBtn.title = reduceMotion.matches ? t("viewer.autoPausedTitle") : "";
  };

  const lockPart = (partId) => {
    const part = PART_BY_ID.get(partId);
    if (!part) return;
    state.selectedId = part.id;
    state.activeId = part.id;
    if (state.drone) {
      // The 3D controller updates its own state, camera and calls handle3DSelect.
      state.drone.selectPart(part.id);
    } else {
      renderPart(part.id, "click");
    }
  };

  /* ---------- Initial UI ---------- */

  renderPart("mof", "init");

  pills.forEach((pill) => {
    pill.addEventListener("click", () => lockPart(pill.dataset.part));
  });

  const stepPart = (direction) => {
    const currentIndex = PARTS.findIndex((part) => part.id === state.selectedId);
    const nextIndex = (currentIndex + direction + PARTS.length) % PARTS.length;
    lockPart(PARTS[nextIndex].id);
  };
  prevBtn.addEventListener("click", () => stepPart(-1));
  nextBtn.addEventListener("click", () => stepPart(1));

  autoRotateBtn.addEventListener("click", () => {
    if (!state.drone) return;
    const next = autoRotateBtn.getAttribute("aria-pressed") !== "true";
    state.drone.setAutoRotate(next);
    applyMotionPreference();
  });

  resetViewBtn.addEventListener("click", () => {
    if (state.drone) {
      state.drone.resetView();
      announce(t("viewer.resetAnnounce"));
    }
  });

  reduceMotion.addEventListener("change", () => {
    applyMotionPreference();
    if (state.drone) state.drone.setAutoRotate(!reduceMotion.matches && autoRotateBtn.getAttribute("aria-pressed") === "true");
  });

  /* ---------- Product CTA pre-select ---------- */

  const selectInquiry = (value) => {
    const select = $("#inquiry-type");
    const formWrap = $("#contact-form-wrap");
    if (!select || !INQUIRY_VALUES.has(value)) return;

    select.value = value;
    clearFieldError(select);
    hideFormStatus();

    formWrap.classList.remove("is-highlighted");
    // Force a reflow so the highlight can be re-triggered on repeat clicks.
    void formWrap.offsetWidth;
    formWrap.classList.add("is-highlighted");

    const contact = $("#contact");
    if (contact) {
      contact.scrollIntoView({
        behavior: reduceMotion.matches ? "auto" : "smooth",
        block: "start",
      });
    }

    window.clearTimeout(highlightTimer);
    highlightTimer = window.setTimeout(() => formWrap.classList.remove("is-highlighted"), 2800);

    window.clearTimeout(focusTimer);
    focusTimer = window.setTimeout(
      () => {
        select.focus({ preventScroll: true });
        announce(t("cta.inquirySet", { inquiry: inquiryLabel(value) }));
      },
      reduceMotion.matches ? 80 : 650
    );
  };

  /* ---------- 3D scene ---------- */

  const enterFallback = (reason) => {
    if (reason) console.warn("[The Flying Carbon Rescuer] 3D inspector unavailable:", reason);
    state.drone = null;
    state.droneUnavailable = true;
    viewerFallback = true;
    canvasWrap.classList.add("is-fallback");
    canvasWrap.removeAttribute("aria-busy");
    fallback.hidden = false;
    loader.hidden = true;
    canvas.setAttribute("aria-hidden", "true");
    autoRotateBtn.disabled = true;
    resetViewBtn.disabled = true;
    updateAutoRotateUI(false);
    syncViewerStatus();
  };

  const init3D = async () => {
    loader.hidden = false;
    canvasWrap.setAttribute("aria-busy", "true");
    try {
      const module = await import("./drone3d.js");
      if (typeof module.initDrone3D !== "function") {
        throw new Error("drone3d.js did not export initDrone3D().");
      }
      state.drone = module.initDrone3D({
        canvas,
        onSelect: handle3DSelect,
        onAutoRotateChange: updateAutoRotateUI,
      });
      if (!state.drone) throw new Error("The 3D controller could not be created.");
      loader.hidden = true;
      canvasWrap.removeAttribute("aria-busy");
      applyMotionPreference();
      if (state.selectedId !== "mof") state.drone.selectPart(state.selectedId);
    } catch (error) {
      enterFallback(error);
    }
  };

  /* ---------- Form helpers shared with selectInquiry ---------- */

  function fieldErrorElement(field) {
    const id = field.getAttribute("aria-describedby");
    return id ? document.getElementById(id) : null;
  }

  function setFieldError(field, message) {
    const error = fieldErrorElement(field);
    field.setAttribute("aria-invalid", "true");
    if (error) {
      error.textContent = message;
      error.classList.add("is-visible");
    }
  }

  function clearFieldError(field) {
    const error = fieldErrorElement(field);
    field.removeAttribute("aria-invalid");
    if (error) {
      error.textContent = "";
      error.classList.remove("is-visible");
    }
  }

  function validateField(field) {
    const value = field.value.trim();
    let message = "";
    switch (field.id) {
      case "name":
        if (!value) message = t("form.errorNameRequired");
        else if (value.length < 2) message = t("form.errorNameShort");
        break;
      case "email":
        if (!value) message = t("form.errorEmailRequired");
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) message = t("form.errorEmailInvalid");
        break;
      case "inquiry-type":
        if (!field.value) message = t("form.errorInquiryRequired");
        break;
      case "message":
        if (!value) message = t("form.errorMessageRequired");
        else if (value.length < 10) message = t("form.errorMessageShort");
        break;
      default:
        break;
    }
    if (message) {
      setFieldError(field, message);
      return false;
    }
    clearFieldError(field);
    return true;
  }

  /* ---------- Contact form: validation + mailto ---------- */

  const form = $("#contact-form");
  const status = $("#form-status");
  const statusText = $("#form-status-text");
  const statusActions = $("#form-status-actions");
  const copyBtn = $("#copy-inquiry-btn");
  const fields = [$("#name"), $("#email"), $("#organization"), $("#inquiry-type"), $("#message")];
  const requiredFields = [$("#name"), $("#email"), $("#inquiry-type"), $("#message")];
  let lastInquiryText = "";
  let copyResetTimer = 0;
  let copyFeedback = "idle"; // "idle" | "copied" | "unavailable"
  let formStatusState = null; // { kind: "error" } | { kind: "success", firstName, inquiryType }

  function showFormStatus(message, isError) {
    status.classList.add("is-visible");
    status.classList.toggle("is-error", Boolean(isError));
    statusText.textContent = message;
    statusActions.hidden = Boolean(isError) || !lastInquiryText;
  }

  function hideFormStatus() {
    if (!status) return;
    formStatusState = null;
    status.classList.remove("is-visible", "is-error");
    statusText.textContent = "";
    statusActions.hidden = true;
  }

  function renderFormStatus() {
    if (!formStatusState) return;
    if (formStatusState.kind === "error") {
      showFormStatus(t("form.errorSummary"), true);
      return;
    }
    showFormStatus(
      t("form.success", {
        name: formStatusState.firstName,
        inquiry: inquiryLabel(formStatusState.inquiryType),
      }),
      false
    );
  }

  function syncCopyBtn() {
    copyBtn.textContent =
      copyFeedback === "copied"
        ? t("form.copyCopied")
        : copyFeedback === "unavailable"
          ? t("form.copyUnavailable")
          : t("form.copyBtn");
  }

  if (form) {
    form.noValidate = true;

    requiredFields.forEach((field) => {
      field.addEventListener("blur", () => {
        if (field.value.trim() || field.getAttribute("aria-invalid") === "true") validateField(field);
      });
      field.addEventListener("input", () => {
        if (field.getAttribute("aria-invalid") === "true") validateField(field);
        if (status.classList.contains("is-error")) hideFormStatus();
      });
      field.addEventListener("change", () => {
        if (field.getAttribute("aria-invalid") === "true") validateField(field);
      });
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const invalidFields = requiredFields.filter((field) => !validateField(field));

      if (invalidFields.length) {
        lastInquiryText = "";
        formStatusState = { kind: "error" };
        showFormStatus(t("form.errorSummary"), true);
        invalidFields[0].focus();
        return;
      }

      const name = $("#name").value.trim();
      const email = $("#email").value.trim();
      const organization = $("#organization").value.trim();
      const inquiryType = $("#inquiry-type").value;
      const message = $("#message").value.trim();
      const firstName = name.split(/\s+/)[0];
      const inquiryText = inquiryLabel(inquiryType);

      const subject = t("form.mailtoSubject", { inquiry: inquiryText, name });
      const bodyLines = [
        `${t("form.mailtoName")}: ${name}`,
        `${t("form.mailtoEmail")}: ${email}`,
        `${t("form.mailtoOrg")}: ${organization || t("form.mailtoNotProvided")}`,
        `${t("form.mailtoInquiry")}: ${inquiryText}`,
        "",
        `${t("form.mailtoMessage")}:`,
        message,
        "",
        "—",
        t("form.mailtoPrepared"),
      ];
      const body = bodyLines.join("\r\n");
      const mailto =
        `mailto:${RECIPIENT_EMAIL}` +
        `?cc=${encodeURIComponent(PARTNER_EMAIL)}` +
        `&subject=${encodeURIComponent(subject)}` +
        `&body=${encodeURIComponent(body)}`;

      lastInquiryText = [
        `${t("form.copyTo")}: ${RECIPIENT_EMAIL}`,
        `${t("form.copyCc")}: ${PARTNER_EMAIL}`,
        `${t("form.copySubject")}: ${subject}`,
        "",
        body,
      ].join("\r\n");

      formStatusState = { kind: "success", firstName, inquiryType };
      showFormStatus(t("form.success", { name: firstName, inquiry: inquiryText }), false);
      window.location.href = mailto;
      status.focus({ preventScroll: false });
      announce(t("form.announceSuccess", { inquiry: inquiryText }));
    });

    copyBtn.addEventListener("click", async () => {
      if (!lastInquiryText) return;
      window.clearTimeout(copyResetTimer);
      let copied = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(lastInquiryText);
          copied = true;
        }
      } catch (error) {
        copied = false;
      }
      if (!copied) {
        const helper = document.createElement("textarea");
        helper.value = lastInquiryText;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.top = "0";
        helper.style.left = "-9999px";
        document.body.appendChild(helper);
        helper.select();
        try {
          copied = document.execCommand("copy");
        } catch (error) {
          copied = false;
        }
        helper.remove();
      }
      copyFeedback = copied ? "copied" : "unavailable";
      syncCopyBtn();
      copyResetTimer = window.setTimeout(() => {
        copyFeedback = "idle";
        syncCopyBtn();
      }, 2400);
    });
  }

  /* ---------- Product CTA menu ---------- */

  const ctaBtn = $("#product-cta-btn");
  const ctaMenu = $("#product-cta-menu");
  const ctaWrap = ctaBtn ? ctaBtn.closest(".product-cta-wrap") : null;
  const ctaOptions = ctaMenu ? $$('[role="menuitem"]', ctaMenu) : [];

  function setCtaMenu(open, moveFocus = false) {
    if (!ctaBtn || !ctaMenu) return;
    ctaMenu.hidden = !open;
    ctaBtn.setAttribute("aria-expanded", String(open));
    if (open && moveFocus) {
      window.requestAnimationFrame(() => ctaOptions[0] && ctaOptions[0].focus());
    }
  }

  if (ctaBtn && ctaMenu && ctaWrap) {
    ctaBtn.addEventListener("click", () => {
      const willOpen = ctaMenu.hidden;
      setCtaMenu(willOpen, willOpen);
    });
    ctaBtn.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setCtaMenu(true, true);
      }
    });
    ctaMenu.addEventListener("keydown", (event) => {
      const currentIndex = ctaOptions.indexOf(document.activeElement);
      if (event.key === "ArrowDown") {
        event.preventDefault();
        ctaOptions[(currentIndex + 1 + ctaOptions.length) % ctaOptions.length].focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        ctaOptions[(currentIndex - 1 + ctaOptions.length) % ctaOptions.length].focus();
      } else if (event.key === "Home") {
        event.preventDefault();
        ctaOptions[0].focus();
      } else if (event.key === "End") {
        event.preventDefault();
        ctaOptions[ctaOptions.length - 1].focus();
      } else if (event.key === "Tab") {
        setCtaMenu(false);
      }
    });
    ctaMenu.addEventListener("click", (event) => {
      const option = event.target.closest("[data-inquiry]");
      if (!option) return;
      setCtaMenu(false);
      selectInquiry(option.dataset.inquiry);
    });
    document.addEventListener("click", (event) => {
      if (!ctaWrap.contains(event.target) && !ctaMenu.hidden) setCtaMenu(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !ctaMenu.hidden) {
        setCtaMenu(false);
        ctaBtn.focus();
      }
    });
  }

  /* ---------- Re-render dynamic UI when the language changes ---------- */

  onLanguageChange(() => {
    // Preserve the selected part and re-render its inspector copy in the new language.
    const shownPart = PART_BY_ID.get(state.activeId) || PART_BY_ID.get(state.selectedId) || PARTS[0];
    applyInspector(shownPart);
    updateAutoRotateUI(autoRotateBtn.getAttribute("aria-pressed") === "true");
    applyMotionPreference();
    syncViewerStatus();

    requiredFields.forEach((field) => {
      if (field.getAttribute("aria-invalid") === "true") validateField(field);
    });
    renderFormStatus();
    syncCopyBtn();
  });

  /* ---------- Kick off the 3D module ---------- */
  init3D();
}

/* ==========================================================================
   Journey photo gallery and lightbox
   ========================================================================== */

function initLightbox() {
  const dialog = $("#photo-lightbox");
  const triggers = $$(".gallery-trigger");
  if (!dialog || !triggers.length) return;

  const figure = $(".lightbox-figure", dialog);
  const image = $(".lightbox-img", dialog);
  const caption = $(".lightbox-caption", dialog);
  const counter = $(".lightbox-counter", dialog);
  const closeBtn = $(".lightbox-close", dialog);
  const prevBtn = $(".lightbox-nav--prev", dialog);
  const nextBtn = $(".lightbox-nav--next", dialog);
  const items = $$(".gallery-item");
  let currentIndex = 0;
  let lastTrigger = null;

  const updateCounter = () => {
    if (!counter) return;
    counter.textContent = t("lightbox.counter", { current: currentIndex + 1, total: triggers.length });
  };

  const show = (index) => {
    currentIndex = (index + triggers.length) % triggers.length;
    const trigger = triggers[currentIndex];
    const item = items[currentIndex] || (trigger && trigger.closest(".gallery-item"));
    const source = item ? item.querySelector("img") : null;
    const sourceCaption = item ? item.querySelector(".gallery-caption") : null;
    if (!item || !image) return;

    figure.classList.toggle("is-missing", item.classList.contains("is-missing"));
    if (item.classList.contains("is-missing") || !source) {
      image.removeAttribute("src");
      image.alt = "";
    } else {
      image.src = source.currentSrc || source.getAttribute("src");
      image.alt = source.alt;
    }
    if (caption) caption.textContent = sourceCaption ? sourceCaption.textContent : "";
    updateCounter();
  };

  const finishClose = () => {
    document.documentElement.classList.remove("lightbox-open");
    const target = lastTrigger;
    lastTrigger = null;
    if (target && document.contains(target)) target.focus();
  };

  const close = () => {
    if (!dialog.hasAttribute("open")) return;
    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
      finishClose();
    }
  };

  const open = (index, trigger) => {
    lastTrigger = trigger || document.activeElement;
    show(index);
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    document.documentElement.classList.add("lightbox-open");
    if (closeBtn) closeBtn.focus();
  };

  triggers.forEach((trigger, index) => {
    trigger.addEventListener("click", () => open(index, trigger));
    const item = trigger.closest(".gallery-item");
    const img = item ? item.querySelector("img") : null;
    if (!img) return;
    const markMissing = () => item.classList.add("is-missing");
    if (img.complete && img.naturalWidth === 0) markMissing();
    img.addEventListener("error", markMissing);
    img.addEventListener("load", () => {
      if (img.naturalWidth > 0) item.classList.remove("is-missing");
    });
  });

  if (image) {
    image.addEventListener("error", () => figure && figure.classList.add("is-missing"));
    image.addEventListener("load", () => figure && figure.classList.remove("is-missing"));
  }

  if (closeBtn) closeBtn.addEventListener("click", close);
  if (prevBtn) prevBtn.addEventListener("click", () => show(currentIndex - 1));
  if (nextBtn) nextBtn.addEventListener("click", () => show(currentIndex + 1));

  // Clicking the dark backdrop (dialog, figure padding or empty stage) closes.
  dialog.addEventListener("click", (event) => {
    const target = event.target;
    if (target === dialog || target === figure || (target.classList && target.classList.contains("lightbox-stage"))) close();
  });

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const rtl = document.documentElement.dir === "rtl";
      const forward = (event.key === "ArrowRight") !== rtl;
      event.preventDefault();
      show(currentIndex + (forward ? 1 : -1));
    }
  });

  dialog.addEventListener("close", finishClose);

  onLanguageChange(() => {
    if (dialog.hasAttribute("open")) show(currentIndex);
  });
}

/* ==========================================================================
   Lab / team figure fallbacks (img error → calm "Photo unavailable" state)
   ========================================================================== */

function initImageFallbacks() {
  $$("[data-fallback-figure]").forEach((figure) => {
    const img = figure.querySelector("img");
    if (!img) return;
    const markMissing = () => figure.classList.add("is-missing");
    const markLoaded = () => figure.classList.remove("is-missing");
    if (img.complete && img.naturalWidth === 0) markMissing();
    img.addEventListener("error", markMissing);
    img.addEventListener("load", () => {
      if (img.naturalWidth > 0) markLoaded();
    });
  });
}

/* ==========================================================================
   Boot
   ========================================================================== */

initHeader();
initReveal();
initInspector();
initLanguageControls();
initLightbox();
initImageFallbacks();

// Apply the initial language (English unless Arabic was stored) without
// re-persisting or announcing. Static bindings are restored/applied here and
// the inspector listener re-renders its current part in the active language.
setLanguage(currentLang, { persist: false, notify: false });
