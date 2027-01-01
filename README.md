# The Flying Carbon Rescuer — ISEF 2027 Project Website

A static, single-page website presenting **The Flying Carbon Rescuer**: a closed-loop **biogenic** carbon capture and utilisation (CCU) and precision soil-restoration engineering concept (ISEF 2027, Aswan, Egypt). It captures biogenic CO₂ from farm sources (compost, manure and soil-boundary air at 1,000–5,000 ppm), desorbs it with low power, dissolves it into a carbonic-acid root-zone dose, and returns it to degraded soil hotspots through a Scaled-DJI coarse-downwash spray together with SeedPod legume + Rhizobium hydrogel capsules.

The page follows the 10-section pitch order and includes an interactive procedural 3D inspector of the ten subsystems, the problem statement, how the system works, research and lab evidence (ZIF-8 synthesis, 28 December 2026), product tiers and the five-track roadmap, the business model, market and prior art, the Master Financial Plan v4, the team story and journey, and an email-based inquiry form.

Built with semantic HTML5, modern CSS and vanilla JavaScript only. Three.js r160 is loaded from a CDN via an ES module import map. There is **no framework, no bundler and no build step**.

> **Important — prototype stage and concept visualization.** The project is at bench/laboratory validation stage: **no flight prototype has been built yet**. This is closed-loop **biogenic CCU, not atmospheric CDR**. All renders, schematics and views of the interactive 3D model on this site are concept engineering visualizations of a proposed design; the 3D geometry is a concept visualization, while the V4 field architecture is described in the inspector notes (Scaled-DJI twin saddle tanks, coarse downwash nozzles, no Peltier module). The aircraft has not been flown or flight-certified, and no carbon-credit, atmospheric-CDR or 99% removal claims are made.

---

## 1. Files

| Path | Purpose |
| --- | --- |
| `index.html` | The whole page: semantic markup, inline SVG icons, import map, metadata and the header/mobile language controls. English copy stays in the markup as the source text. |
| `styles.css` | Design tokens, layout, responsive rules, animations, `prefers-reduced-motion` handling, the language switcher, Arabic typography (`IBM Plex Sans Arabic`) and `[dir="rtl"]` layout rules. |
| `app.js` | Navigation, scroll-spy, reveal animations, the 3D inspector UI, contact-form validation, `mailto:` hand-off and copy fallback, image fallbacks, plus the language controller (applies dictionary bindings and re-renders dynamic UI). Imported as an ES module. |
| `i18n.js` | English / Egyptian Arabic (`ar-EG`) copy: `AR_TEXT`, `EN_UI`, the ten localized part records (`PARTS_AR`), inquiry-type labels (`INQUIRY_LABELS_AR`) and the declarative `BINDINGS` list that maps page elements to dictionary keys. Imported by `app.js`. |
| `drone3d.js` | The procedural Three.js drone model (ten part groups), orbit controls, hover/click part picking, camera transitions, teardown. Loaded dynamically by `app.js`. |
| `assets/logo.png` | Circular project logo mark (used in header, footer and as favicon / Apple touch icon). |
| `assets/hero-drone.png` | Concept render of the V2 integrated payload (hero figure and static viewer fallback image). |
| `assets/youssef.jpg` | Personal portrait of Youssef Nasr Ebrahim, placed beside his lead bio card in the Our Story team panel. |
| `assets/joyce.jpg` | Photo of Joyce Magdy presenting The Flying Carbon Rescuer at Misr Public Library, Aswan (2026), placed beside her bio card in the Our Story team panel. |
| `assets/lab-mof-setup.jpg` | Research & Lab Evidence gallery — bench setup for the ZIF-8 synthesis (28 Dec 2026). |
| `assets/lab-zif8-precipitate.jpg` | Research & Lab Evidence gallery — ZIF-8 precipitation (28 Dec 2026). |
| `assets/lab-zif8-powder.jpg` | Research & Lab Evidence gallery — recovered white ZIF-8 powder after centrifugation (28 Dec 2026). |
| `assets/hkust1-reference.jpg` | Research & Lab Evidence gallery — **reference-only comparator**: blue HKUST-1 powder. Not a product synthesized by the team. |
| `assets/fair-certificates.jpg` | Journey gallery (2025) — Certificates of Appreciation and medals with Youssef, Joyce and their supervisor at the local science fair. |
| `assets/fair-presentation.jpg` | Journey gallery (2026) — Youssef and Joyce presenting the research booklet and methodology to a judge at the local fair qualification. |
| `assets/fair-team.jpg` | Journey gallery (2026) — Joyce, Youssef and their **friends** celebrating with a trophy and medals after winning and passing the local fair this year (friends, not project teammates). |
| `assets/blueprint.png` | Internal subsystem schematic — retained on disk; no longer referenced by the UI. |
| `assets/cutaway.png` | Labeled payload cutaway — retained on disk; no longer referenced by the UI. |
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

