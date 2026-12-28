# TYMM Virtual Physics Laboratory — Jury & Classroom Impact Dossier

This dossier summarizes the pedagogical design, engineering architecture, accessibility coverage, and automated verification evidence of **TYMM Virtual Physics Laboratory (`v9.46.201`)** for international EdTech and STEM competition reviewers.

## 1. Executive Summary

- **Scope:** **193 interactive 2D/3D physics simulations** aligned with the Turkish National High School Physics Curriculum (Grades 9–12: Grade 9 = 44, Grade 10 = 42, Grade 11 = 63, Grade 12 = 44), paired with **3D Physics City**, **School Campus**, **Science History Museum (50 scientists)**, **TUA Mission Control**, **TY100 Pavilion**, and **Deneyap Free-Form Workshop**.
- **Access & Privacy:** 100% client-side static architecture, **0 external network/CDN/tracking requests**, strict SHA-256 Content Security Policy (`vercel.json`), and full offline PWA execution (`sw.js` with 329 core precached entries + on-demand caching for 571 offline voice narration tracks).
- **International Demo Mode:** Append `?lang=en` to the URL (or open **Appearance → Language / Dil** in the top bar) to switch the workspace shell between Turkish (`tr`) and English (`en`).

## 2. Pedagogical Architecture (Discovery-First, Formula-Free)

Rather than exposing textbook equations upfront, each simulation follows a structured **Predict → Observe → Measure → Explain (POE)** loop:

1. **Multi-Screen Scaffolding:** Complex topics (e.g., plane and spherical mirrors, `FİZ.11.3.2` / `FİZ.11.3.4`) separate introductory concepts into dedicated screens with progressive controls, preventing cognitive overload.
2. **2D Schematic ↔ 3D Apparatus Sync:** Students can switch live between `2D`, `2D+3D Split`, and `3D` views on a shared simulation clock and shared physical parameters.
3. **Active Measurement & Analysis:** Built-in metric ruler, 360° protractor, synchronized stopwatch, virtual sensor probe, photogates A–B, live energy bars, frame-by-frame timeline scrubber, parameter sweeper, curve fitting, measurement notebook, and PNG/CSV/report export.
4. **Classroom Presentation Mode:** Dedicated smartboard mode with result hiding for class predictions, interactive POE quiz overlay, freehand vector/pen annotation, QR code sharing, and local classroom poll sync.

## 3. Sample 40-Minute Classroom Lesson Blueprint (`FİZ.10.3.1`)

| Time | Phase | Classroom Activity in TYMM Physics Lab |
| :---: | :--- | :--- |
| **0–5 min** | **Engage & Predict** | Teacher launches `FİZ.10.3.1` (*Simple Circuit & Hydraulic Analogy*) in **Classroom Presentation Mode**, hides readouts, and asks students how narrowing the pipe / raising resistance affects current. |
| **5–15 min** | **Explore (2D + 3D)** | Students test voltage and resistance sliders in `2D+3D` split view, observing real-time hydraulic constriction matching electrical resistance. |
| **15–28 min** | **Measure & Graph** | Students record 4–5 `(V, I)` points into the **Measurement Notebook**, pin a ghost reference curve, and inspect the linear slope on the live graph (with graph pen/tangent annotation). |
| **28–35 min** | **Transfer & Build** | Students open **Deneyap Workshop** to wire a custom circuit and verify their model under new component values. |
| **35–40 min** | **Synthesize** | Class compares recorded tables, exports the classroom report, and connects the circuit model to the 3D Physics City station. |

## 4. Verified Engineering, Accessibility & Privacy Metrics

All metrics below are directly verified against the repository (`v9.46.201`):

| Dimension | Verified Metric | Evidence Source |
| :--- | :--- | :--- |
| **Simulation Coverage** | 193 simulations (Grades 9–12), 100% 2D & 3D | `npm run test:unit`, `test_inspector_and_themes.mjs` |
| **Lazy Code Splitting** | 30 ESM chunks (`6.40 MB` total); zero external CDN calls | `vendor/esm/`, `index.html` (`0` external URLs) |
| **Offline PWA & Audio** | 329 core SW entries + 571 on-demand MP3 voice tracks | `sw.js`, `tests/verify_deployment.mjs` |
| **Security & Privacy** | SHA-256 CSP, `X-Frame-Options: SAMEORIGIN`, 0 analytics | `vercel.json`, `npm run check:version` |
| **Accessibility** | 1,387 ARIA attributes, 57 roles, 100 `:focus-visible`, 20 `prefers-reduced-motion`, WCAG AAA High Contrast & Okabe-Ito colorblind palette | `index.html`, `css/*.css`, `src/` |
| **Responsive Layout** | 0 window overflow at `1280×720`, `1440×900`, `1920×1080`, and mobile | `tests/test_inspector_and_themes.mjs` |

## 5. Automated Quality Assurance Matrix (25 / 25 Passing)

- **16 Node Unit & Deployment Suites (`npm run test:unit` + `verify_deployment.mjs`):** Physics solver invariants, unit conversions, 3D city WebGL state, audio manifest hash alignment, version/CSP hash sync, and offline service worker installation.
- **9 End-to-End Browser Suites (`npm run test:browser` + `verify_*.mjs` + `e2e_precision_ui.mjs`):**
  - 336 vehicle-contact geometry checks across 18 sprite-based motion experiments
  - 270 3D exhibit model checks across 16 models
  - 224 camera-tracking checks across 48 experiments / 56 screens
  - 70 PhET-style preset & screen isolation checks
  - School Campus, 7 park stations, automatic graphics scaling, and idle recovery

## 6. Pilot Classroom Efficacy & Internationalization Roadmap

To complement technical verification with longitudinal classroom impact data, pilot schools can record the following standardized metrics:

- **Pre/Post Conceptual Gain:** Normalized Hake gain $\langle g \rangle = (\text{Post}\% - \text{Pre}\%) / (100 - \text{Pre}\%)$ on selected Grade 9–12 units (e.g., Kinematics, Ohm's Law, Optics).
- **Time-to-First-Experiment:** Target `< 90 seconds` from browser open on standard school laptops/smartboards without internet access.
- **Localization Expansion:** Current `TR / EN` shell (`src/core/i18n_shell.js`) covers navigation, studio controls, menus, and accessibility tools; next phase extends full bilingual string tables to individual simulation descriptions and measurement labels.
