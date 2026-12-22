# Perigee Industries — Itch.io Page Kit

Ready-to-paste copy, metadata, theme colors, HTML5 upload settings, and screenshot captions for [itch.io](https://itch.io).

---

## 1. Itch.io Project Metadata

- **Title:** `Perigee Industries`
- **Short description / tagline** *(appears under the cover image in search & feeds)*:
  > Build reusable rockets, launch a global satellite constellation, and construct self-sustaining bases on the Moon and Mars.
- **Classification:** Games
- **Kind of project:** HTML5 *(playable in browser)*
- **Release status:** Prototype / In development *(or Released — full 7-chapter campaign & victory screen are complete)*
- **Genre:** Simulation / Strategy
- **Tags (up to 10):**
  `space`, `tycoon`, `management`, `strategy`, `sci-fi`, `base-building`, `rockets`, `mars`, `simulation`, `incremental` *(or swap `incremental` for `singleplayer` / `economy`)*
- **Accessibility / Input:** Mouse, Keyboard shortcuts, Touch (landscape phones & tablets with pinch-zoom + Tips mode)

---

## 2. Itch.io Page Theme & Embed Settings

### Recommended Theme Colors *(matches the in-game HUD)*
- **Background:** `#05070d`
- **Inner Background:** `#0a101d`
- **Text:** `#dce6f5`
- **Link / Accent:** `#4fd1ff`
- **Button:** `#153254` (text `#eef4ff`)

### HTML5 Embed Options
- **Viewport dimensions:** `1280` × `720`
- **Mobile friendly:** Checked (game includes a dedicated short-landscape phone layout, pinch-to-zoom, and Tips mode)
- **Fullscreen button:** Checked (game also has an in-HUD `Full` toggle)
- **Click to launch:** Optional (good if you want the page banner/description visible before WebGL initializes; also ensures Web Audio unlocks cleanly on the first click)
- **Package command for upload:**
  ```bash
  npm run build && (cd dist && zip -r ../itch/perigee-industries-html5.zip .)
  ```
  *(Note: `vite.config.js` already uses `base: './'`, so `dist/` works out of the box inside an itch.io HTML5 iframe.)*

---

## 3. Page Description (Copy & Paste into Itch.io)

### Launch your first expendable rocket in 2010. Build a self-sustaining Mars colony.

**Perigee Industries** is a space logistics and off-world base-building tycoon sim played across interactive 3D globes of Earth, the Moon, and Mars.

Start with $60M in seed funding, a single leased pad at Cape Canaveral, and an expendable two-stage rocket. Stack rideshare manifests, prove booster reusability through risky prototype test flights, deploy a global broadband constellation to fund super-heavy R&D, refuel ships in orbit, and turn stainless-steel starships on their sides to build industrial bases on the Moon and Mars.

---

### Key Features

* **Real Launch & Rideshare Logistics** — Every rocket is an individual hull with a serial number, flight count, wear-and-tear failure risk, and turnaround schedule. Balance payload mass and fairing volume when stacking commercial contracts, track customer payload shipping times to each launch site, and lock in loadouts that auto-launch once cargo arrives.
* **From Expendable Boosters to Tower-Caught Super-Heavies** — Progress from throwing away aluminum Peregrine 9 boosters in 2010 to RTLS pad landings, ocean droneship recovery, three-core Heavies, and fully reusable stainless-steel Skyships caught by launch towers. Major breakthroughs require building and flying prototype test articles—every failure closes a pad, but teaches your engineers for the next attempt.
* **Launch Sites, Factories & Fuel Supply** — Start by leasing Pad 39A and renting hangars, then buy Cape Canaveral, expand to Vandenberg for polar/sun-synchronous orbits, and build greenfield super-heavy complexes from bare land at Boca Chica (Starbase) and Vermilion Parish. Manage separate RP-1, methane, liquid oxygen, steel, and aluminum inventories—or construct on-site propellant plants and natural gas wells.
* **Skylink Global Constellation & Mobile Markets** — Manufacture Gen-1, Gen-2 Mini, and Gen-3 satellites in your dedicated satellite plant, launch them into a shared global pool, and apply for country and regional telecom licenses across broadband and Direct-to-Cell mobile carriers. Balance pricing tiers against network congestion as satellites age and decay.
* **Orbital Refueling & Cislunar Supply Chains** — Reaching the Moon and Mars takes more than one launch. Deploy a Low Earth Orbit propellant depot, schedule automatic Skyship tanker runs to offset boil-off, and watch flights glide across the Earth–Moon–Mars transit lane.
* **Off-World Base Building (Moon & Mars)** — Land module Skyships at Shackleton Crater, Mare Tranquillitatis, Oceanus Procellarum, Jezero Crater, or Utopia Planitia, then zoom straight down to the surface grid. Connect Habitats, Fission Reactors, Drone Bays, Smelters, Fabricators, Ice Miners, and Refineries with pressurized ducts. Bury habitats under regolith to shield crew from solar storms, weather Martian dust storms, mine water ice into methalox, build new ships locally, and hop modules between outposts.
* **Real Mars Launch Windows & 7-Chapter Campaign** — Earth-to-Mars and Mars-to-Earth transfer windows open for ~30 days every 26 months on real historical and synodic dates. Follow a 7-chapter goal ladder—from *Orbit* to *A Colony* (holding a powered, crewed, fuel-producing Mars base with a proven return ship for 180 consecutive days)—then keep playing in sandbox mode.

---

### Controls & Tips

* **Map:** Drag to rotate Earth, Moon, or Mars; click orbit rings or surface pins to select destinations and launch sites.
* **Speed & Audio:** `Space` Pause / Resume · `1` / `2` / `3` Speed (1×, 3×, 8×) · `M` Mute synthesized audio · `P` Toggle auto-pause on major events.
* **Base View:** `R` Rotate module · `Z` Undo last placement/duct · `Esc` Cancel tool.
* **Touch / Mobile:** Play in landscape; pinch with two fingers to zoom, or toggle **Tips** in the top bar to inspect any button before tapping.
* **Saves:** Progress saves automatically to your browser's local storage every day and after every action.

---

## 4. Visual Assets & Screenshot Order

All assets are saved in `itch/`:

| File | Dimensions | Itch.io Slot | Suggested Caption |
| --- | --- | --- | --- |
| `itch/cover.png` | `630×500` | **Cover Image** | *(Primary store thumbnail)* |
| `itch/banner.png` | `960×240` | **Page Banner** *(Theme → Banner)* | *(Optional header banner)* |
| `itch/screenshots/01-earth-mission.png` | `1280×720` | **Screenshot 1** | Stack rideshare contracts, weigh mass vs. fairing volume, and review every launch receipt on the 3D Earth map. |
| `itch/screenshots/02-skylink-markets.png` | `1280×720` | **Screenshot 2** | Build a multi-generation Skylink broadband & Direct-to-Cell constellation and license global markets. |
| `itch/screenshots/03-starbase-sites.png` | `1280×720` | **Screenshot 3** | Build out Starbase from bare land—catch towers, megahangars, propellant plants, and live pad scenes. |
| `itch/screenshots/04-lunar-orbit-depot.png` | `1280×720` | **Screenshot 4** | Manage your 500 t LEO propellant depot with automated tanker refills to supply cislunar missions. |
| `itch/screenshots/05-lunar-base.png` | `1280×720` | **Screenshot 5** | Zoom down to Shackleton Crater to wire starship modules together, bury habitats, and mine lunar ice. |
| `itch/screenshots/06-mars-orbit-rd.png` | `1280×720` | **Screenshot 6** | Research the full aerospace tech tree—from booster landings to Mars Transfer Vehicles—and track interplanetary transit. |
| `itch/screenshots/07-mars-base.png` | `1280×720` | **Screenshot 7** | Establish a self-sustaining Mars colony at Utopia Planitia with regolith-shielded habitats and local methalox production. |
