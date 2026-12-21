# The Flying Carbon Rescuer — ISEF 2027 Project Website

A static, single-page website presenting **The Flying Carbon Rescuer**: a mobile atmospheric CO₂ capture and soil-restoration engineering system (ISEF 2027, Aswan, Egypt). It includes an interactive procedural 3D inspector of the ten subsystems, the problem statement, the current product and partnership cards, a five-track product and technology roadmap, how the system works, the business model and market, an illustrative financial plan and pre-seed allocation, the 2025-onwards team story, and an email-based inquiry form.

Built with semantic HTML5, modern CSS and vanilla JavaScript only. Three.js r160 is loaded from a CDN via an ES module import map. There is **no framework, no bundler and no build step**.

> **Important — concept visualization.** All renders, schematics and views of the interactive 3D model on this site are concept engineering visualizations of a proposed design. The aircraft has not been flown or flight-certified, and no performance, capture-efficiency, revenue or award claims are made beyond what is documented in the supplied project materials.

---

## 1. Files

| Path | Purpose |
| --- | --- |
| `index.html` | The whole page: semantic markup, inline SVG icons, import map, metadata and the header/mobile language controls. English copy stays in the markup as the source text. |
| `styles.css` | Design tokens, layout, responsive rules, animations, `prefers-reduced-motion` handling, the language switcher, Arabic typography (`IBM Plex Sans Arabic`) and `[dir="rtl"]` layout rules. |
| `app.js` | Navigation, scroll-spy, reveal animations, the 3D inspector UI, contact-form validation, `mailto:` hand-off and copy fallback, plus the language controller (applies dictionary bindings and re-renders dynamic UI). Imported as an ES module. |
| `i18n.js` | English / Egyptian Arabic (`ar-EG`) copy: `AR_TEXT`, `EN_UI`, the ten localized part records (`PARTS_AR`), inquiry-type labels (`INQUIRY_LABELS_AR`) and the declarative `BINDINGS` list that maps page elements to dictionary keys. Imported by `app.js`. |
| `drone3d.js` | The procedural Three.js drone model (ten part groups), orbit controls, hover/click part picking, camera transitions, teardown. Loaded dynamically by `app.js`. |
| `assets/logo.png` | Circular project logo mark (used in header, footer and as favicon / Apple touch icon). |
| `assets/hero-drone.png` | Concept render of the V2 quadcopter payload (hero figure and static viewer fallback image). |
| `assets/blueprint.png` | Internal subsystem schematic — retained on disk; the Concept Renders Gallery has been removed from the page, so it is no longer referenced by the UI. |
| `assets/cutaway.png` | Labeled payload cutaway — retained on disk; no longer referenced by the UI. |
| `assets/youssef.jpg` | Personal portrait of Youssef Nasr Ebrahim (holding red roses), placed beside his bio card in the Our Story team panel. |
| `assets/fair-certificates.jpg` | Journey gallery (2025) — Certificates of Appreciation and medals with Youssef, Joyce and their supervisor at the local science fair. |
| `assets/fair-presentation.jpg` | Journey gallery (2026) — Youssef and Joyce presenting the research booklet and methodology to a judge at the local fair qualification. |
| `assets/fair-team.jpg` | Journey gallery (2026) — Joyce, Youssef and their **friends** celebrating with a trophy and medals after winning and passing the local fair this year (friends, not project teammates). |
| `assets/colored-logo.png` | Full-colour source logo artwork. Retained for reference; not referenced by the page. |

Keep `index.html`, `styles.css`, `app.js`, `i18n.js`, `drone3d.js` and the `assets/` folder together in the same directory.

---

## 2. Contact details and placeholders

The contact form does not use a backend. On submit it validates the fields and opens the visitor's default email app with a prepared message. Email addresses are hard-coded in `index.html` and `app.js`:

| Placeholder | Value used | Where |
| --- | --- | --- |
| `[YOUSSEF_EMAIL]` | `joenasr.business@gmail.com` | `href="mailto:"` links, contact form action, `mailto:` recipient in `app.js`, “Email Youssef directly” action. |
| `[JOYCE_EMAIL]` | `jojo.magog10@gmail.com` | `mailto:` link in the contact card and the `cc` field in `app.js`. |

