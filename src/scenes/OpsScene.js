import Phaser from 'phaser';
import { DESTINATIONS, DUCT_COST, SITES } from '../data.js';
import * as sim from '../sim.js';
import * as B from '../base.js';
import { MapLayer } from '../map/MapLayer.js';
import { BaseLayer } from '../map/BaseLayer.js';
import { Lane } from '../ui/lane.js';
import { FX } from '../fx.js';
import { isPhone } from '../layout.js';
import { OrbitalHud } from '../ui/hud.js';
import * as audio from '../audio.js';

const SAVE_KEY = 'perigee-industries-save';
const TICK_MS = 2400;

function computeMapRect(vw, vh, view) {
  // The panel sizes live in hud.css, which changes them for small screens.
  const css = getComputedStyle(document.documentElement);
  const px = (name) => parseFloat(css.getPropertyValue(name));
  const gap = px('--og-gap');
  const rail = px('--og-rail-w') + gap * 2 - 12; // the lane and toasts start 12 in, level with the HUD bars
  const drawer = view === 'map' ? 0 : px('--og-drawer-w') + gap + 6;
  const w = Math.max(280, vw - rail - drawer);
  return { x: rail, y: 0, w, h: Math.max(260, vh) };
}

export class OpsScene extends Phaser.Scene {
  constructor() {
    super('ops');
    this.speed = 1;
    this.tab = 'mission';
    this.lastTickAt = 0;
    this.baseView = 'closed'; // closed | zooming | open
    this.baseBody = 'moon';
    this.baseSub = 'control';
    this.baseSite = null;
    this.hopModule = null;
    this.factorySite = 'cape';
    this.siteView = null;
    this.baseMode = { kind: 'idle', rot: 0 };
    this.lastSpeed = 1;
    this.helpMode = false;
    this.gestureUntil = 0;
    this.pinch = null;
    this.logFilter = 'all';
    this.goalsOpen = false;
    this.victoryOpen = false;
  }

  create() {
    this.s = this.loadGame() ?? sim.createState();
    this.view = 'split'; // 'split' | 'map'
    this.mapRect = computeMapRect(this.scale.width, this.scale.height, this.view);

    this.drawStars();
    this.hud = new OrbitalHud(this);

    this.map = new MapLayer(this, this.mapRect, {
      getState: () => this.s,
      onSelect: (id) => this.act(() => this.selectDest(id)),
      onSite: (id) => this.act(() => this.pickSite(id)),
      setHint: (t) => this.hud.setHint(t),
    });
    this.base = new BaseLayer(this, this.mapRect, {
      getState: () => this.s,
      getBase: () => this.activeBase(),
      getMode: () => this.baseMode,
      onTile: (t, cancel) => this.act(() => this.baseTile(t, cancel)),
      onPort: (id) => this.act(() => this.basePort(id)),
      setHint: (t) => this.hud.setHint(t),
    });

    this.input.mouse?.disableContextMenu();
    this.input.keyboard?.on('keydown-Z', () => this.act(() => this.undoBase()));
    this.input.keyboard?.on('keydown-R', () => this.act(() => { if (this.baseMode.kind === 'place') this.baseMode.rot ^= 1; }));
    this.input.keyboard?.on('keydown-ESC', () => this.act(() => {
      if (this.goalsOpen) { this.goalsOpen = false; return; }
      this.baseMode = { kind: 'idle', rot: 0 };
    }));

    this.lane = new Lane(this, this.mapRect);
    this.fx = new FX(this, this.mapRect);
    this.fx.pinPos = (id) => (this.baseView === 'closed' && this.map.bodyId === 'earth' ? this.map.pinPos(id) : null);
    sim.setEventSink((e) => this.onEvent(e));
    this.input.on('pointerdown', () => audio.unlock());
    this.setupKeys();
    this.cameras.main.setBounds(0, 0, this.scale.width, this.scale.height);

    this.scale.on('resize', () => this.onResize());

    this.map.setBody(DESTINATIONS[this.s.dest].body);
    this.map.focus(this.s.dest);
    this.lastDest = this.s.dest;
    this.scheduleTick();
    this.render();
  }

