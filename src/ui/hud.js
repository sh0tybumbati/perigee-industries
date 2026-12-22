// Orbital Glass DOM HUD controller: floating left rail, top telemetry pill, bottom planet/goal bar,
// right mission drawer, site scene, tutorial coach, hover hint, goals & victory modals.
import { BODIES, DESTINATIONS } from '../data.js';
import * as sim from '../sim.js';
import * as B from '../base.js';
import * as audio from '../audio.js';
import { CHAPTERS, currentChapter, chapterDone, goalProgress } from '../goals.js';
import { navIconSvg, sparklineSvg, siteSceneSvg } from './svgArt.js';
import { renderDrawerTab } from './hudPanels.js';
import { LANE_H } from './lane.js';
import { isPhone } from '../layout.js';

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const RAIL_GROUPS = [
  [['mission', 'Launch'], ['fleet', 'Fleet'], ['factory', 'Build']],
  [['sites', 'Sites'], ['skylink', 'Skylink'], ['tech', 'R&D']],
  [['base', 'Bases'], ['depot', 'Depot'], ['log', 'Log']],
];

export class OrbitalHud {
  constructor(scene) {
    this.scene = scene;
    this.el = document.getElementById('hud');
    this.hintText = '';
    this.logSeen = undefined;
    this.bindEvents();
  }

  bindEvents() {
    if (!this.el) return;
    this.el.addEventListener('click', (ev) => {
      const target = ev.target.closest('[data-act]');
      if (!target) return;
      const hint = target.getAttribute('data-hint');
      if (this.scene.helpMode && hint && target.getAttribute('data-act') !== 'toggleHelp') {
        this.setHint(hint);
        return;
      }
      if (target.disabled) return;
      const act = target.getAttribute('data-act');
      if (!act || act === 'noop') return;
      const val = target.getAttribute('data-val') ?? '';
      audio.unlock();
      audio.click();
      this.dispatch(act, val);
    });

    this.el.addEventListener('mouseover', (ev) => {
      const target = ev.target.closest('[data-hint]');
      if (target) this.setHint(target.getAttribute('data-hint'));
    });

    this.el.addEventListener('mouseout', (ev) => {
      const target = ev.target.closest('[data-hint]');
      if (target && !target.contains(ev.relatedTarget)) this.setHint('');
    });
  }

  setHint(text) {
    this.hintText = text || '';
    const node = this.el?.querySelector('#og-hint');
    if (node) node.textContent = this.hintText;
  }