Inquiry types (the `<option>` `value`s stay stable in English; Arabic translates only the visible labels): Early-Stage Investment / Pre-Seed, Agricultural Pilot / Monitoring, Soil Sensor Kit / Hardware, R&D Partnership / Lab Validation, **Lab / Synthesis Collaboration**, Manufacturing / Electronics Partner, and General Inquiry.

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

- The header has an accessible **EN / العربية** segmented switch on desktop (≥1200px, where the ten-link desktop nav is shown) and a compact toggle below that; the mobile drawer also has a language row. Each control exposes its state (`aria-pressed` on the segmented buttons) and is keyboard operable.
- Switching updates `<html lang="en" dir="ltr">` or `<html lang="ar" dir="rtl">` (plus `data-lang`), swaps every visible string — including the 3D inspector titles, “What it does” / “Why we used it”, the ten part pills, the inspector note, viewer chrome, form labels/placeholders/validation/success text, `mailto:` subject and body, the hero badge and metric chips, the research & lab evidence gallery (captions, tags, alt text, with **28 ديسمبر 2026** in Arabic), roadmap cards, business model and prior-art panel, financial tables/disclaimer/metrics, story narrative/timeline, portrait captions, journey gallery captions/alts/aria-labels, lightbox labels, and the `<noscript>` message — and stores the choice in `localStorage` under **`fcr_lang`**.
- English is the default. Arabic is only shown on load if `fcr_lang` is already `"ar"`. A tiny inline script in `<head>` reads `fcr_lang` before first paint so the page does not flash English (it temporarily adds `lang-loading` to `<html>`, with a timeout fallback).
- All Arabic copy is written in Egyptian Arabic (`ar-EG`); technical terms and patent numbers stay in Latin (`CO₂`, `MOF`, `ZIF-8 / HKUST-1`, `Scaled-DJI`, `ESP32`, `NDIR`, `pH`, `TGA`, `SeedPod`, `Rhizobium`). Numeric ranges and dates use Arabic-Indic-free Western digits with bidi isolation where needed so numbers read in the intended order inside RTL text.
- Dynamic state survives a language switch: the currently selected 3D part stays selected and its inspector copy is re-rendered in the new language; visible form errors and the success panel are re-rendered too; the `<option>` `value`s stay stable in English while their visible labels are translated.
- RTL layout is handled with CSS logical properties plus a `[dir="rtl"]` override layer (header, drawer, grids, pills, form fields, tables, timeline, inspector Prev/Next and mirrored directional icons). The Three.js `<canvas>` is **not** mirrored or CSS-transformed, so pointer and touch coordinates keep matching the rendered model in both directions.

### Page structure (10-section pitch order)

