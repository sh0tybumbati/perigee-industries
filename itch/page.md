# Perigee Industries: itch.io page

Everything here is ready to paste into the itch.io project page.

## Project settings

- **Title:** Perigee Industries
- **Project URL:** sh0tybumbati.itch.io/perigee-industries
- **Short description** (shown under the title in listings, 1 line): Start a launch company in 2010 with one rocket. Land boosters, sell satellite internet, and build a colony on Mars.
- **Classification:** Game
- **Kind of project:** HTML (the zip runs in the browser)
- **Release status:** In development
- **Pricing:** your call
- **Embed options:**
  - Viewport 1280 × 720
  - Fullscreen button on
  - "Automatically start on page load" off: there is no title screen, so the clock starts as soon as the game loads
  - Mobile friendly on, orientation landscape: the game has its own phone layout and touch controls
- **Genre:** Simulation
- **Tags** (itch allows up to 10): space, tycoon, management, base-building, economy, rockets, mars, moon, singleplayer, sci-fi
- **Made with:** Phaser, three.js
- **Average session:** About a half-hour or more. The game saves by itself.
- **Inputs:** Mouse, Keyboard, Touchscreen
- **AI disclosure:** itch asks whether the project uses generative AI, and in what. Answer this one yourself.
- **Cover image:** `cover.png` (630 × 500)
- **Screenshots, in order:** the seven in `screenshots/` (`01-earth-mission.png` to `07-mars-base.png`). The numbered images in this folder show the UI from before 0.2.0.

## Theme

In the theme editor (Edit theme on the game's page):

- **Header image:** `banner.png` (960 × 320)
- **Background:** `#05070d`, the game's sky
- **Inner column (BG 2):** `#0b1220`, the panel colour
- **Text:** `#d7e2f5`
- **Links:** `#4fd1ff`, the title blue
- **Buttons:** `#1d6a4a`, the green of a selected button, with `#d7e2f5` text
- **Embed background:** `#05070d`

## Description

Paste this into the description field.

---

It is January 2010. You have $60 million, one Peregrine 9 and a leased pad at Cape Canaveral. Nobody has ever landed a booster, so every rocket you fly is thrown away.

**Perigee Industries** is a space logistics tycoon that runs from that first launch to a working colony on Mars.

**Fill the rocket.** Every contract has a mass, a volume and a destination. Stack several on one launch, lock in the loadout, and it flies by itself once the payloads reach the pad.

**Stop throwing rockets away.** Research booster landing, then fly the test and find out whether it works. Land back at the pad and give up payload, land on a droneship, or expend the booster for extra lift.

**Sell internet from orbit.** Launch Skylink satellites, buy licences country by country, and keep launching, because satellites wear out and crowded networks lose subscribers.

**Refuel in orbit.** Skyships reach the Moon by filling up at a depot in low Earth orbit. Tankers keep the depot full.

**Build on the Moon and Mars.** Each module ship becomes part of the base. Connect ducts, set drones to bury modules against solar storms, mine ice, and make your own fuel for the trip home. Then hop modules to a second site.

**Seven chapters of goals** lead to the ending: a powered, crewed Mars colony that makes its own fuel and holds out for 180 days. You can keep playing after that.

**How to play**

- **Mouse or touch** for everything. A short tutorial covers your first launches.
- **Drag the planet** to turn it. **Click an orbit or a landing site** to pick a destination.
- **Space** pauses. **1**, **2** and **3** set the speed.
- In a base: **R** rotates a module, **Z** undoes, **Esc** cancels.
- **M** mutes the sound. **P** turns auto-pause on or off.
- **Tips** in the top bar explains any button you tap. On a phone, pinch to zoom.

The game saves by itself, in your browser. Clearing your browser data clears the save.

Made with Phaser and three.js.

---

## Uploading

The page has to exist on itch before the first push. Run these only when you mean to release:

```sh
npm test
npm run build:itch     # builds and zips perigee-industries-itch.zip
butler push perigee-industries-itch.zip sh0tybumbati/perigee-industries:html5 --userversion "$(node -p "require('./package.json').version")"
```

After the first push, mark the upload "This file will be played in the browser" on the itch edit page.