  dispatch(act, val) {
    const sc = this.scene;
    const a = sc.actions;
    switch (act) {
      case 'tab':
        sc.tab = val;
        if (sc.view === 'map') sc.setView('split');
        else sc.render();
        return;
      case 'speed': sc.setSpeed(Number(val)); sc.render(); return;
      case 'mute': audio.setSetting('mute', !audio.getSettings().mute); sc.render(); return;
      case 'autoPause': sc.toggleAutoPause(); return;
      case 'toggleHelp':
        sc.helpMode = !sc.helpMode;
        this.setHint(sc.helpMode ? 'Tips mode: tap any button or row to read what it does.' : '');
        sc.render();
        return;
      case 'fit': sc.resetZoom(); return;
      case 'full':
        if (sc.scale.isFullscreen) sc.scale.stopFullscreen();
        else sc.scale.startFullscreen();
        return;
      case 'newGame':
        if (sc.confirmNew) { sc.newGame(); return; }
        sc.confirmNew = true;
        sc.render();
        sc.time.delayedCall(3000, () => { sc.confirmNew = false; sc.render(); });
        return;
      case 'setBody':
        sc.forceCloseBase();
        sc.map.setBody(val);
        sc.render();
        return;
      case 'toggleBaseView': {
        const [body, site] = val.split(':');
        const base = site ? sim.baseAt(sc.s, site) : sim.baseOn(sc.s, body);
        const open = sc.baseView !== 'closed' && sc.baseBody === body && sc.activeBase() === base;
        if (open) sc.closeBase();
        else {
          if (sc.baseView !== 'closed') sc.forceCloseBase();
          sc.openBase(body, site || null);
        }
        return;
      }
      case 'toggleDrawer': sc.setView(sc.view === 'map' ? 'split' : 'map'); return;
      case 'toggleGoals': sc.goalsOpen = !sc.goalsOpen; sc.render(); return;
      case 'closeVictory': sc.victoryOpen = false; sc.render(); return;
      case 'skipTutorial': sc.act(() => a.skipTutorial()); return;
      case 'setBaseBody':
        sc.act(() => { sc.baseBody = val; sc.baseSite = null; sc.hopModule = null; });
        return;
      // Mission & sim actions
      case 'pickRocket': sc.act(() => a.pickRocket(val)); return;
      case 'setRecovery': sc.act(() => { sc.s.recovery = val; }); return;
      case 'setOrigin': sc.act(() => a.setOrigin(val)); return;
      case 'setMarsRoute': sc.act(() => a.setMarsRoute(val)); return;
      case 'toggleContract': sc.act(() => a.toggleContract(Number(val))); return;
      case 'cancelLoadout': sc.act(() => a.cancelLoadout(Number(val))); return;
      case 'lockLoadout': sc.act(() => a.lockLoadout()); return;
      case 'launch': a.launch(); return;
      case 'cycleSatGen': sc.act(() => a.cycleSatGen()); return;
      case 'adjustSats': sc.act(() => sim.adjustSats(sc.s, Number(val))); return;
      case 'fillSats': sc.act(() => sim.fillSats(sc.s)); return;
      // Fleet
      case 'shipHull': {
        const [id, to] = val.split(':');
        sc.act(() => a.shipHull(Number(id), to));
        return;
      }
      case 'buyDroneship': sc.act(() => a.buyDroneship()); return;
      // Factory
      case 'factorySite': sc.act(() => a.factorySite(val)); return;
      case 'buyLine': sc.act(() => a.buyLine(val)); return;
      case 'buyCommodity': {
        const [sid, type, amt] = val.split(':');
        sc.act(() => a.buyCommodity(sid, type, Number(amt)));
        return;
      }
      case 'cancelBuild': {
        const [sid, id] = val.split(':');
        sc.act(() => a.cancelBuild(sid, Number(id)));
        return;
      }
      case 'queueBuild': {
        const [id, sid] = val.split(':');
        sc.act(() => a.queueBuild(id, sid));
        return;
      }
      case 'queueSats': {
        const [g, n] = val.split(':');
        sc.act(() => a.queueSats(Number(g), Number(n)));
        return;
      }
      // Sites
      case 'viewSite': sc.act(() => a.viewSite(val)); return;
      case 'setSite': sc.act(() => a.setSite(val)); return;
      case 'acquireSite': {
        const [sid, mode] = val.split(':');
        sc.act(() => a.acquireSite(sid, mode));
        return;
      }
      case 'buyPad': sc.act(() => a.buyPad(val)); return;
      case 'buildTower': {
        const [sid, i] = val.split(':');
        sc.act(() => a.buildTower(sid, Number(i)));
        return;
      }
      case 'addBay': sc.act(() => a.addBay(val)); return;
      case 'buildWell': sc.act(() => a.buildWell(val)); return;
      case 'expandTank': {
        const [sid, type] = val.split(':');
        sc.act(() => a.expandTank(sid, type));
        return;
      }
      case 'buildPlant': {
        const [sid, fuel] = val.split(':');
        sc.act(() => a.buildPlant(sid, fuel));
        return;
      }
      // Tech
      case 'buyTech': sc.act(() => a.buyTech(val)); return;
      case 'queueTest': {
        const [id, sid] = val.split(':');
        sc.act(() => a.queueTest(id, sid));
        return;
      }
      case 'flyTest': sc.act(() => a.flyTest(val)); return;
      // Skylink
      case 'setPlan': sc.act(() => a.setPlan(val)); return;
      case 'skyTab': sc.act(() => a.skyTab(val)); return;
      case 'applyLicense': sc.act(() => a.applyLicense(val)); return;
      // Depot
      case 'setDepotTarget': a.setDepotTarget(Number(val)); return;
      // Base
      case 'openBase': sc.openBase(val || sc.baseBody); return;
      case 'closeBase': sc.closeBase(); return;
      case 'selectBase': sc.act(() => a.selectBase(val)); return;
      case 'baseSub': sc.act(() => a.baseSub(val)); return;
      case 'setPolicy': sc.act(() => a.setPolicy(val)); return;
      case 'startPlace': sc.act(() => a.startPlace(Number(val))); return;
      case 'pickHop': sc.act(() => a.pickHop(Number(val))); return;
      case 'sendHop': sc.act(() => a.sendHop(val)); return;
      case 'toggleDuct': sc.act(() => a.toggleDuct()); return;
      case 'rotate': sc.act(() => a.rotate()); return;
      case 'undo': sc.act(() => a.undo()); return;
      case 'sellSurplus': sc.act(() => a.sellSurplus()); return;
      case 'queueLocal': sc.act(() => a.queueLocal(val)); return;
      // Log
      case 'setLogFilter': a.setLogFilter(val); return;
      default: break;
    }
  }