| # | Section | Anchor | Highlights |
| --- | --- | --- | --- |
| 1 | Hero & What It Is | `#what-it-is` | Closed-loop biogenic CCU statement, “Prototype stage: bench/lab validation. No flight prototype built yet. CCU, not CDR.” honesty badge, four metric chips (1,000–5,000 ppm biogenic intake · 0.75 kg MOF, 20 g CO₂/cycle base · 100 g/cycle stretch target pending lab proof · Scaled-DJI spray, ≤1 m interlock), and the “What It Is” card (0.75 kg MOF cartridge, low-power desorption, twin 1.5 L saddle tanks with coarse downwash spray, SeedPod capsules, 1,000–5,000 ppm intake). |
| 2 | Problem | `#problem` | Dual challenge: atmospheric CO₂ (~420 ppm ambient) vs. 1,000–5,000+ ppm farm biogenic sources, soil degradation and the gap; side callout “Starting small with controlled measurements is how real environmental engineering scales.” |
| 3 | 3D System Inspector | `#product` | Ten-subsystem interactive Three.js concept model, inspector panel with v4 copy, engineering note and the static note “3D geometry is concept visualization. V4 field architecture uses Scaled-DJI twin saddle tanks, coarse downwash nozzles, and no Peltier module.” |
| 4 | How It Works | `#how-it-works` | Six stages: biogenic capture → low-power/photothermal desorption → carbonic acid in 3 L water at 3 bar (12.6 g delivered/cycle base) → Scaled-DJI downwash micro-dose (coarse 200–300 µm droplets, ≤1 m altimeter interlock) → SeedPod legume + Rhizobium hydrogel capsules → verification via soil probe/camera and pH/EC/moisture/telemetry. Includes the honesty note that carbonic acid is a local root-zone conditioner, not nitrogen fertilizer. |
| 5 | Research & Lab Evidence | `#lab-evidence` | ZIF-8 synthesis, 28 December 2026, under Aswan University chemistry supervision, room-temperature methanol route, zinc nitrate hexahydrate + 2-methylimidazole (1:8 molar ratio). Four-photo gallery: bench setup, ZIF-8 precipitation, recovered ZIF-8 powder, and the **HKUST-1 comparator (reference only)**. **ZIF-8 is white; HKUST-1 is blue** (shown only as a comparator, not synthesized by the team). Preliminary school-lab soil/legume observations box is explicitly preliminary and not proof of drone performance. |
| 6 | Product Tiers & Roadmap | `#roadmap` | V1 Bench Validation, V2 Integrated Mobile Payload and Co-op / Research Pilot cards; cost strip “Master Base BOM: EGP 119,500 at 1 unit; EGP 143,400 landed (+20%); EGP 96,800 at 50 units; EGP 78,000 at 500 units.”; five-track roadmap (FCR AgriScan, FCR SoilSense, FCR Intelligence, FCR Carbon, FCR Materials); CTA “Request Pilot / Validation Discussion” → `#contact`. |
| 7 | Business Model, Market & Prior Art | `#business` | Six revenue streams (drone sale/lease; soil-restoration service at EGP 650/feddan commercial, EGP 600 pilot; SeedPod/cartridge refills; data subscriptions; R&D/university contracts; sponsorship/reclamation), seven customer groups, Egypt → GCC → North Africa, manufacturing, and the Prior Art panel (`US20220305431A1`, `US20220049817A1`, `US12790042B2`, `WO2021035331A1`, `US3005288`) with the integrated closed-loop novelty statement. |
| 8 | Financial Plan v4 | `#financials` | Master Financial Plan v4 only: disclaimer, eight key metric cards, Pricing Tiers, 3-Year P&L (2027–2029), Funding Gates and the “Not claimed” list. |
| 9 | Our Story, Team & Journey | `#story` | Youssef’s lead bio with `youssef.jpg` beside it; Joyce’s bio with `joyce.jpg` beside it (alt/caption: “Joyce Magdy presenting The Flying Carbon Rescuer at Misr Public Library, Aswan (2026).”); three-photo Journey gallery (2025, 2026, 2026); five-milestone timeline including “28 December 2026 — ZIF-8 synthesized at Aswan University (white powder recovered; characterization pending).” and 2027 Gate 0/1 bench validation, 3×3 bypass control, ISEF 2027 Los Angeles. |
| 10 | Contact | `#contact` | Both emails, Aswan location, validated form with `mailto:` hand-off and the new **Lab / Synthesis Collaboration** inquiry type. |

