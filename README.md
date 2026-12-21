# Alder Kitchens — 3D kitchen studio site

Single-page site for Alder, a Perth kitchen design and renovation studio. Next.js 15 +
React 19, with an interactive three.js kitchen studio in the middle of the page.

Live: https://alder-kitchens-3d.vercel.app

![3D kitchen studio](screenshots/studio-desktop.png)

## The 3D studio

`components/Kitchen3D.jsx` is a real WebGL scene with no model files. One canvas holds three
layouts (Island, Galley, L-shape) and three modes — **Auto** (slow auto-rotate), **Cabinets**
(every cabinet opens on tap) and **Evening** (pendants on, daylight off). Oak floor, stone
worktops and tile are drawn as canvas textures at runtime, lighting uses a room environment
map, and touch devices get a lighter render without orbit control.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
```

## Structure

```
app/layout.js        shell, metadata, manifest
app/page.js          page entry
app/globals.css      all styles
components/Site.jsx  page sections
components/Kitchen3D.jsx   three.js kitchen studio
public/              images, icon, manifest, service worker
```

![Mobile](screenshots/studio-mobile.png)