  render() {
    if (!this.el) return;
    const sc = this.scene;
    const s = sc.s;
    if (!s) return;

    // Preserve drawer scroll position across ticks
    const prevBody = this.el.querySelector('.og-drawer-body');
    const prevScroll = prevBody ? prevBody.scrollTop : 0;
    const prevTab = this.lastTab;
    if (sc.tab === 'depot' && !s.depot.built) sc.tab = 'mission';
    this.lastTab = sc.tab;

    const lastLog = s.log[s.log.length - 1];
    if (sc.tab === 'log') this.logSeen = lastLog;
    else if (this.logSeen === undefined) this.logSeen = lastLog;
    const unreadLog = sc.tab !== 'log' && lastLog !== this.logSeen;
    const pendingMods = sim.allBases(s).reduce((n, b) => n + b.pending.length, 0);
    const step = sim.tutorialStep(s);

    // 1. Left Rail
    const railHtml = RAIL_GROUPS.map((grp, gi) => {
      const items = grp
        .filter(([id]) => id !== 'depot' || s.depot.built)
        .map(([id, label]) => {
          const on = sc.tab === id && sc.view !== 'map';
          const nudge = step?.tab === id && !on;
          const dot = (id === 'log' && unreadLog) || (id === 'base' && pendingMods > 0 && !on);
          return `<button class="og-nav-btn ${on ? 'on' : ''} ${nudge ? 'nudge' : ''}" data-act="tab" data-val="${id}" data-hint="${esc(label)}">
            ${navIconSvg(id)}<span>${label}</span>${dot ? '<span class="og-nav-dot"></span>' : ''}
          </button>`;
        }).join('');
      return `${gi > 0 ? '<div class="og-rail-div"></div>' : ''}<div class="og-rail-group">${items}</div>`;
    }).join('');

    // 2. Top Telemetry Pill + Controls Pill
    const net = sim.dailyRevenue(s) - sim.OVERHEAD_PER_DAY;
    const runway = sim.runwayDays(s);
    const runCls = runway === Infinity ? 't-green' : runway < 20 ? 't-red' : runway < 60 ? 't-amber' : 't-muted';
    const runTxt = runway === Infinity ? 'Profitable' : `Runway ${runway}d`;
    const st = audio.getSettings();
    const topHtml = `
      <div class="og-top-bar">
        <div class="og-glass og-top-pill">
          <span class="og-brand">PERIGEE</span>
          <span class="og-vsep"></span>
          <span class="og-date og-mono" data-hint="Day ${s.day}">${esc(sim.dateOf(s.day).text)}</span>
          <span class="og-vsep"></span>
          <span class="og-cash og-mono">$${s.cash.toFixed(1)}M</span>
          <span class="og-spark">${sparklineSvg(s.cashHistory)}</span>
          <div class="og-net-wrap og-mono">
            <span class="og-net">${net >= 0 ? '+' : '-'}$${Math.abs(net).toFixed(2)}M/d</span>
            <span class="og-runway ${runCls}">${runTxt}</span>
          </div>
        </div>
        <div class="og-glass og-controls-pill">
          ${[[0, '❚❚'], [1, '1×'], [3, '3×'], [8, '8×']].map(([v, nm]) =>
            `<button class="og-chip-btn og-mono ${sc.speed === v ? 'on' : ''}" data-act="speed" data-val="${v}" data-hint="Space pauses · 1/2/3 set speed.">${nm}</button>`
          ).join('')}
          <span class="og-vsep"></span>
          <button class="og-chip-btn ${st.mute ? 'bad' : ''}" data-act="mute" data-hint="Toggle synthesized audio (M).">${st.mute ? 'Mute' : 'Snd'}</button>
          <button class="og-chip-btn ${st.autoPause ? 'good' : ''}" data-act="autoPause" data-hint="Auto-pause on key events (P).">AP</button>
          <button class="og-chip-btn ${sc.helpMode ? 'warn' : ''}" data-act="toggleHelp" data-hint="Tips mode: tap anything to read its hint.">Tips</button>
          <button class="og-chip-btn" data-act="fit" data-hint="Reset camera zoom.">Fit</button>
          <button class="og-chip-btn" data-act="full" data-hint="Toggle fullscreen.">Full</button>
          <button class="og-chip-btn ${sc.confirmNew ? 'bad' : ''}" data-act="newGame" data-hint="Start a new company (asks first).">${sc.confirmNew ? 'Erase?' : 'New'}</button>
        </div>
      </div>`;

    // 3. Bottom Planet Switcher, Base Chips, Goal Pill & Drawer Toggle
    const bodyBtns = Object.entries(BODIES).map(([id, b]) => {
      const on = sc.map.bodyId === id && sc.baseView === 'closed';
      const inbound = id !== 'earth' ? sim.activeTrips(s).filter((t) => DESTINATIONS[t.dest].body === id).length : 0;
      return `<button class="og-chip-btn ${on ? 'on' : ''}" data-act="setBody" data-val="${id}">${esc(b.name)}${inbound ? ` · ${inbound}` : ''}</button>`;
    }).join('');

    let baseBtns = '';
    for (const body of ['moon', 'mars']) {
      const bases = sim.basesOf(s, body);
      bases.forEach((base, i) => {
        const open = sc.baseView !== 'closed' && sc.baseBody === body && sc.activeBase() === base;
        const shortNm = bases.length > 1
          ? DESTINATIONS[base.site].name.replace(/^(Mare|Oceanus) /, '').replace(/ Crater$/, '').slice(0, 12)
          : body === 'mars' ? 'Mars Base' : 'Moon Base';
        baseBtns += `<button class="og-chip-btn ${open ? 'good' : base.pending.length ? 'warn' : ''}" data-act="toggleBaseView" data-val="${body}:${i ? base.site : ''}" data-hint="Zoom into ${esc(DESTINATIONS[base.site].name)}.">${esc(shortNm)}${base.pending.length ? ` · ${base.pending.length}` : ''}</button>`;
      });
    }

    const ch = currentChapter(s);
    const g = ch?.goals.find((x) => s.goals[x.id] == null);
    const prog = g && goalProgress(s, g);
    const goalText = !ch ? 'Colony won · all goals complete' : `${ch.name}: ${g.text}${prog ? ` (${prog[0]}/${prog[1]})` : ''}`;

    const bottomHtml = `
      <div class="og-bottom-bar">
        <div class="og-glass og-body-pills">
          ${bodyBtns}
          ${baseBtns ? `<span class="og-vsep"></span>${baseBtns}` : ''}
        </div>
        <div class="og-goal-row">
          ${!step ? `<button class="og-glass og-goal-pill ${sc.goalsOpen ? 'on' : ''}" data-act="toggleGoals" data-hint="View all 7 campaign chapters & rewards.">
            <span class="og-goal-tag">GOAL</span>
            <span class="og-goal-text">${esc(goalText)}</span>
          </button>` : ''}
          <button class="og-glass og-chip-btn" data-act="toggleDrawer" data-hint="Collapse or expand the right control panel.">${sc.view === 'map' ? 'Show Panel' : 'Map Only'}</button>
        </div>
      </div>`;

    // 4. Contextual Floating Map Cards (Base Header Badge, Site Scene, Tutorial Coach, Hint)
    const activeBase = sc.baseView === 'open' ? sc.activeBase() : null;
    const baseBannerHtml = activeBase
      ? `<div class="og-glass og-base-banner ${sc.laneShown ? 'below-lane' : ''}">
          <span class="t-cyan" style="font-weight:800">${esc(DESTINATIONS[activeBase.site].name)}</span>
          <span class="t-muted">Top-down base grid</span>
          ${activeBase.storm ? `<span class="og-badge warn">DUST STORM · ${activeBase.storm.daysLeft}d</span>` : ''}
        </div>`
      : '';

    const sceneSiteId = sc.tab === 'sites' ? (sc.siteView && s.sites[sc.siteView] ? sc.siteView : s.site) : sc.tab === 'factory' ? sc.factorySite : null;
    const sceneSvg = sc.view !== 'map' && sc.baseView === 'closed' && sceneSiteId ? siteSceneSvg(s, sceneSiteId) : '';
    const siteSceneHtml = sceneSvg ? `<div class="og-glass og-site-scene">${sceneSvg}</div>` : '';

    const coachHtml = step
      ? `<div class="og-glass og-coach ${sc.laneShown ? 'below-lane' : ''}">
          <div class="og-coach-step">TUTORIAL · ${sim.TUTORIAL.indexOf(step) + 1} OF ${sim.TUTORIAL.length}</div>
          <div class="og-coach-title">${esc(step.title)}</div>
          <div class="og-coach-text">${esc(step.text)}</div>
          <div style="text-align:right"><button class="og-btn sm" data-act="skipTutorial">Skip tutorial</button></div>
        </div>`
      : '';

    // 5. Right Glass Drawer
    const ctx = {
      mode: sc.baseMode,
      sub: sc.baseSub,
      view: sc.baseView,
      base: sc.activeBase(),
      body: sc.baseBody,
      factorySite: sc.factorySite,
      siteView: sc.siteView,
      skyTab: sc.skyTab,
      hopModule: sc.hopModule,
      logFilter: sc.logFilter ?? 'all',
    };
    const panel = renderDrawerTab(sc.tab, s, ctx);
    const drawerHtml = `
      <aside class="og-glass og-drawer">
        <div class="og-drawer-head">
          <div style="min-width:0">
            <div class="og-drawer-kicker">${esc(panel.kicker)}</div>
            <h2 class="og-drawer-title">${esc(panel.title)}</h2>
            ${panel.sub ? `<div class="og-drawer-sub">${panel.sub}</div>` : ''}
          </div>
          ${panel.badge ?? ''}
        </div>
        <div class="og-drawer-body">${panel.body}</div>
        ${panel.foot ? `<div class="og-drawer-foot">${panel.foot}</div>` : ''}
      </aside>`;

    // 6. Modals (Goals & Victory)
    const goalsModalHtml = sc.goalsOpen ? this.renderGoalsModal(s) : '';
    const victoryModalHtml = sc.victoryOpen ? this.renderVictoryModal(s) : '';

    this.el.innerHTML = `
      <div class="og-root ${sc.view === 'map' ? 'map-only' : ''}">
        <nav class="og-glass og-rail" aria-label="Main navigation">${railHtml}</nav>
        ${topHtml}
        ${baseBannerHtml}
        ${coachHtml}
        ${siteSceneHtml}
        <div id="og-hint" class="og-glass og-hint">${esc(this.hintText)}</div>
        ${bottomHtml}
        ${drawerHtml}
        ${goalsModalHtml}
        ${victoryModalHtml}
      </div>`;

    const nextBody = this.el.querySelector('.og-drawer-body');
    if (nextBody && prevTab === sc.tab) nextBody.scrollTop = prevScroll;
    this.measure();
  }