- **Navigation.** Desktop, mobile and footer navigation carry the same ten links in pitch order: What It Is · Problem · 3D System · How It Works · Lab Evidence · Roadmap · Business · Financials · Story · Contact. The header “Partner / Invest” CTA points to `#contact`. Scroll-spy highlights the current section.
- **Research & Lab Evidence gallery.** Each of the four lab cards has a tag, a title with the date (Bench setup — 28 Dec 2026; ZIF-8 precipitation — 28 Dec 2026; Recovered ZIF-8 powder — 28 Dec 2026; Comparator: HKUST-1 (reference)) and a caption. The fourth card is styled as a reference comparator and tagged **Reference only · HKUST-1 (blue)**. A white/blue swatch key reinforces that ZIF-8 is the team’s white product while HKUST-1 is the blue reference comparator.
- **Journey photo lightbox.** Clicking or pressing `Enter` / `Space` on a gallery photo opens it in the native `<dialog id="photo-lightbox">` viewer. Clicking the backdrop or close button or pressing `Escape` closes it and returns focus to the photo button; the on-screen Previous / Next buttons and the `←` / `→` keys (direction-aware in RTL) cycle through the three photos. The caption is a polite live region, page scrolling locks while the viewer is open, missing images show a translated “Photo unavailable” fallback, and transitions respect `prefers-reduced-motion`.
- **Image fallbacks.** Lab cards and team portraits are marked with `data-fallback-figure`; if a photo fails to load, `app.js` toggles `.is-missing` and the CSS hides the broken image and shows a calm “Photo unavailable” message instead.

### Financial Plan v4 in brief

- **Prototype economics.** 0.75 kg MOF cartridge, 1,000–5,000 ppm biogenic intake, **20 g CO₂/cycle base (range 8–37 g)**, **12.6 g CO₂ delivered/cycle** in 3 L of water at 3 bar; **100 g/cycle is a stretch target pending lab TGA** (not achieved).
- **Master Base BOM.** EGP 119,500 at 1 unit; EGP 143,400 landed (+20%); EGP 96,800 at 50 units; EGP 78,000 at 500 units.
- **Service unit economics.** EGP 650/feddan commercial service (EGP 475 full cost, EGP 175 margin; EGP 600 pilot); EGP 19,000 farmer saving per 4-feddan cycle at 25% hotspot treatment; 8.9 months co-op payback at 80 feddans/month at the EGP 125,000 price.
- **Pricing tiers.** Pilot EGP 145,000 · Co-op EGP 125,000 · Volume EGP 100,000 · Lease EGP 6,000/month × 24.
- **3-Year P&L (EGP).** Revenue 347,000 / 3,101,000 / 10,445,000; COGS 205,300 / 1,577,400 / 5,376,000; Gross profit 141,700 / 1,523,600 / 5,069,000; OpEx 125,000 / 950,000 / 2,600,000; EBITDA 16,700 (4.8%) / 573,600 (18.5%) / 2,469,000 (23.6%) for 2027 / 2028 / 2029.
- **2029 note.** 2029 uses the 50-unit BOM (EGP 96,800), not 500-unit; after +20% landed, 2029 EBITDA is ≈ EGP 1.99M (19.0%).
- **Funding gates.** Gate 0 — EGP 700 (bench + dry cartridge); Gate 1 — EGP 90,000 (NDIR logger, 3-bar test, MOF trials, ISEF travel); Gate 2 Pre-seed — EGP 1,500,000 (2 field drones, lab, SaaS MVP, 3 pilots, 18-month runway); Gate 3 Seed — EGP 6,000,000 (manufacturing batch, sales, scale).

> **Financial disclaimer (as shown on the page).** No flight prototype built yet. Figures are planning models, not invoices, measured results, contracts, or CDR claims. Closed-loop CCU, not atmospheric CDR.

**Not claimed (as shown on the page):** no atmospheric CDR (this is closed-loop biogenic CCU); no carbon credits; no 99% removal; no carbonic acid as nitrogen fertilizer; no 100 g/cycle as achieved; no 500u BOM on 25 drones.

### Checking both languages locally

1. Open the site in English: `lang="en"`, `dir="ltr"`, the desktop switch shows **EN** active. In DevTools → Application → Local Storage, no `fcr_lang` entry exists until you switch.
2. Click **العربية** (or the mobile toggle): the page switches to `lang="ar"`, `dir="rtl"`, the URL does not change, all sections and the 3D inspector read in Arabic, and `fcr_lang` becomes `"ar"`.
3. Reload: Arabic persists with no English flash. Select a part, then switch to English and back — the same part stays selected and its text changes language.
4. Switch back to **EN**: the page returns to English and `fcr_lang` becomes `"en"`. To reset a visitor's saved preference, run `localStorage.removeItem('fcr_lang')` in the console and reload.
5. Test at 1440px and at 390px wide in both languages: no horizontal scrollbar in either direction; at 390px the header fits the brand, language toggle and menu button, and the drawer opens with its own language row. Tables (P&L and funding gates) scroll sideways inside their own focusable containers, never the page.
6. Watch the console: there should be **no `[i18n]` warnings** in either language. `app.js` logs `[i18n] …` if a binding selector is missing or a key is undefined rather than silently showing an empty string.