`app.js` quotes the inquiry type with `encodeURIComponent`, builds the subject from the visitor's name and inquiry type, and sets the body with the visitor's details. Lines beginning with `> ` in the body are intentional — they keep the pre-filled text readable in plain-text mail clients.

To change an address, search and replace the two addresses across `index.html` and `app.js`.

**mailto caveats:** the hand-off relies on the visitor having a desktop or mobile mail client configured. If none opens, the form still shows the confirmation panel with **Copy inquiry text** (copies the whole inquiry to the clipboard, with a manual-selection fallback) and **Email Youssef directly**. Nothing is stored, transmitted or logged by the site itself.

---

## 3. Preview locally

Do not open `index.html` by double-clicking it — ES module imports (`app.js`, `drone3d.js`, the Three.js import map) require HTTP.

From the project folder:

```bash
# Any of these works
python3 -m http.server 8000
python -m http.server 8000
npx serve .
```

Then open <http://localhost:8000/>.

- The 3D viewer downloads Three.js r160 from `unpkg.com` (see the import map in `index.html`), so an internet connection is needed the first time. Arabic mode also loads the **IBM Plex Sans Arabic** webfont (weights 400/500/600/700) from Google Fonts; if that request is blocked, the page falls back to the system Arabic font stack without breaking layout.
- If the CDN is blocked or WebGL is unavailable, the viewer swaps in an accessible fallback image and message, disables the 3D controls and still lets the part pills update the inspector text.
- To show the viewer on GitHub Pages, the CDN must be reachable from visitors' browsers; nothing is bundled locally.

### English / Arabic language mode

- The header has an accessible **EN / العربية** segmented switch on desktop (≥1100px) and a compact toggle on mobile; the mobile drawer also has a language row. Each control exposes its state (`aria-pressed` on the segmented buttons) and is keyboard operable.
- Switching updates `<html lang="en" dir="ltr">` or `<html lang="ar" dir="rtl">` (plus `data-lang`), swaps every visible string — including the 3D inspector titles, “What it does” / “Why we used it”, the ten part pills, CTA popover, form labels/placeholders/validation/success text, `mailto:` subject and body, the roadmap cards, business model, financial tables and disclaimer, story narrative/timeline, portrait caption, journey gallery captions/alts/aria-labels, lightbox labels, and the `<noscript>` message — and stores the choice in `localStorage` under **`fcr_lang`**.
- English is the default. Arabic is only shown on load if `fcr_lang` is already `"ar"`. A tiny inline script in `<head>` reads `fcr_lang` before first paint so the page does not flash English (it temporarily adds `lang-loading` to `<html>`, with a timeout fallback).
- All Arabic copy is written in professional Egyptian Arabic; technical terms stay in Latin (`CO₂`, `MOF`, `HKUST-1 / ZIF-8`, `Peltier`, `ESP32`, `Arduino`, `Wh/g`, `pH 5–6`, `Li-Po`, `BMS`, `Rhizobium`). Numeric ranges and phase labels use Unicode bidi isolates so they read in the intended order inside RTL text.
- Dynamic state survives a language switch: the currently selected 3D part stays selected and its inspector copy is re-rendered in the new language; the CTA popover still pre-selects the same inquiry type (the `<option>` `value`s stay stable in English while their visible labels are translated); visible form errors and the success panel are re-rendered too.
- RTL layout is handled with CSS logical properties plus a `[dir="rtl"]` override layer (header, drawer, grids, pills, form fields, tables, financial allocation bars, timeline, timeline line gradient, inspector Prev/Next and mirrored directional icons). The Three.js `<canvas>` is **not** mirrored or CSS-transformed, so pointer and touch coordinates keep matching the rendered model in both directions.

### Roadmap, business, financials and story sections