  // The top and bottom bars wrap to more rows on narrow screens, so whatever sits under or over them follows their real size.
  measure() {
    const root = this.el.querySelector('.og-root');
    const top = this.el.querySelector('.og-top-bar').getBoundingClientRect().bottom;
    const bottom = this.el.querySelector('.og-bottom-bar').getBoundingClientRect().top;
    const underTop = Math.round(isPhone(innerWidth, innerHeight) ? top + 6 : Math.max(64, top + 20));
    root.style.setProperty('--og-under-top', `${underTop}px`);
    root.style.setProperty('--og-over-bottom', `${Math.round(innerHeight - bottom)}px`);
    const banner = this.el.querySelector('.og-base-banner')?.getBoundingClientRect();
    const lane = this.scene.laneShown ? underTop + LANE_H : 0;
    this.scene.onHudMeasured({ underTop, clearTop: Math.max(top, lane, banner?.bottom ?? 0) + 6, clearBottom: bottom - 6 });
  }

  renderGoalsModal(s) {
    const cur = currentChapter(s);
    const chaptersHtml = CHAPTERS.map((ch, i) => {
      const done = chapterDone(s, ch);
      const open = ch === cur;
      const right = done
        ? `done day ${Math.max(...ch.goals.map((g) => s.goals[g.id]))}`
        : ch.grant ? `grant $${ch.grant}M` : 'the win';
      const goalsList = open
        ? `<div class="og-list" style="margin-top:6px;padding-left:14px">${ch.goals.map((g) => {
          const d = s.goals[g.id] != null;
          const prog = !d && goalProgress(s, g);
          return `<div class="${d ? 't-green' : ''}" style="font-size:11.5px">${d ? '✓' : '○'} ${esc(g.text)}${prog ? ` <span class="og-mono t-cyan">(${prog[0]} / ${prog[1]})</span>` : ''}</div>`;
        }).join('')}
        ${ch.id === 'colony' ? `${(s.colonyMissing ?? []).map((m) => `<div class="t-amber" style="font-size:11px">✗ ${esc(m)}</div>`).join('')}
        <div class="t-muted" style="font-size:10.5px;margin-top:3px">Hold 3 crewed powered habitats, a running Ice Miner &amp; Refinery, and a Mars-based Skyship that has flown home for 180 consecutive days.</div>` : ''}</div>`
        : '';
      return `<div class="og-card" style="${open ? 'border-color:rgba(56,189,248,0.45)' : done ? 'border-color:rgba(74,222,128,0.3)' : 'opacity:0.65'}">
        <div class="og-flex-between">
          <b class="${done ? 't-green' : open ? '' : 't-muted'}" style="font-size:12.5px">${done ? '✓' : open ? '▶' : '•'} ${i + 1}. ${esc(ch.name)}</b>
          <span class="og-mono t-muted" style="font-size:10.5px">${esc(right)}</span>
        </div>
        ${goalsList}
      </div>`;
    }).join('');

    return `<div class="og-modal-backdrop" data-act="toggleGoals">
      <div class="og-modal" onclick="event.stopPropagation()">
        <div class="og-modal-head">
          <div><div class="og-drawer-kicker">Campaign Progression</div><h3 class="og-drawer-title">Company Goals</h3></div>
          <button class="og-btn sm" data-act="toggleGoals">Close</button>
        </div>
        <div class="og-modal-body">${chaptersHtml}</div>
      </div>
    </div>`;
  }