To add or change copy, edit the dictionary and add/adjust the matching `BINDINGS` entry in `i18n.js`.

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
3. Drag in `index.html`, `styles.css`, `app.js`, `i18n.js`, `drone3d.js` and the `assets` folder. The page currently references `logo.png`, `hero-drone.png`, `youssef.jpg`, `joyce.jpg`, `lab-mof-setup.jpg`, `lab-zif8-precipitate.jpg`, `lab-zif8-powder.jpg`, `hkust1-reference.jpg`, `fair-certificates.jpg`, `fair-presentation.jpg` and `fair-team.jpg`; keeping the other images in `assets/` (`blueprint.png`, `cutaway.png`, `colored-logo.png`) is harmless. Alternatively use **Add file → Create new file** and paste each text file.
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

| # | Part ID | v4 inspector title |
| --- | --- | --- |
| 01 | `frame` | 750 mm Carbon-Fiber / PLA Quad · 5–8 kg Payload Class |
| 02 | `mof` | 0.75 kg MOF Cartridge (ZIF-8 / HKUST-1 fallback) |
| 03 | `fan` | Propeller-Wash Venturi Intake |
| 04 | `coil` | Low-Power Photothermal / Resistive Desorption Sleeve |
| 05 | `water` | Twin 1.5 L Saddle Tanks & Coarse Downwash Nozzles |
| 06 | `reactor` | Carbonic-Acid Micro-Reactor |
| 07 | `agriculture` | SeedPod Dispenser (Legume + Rhizobium Hydrogel) |
| 08 | `control` | Sealed ESP32 / PCB Bay & Sensors |
| 09 | `solar` | 2 × 30 W Flush Top Solar Panels |
| 10 | `soil` | Soil Probe & Camera Pod |

V4 copy notes: the frame is a 750 mm carbon-fiber/PLA quad in the 5–8 kg payload class with 6S LiPo + BMS; the 0.75 kg MOF cartridge is sized for 1,000–5,000 ppm biogenic intake (20 g/cycle base, 100 g/cycle stretch pending TGA; ZIF-8 synthesized 28 Dec 2026, HKUST-1 fallback); V4 uses a propeller-wash venturi intake (no heavy high-static fan) and a low-power photothermal/resistive desorption sleeve (no heavy copper coil); twin 1.5 L saddle tanks at 3 bar feed two coarse centrifugal nozzles (VMD 200–300 µm) gated by a belly ultrasonic/LiDAR ≤1 m interlock; the carbonic-acid micro-reactor is 3 L at 3 bar delivering 12.6 g/cycle on the base model with a pH sensor; the SeedPod dispenser drops 200 legume/Rhizobium hydrogel capsules per feddan; the sealed ESP32/PCB bay carries an NDIR CO₂ sensor (0–10,000 ppm), DHT22, pH/EC/moisture sensing and a camera; the 2 × 30 W flush top panels are battery/heater assist only and never lift; the soil probe and camera pod provide hotspot mapping and before/after proof.

The inspector panel also carries the static note: “3D geometry is concept visualization. V4 field architecture uses Scaled-DJI twin saddle tanks, coarse downwash nozzles, and no Peltier module.”

How it behaves:

- **Product pills / Previous–Next buttons** select a subsystem, move the inspector text and glide the camera to a close-up view. Selecting a part turns auto-rotate off.
- **Hovering** a subsystem on desktop previews its label; **clicking** (or tapping on touch) locks the selection. Clicking empty space deselects the hover preview.
- **Drag** orbits, the **mouse wheel / pinch** zooms, and **Reset View** returns to the overview without changing the selected part.
- **Auto-Rotate** is on by default and switches off when the user interacts with the model. It is suppressed for visitors whose system requests reduced motion, and the LED/rotor/bubble animations are then held static.
- Rendering pauses while the viewer is off-screen or the tab is hidden. Keyboard users can drive the same state through the pills and buttons; the canvas carries an accessible label and instructions.
- `initDrone3D({ canvas, onSelect, onAutoRotateChange })` in `drone3d.js` returns `{ selectPart, setAutoRotate, resetView, getState, dispose }`. `app.js` wraps its dynamic `import()` in a `try/catch`, so a WebGL or network failure never breaks navigation, the contact form or the inspector text.