  onResize() {
    const r = computeMapRect(this.scale.width, this.scale.height, this.view);
    Object.assign(this.mapRect, r);
    this.cameras.main.setBounds(0, 0, this.scale.width, this.scale.height);
    this.drawStars();
    this.map.resize();
    this.base.resize();
    this.render();
  }

  // ---- static decor ----------------------------------------------------
  drawStars() {
    if (this.starsG) this.starsG.destroy();
    const g = (this.starsG = this.add.graphics().setDepth(-5));
    const w = this.scale.width;
    const h = this.scale.height;
    let seed = 42;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 190; i++) {
      g.fillStyle(0xffffff, 0.12 + rnd() * 0.55);
      const sz = rnd() > 0.86 ? 2 : 1.3;
      g.fillRect(rnd() * w, rnd() * h, sz, sz);
    }
  }

  // ---- save / load ------------------------------------------------------
  loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? sim.deserialize(raw) : null;
    } catch {
      return null;
    }
  }

  saveGame() {
    try {
      localStorage.setItem(SAVE_KEY, sim.serialize(this.s));
    } catch {
      // Storage full or blocked
    }
  }

  newGame() {
    try { localStorage.removeItem(SAVE_KEY); } catch {}
    this.s = sim.createState();
    this.lastCash = undefined;
    this.confirmNew = false;
    this.goalsOpen = false;
    this.victoryOpen = false;
    this.saveGame();
    this.map.lastTripId = 0;
    this.forceCloseBase();
    this.baseMode = { kind: 'idle', rot: 0 };
    this.syncMap(true);
    this.render();
  }

  // ---- time ------------------------------------------------------------
  scheduleTick() {
    this.tickEvent?.remove();
    if (!this.speed) return;
    this.lastTickAt = this.time.now;
    this.tickEvent = this.time.addEvent({
      delay: TICK_MS / this.speed,
      loop: true,
      callback: () => {
        if (this.fx.busy) return;
        sim.tick(this.s);
        this.lastTickAt = this.time.now;
        this.saveGame();
        this.render();
        this.checkAutoLaunch();
      },
    });
  }

  checkAutoLaunch() {
    if (this.fx.busy) return;
    const L = sim.nextAutoLaunch(this.s);
    if (!L) {
      const site = sim.autoTankerSite(this.s);
      if (!site) return;
      const o = this.map.sitePos(site) ?? { x: this.mapRect.x + this.mapRect.w / 2, y: this.mapRect.y + this.mapRect.h - 80 };
      this.fx.launch(o, () => {
        const res = sim.launchAutoTanker(this.s, site);
        this.syncMap();
        this.saveGame();
        this.time.delayedCall(0, () => this.render());
        return res;
      });
      return;
    }
    const origin = this.map.sitePos(L.site) ?? { x: this.mapRect.x + this.mapRect.w / 2, y: this.mapRect.y + this.mapRect.h - 80 };
    this.fx.launch(origin, () => {
      const res = sim.launchLoadout(this.s, L.id);
      this.syncMap();
      this.saveGame();
      this.time.delayedCall(0, () => this.render());
      return res;
    });
  }

  setSpeed(v) { if (v) this.lastSpeed = v; this.speed = v; this.scheduleTick(); }

  // ---- game feel -------------------------------------------------------
  setupKeys() {
    const k = this.input.keyboard;
    if (!k) return;
    k.addCapture('SPACE');
    k.on('keydown-SPACE', () => { this.setSpeed(this.speed ? 0 : this.lastSpeed); this.render(); });
    [['ONE', 1], ['TWO', 3], ['THREE', 8]].forEach(([key, v]) => k.on(`keydown-${key}`, () => { this.setSpeed(v); this.render(); }));
    k.on('keydown-M', () => { audio.unlock(); audio.setSetting('mute', !audio.getSettings().mute); this.render(); });
    k.on('keydown-P', () => this.toggleAutoPause());
  }

  toggleAutoPause() {
    audio.setSetting('autoPause', !audio.getSettings().autoPause);
    this.fx.toast(`Auto-pause ${audio.getSettings().autoPause ? 'on' : 'off'}`);
    this.render();
  }

  onEvent(e) {
    if (e.type === 'note') {
      if (e.kind !== 'info') this.fx.toast(e.msg, e.kind);
      if (e.kind === 'warn') audio.warn();
      if (e.pause && audio.getSettings().autoPause && this.speed) {
        this.setSpeed(0);
        this.fx.toast('Paused: press Space to resume');
      }
    } else if (e.type === 'milestone') {
      this.fx.banner(e.title, e.text, e.date);
    } else if (e.type === 'dock') {
      this.fx.dock(e.mode, e.t, e.left, e.mode === 'refuel' ? 1900 : 0);
    } else if (e.type === 'victory') {
      this.victoryOpen = true;
      this.setSpeed(0);
      audio.success();
    } else if (e.type === 'test') {
      if (e.success) audio.success();
      else { audio.failure(); this.cameras.main.shake(420, 0.01); }
    }
  }

  dayFrac() {
    if (!this.speed) return 0;
    return Math.min(1, (this.time.now - this.lastTickAt) / (TICK_MS / this.speed));
  }

  act(fn) {
    fn();
    this.syncMap();
    this.saveGame();
    this.time.delayedCall(0, () => this.render());
  }

  syncMap(force = false) {
    const body = DESTINATIONS[this.s.dest].body;
    if (force || this.lastDest !== this.s.dest) {
      this.forceCloseBase();
      this.lastDest = this.s.dest;
      this.map.setBody(body);
      this.map.focus(this.s.dest);
    }
  }

  // ---- touch: pinch to zoom, two fingers to pan ------------------------
  gestureActive() { return this.time.now < this.gestureUntil; }

  resetZoom() {
    const cam = this.cameras.main;
    cam.setZoom(1);
    cam.setScroll(0, 0);
    this.pinch = null;
  }

  updateGesture() {
    const { pointer1: p1, pointer2: p2 } = this.input;
    if (!p1?.isDown || !p2?.isDown) { this.pinch = null; return; }
    this.gestureUntil = this.time.now + 300;
    const cam = this.cameras.main;
    const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
    const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
    if (this.pinch && this.pinch.d > 8) {
      const anchor = cam.getWorldPoint(this.pinch.mid.x, this.pinch.mid.y);
      cam.setZoom(Phaser.Math.Clamp(cam.zoom * (d / this.pinch.d), 1, 3));
      const now = cam.getWorldPoint(mid.x, mid.y);
      cam.scrollX += anchor.x - now.x;
      cam.scrollY += anchor.y - now.y;
    }
    this.pinch = { d, mid };
  }

  // The transit lane shows once a flight has left Earth orbit. On a phone it makes way for an open base.
  get laneShown() { return this.s.farFlown && !(this.baseView === 'open' && isPhone(this.scale.width, this.scale.height)); }

  onHudMeasured({ underTop, clearTop, clearBottom }) {
    this.lane.top = underTop;
    this.base.setClear(clearTop, clearBottom);
  }

  undoBase() {
    const base = this.activeBase();
    if (base && B.undoBlocker(base) === null) B.undoLast(this.s, base);
  }

  update(time, delta) {
    this.updateGesture();
    this.map.update(delta, this.dayFrac());
    this.base.update(time);
    this.lane.update(this.s, this.dayFrac(), this.laneShown);
  }

  // ---- base view -------------------------------------------------------
  activeBase() {
    return (this.baseSite && sim.baseAt(this.s, this.baseSite)?.body === this.baseBody ? sim.baseAt(this.s, this.baseSite) : null) ?? sim.baseOn(this.s, this.baseBody);
  }

  openBase(body = this.baseBody, site = null) {
    if (this.baseView !== 'closed') return;
    if (body !== this.baseBody || site !== this.baseSite) { this.baseBody = body; this.baseSite = site; this.hopModule = null; }
    const base = this.activeBase();
    if (!base) return;
    this.baseBody = body;
    this.baseView = 'zooming';
    this.tab = 'base';
    this.map.setBody(body);
    this.map.zoomIn(base.site, () => {
      this.base.show();
      this.baseView = 'open';
      this.time.delayedCall(380, () => { if (this.baseView === 'open') this.map.setActive(false); });
      this.render();
    });
    this.render();
  }

  closeBase() {
    if (this.baseView !== 'open') return;
    this.baseMode = { kind: 'idle', rot: 0 };
    this.baseView = 'zooming';
    this.base.hide();
    this.map.setActive(true);
    this.map.zoomOut(() => { this.baseView = 'closed'; this.render(); });
    this.render();
  }

  selectBase(site) {
    const was = this.baseView !== 'closed';
    this.baseSite = site;
    this.hopModule = null;
    this.baseMode = { kind: 'idle', rot: 0 };
    if (was) { this.forceCloseBase(); this.openBase(this.baseBody, site); }
  }

  forceCloseBase() {
    if (this.baseView === 'closed') return;
    this.base.hide(true);
    this.map.resetZoom();
    this.baseView = 'closed';
    this.baseMode = { kind: 'idle', rot: 0 };
  }

  baseTile(tile, cancel) {
    const m = this.baseMode;
    if (cancel) { this.baseMode = { kind: 'idle', rot: 0 }; return; }
    if (m.kind !== 'place' || !this.activeBase()) return;
    if (B.placeModule(this.activeBase(), m.pendingId, tile.x, tile.y, m.rot)) {
      this.baseMode = { kind: 'idle', rot: 0 };
    } else {
      this.hud.setHint('Cannot place a module there: it overlaps another or leaves the grid.');
    }
  }

  basePort(id) {
    const s = this.s;
    const m = this.baseMode;
    if (m.kind !== 'duct') return;
    if (!m.ductFrom) { this.baseMode = { ...m, ductFrom: id }; return; }
    if (m.ductFrom === id) { this.baseMode = { ...m, ductFrom: null }; return; }
    const base = this.activeBase();
    const blocker = B.ductBlocker(base, m.ductFrom, id) ?? (sim.canSpend(s, DUCT_COST) ? null : 'Not enough cash for a duct');
    if (blocker) { this.hud.setHint(blocker); this.baseMode = { ...m, ductFrom: null }; return; }
    B.connect(base, m.ductFrom, id);
    s.cash -= DUCT_COST;
    sim.note(s, `Duct connected (-$${DUCT_COST}M).`);
    this.baseMode = { ...m, ductFrom: null };
  }

  // ---- actions ---------------------------------------------------------
  pickSite(id) {
    if (sim.setSite(this.s, id)) { this.siteView = id; return; }
    this.siteView = id;
    this.tab = 'sites';
    this.hud.setHint(`${SITES[id].name} is closed: lease or buy it in the Sites tab.`);
  }

  selectDest(id) {
    const s = this.s;
    if (!DESTINATIONS[id].locked || s.tech.has(DESTINATIONS[id].locked)) {
      sim.setDest(s, id);
      if (sim.rocketDef(s).role !== 'payload') {
        const pick = ['skyship', 'behemoth', 'peregrineHeavy', 'peregrine9'].find((t) => sim.readyVehicles(s, t).length) ?? 'peregrine9';
        sim.setRocket(s, pick);
      }
      this.lastDest = null;
    } else {
      this.hud.setHint(`${DESTINATIONS[id].name} is locked.`);
    }
  }

  setView(v) {
    if (v === this.view) return;
    this.view = v;
    const r = computeMapRect(this.scale.width, this.scale.height, this.view);
    Object.assign(this.mapRect, r);
    this.map.resize();
    this.base.resize();
    this.render();
  }

  recordBest(day) {
    const key = 'perigee-industries-best';
    try {
      const prev = +localStorage.getItem(key);
      if (!prev || day < prev) { localStorage.setItem(key, String(day)); return { day, fresh: true }; }
      return { day: prev, fresh: false };
    } catch {
      return { day, fresh: true };
    }
  }

  get actions() {
    const s = this.s;
    return {
      pickRocket: (id) => sim.setRocket(s, id),
      setLogFilter: (f) => { this.logFilter = f; this.render(); },
      toggleContract: (id) => {
        if (!sim.toggleContract(s, id)) this.hud.setHint('One destination per launch: unload the others first.');
        this.lastDest = null;
      },
      setPlan: (id) => sim.setPlan(s, id),
      cycleSatGen: () => sim.cycleSatGen(s),
      skyTab: (id) => { this.skyTab = id; },
      applyLicense: (id) => sim.applyLicense(s, id),
      buyLine: (id) => sim.buyLine(s, id),
      queueBuild: (id, siteId) => sim.queueBuild(s, id, siteId),
      queueSats: (gen, n = 1) => sim.queueSats(s, gen, n),
      cancelBuild: (siteId, id) => sim.cancelBuild(s, siteId, id),
      buyTech: (id) => sim.buyTech(s, id),
      queueTest: (id, siteId) => sim.queueTest(s, id, siteId),
      flyTest: (id) => sim.flyTest(s, id),
      setMarsRoute: (route) => sim.setMarsRoute(s, route),
      viewSite: (id) => { this.siteView = id; if (s.sites[id].status !== 'locked') sim.setSite(s, id); },
      setSite: (id) => sim.setSite(s, id),
      acquireSite: (id, mode) => sim.acquireSite(s, id, mode),
      buyPad: (id) => sim.buyPad(s, id),
      buildTower: (id, i) => sim.buildTower(s, id, i),
      addBay: (id) => sim.addBay(s, id),
      buildWell: (id) => sim.buildWell(s, id),
      buyCommodity: (id, type, amt) => sim.buyCommodity(s, id, type, amt),
      expandTank: (id, type) => sim.expandTank(s, id, type),
      buildPlant: (id, fuel) => sim.buildPlant(s, id, fuel),
      buyDroneship: () => sim.buyDroneship(s),
      setDepotTarget: (t) => { sim.setDepotTarget(s, t); this.saveGame(); this.render(); },
      shipHull: (id, to) => { sim.shipHull(s, id, to); this.saveGame(); },
      factorySite: (id) => { this.factorySite = id; },
      openBase: (body, site) => this.openBase(body, site),
      selectBase: (site) => this.selectBase(site),
      pickHop: (id) => { this.hopModule = this.hopModule === id ? null : id; },
      sendHop: (toSite) => {
        const base = this.activeBase();
        const res = sim.launchHop(s, base.site, this.hopModule, toSite);
        if (res.ok) { this.hopModule = null; this.syncMap(); this.fx.toast?.(`Module on its way to ${DESTINATIONS[toSite].name}`); }
        else this.hud.setHint(res.reason);
      },
      setOrigin: (o) => sim.setOrigin(s, o),
      closeBase: () => this.closeBase(),
      baseSub: (id) => { this.baseSub = id; },
      undo: () => this.undoBase(),
      skipTutorial: () => sim.skipTutorial(s),
      setPolicy: (id) => { this.activeBase().policy = id; },
      startPlace: (pendingId) => {
        if (this.baseView !== 'open') this.openBase();
        this.baseMode = { kind: 'place', pendingId, rot: this.baseMode.rot ?? 0 };
      },
      toggleDuct: () => {
        if (this.baseView !== 'open') this.openBase();
        this.baseMode = this.baseMode.kind === 'duct' ? { kind: 'idle', rot: 0 } : { kind: 'duct', rot: 0, ductFrom: null };
      },
      rotate: () => { if (this.baseMode.kind === 'place') this.baseMode.rot ^= 1; },
      sellSurplus: () => { const got = B.sellSurplus(s, this.activeBase()); sim.note(s, `Sold surface materials for $${got}M.`); },
      queueLocal: (type) => B.queueLocalBuild(s, type, (m) => sim.note(s, m), this.activeBase()),
      lockLoadout: () => { if (sim.lockLoadout(s)) { this.saveGame(); this.checkAutoLaunch(); } },
      cancelLoadout: (id) => { sim.cancelLoadout(s, id); this.saveGame(); },
      launch: () => {
        if (this.fx.busy || sim.launchBlocker(s)) return;
        const origin = this.map.sitePos(s.site) ?? { x: this.mapRect.x + this.mapRect.w / 2, y: this.mapRect.y + this.mapRect.h - 80 };
        this.fx.launch(origin, () => {
          const res = sim.launch(this.s);
          this.syncMap();
          this.saveGame();
          this.time.delayedCall(0, () => this.render());
          return res;
        });
      },
    };
  }

  // ---- main render -----------------------------------------------------
  render() {
    const s = this.s;
    if (this.lastCash !== undefined) {
      const d = s.cash - this.lastCash;
      if (Math.abs(d) >= 0.5) {
        this.fx.floatCash(d, this.mapRect.x + Math.min(260, this.mapRect.w * 0.42), 54);
        if (d >= 1) audio.coin();
      }
    }
    this.lastCash = s.cash;
    this.hud.render();
  }
}