  renderVictoryModal(s) {
    const best = this.scene.recordBest(s.won);
    const lost = s.trips.filter((t) => t.status === 'lost').length;
    const rows = [
      ['Date reached', sim.dateOf(s.won).text],
      ['Years taken', (s.won / 365).toFixed(1)],
      ['Successful flights', sim.reputation(s)],
      ['Vehicles lost', lost],
      ['Skylink subscribers', `${Math.round(sim.totalSubs(s))}k`],
      ['Cash reserves', `$${s.cash.toFixed(0)}M`],
      ['Mars colony crew', sim.basesOf(s, 'mars').reduce((n, b) => n + B.baseStatus(b).crew, 0)],
    ];
    return `<div class="og-modal-backdrop">
      <div class="og-modal victory">
        <div class="og-modal-head">
          <div><div class="og-drawer-kicker t-green">Campaign Complete</div><h3 class="og-drawer-title t-green">A Self-Sustaining Mars Colony</h3></div>
        </div>
        <div class="og-modal-body">
          <div style="font-size:13px;color:#cbd5e1">Perigee Industries has achieved permanent interplanetary permanence.</div>
          <div class="og-card og-list" style="gap:6px">${rows.map(([k, v]) =>
            `<div class="og-flex-between"><span class="t-muted">${k}</span><b class="og-mono">${esc(v)}</b></div>`
          ).join('')}</div>
          <div class="t-amber" style="text-align:center;font-size:11.5px">${best.fresh ? 'Your fastest finish so far!' : `Personal best: ${(best.day / 365).toFixed(1)} years.`}</div>
          <button class="og-cta lock" data-act="closeVictory">Continue in Sandbox Mode</button>
        </div>
      </div>
    </div>`;
  }
}