---

## 6. Accessibility and motion

- Semantic landmarks, a skip link, labelled form fields with inline errors linked by `aria-describedby`, live status regions, visible focus styles and a keyboard-operable menu, language switcher, inspector and lightbox.
- Switching language updates the document language/direction for screen readers and keeps focus on the language control that was used. The language buttons are marked with their own `lang` attribute so English and Arabic labels are pronounced correctly, and the selected inspector part, auto-rotate label, viewer status line and any visible form errors/status are re-rendered in the active language.
- The mobile menu and the journey photo lightbox manage focus, lock/close appropriately and respond to `Escape` / outside click; the lightbox uses the native `<dialog>` modal (focus trap and inert background) and returns focus to the photo that opened it. Gallery and lightbox images use `loading="lazy"` and show a visible fallback message if an image file is missing.
- `prefers-reduced-motion: reduce` disables smooth scrolling, reveal transitions, camera tweens, auto-rotation and continuous animation; the CSS media query also neutralises transitions and reveals any content waiting to animate in.
- If JavaScript fails to load, all page content and the fallback image remain visible and readable.

---

## 7. Project facts and disclaimer

- Event: **ISEF 2027**, Los Angeles · Team base: Aswan, Egypt.
- Current stage: **bench/lab validation — no flight prototype built yet**. Pathway: closed-loop biogenic CCU, not atmospheric CDR.
- **Lab evidence (28 December 2026).** Under Aswan University chemistry supervision, the team synthesized ZIF-8 via a room-temperature methanol route using zinc nitrate hexahydrate and 2-methylimidazole (1:8 molar ratio) and recovered a white powder. ZIF-8 is white; HKUST-1 is blue and appears only as a reference comparator (the HKUST-1 photo is not a product made by the team). Activation and TGA/BET characterization are pending; the 100 g/cycle figure is a stretch target, not an achieved result.
- **Preliminary school-lab soil/legume observations** (pH change, Ca/Mg availability, Rhizobium activity, stem/leaf indicators) are explicitly preliminary and are not proof of drone performance.
- **V4 field architecture.** Scaled-DJI twin 1.5 L saddle tanks at 3 bar with two coarse centrifugal nozzles (VMD 200–300 µm), belly ultrasonic/LiDAR ≤1 m interlock, low-power photothermal/resistive desorption, propeller-wash venturi intake, SeedPod legume + Rhizobium hydrogel dispenser, sealed ESP32/PCB sensing bay with NDIR CO₂ (0–10,000 ppm), 2 × 30 W flush top panels for battery/heater assist only, and a soil probe/camera pod. The bulky Peltier module and heavy copper coil are removed in V4.
- **Roadmap.** V1 Bench Validation → V2 Integrated Mobile Payload → Co-op / Research Pilot, alongside five tracks: FCR AgriScan, FCR SoilSense, FCR Intelligence, FCR Carbon (closed-loop biogenic CCU; ZIF-8 synthesized 28 Dec 2026) and FCR Materials (ZIF-8 / NbOFFIVE-1-Ni / HKUST-1 comparator).
- **Prior art.** The business section cites `US20220305431A1`, `US20220049817A1`, `US12790042B2`, `WO2021035331A1` and `US3005288`, and frames the novelty as integrated closed-loop biogenic capture + low-power regeneration + Scaled-DJI coarse downwash micro-dose + SeedPod + bypass-controlled validation.
- **Financials.** All financial figures come from Master Financial Plan v4 and are planning models — not invoices, measured results, contracts, or CDR claims.

**Concept-visualization disclaimer:** Imagery and the 3D viewer illustrate an engineering concept. No flight prototype has been built or tested; the system is not flight-certified or commercially available. Building, flying and testing an aircraft of this kind requires appropriate supervision, permits and safety review. Performance claims are subject to laboratory validation.

**Financial disclaimer:** No flight prototype built yet. Figures are planning models, not invoices, measured results, contracts, or CDR claims. Closed-loop CCU, not atmospheric CDR.