- **Concept Renders Gallery removed.** The old gallery markup, CSS and translation keys were deleted; `assets/blueprint.png` and `assets/cutaway.png` remain on disk but are no longer referenced. `assets/logo.png`, `assets/hero-drone.png` and `assets/youssef.jpg` are still used (header/footer/favicon, hero/fallback and Youssef's portrait beside his bio respectively), along with the three journey gallery photos (`fair-certificates.jpg`, `fair-presentation.jpg`, `fair-team.jpg`).
- **Product & Technology Roadmap (`#roadmap`).** Five track cards — FCR AgriScan, FCR SoilSense, FCR Intelligence, FCR Carbon and FCR Materials — each with its stage note, followed by the Technology Architecture note. The interactive 3D inspector and the V1 / V2 / Pilot cards remain in `#product`.
- **Business Model & Market (`#business`).** Practical-products-first strategy, six revenue streams, seven target customer groups, geographic ambition and the manufacturing strategy.
- **Financial Plan & Pre-Seed Funding (`#financials`).** The mandatory illustrative-planning disclaimer appears at the top, followed by the pricing table, prototype component note, 3-year forecast table and the eight-part EGP 6,000,000 pre-seed allocation with progress bars. Tables sit inside responsive horizontal scroll containers with `role="region"`, `tabindex="0"` and a translated `aria-label`, so keyboard users can focus and arrow-scroll them; the pricing table wraps to fit narrow phones, while the four-column forecast table scrolls sideways inside its container. The page itself never overflows at 390px.
- **Why FCR & Partnership Opportunities (`#why-fcr`).** Four differentiators and six partnership targets.
- **Our Story (`#story`).** Three-paragraph 2025-onwards narrative; the core project team is **Youssef Nasr Ebrahim & Joyce Magdy** only. `assets/youssef.jpg` sits beside Youssef's lead bio card as his personal portrait (caption/alt: “Youssef Nasr Ebrahim — Co-founder & Lead Researcher”; no fair caption). Both bios describe the students as **2nd Baccalaureate** students. Below the narrative is a three-photo **Journey gallery** (3 columns from 760px, 1 column on mobile): `fair-certificates.jpg` labeled **2025** (Certificates of Appreciation and medals with Youssef, Joyce and their supervisor), `fair-presentation.jpg` labeled **2026** (presenting the research booklet and methodology to a fair judge), and `fair-team.jpg` labeled **2026** (celebrating with **friends** after winning and passing the local fair — not project teammates). Every photo has a descriptive `alt`, a translated caption and opens in a keyboard-accessible lightbox. The four-milestone timeline separates 2025 (project start; local fair Certificates of Appreciation and medals), 2025–2026 (school lab experiments; Aswan University academic engagement), 2026 (local fair judge presentation, passing/winning the local fair, celebration with friends; engineering feasibility and V1 preparation) and 2027 (V1 ground validation, independent testing, ISEF 2027 Los Angeles).
- **Contact (`#contact`).** Updated partner-oriented intro and six inquiry types: Early-Stage Investment / Pre-Seed, Agricultural Pilot / Monitoring, Soil Sensor Kit / Hardware, R&D Partnership / Lab Validation, Manufacturing / Electronics Partner, and General Inquiry. The CTA still scrolls to Contact and pre-selects **Soil Sensor Kit / Hardware** for “Request V1 Validation Kit” and **Agricultural Pilot / Monitoring** for “Discuss a Pilot”; `<option>` values stay stable in English while Arabic translates only the visible labels.
- **Navigation.** Desktop, mobile and footer navigation now cover What It Is · Problem · Product · Roadmap · Financials · Story · Contact; the “Partner / Invest” CTA still points to `#contact`.
- **Journey photo lightbox.** Clicking or pressing `Enter` / `Space` on a gallery photo opens it in the native `<dialog id="photo-lightbox">` viewer. Clicking the backdrop or close button or pressing `Escape` closes it and returns focus to the photo button; the on-screen Previous / Next buttons and the `←` / `→` keys (direction-aware in RTL) cycle through the three photos. The caption is a polite live region, page scrolling locks while the viewer is open, missing images show a translated “Photo unavailable” fallback, and transitions respect `prefers-reduced-motion`.

> **Financial disclaimer.** All financial figures are preliminary internal business-planning estimates — not confirmed supplier quotations, sales, contracts, or audited financial results. Prices and forecasts are hypotheses and depend on specifications, manufacturing costs, customer research, pilot results, and commercial execution. FCR Carbon is research and engineering development only: no commercial carbon-removal performance claim should be made until independently measured and validated.

**Checking both languages locally:**

1. Open the site in English: `lang="en"`, `dir="ltr"`, the desktop switch shows **EN** active. In DevTools → Application → Local Storage, no `fcr_lang` entry exists until you switch.
2. Click **العربية** (or the mobile toggle): the page switches to `lang="ar"`, `dir="rtl"`, the URL does not change, all sections and the 3D inspector read in Arabic, and `fcr_lang` becomes `"ar"`.
3. Reload: Arabic persists with no English flash. Select a part, then switch to English and back — the same part stays selected and its text changes language.
4. Switch back to **EN**: the page returns to English and `fcr_lang` becomes `"en"`. To reset a visitor's saved preference, run `localStorage.removeItem('fcr_lang')` in the console and reload.
5. Test at 1440px and at 390px wide: no horizontal scrollbar in either direction; at 390px the header fits the brand, language toggle and menu button, and the drawer opens with its own language row in both languages.

To add or change copy, edit the dictionary and add/adjust the matching `BINDINGS` entry in `i18n.js`; `app.js` logs a console warning (`[i18n] …`) if a binding selector is missing or a key is undefined rather than silently showing an empty string.

### Import map (in `index.html`)

```html
<script type="importmap">
  {
    "imports": {
      "three": "https://unpkg.com/three@0.160.0/build/three.module.js",
      "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/"
    }
  }
</script>
```

Pinned to Three.js **0.160.0**; changing the version should be tested against `drone3d.js` and `app.js`.

---

## 4. Publish on GitHub Pages (browser only)

No build step is required and no command line is needed.

1. Sign in to GitHub and open the repository that will host the site (or create a new one).
2. Choose **Add file → Upload files**.
3. Drag in `index.html`, `styles.css`, `app.js`, `i18n.js`, `drone3d.js` and the `assets` folder. The page currently references `logo.png`, `hero-drone.png`, `youssef.jpg`, `fair-certificates.jpg`, `fair-presentation.jpg` and `fair-team.jpg`; keeping the other images in `assets/` (for example `blueprint.png`, `cutaway.png`) is harmless, and `colored-logo.png` is optional. Alternatively use **Add file → Create new file** and paste each text file.
4. Commit the changes to the branch you will publish from (for example `main`).
5. Open **Settings → Pages**.
6. Under **Build and deployment → Source**, choose **Deploy from a branch**.
7. Select the branch (e.g. `main`) and the folder `/ (root)`, then click **Save**.
8. Wait for the “Your site is live at …” message and open the URL.

Notes:

- All paths in the site are relative (`./styles.css`, `./assets/logo.png`, …), so the site works from a user/organisation page or a project sub-path without changes.
- If you later edit files in the browser, commit them through GitHub's editor; Pages redeploys automatically.
- Custom domains are configured under **Settings → Pages → Custom domain**. Update the `og:url` / `og:image` metadata in `index.html` if the canonical URL changes.

---

## 5. The 3D development inspector

The viewer is a **concept model built procedurally in code** — no downloaded 3D model files are used. The payload is assembled from ten groups, each tagged with a `partId`, matching the ten pills under the canvas:

| # | Part ID | Label |
| --- | --- | --- |
| 01 | `frame` | Frame & Propulsion |
| 02 | `mof` | MOF CO₂ Capture Bed |
| 03 | `fan` | Intake Fan & Filter |
| 04 | `coil` | Thermal Desorption Coil |
| 05 | `water` | Peltier Condenser & Water Reservoir |
| 06 | `reactor` | Carbonic-Acid Micro-Reactor |
| 07 | `agriculture` | Seed Dispenser & Sprayer |
| 08 | `control` | Control Board & Sensors |
| 09 | `solar` | Mini Solar Panels |
| 10 | `soil` | Soil Probe & Camera Pod |

How it behaves:

- **Product pills / Previous–Next buttons** select a subsystem, move the inspector text and glide the camera to a close-up view. Selecting a part turns auto-rotate off.
- **Hovering** a subsystem on desktop previews its label; **clicking** (or tapping on touch) locks the selection. Clicking empty space deselects the hover preview.
- **Drag** orbits, the **mouse wheel / pinch** zooms, and **Reset View** returns to the overview without changing the selected part.
- **Auto-Rotate** is on by default and switches off when the user interacts with the model. It is suppressed for visitors whose system requests reduced motion, and the LED/rotor/bubble animations are then held static.
- Rendering pauses while the viewer is off-screen or the tab is hidden. Keyboard users can drive the same state through the pills and buttons; the canvas carries an accessible label and instructions.
- `initDrone3D({ canvas, onSelect, onAutoRotateChange })` in `drone3d.js` returns `{ selectPart, setAutoRotate, resetView, getState, dispose }`. `app.js` wraps its dynamic `import()` in a `try/catch`, so a WebGL or network failure never breaks navigation, the contact form or the inspector text.

---

## 6. Accessibility and motion

- Semantic landmarks, a skip link, labelled form fields with inline errors linked by `aria-describedby`, live status regions, visible focus styles and a keyboard-operable menu, CTA popover, language switcher and inspector.
- Switching language updates the document language/direction for screen readers and keeps focus on the language control that was used. The language buttons are marked with their own `lang` attribute so English and Arabic labels are pronounced correctly, and the selected inspector part, auto-rotate label, viewer status line and any visible form errors/status are re-rendered in the active language.
- The mobile menu, the “Partner / Invest” popover and the journey photo lightbox manage focus, lock/close appropriately and respond to `Escape` / outside click; the lightbox uses the native `<dialog>` modal (focus trap and inert background) and returns focus to the photo that opened it. Gallery and lightbox images use `loading="lazy"` and show a visible fallback message if an image file is missing.
- `prefers-reduced-motion: reduce` disables smooth scrolling, reveal transitions, camera tweens, auto-rotation and continuous animation; the CSS media query also neutralises transitions and reveals any content waiting to animate in.
- If JavaScript fails to load, all page content and the fallback image remain visible and readable.

---

## 7. Project facts and disclaimer

- Event: **ISEF 2027**, Los Angeles · Team base: Aswan, Egypt.
- Current stage: **V1 ground validation**.
- Subsystems: ZIF-8/HKUST-1 MOF capture bed, thermal desorption coil, Peltier condensation into carbonic acid, micro-reactor, seed dispenser and sprayer, soil/camera probe, CO₂/pH/temperature sensing, ESP32/Arduino logging and small solar panels for auxiliary energy testing.
- All figures shown (e.g. prototype cost estimate range, illustrative pricing, 3-year forecast, pre-seed allocation percentages and ambient CO₂ context) come from the project's own supplied planning materials and are presented as estimates or context, not measured performance or confirmed financial results.
- **Concept Renders Gallery removed** from the page, CSS and i18n dictionary; the image files remain on disk but are not linked.
- **FCR Carbon honesty statement:** the carbon-capture track is research and engineering development; no commercial carbon-removal performance claim should be made until independently measured and validated.
- **Technology Architecture honesty statement:** the listed subsystems and materials are design considerations, not proof of a completed integrated system.

**Concept-visualization disclaimer:** Imagery and the 3D viewer illustrate an engineering concept. The system is not flight-tested, certified or commercially available. Building, flying and testing an aircraft of this kind requires appropriate supervision, permits and safety review. Performance claims are subject to laboratory validation.

**Financial disclaimer:** All financial figures are preliminary internal business-planning estimates — not confirmed supplier quotations, sales, contracts, or audited financial results. The EGP 6,000,000 pre-seed target is a planning proposal and should be revised after supplier quotations, prototype specifications, and customer validation.
