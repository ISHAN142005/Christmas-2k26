# CHRISTMAS 2K26 — Enter the Christmas Universe

An immersive, cinematic 3D interactive Christmas experience built with **Three.js**, **WebGL**, **GLSL Shaders**, **GSAP**, and **Vite**.

Step into a deep midnight cosmic winter world anchored by a procedurally sculpted Christmas tree formed from thousands of emerald, champagne-gold, and icy-white light particles, crowned by a faceted golden star beneath a live shader-driven Aurora Borealis.

---

## Highlights & Interactive Features

- **Cinematic Opening Sequence**: Deep starfield awakening, descending multi-layer snowfall, thousands of particles orbiting and assembling the tree from base to crown, crowned by a radiant golden star ignition — with an instant **Skip Intro** option.
- **Procedural 3D Particle Christmas Tree**:
  - Up to 20,000 adaptive glowing foliage particles with tiered evergreen bough silhouette.
  - Twin spiralling champagne-gold and icy-white stardust light ribbons.
  - Illuminated metallic/crystal ornaments rendered via `InstancedMesh`.
  - Twinkling 4-point diamond stars nestled in the boughs.
  - Procedural 3D faceted golden crown star with volumetric corona halo & rotating filigree rings.
  - Luminous frost/gold tree pedestal reflecting onto a sparkling snowy ground.
- **Cosmic Winter Environment**: Procedural sky dome with subtle cosmic nebula, multi-scale twinkling starfield, moving GLSL Aurora Borealis curtains, 3-depth GPU snowfall, floating magic motes, distant atmospheric horizon lights, and automatic + interactive shooting stars.
- **Rewarding Interactions**:
  - Gentle mouse parallax & subtle cursor-reactive tree particle shimmer.
  - **Click/Tap the Tree** for an eruptive golden particle burst, ascending illumination pulse, and a floating Christmas wish.
  - **Particle Magic Mode**: Smoothly disperses the tree into an orbiting cosmic star cloud and reassembles it.
  - **Shooting Star Trigger**: Launch a luminous meteor across the aurora sky on demand.
  - **Explore Mode**: Smooth 360° `OrbitControls` inspection with graceful return to cinematic framing.
  - **Procedural Winter Soundscape**: Original Web Audio API celesta chimes & ambient pad (strictly user-initiated, never autoplays).
- **Personalized Christmas Greeting ("CREATE YOUR CHRISTMAS MAGIC")**:
  - Craft a bespoke luxury gold-foil Christmas card with live preview, input validation, and safe UTF-8 URL encoding (`?g=...`).
  - Copy shareable link, share directly via WhatsApp, or trigger the mobile native share sheet.
  - Opening a shared link reveals the recipient's personalized card inside the universe.
- **Performance & Accessibility**: Adaptive device quality tiers, DPR capping, FPS stabilizer, tab-visibility pause, WebGL context-loss recovery, non-WebGL fallback, and `prefers-reduced-motion` support.

---

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

---

## GitHub Pages Deployment

This repository includes an automated GitHub Actions workflow at `.github/workflows/deploy.yml` that builds and deploys the `dist/` bundle to GitHub Pages on every push to `main`.

### Setup Steps on GitHub

1. Push this repository to the `main` branch on GitHub.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Push a commit to `main` (or manually run **Deploy CHRISTMAS 2K26 to GitHub Pages** from the **Actions** tab).
5. Once the workflow succeeds, visit your live site at:
   `https://ishan142005.github.io/Christmas-2k26/`
