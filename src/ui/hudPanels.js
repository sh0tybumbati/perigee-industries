// All 9 Orbital Glass drawer panel renderers: Mission, Fleet, Factory, Sites, Base, R&D, Skylink, Depot, Log.
import {
  ROCKETS, REGIONS, TECH, DESTINATIONS, BODIES, SAT_DESTS, SITES, SITE_IDS, LINE_COSTS, TOWER_COST,
  DRONESHIP_COST, MAX_DRONESHIPS, RECOVERY_MODES, COMMODITIES, TANK_STEP, PLANT_COST, PLANT_MAX,
  MARKETS, PLANS, SATS, WELL_COST, MAX_WELLS, PLANT_RATE, LEASE_FEE, BAY_FEE, DEPOT_CAP, TANKER_LOAD,
  BOILOFF_PER_DAY, SAT_BATCH_DAYS, DEMAND_YEARS, HOP, PROTOS, MARS_RETURN, MODULES, DRONE_POLICIES,
  STOCK_PRICES, STOCK_KEEP, LOCAL_RECIPES, DUCT_COST, MARS_ROUTES,
} from '../data.js';
import * as sim from '../sim.js';
import * as B from '../base.js';
import { rocketSvg, fairingSvg } from './svgArt.js';

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = (act, val = '', hint = '') =>
  `data-act="${esc(act)}"${val !== '' && val != null ? ` data-val="${esc(val)}"` : ''}${hint ? ` data-hint="${esc(hint)}"` : ''}`;

const tenureClass = { owned: 'good', leased: 'warn', locked: 'dim' };
const tenureLabel = { owned: 'OWNED', leased: 'LEASED', locked: 'CLOSED' };
const stateClass = { ready: 't-green', refit: 't-amber', flying: 't-cyan', shipping: 't-cyan' };
const roleClass = { payload: 't-cyan', tanker: 't-amber', depot: 't-violet', module: 't-violet', hop: 't-green' };

function costHint(s) {
  const c = sim.launchCosts(s);
  const short = { Operations: 'Ops', 'Refurbishment parts': 'Refurb', 'Expended upper stage': 'Upper stage', 'Hangar rental': 'Hangar', 'Pad lease': 'Pad lease' };
  const parts = c.items.map((i) => `${i.label.startsWith('Propellant') ? 'Fuel bought' : short[i.label] ?? i.label} $${i.amt}M`);
  return `${Math.round(c.fuel.fromTanks)} t ${c.fuel.type} from tanks${parts.length ? ' · ' : ''}${parts.join(' · ')}`;
}

// ---- 1. MISSION (Launch) ----------------------------------------------------------------
function renderMission(s) {
  const r = sim.rocketDef(s);
  const eff = sim.effDest(s);
  const ed = DESTINATIONS[eff];
  const payload = r.role === 'payload';

  let req = 'No depot propellant needed. Any payload vehicle can fly here.';
  let reqCls = 't-muted';
  if (!sim.destUnlocked(s, eff)) {
    req = `Locked: research ${TECH.find((t) => t.id === ed.locked).name}.`;
    reqCls = 't-red';
  } else if (sim.originIsMars(s)) {
    const w = sim.marsReturnWindow(s.day);
    req = `${w.open ? `Return window open (${w.closesIn}d left)` : `Return window opens in ${w.opensIn}d`} · ${MARS_RETURN.hullFuel} t + ${MARS_RETURN.fuelPerTon} t/t Mars methalox (${MARS_RETURN.ascentRisk * 100}% ascent / ${MARS_RETURN.landRisk * 100}% landing risk)`;
    reqCls = w.open ? 't-green' : 't-amber';
  } else if (ed.body === 'mars') {
    const w = sim.marsWindow(s.day);
    const win = w.open ? `Window open (${w.closesIn}d left)` : `Window opens in ${w.opensIn}d`;
    const risks = sim.marsRisks(s);
    req = s.marsRoute === 'moon'
      ? `${win} · Moon route: ${MARS_ROUTES.moon.hullFuel} t + ${MARS_ROUTES.moon.fuelPerTon} t/t lunar methalox (${Math.round(risks.moonLand * 100)}% landing risk)`
      : `${win} · Direct: ${ed.prop} t/t depot prop (+${Math.round(risks.ascent * 100)}% ascent / ${Math.round(risks.land * 100)}% landing risk)`;
    reqCls = w.open ? 't-green' : 't-amber';
  } else if (ed.body !== 'earth') {
    req = `Requires Skyship + ${ed.prop} t depot propellant per tonne of payload.`;
    reqCls = 't-amber';
  }
  if (r.role === 'module') { req = 'Module ship lands at a Moon or Mars site and becomes a surface base module.'; reqCls = 't-amber'; }
  else if (!payload) { req = 'Tanker & depot ships always operate in Low Earth Orbit.'; reqCls = 't-muted'; }

  // Vehicle selector
  const types = Object.keys(ROCKETS).filter((id) => sim.fleetOf(s, id).length || id === s.rocket);
  const vehHtml = types.map((id) => {
    const total = sim.fleetOf(s, id).length;
    const here = (v) => sim.hullOrigin(v) === sim.flightOrigin(s) && (sim.flightOrigin(s) !== 'earth' || sim.hullSite(v) === s.site);
    const ready = sim.readyVehicles(s, id).filter(here).length;
    const on = id === s.rocket;
    return `<button class="og-veh-card ${on ? 'on' : ''}" ${attr('pickRocket', id, `${ROCKETS[id].name}: ${ready} ready here, ${total} in fleet.`)}>
      ${rocketSvg(id, 18, 26)}
      <div style="min-width:0">
        <div style="font-weight:700;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(ROCKETS[id].short)}</div>
        <div class="og-mono t-muted" style="font-size:10px">${ready}/${total} ready</div>
      </div>
    </button>`;
  }).join('');

  const v = sim.nextVehicle(s, s.rocket);
  const risk = Math.round(sim.failChance(s) * 100);
  const nextLine = v
    ? `<span class="og-mono t-muted" style="font-size:10.5px">Next: <b style="color:#eaf2ff">${esc(v.serial)}</b> · ${v.flights}/${sim.coreLife(s, s.rocket)} flights · risk ~${risk}%${s.rocket === 'behemoth' ? ' (proto)' : ''}</span>`
    : `<span class="t-amber" style="font-size:10.5px">${esc(sim.fleetOf(s, s.rocket).length ? (sim.launchBlocker(s) ?? 'No hull ready at this site.') : 'None in fleet — build one in Build tab.')}</span>`;

  // Site / origin / recovery strip
  const site = s.sites[s.site];
  const hullsAt = (where) => sim.fleetOf(s, 'skyship').filter((x) => x.site === where).length;
  const marsPick = payload && DESTINATIONS[eff].body === 'mars' && s.rocket === 'skyship';
  const originPick = payload && s.dest === 'leo' && hullsAt('mars') > 0;

  let originLeft = '';
  if (sim.originIsMars(s)) {
    originLeft = `<div><b class="t-cyan">From Mars base</b> <span class="og-mono t-muted" style="font-size:10.5px">${Math.round(s.marsBase?.stock.methalox ?? 0)} t CH4/LOX · ${hullsAt('mars')} hull(s)</span></div>`;
  } else if (sim.originIsMoon(s)) {
    originLeft = `<div><b class="t-cyan">From Moon base</b> <span class="og-mono t-muted" style="font-size:10.5px">${Math.round(s.base?.stock.methalox ?? 0)} t CH4/LOX · ${hullsAt('moon')} hull(s)</span></div>`;
  } else {
    const fuels = sim.propParts(sim.fuelNeed(s).type, 1).map((p) => `${Math.round(site.stock[p.type])} t ${p.type === 'lox' ? 'LOX' : p.type === 'kerolox' ? 'RP-1' : 'CH4'}`).join(' · ');
    originLeft = `<div><span class="og-badge ${tenureClass[site.status]}">${SITES[s.site].letter} · ${esc(SITES[s.site].short)}</span> <span class="og-mono t-muted" style="font-size:10px;margin-left:4px">${fuels}</span></div>`;
  }

  let originRight = '';
  if (originPick) {
    originRight = `<div class="og-flex-wrap">${[['earth', 'Earth'], ['mars', 'Mars']].map(([id, nm]) =>
      `<button class="og-btn sm ${s.origin === id ? 'on' : ''}" ${attr('setOrigin', id, id === 'mars' ? 'Fly a Mars-based Skyship home to LEO.' : 'Launch from an Earth pad.')}>${nm}</button>`
    ).join('')}</div>`;
  } else if (marsPick) {
    originRight = `<div class="og-flex-wrap">${[['direct', 'Direct'], ['moon', 'Moon']].map(([id, nm]) =>
      `<button class="og-btn sm ${s.marsRoute === id ? 'on' : ''}" ${attr('setMarsRoute', id, MARS_ROUTES[id].name)}>${nm}</button>`
    ).join('')}</div>`;
  } else if (!r.catch) {
    originRight = `<div class="og-flex-wrap">${Object.entries(RECOVERY_MODES).map(([id, m]) => {
      const on = sim.recoveryOf(s) === id;
      const ok = sim.recoveryAllowed(s, id);
      return `<button class="og-btn sm ${on ? 'on' : ''}" ${ok ? '' : 'disabled'} ${attr('setRecovery', id, ok ? m.hint : `Research ${id === 'rtls' ? 'Booster Landing' : 'Droneship Recovery'} first.`)}>${esc(m.name)}</button>`;
    }).join('')}</div>`;
  } else {
    originRight = `<span class="t-dim" style="font-size:10px">Tower catch</span>`;
  }

  // Body content: either special role info or Fairing + Contracts + Satellites + Locked loadouts
  let middleHtml = '';
  if (!payload) {
    const need = sim.modulePropNeed(s);
    const lines = r.role === 'module'
      ? [
        `This hull becomes a <b>${esc(MODULES[r.module].name)}</b> on your ${DESTINATIONS[s.dest].body === 'mars' ? 'Mars' : 'Moon'} base. ${esc(MODULES[r.module].blurb)}`,
        (() => {
          const body = DESTINATIONS[s.dest].body === 'mars' ? 'mars' : 'moon';
          const there = sim.baseOn(s, body);
          const nm = body === 'mars' ? 'Mars' : 'Moon';
          return there ? `Main ${nm} base is at ${DESTINATIONS[there.site].name}. Landing at another site founds a new outpost.` : `First module ship founds your ${nm} base at the landing site selected on the map.`;
        })(),
        `Burns <b class="og-mono">${need} t</b> depot propellant at launch (depot: <b class="og-mono">${Math.floor(s.depot.prop)} t</b>).`,
      ]
      : r.role === 'tanker'
        ? [
          `Delivers <b class="og-mono">${TANKER_LOAD} t</b> of CH4/LOX to the LEO propellant depot from launch site tanks.`,
          `Current depot level: <b class="og-mono">${Math.floor(s.depot.prop)} / ${DEPOT_CAP} t</b>.`,
          s.depot.built ? 'Tip: enable Auto-Refill in the Depot tab to automate tanker flights.' : 'Deploy the LEO Depot ship first.',
        ]
        : [
          'Deploys a permanent Skyship Propellant Depot in Low Earth Orbit (single-use hull).',
          `Stores up to <b class="og-mono">${DEPOT_CAP} t</b> CH4/LOX with 0.4%/day boil-off.`,
        ];
    middleHtml = `<div class="og-card">
      <div class="og-sec" style="margin-bottom:6px">${r.role === 'tanker' ? 'TANKER RUN' : r.role === 'module' ? 'MODULE DELIVERY' : 'DEPOT DEPLOYMENT'}</div>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:11.5px;color:#cbd5e1">${lines.map((l) => `<div>${l}</div>`).join('')}</div>
    </div>`;
  } else {
    const t = sim.manifestTotals(s);
    const cap = sim.capacity(s);
    const mFrac = cap.mass ? t.mass / cap.mass : 0;
    const vFrac = cap.volume ? t.volume / cap.volume : 0;
    const barCol = (f) => (f > 1 ? '#fb7185' : f > 0.85 ? '#fbbf24' : '#38bdf8');

    const fairingHtml = `<div class="og-fairing">
      ${fairingSvg(vFrac, mFrac)}
      <div class="og-fairing-bars">
        <div>
          <div class="og-flex-between" style="font-size:10px;margin-bottom:3px"><span class="t-muted">PAYLOAD MASS</span><span class="og-mono ${mFrac > 1 ? 't-red' : ''}">${t.mass} / ${cap.mass} t</span></div>
          <div class="og-track"><div class="og-fill" style="width:${Math.min(100, mFrac * 100)}%;background:${barCol(mFrac)}"></div></div>
        </div>
        <div>
          <div class="og-flex-between" style="font-size:10px;margin-bottom:3px"><span class="t-muted">FAIRING VOLUME</span><span class="og-mono ${vFrac > 1 ? 't-red' : ''}">${t.volume} / ${cap.volume} m³</span></div>
          <div class="og-track"><div class="og-fill" style="width:${Math.min(100, vFrac * 100)}%;background:${barCol(vFrac) === '#38bdf8' ? '#4ade80' : barCol(vFrac)}"></div></div>
        </div>
      </div>
    </div>`;

    // Satellite batch controls OR TLI propellant strip
    const need = sim.tliNeed(s);
    const gen1 = s.tech.has('gen1') && sim.flightOrigin(s) === 'earth';
    const satsOk = SAT_DESTS.includes(s.dest);
    let satHtml = '';
    if (need) {
      const ok = s.depot.prop >= need && s.rocket === 'skyship';
      satHtml = `<div class="og-card og-flex-between" style="padding:7px 9px">
        <span style="font-size:11px">TLI Propellant Needed</span>
        <span class="og-mono ${ok ? 't-green' : 't-amber'}" style="font-weight:700">${need} t (depot ${Math.floor(s.depot.prop)} t)</span>
      </div>`;
    } else if (gen1 && satsOk) {
      const maxRoom = Math.min(sim.satCap(s), s.satStock[s.satGen]);
      const room = s.sats < maxRoom;
      const why = s.satStock[s.satGen] ? `Fits up to ${sim.satCap(s)} ${SATS[s.satGen].name} satellites.` : 'No satellites in stock — build batches in the Build tab.';
      satHtml = `<div class="og-card" style="padding:7px 9px;display:flex;flex-direction:column;gap:6px">
        <div class="og-flex-between">
          <span style="font-size:10.5px;font-weight:700">Skylink Sats <span class="og-mono t-cyan">${s.sats}/${sim.satCap(s)}</span> <span class="t-muted og-mono">(${s.satStock[s.satGen]} built)</span></span>
          <button class="og-btn sm" ${attr('cycleSatGen', '', `${SATS[s.satGen].name}: ${SATS[s.satGen].capacity}k subs each, ${SATS[s.satGen].mass} t. Click to cycle generation.`)}>${esc(SATS[s.satGen].name)}</button>
        </div>
        <div class="og-flex-wrap" style="justify-content:space-between">
          <div class="og-flex-wrap">
            <button class="og-btn sm" ${s.sats > 0 ? '' : 'disabled'} ${attr('adjustSats', -sim.SAT_BATCH * 5)}>-${sim.SAT_BATCH * 5}</button>
            <button class="og-btn sm" ${s.sats > 0 ? '' : 'disabled'} ${attr('adjustSats', -sim.SAT_BATCH)}>-${sim.SAT_BATCH}</button>
            <button class="og-btn sm" ${room ? '' : 'disabled'} ${attr('adjustSats', sim.SAT_BATCH, why)}>+${sim.SAT_BATCH}</button>
            <button class="og-btn sm" ${room ? '' : 'disabled'} ${attr('adjustSats', sim.SAT_BATCH * 5, why)}>+${sim.SAT_BATCH * 5}</button>
          </div>
          <button class="og-btn sm on" ${room ? '' : 'disabled'} ${attr('fillSats', '', why)}>Fill</button>
        </div>
      </div>`;
    }

    // Locked loadouts queue
    let lockedHtml = '';
    if (s.locked.length) {
      lockedHtml = `<div>
        <div class="og-sec" style="margin-bottom:5px"><span>LOCKED LOADOUTS · ${s.locked.length}</span><span class="og-sec-sub">auto-launch when ready</span></div>
        <div class="og-list">${s.locked.map((l) => {
          const why = sim.loadoutBlocker(s, l);
          return `<div class="og-row on" style="padding:5px 8px">
            <div style="min-width:0">
              <div style="font-size:11px;font-weight:700">${esc(ROCKETS[l.rocket].short)} → ${esc(DESTINATIONS[l.dest].name)}${l.sats ? ` + ${l.sats} sats` : ''}</div>
              <div class="og-mono ${why ? 't-cyan' : 't-green'}" style="font-size:10px">${esc(why ?? 'Launching next tick…')}</div>
            </div>
            <button class="og-btn sm danger" ${attr('cancelLoadout', l.id, 'Withdraw this loadout and return its contracts to the board.')}>Cancel</button>
          </div>`;
        }).join('')}</div>
      </div>`;
    }

    // Contracts list (all contracts, natively scrollable!)
    const sorted = [...s.contracts].sort((a, b) => (b.dest === s.dest) - (a.dest === s.dest) || b.payout - a.payout);
    const contractsHtml = sorted.length
      ? sorted.map((c) => {
        const on = s.manifest.includes(c.id);
        const match = c.dest === s.dest;
        const d = DESTINATIONS[c.dest];
        const best = c.origin === 'mars' ? null : sim.bestSiteFor(s, c);
        const region = REGIONS.find((rg) => rg.id === c.region);
        const shipStr = SITE_IDS.filter((id) => s.sites[id].status !== 'locked').map((id) => `${SITES[id].letter} ${sim.shipDays(c, id)}d`).join(', ');
        const lk = sim.loadoutOf(s, c);
        const hint = lk
          ? `Locked in: shipping to ${SITES[lk.site].short}. Click to cancel this whole loadout.`
          : `${c.customer}${region ? ` (${region.name})` : ''} → ${d.name}. Expires day ${c.expires}.${region ? ` Shipping: ${shipStr}.` : ''}${c.prop ? ` Burns ${c.prop} t depot prop.` : ''}`;
        let badgeHtml = '';
        if (lk) {
          const left = sim.contractReady(s, c, lk.site) - s.day;
          badgeHtml = `<span class="og-badge ${left > 0 ? '' : 'good'} og-mono">🔒 ${left > 0 ? `${left}d` : 'ready'}</span>`;
        } else if (best) {
          const days = sim.shipDays(c, best.id);
          const padWait = Math.max(0, best.day - days - s.day);
          const colCls = padWait === 0 ? 't-green' : padWait <= 3 ? 't-amber' : 't-dim';
          badgeHtml = `<span class="${colCls} og-mono" style="display:inline-flex;align-items:center;gap:4px;font-size:10px"><span class="og-site-letter">${SITES[best.id].letter}</span>${days ? `${days}d` : 'now'}</span>`;
        } else if (c.origin === 'mars') {
          badgeHtml = `<span class="og-badge">Mars</span>`;
        } else {
          badgeHtml = `<span class="og-badge bad">no site</span>`;
        }
        return `<button class="og-row click ${on ? 'on' : ''} ${match || on ? '' : 'dim'}" ${attr(lk ? 'cancelLoadout' : 'toggleContract', lk ? lk.id : c.id, hint)}>
          <div style="min-width:0;flex:1">
            <div style="font-weight:700;font-size:11.5px;display:flex;align-items:center;gap:6px">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.customer)}</span>
              <span class="${c.prop ? 't-cyan' : 't-muted'}" style="font-size:10px;font-weight:600">${esc(d.name)}</span>
            </div>
            <div class="og-mono t-muted" style="font-size:10px">${c.mass} t · ${c.volume} m³</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
            ${badgeHtml}
            <span class="og-mono t-green" style="font-weight:800;font-size:12px;min-width:44px;text-align:right">$${c.payout}M</span>
          </div>
        </button>`;
      }).join('')
      : `<div class="t-muted" style="font-size:11.5px;padding:6px 2px">No contracts on the board. New offers arrive every few days.</div>`;

    middleHtml = `${fairingHtml}${satHtml}${lockedHtml}
      <div>
        <div class="og-sec" style="margin-bottom:5px"><span>CONTRACTS · ${sorted.length}</span><span class="og-sec-sub">one destination per launch</span></div>
        <div class="og-list">${contractsHtml}</div>
      </div>`;
  }

  // Pinned footer: Integrated Launch Receipt + Primary CTA (fixes old map/goal overlap!)
  const t = sim.manifestTotals(s);
  const showReceipt = r.role !== 'payload' || t.payout > 0 || s.sats > 0;
  let receiptHtml = '';
  if (showReceipt) {
    const c = sim.launchCosts(s);
    const hasHull = r.role === 'payload' && sim.recoveryOf(s) === 'expend';
    const items = c.items.length
      ? c.items.map((i) => `<div class="og-receipt-row"><span>${esc(i.label.startsWith('Propellant') ? 'Propellant bought' : i.label)}</span><span class="og-mono">$${i.amt}M</span></div>`).join('')
      : `<div class="og-receipt-row"><span>Fuel drawn from site tanks</span><span class="og-mono">$0M</span></div>`;
    const hullRow = hasHull
      ? `<div class="og-receipt-row"><span>Expended booster replacement</span><span class="og-mono">~$${sim.buildCostAt(s.rocket, s.site).cost}M</span></div>`
      : '';
    const profitRow = r.role === 'payload'
      ? (() => {
        const net = t.payout - c.total;
        return `<div class="og-receipt-row total">
          <span>Cost <span class="og-mono t-red">$${c.total}M</span> · Payout <span class="og-mono t-green">+$${t.payout}M</span></span>
          <span class="og-mono ${net >= 0 ? 't-green' : 't-red'}">Net ${net >= 0 ? '+' : '-'}$${Math.abs(net).toFixed(1)}M</span>
        </div>`;
      })()
      : `<div class="og-receipt-row total"><span>Launch cost now</span><span class="og-mono t-red">$${c.total}M</span></div>`;
    receiptHtml = `<div class="og-receipt">${items}${hullRow}${profitRow}</div>`;
  }

  const blocker = sim.launchBlocker(s);
  const total = sim.launchCost(s);
  const shipDays = sim.shipDaysNeeded(s);
  const ctaHtml = payload && (s.manifest.length || s.sats) && shipDays > 0
    ? `<button class="og-cta lock" ${attr('lockLoadout', '', 'Accept contracts: payloads ship to the pad and auto-launch on arrival.')}>LOCK IN LOADOUT · ships ${shipDays}d ($${total}M)</button>`
    : `<button class="og-cta launch" ${blocker ? 'disabled' : ''} ${attr('launch', '', costHint(s))}>${blocker ? `LAUNCH BLOCKED · ${esc(blocker)}` : `LAUNCH TO ${esc(ed.name.toUpperCase())} · $${total}M`}</button>`;

  return {
    kicker: `${BODIES[ed.body].name} · ${ed.kind === 'site' ? 'Landing Site' : 'Orbit'} · ${ed.days}d one way`,
    title: ed.name,
    sub: `<span class="${reqCls}">${esc(req)}</span>`,
    badge: `<span class="og-badge">${esc(SITES[s.site].letter)} · ${esc(SITES[s.site].short)}</span>`,
    body: `
      <div>
        <div class="og-sec" style="margin-bottom:5px"><span>VEHICLE</span>${nextLine}</div>
        <div class="og-veh-grid">${vehHtml}</div>
      </div>
      <div class="og-flex-between">${originLeft}${originRight}</div>
      ${middleHtml}`,
    foot: `${receiptHtml}${ctaHtml}`,
  };
}

// ---- 2. FLEET ---------------------------------------------------------------------------
function renderFleet(s) {
  const sorted = [...s.fleet].sort((a, b) => a.type.localeCompare(b.type) || a.serial.localeCompare(b.serial));
  const hullsHtml = sorted.length
    ? sorted.map((v) => {
      const st = sim.vehicleState(s, v);
      const r = ROCKETS[v.type];
      const to = sim.nextShipSite(s, v);
      const canShip = to && !sim.shipHullBlocker(s, v, to);
      const isNext = v.type === s.rocket && st === 'ready' && v === sim.nextVehicle(s, v.type);
      const days = st === 'ready' ? '' : ` ${Math.max(1, (st === 'shipping' ? v.transit.arrive : st === 'flying' ? v.returnDay : v.readyDay) - s.day)}d`;
      const loc = st === 'shipping' ? `→ ${SITES[v.transit.to].short}` : v.site === 'moon' ? 'Moon base' : v.site === 'mars' ? 'Mars base' : SITES[v.site ?? 'cape'].short;
      const life = sim.coreLife(s, v.type);
      const wear = Math.min(1, v.flights / life);
      const wCol = wear > 0.7 ? '#fb7185' : wear > 0.4 ? '#fbbf24' : '#4ade80';
      const hint = canShip
        ? `Click to ship ${v.serial} to ${SITES[to].short} (${sim.hullMoveDays(sim.hullSite(v), to)}d, $${sim.hullMoveCost(v.type)}M).`
        : st === 'shipping' ? `${v.serial} is in transit to ${SITES[v.transit.to].short}.` : '';
      return `<div class="og-row ${canShip ? 'click' : ''} ${isNext ? 'on' : ''}" ${canShip ? attr('shipHull', `${v.id}:${to}`, hint) : attr('noop', '', hint)}>
        <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1">
          ${rocketSvg(v.type, 16, 24)}
          <div style="min-width:0">
            <div style="font-weight:700;font-size:11.5px">${esc(v.serial)} <span class="t-muted" style="font-weight:500">${esc(r.short)}</span></div>
            <div class="og-mono" style="font-size:10px"><span class="${stateClass[st]}">${st}${days}</span> · <span class="t-muted">${esc(loc)}</span></div>
          </div>
        </div>
        <div style="width:86px;flex-shrink:0">
          <div class="og-flex-between og-mono t-muted" style="font-size:9.5px;margin-bottom:3px"><span>${canShip ? `→ ${SITES[to].letter}` : 'wear'}</span><span>${v.flights}/${life}</span></div>
          <div class="og-track"><div class="og-fill" style="width:${wear * 100}%;background:${wCol}"></div></div>
        </div>
      </div>`;
    }).join('')
    : `<div class="og-card t-amber">No hulls in fleet. Queue one in the Build tab.</div>`;

  // Satellites per launch table
  const gens = [1, 2, 3].filter((g) => s.tech.has(SATS[g].tech));
  const pTypes = [...new Set(s.fleet.map((v) => v.type))].filter((id) => ROCKETS[id].role === 'payload').sort((a, b) => ROCKETS[a].payload - ROCKETS[b].payload);
  let satCapHtml = '';
  if (gens.length && pTypes.length) {
    satCapHtml = `<div>
      <div class="og-sec" style="margin-bottom:5px"><span>SATELLITES PER LAUNCH</span><span class="og-sec-sub">at current landing mode</span></div>
      <div class="og-list">${pTypes.map((id) => {
        const cap = sim.capacityOf(s, id);
        return `<div class="og-row" style="padding:5px 8px">
          <div><b style="font-size:11px">${esc(ROCKETS[id].short)}</b> <span class="og-mono t-muted" style="font-size:10px">${cap.mass}t</span></div>
          <div class="og-flex-wrap og-mono" style="font-size:10px">${gens.map((g) => {
            const n = sim.satCapOf(s, id, g);
            return `<span class="${n ? 't-green' : 't-dim'}">G${g}: ${n ? `${n} (${+(n * SATS[g].capacity).toFixed(1)}k)` : '—'}</span>`;
          }).join('')}</div>
        </div>`;
      }).join('')}</div>
    </div>`;
  }

  // Droneships
  const droneBuy = s.droneships.length < MAX_DRONESHIPS
    ? `<button class="og-btn sm" ${s.tech.has('droneship') && sim.canSpend(s, DRONESHIP_COST) ? '' : 'disabled'} ${attr('buyDroneship', '', s.tech.has('droneship') ? '' : 'Research Droneship Recovery first.')}>Buy $${DRONESHIP_COST}M</button>`
    : '';
  const dronesHtml = s.droneships.map((d, i) => {
    const left = d.busyUntil - s.day;
    return `<div class="og-row" style="padding:6px 9px">
      <b style="font-size:11.5px">Autonomous Droneship ${i + 1}</b>
      <span class="og-mono ${left > 0 ? 't-amber' : 't-green'}" style="font-weight:700">${left > 0 ? `returning ${left}d` : 'READY'}</span>
    </div>`;
  }).join('');

  return {
    kicker: 'Active Vehicles & Recovery',
    title: `Fleet Inventory (${s.fleet.length})`,
    sub: 'Click any ready Earth hull to barge/ship it to another open launch site.',
    body: `
      <div class="og-list">${hullsHtml}</div>
      ${satCapHtml}
      <div>
        <div class="og-sec" style="margin-bottom:5px"><span>DRONESHIPS · ${s.droneships.length}/${MAX_DRONESHIPS}</span>${droneBuy}</div>
        <div class="og-list">${dronesHtml}</div>
      </div>`,
  };
}

// ---- 3. FACTORY (Build) -----------------------------------------------------------------
function renderFactory(s, ctx) {
  const fsites = sim.factorySites(s);
  const fid = fsites.includes(ctx.factorySite) ? ctx.factorySite : 'cape';
  const site = s.sites[fid];
  const nextLine = sim.lineCostOf(fid, site.lines);
  const maxLines = LINE_COSTS.length - (SITES[fid].bare ? 1 : 0);

  const siteBtns = fsites.map((id) =>
    `<button class="og-btn ${id === fid ? 'on' : ''}" ${attr('factorySite', id, SITES[id].catchDiscount ? 'Catch vehicles build 15% cheaper and faster here.' : 'Home factory.')}>${esc(SITES[id].short)} · ${tenureLabel[s.sites[id].status].toLowerCase()}</button>`
  ).join('');

  const lineAction = site.status === 'owned' && nextLine !== undefined
    ? `<button class="og-btn sm" ${sim.canSpend(s, nextLine) ? '' : 'disabled'} ${attr('buyLine', fid)}>${site.lines ? 'Add line' : 'Build 1st line'} $${nextLine}M</button>`
    : site.status !== 'owned' ? `<span class="t-dim" style="font-size:10px">Own site to expand</span>` : '';

  const yardsHtml = ['aluminum', 'steel'].map((metal) => {
    const m = s.market[metal];
    const frac = site.cap[metal] ? site.stock[metal] / site.cap[metal] : 0;
    const colCls = m > 1.15 ? 't-red' : m < 0.9 ? 't-green' : 't-muted';
    return `<div class="og-card" style="padding:7px 9px">
      <div class="og-flex-between" style="margin-bottom:4px">
        <span style="font-weight:700;font-size:11px">${metal === 'steel' ? 'Stainless Steel' : 'Aluminum-Lithium'}</span>
        <span class="og-mono ${colCls}" style="font-size:10.5px">$${sim.spot(s, metal).toFixed(3)}M/t</span>
      </div>
      <div class="og-flex-between" style="gap:8px">
        <div style="flex:1">
          <div class="og-mono t-muted" style="font-size:10px;margin-bottom:3px">${Math.round(site.stock[metal])} / ${site.cap[metal]} t</div>
          <div class="og-track"><div class="og-fill" style="width:${Math.min(100, frac * 100)}%;background:#38bdf8"></div></div>
        </div>
        <button class="og-btn sm" ${sim.buyBlocker(s, fid, metal) ? 'disabled' : ''} ${attr('buyCommodity', `${fid}:${metal}:100`)}>Buy 100 t</button>
      </div>
    </div>`;
  }).join('');

  const queueHtml = site.queue.length
    ? site.queue.map((q, i) => {
      const r = q.kind === 'test' ? { name: PROTOS[q.tech].name } : ROCKETS[q.type];
      const working = i < site.lines;
      const pct = Math.min(100, ((q.total - q.daysLeft) / q.total) * 100);
      return `<div class="og-row" style="padding:6px 9px">
        <div style="flex:1;min-width:0">
          <div class="og-flex-between" style="margin-bottom:3px">
            <b style="font-size:11px">${esc(r.name)}</b>
            <span class="og-mono t-muted" style="font-size:10px">${working ? `${q.daysLeft}d left` : 'queued'}</span>
          </div>
          <div class="og-track"><div class="og-fill" style="width:${pct}%;background:${working ? '#38bdf8' : '#64748b'}"></div></div>
        </div>
        ${q.daysLeft === q.total ? `<button class="og-btn sm danger" ${attr('cancelBuild', `${fid}:${q.id}`, 'Refunds 50% of build cost.')}>Cancel</button>` : ''}
      </div>`;
    }).join('')
    : `<div class="t-muted" style="font-size:11px">Nothing currently in production here.</div>`;

  const buildHtml = Object.keys(ROCKETS).map((id) => {
    const r = ROCKETS[id];
    const blocker = sim.buildBlocker(s, id, fid);
    const { cost, days } = sim.buildCostAt(id, fid);
    const nm = r.role === 'module' ? r.name : r.short;
    const hint = blocker && blocker !== 'Locked'
      ? `${r.name}: ${blocker}`
      : `${r.name}: ${r.payload ? `${r.payload} t, ` : ''}rated ${sim.coreLife(s, id)} flight(s). Uses ${r.steel} t ${r.metal === 'aluminum' ? 'aluminum' : 'steel'}.`;
    return `<button class="og-veh-card" ${blocker ? 'disabled style="opacity:0.42;cursor:not-allowed"' : ''} ${attr('queueBuild', `${id}:${fid}`, hint)}>
      ${blocker !== 'Locked' ? rocketSvg(id, 16, 24) : '<span style="width:16px;text-align:center;opacity:0.5">🔒</span>'}
      <div style="min-width:0">
        <div style="font-weight:700;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(nm)}</div>
        <div class="og-mono t-muted" style="font-size:10px">${blocker === 'Locked' ? 'Locked' : `$${cost}M · ${days}d`}</div>
      </div>
    </button>`;
  }).join('');

  let satPlantHtml = '';
  if (s.tech.has('gen1')) {
    const gens = [1, 2, 3].filter((g) => s.tech.has(SATS[g].tech));
    const stock = gens.map((g) => `${SATS[g].name}: ${s.satStock[g]}`).join(' · ');
    const q = s.satQueue[0];
    satPlantHtml = `<div class="og-card" style="display:flex;flex-direction:column;gap:7px">
      <div class="og-sec"><span>SATELLITE PLANT</span><span class="og-mono ${q ? 't-cyan' : 't-amber'}" style="font-size:10px;text-transform:none">${q ? `${SATS[q.gen].name} ${q.daysLeft}d${s.satQueue.length > 1 ? ` (+${s.satQueue.length - 1})` : ''}` : 'idle'}</span></div>
      <div class="og-mono t-muted" style="font-size:10.5px">In stock: ${esc(stock)}</div>
      <div class="og-list">${gens.map((g) => {
        const b1 = sim.satBuildBlocker(s, g);
        const b5 = sim.satBuildBlocker(s, g, 5);
        return `<div class="og-flex-between" style="gap:5px">
          <button class="og-btn sm" style="flex:1;justify-content:space-between" ${b1 ? 'disabled' : ''} ${attr('queueSats', `${g}:1`, b1 ?? `Queue ${sim.SAT_BATCH} ${SATS[g].name} satellites.`)}>
            <span>${esc(SATS[g].name)} ×${sim.SAT_BATCH}</span><span class="og-mono">$${sim.satBatchCost(g)}M · ${SAT_BATCH_DAYS[g]}d</span>
          </button>
          <button class="og-btn sm" ${b5 ? 'disabled' : ''} ${attr('queueSats', `${g}:5`, b5 ?? `Queue 5 batches (${5 * sim.SAT_BATCH} satellites) for $${(5 * sim.satBatchCost(g)).toFixed(1)}M.`)}>×5</button>
        </div>`;
      }).join('')}</div>
    </div>`;
  }

  return {
    kicker: 'Manufacturing & Satellite Plant',
    title: `${SITES[fid].short} Factory`,
    sub: `Lines ${site.lines}/${maxLines} · Metal drawn from yard (+10% rush if short)`,
    badge: lineAction,
    body: `
      <div class="og-flex-wrap">${siteBtns}</div>
      <div class="og-grid-2">${yardsHtml}</div>
      <div>
        <div class="og-sec" style="margin-bottom:5px"><span>PRODUCTION QUEUE · ${site.queue.length}</span></div>
        <div class="og-list">${queueHtml}</div>
      </div>
      <div>
        <div class="og-sec" style="margin-bottom:5px"><span>QUEUE HULLS</span></div>
        <div class="og-grid-2">${buildHtml}</div>
      </div>
      ${satPlantHtml}`,
  };
}

// ---- 4. SITES ---------------------------------------------------------------------------
function renderSites(s, ctx) {
  const view = ctx.siteView && s.sites[ctx.siteView] ? ctx.siteView : s.site;
  const st = s.sites[view];
  const d = SITES[view];
  const owned = st.status === 'owned';

  const listHtml = SITE_IDS.map((id) => {
    const x = s.sites[id];
    const sd = SITES[id];
    const req = x.status === 'locked' && sd.requires && s.sites[sd.requires].status !== 'owned'
      ? `<span class="t-amber" style="font-size:10px">Needs ${SITES[sd.requires].short}</span>`
      : x.status !== 'locked' ? `<span class="og-mono t-muted" style="font-size:10px">${x.pads.length}p · ${x.bays.length}h</span>` : '';
    return `<button class="og-row click ${id === view ? 'on' : ''} ${x.status === 'locked' ? 'dim' : ''}" ${attr('viewSite', id, sd.blurb)}>
      <div style="display:flex;align-items:center;gap:7px">
        <span class="og-site-letter ${x.status === 'owned' ? 't-green' : x.status === 'leased' ? 't-amber' : 't-dim'}">${sd.letter}</span>
        <div>
          <div style="font-weight:700;font-size:11.5px">${esc(sd.name)}</div>
          <div>${req}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:5px">
        ${id === s.site ? '<span class="og-badge good">ACTIVE</span>' : `<span class="og-badge ${tenureClass[x.status]}">${tenureLabel[x.status]}</span>`}
      </div>
    </button>`;
  }).join('');

  let actionBtns = '';
  if (!owned) {
    if (st.status === 'locked' && d.price.lease !== undefined) {
      actionBtns += `<button class="og-btn sm" ${sim.siteBlocker(s, view, 'lease') ? 'disabled' : ''} ${attr('acquireSite', `${view}:lease`)}>Lease $${d.price.lease}M</button>`;
    }
    actionBtns += `<button class="og-btn sm on" ${sim.siteBlocker(s, view, 'buy') ? 'disabled' : ''} ${attr('acquireSite', `${view}:buy`)}>Buy $${d.price.buy}M</button>`;
  } else if (view !== s.site) {
    actionBtns = `<button class="og-btn sm on" ${attr('setSite', view)}>Set Launch Site</button>`;
  }

  let detailHtml = '';
  if (st.status === 'locked') {
    detailHtml = `<div class="og-card">
      <div style="margin-bottom:6px">${esc(d.blurb)}</div>
      <div class="t-muted" style="font-size:11px">${d.allowDests ? 'Reaches: LEO family only.' : `Cannot reach: ${(d.noDests ?? []).map((x) => DESTINATIONS[x].name).join(', ')}.`}</div>
    </div>`;
  } else {
    const leaseNote = st.status === 'leased'
      ? `<div class="t-amber" style="font-size:10.5px">Leased: $${LEASE_FEE}M/launch, $${BAY_FEE}M/refit. Buy site to build pads, towers & plants.</div>`
      : `<div class="t-muted" style="font-size:10.5px">${esc(d.blurb)}</div>`;

    // Pads
    let padsHtml = '';
    if (d.pads.length > 4) {
      const towers = st.pads.filter((p) => p.tower).length;
      const ready = st.pads.filter((p) => p.busyUntil <= s.day).length;
      const nextBare = st.pads.findIndex((p) => !p.tower);
      const nextCost = sim.padCostOf(view, st.pads.length);
      padsHtml = `<div class="og-card og-flex-between" style="flex-wrap:wrap;gap:6px">
        <span class="og-mono" style="font-size:11px">${st.pads.length ? `${st.pads.length} built · ${towers} towered · ${ready} ready` : 'Bare land — build pads & towers'}</span>
        ${owned ? `<div class="og-flex-wrap">
          <button class="og-btn sm" ${sim.padBlocker(s, view) ? 'disabled' : ''} ${attr('buyPad', view)}>+Pad $${nextCost}M</button>
          <button class="og-btn sm" ${nextBare >= 0 && !sim.towerBlocker(s, view, nextBare) ? '' : 'disabled'} ${attr('buildTower', `${view}:${nextBare}`)}>+Tower $${TOWER_COST}M</button>
        </div>` : ''}
      </div>`;
    } else {
      padsHtml = `<div class="og-list">${d.pads.map((name, i) => {
        const pad = st.pads[i];
        if (pad) {
          const left = pad.busyUntil - s.day;
          return `<div class="og-row" style="padding:5px 8px">
            <div><b style="font-size:11px">${esc(pad.name)}</b> <span class="og-mono ${pad.tower ? 't-green' : 't-dim'}" style="font-size:10px">${pad.tower ? '· tower' : '· no tower'}</span></div>
            <div class="og-flex-wrap">
              <span class="og-mono ${left > 0 ? 't-amber' : 't-green'}" style="font-size:10.5px">${left > 0 ? `busy ${left}d` : 'ready'}</span>
              ${!pad.tower && owned ? `<button class="og-btn sm" ${sim.towerBlocker(s, view, i) ? 'disabled' : ''} ${attr('buildTower', `${view}:${i}`)}>Tower $${TOWER_COST}M</button>` : ''}
            </div>
          </div>`;
        }
        if (i === st.pads.length && owned) {
          return `<div class="og-row dim" style="padding:5px 8px">
            <span style="font-size:11px">${esc(name)} (unbuilt)</span>
            <button class="og-btn sm" ${sim.padBlocker(s, view) ? 'disabled' : ''} ${attr('buyPad', view)}>Build $${sim.padCostOf(view, i)}M</button>
          </div>`;
        }
        return '';
      }).join('')}</div>`;
    }

    // Hangars & Wells
    const maxBays = sim.maxBaysOf(view, st.status);
    const bayName = d.bare ? 'Megahangar' : 'Hangar';
    const bc = sim.bayCostOf(view, st.status);
    const baysHtml = `<div class="og-row" style="padding:6px 9px">
      <div><b style="font-size:11px">${bayName}s ${st.bays.length}/${maxBays}</b> <span class="t-muted" style="font-size:10px">${st.bays.length ? st.bays.map((b) => b.tenure).join(', ') : 'none'}</span></div>
      ${st.bays.length < maxBays ? `<button class="og-btn sm" ${sim.bayBlocker(s, view) ? 'disabled' : ''} ${attr('addBay', view)}>${owned ? `Build` : `Rent`} $${bc}M</button>` : ''}
    </div>`;

    const wellsHtml = d.gas
      ? `<div class="og-row" style="padding:6px 9px">
          <div><b style="font-size:11px">Gas Wells ${st.wells ?? 0}/${MAX_WELLS}</b> <span class="t-muted" style="font-size:10px">halves CH4 plant cost</span></div>
          ${owned ? `<button class="og-btn sm" ${sim.wellBlocker(s, view) ? 'disabled' : ''} ${attr('buildWell', view)}>Drill $${WELL_COST}M</button>` : ''}
        </div>`
      : '';

    // Tanks & Propellant Plants
    const tanksHtml = Object.keys(COMMODITIES).map((type) => {
      const m = s.market[type];
      const isFuel = type === 'kerolox' || type === 'methalox' || type === 'lox';
      const frac = st.cap[type] ? st.stock[type] / st.cap[type] : 0;
      const lvl = st.plants[type] ?? 0;
      const pBlock = isFuel ? sim.plantBlocker(s, view, type) : 'n/a';
      return `<div class="og-card" style="padding:7px 9px;display:flex;flex-direction:column;gap:5px">
        <div class="og-flex-between">
          <b style="font-size:11px">${esc(COMMODITIES[type].name)}</b>
          <span class="og-mono ${m > 1.15 ? 't-red' : m < 0.9 ? 't-green' : 't-muted'}" style="font-size:10.5px">$${sim.spot(s, type).toFixed(4)}M/t</span>
        </div>
        <div class="og-flex-between" style="gap:8px">
          <div class="og-track" style="flex:1"><div class="og-fill" style="width:${Math.min(100, frac * 100)}%;background:${frac < 0.2 ? '#fbbf24' : '#38bdf8'}"></div></div>
          <span class="og-mono t-muted" style="font-size:10px">${Math.round(st.stock[type])}/${st.cap[type]} t</span>
        </div>
        <div class="og-flex-wrap">
          <button class="og-btn sm" ${sim.buyBlocker(s, view, type) ? 'disabled' : ''} ${attr('buyCommodity', `${view}:${type}:100`)}>+100t</button>
          <button class="og-btn sm" ${sim.buyBlocker(s, view, type) ? 'disabled' : ''} ${attr('buyCommodity', `${view}:${type}:99999`)}>Fill</button>
          <button class="og-btn sm" ${sim.tankBlocker(s, view, type) ? 'disabled' : ''} ${attr('expandTank', `${view}:${type}`)}>Tank +${TANK_STEP[type].t}t ($${TANK_STEP[type].cost}M)</button>
          ${isFuel ? `<button class="og-btn sm ${lvl ? 'on' : ''}" ${pBlock ? 'disabled' : ''} ${attr('buildPlant', `${view}:${type}`, pBlock ?? `Produces ${PLANT_RATE[type]} t/day per level at ~30% base price.`)}>${lvl >= PLANT_MAX ? `Plant L${lvl} (${lvl * PLANT_RATE[type]}t/d)` : `Plant L${lvl + 1} $${PLANT_COST}M`}</button>` : ''}
        </div>
      </div>`;
    }).join('');

    detailHtml = `${leaseNote}
      <div>
        <div class="og-sec" style="margin-bottom:5px"><span>PADS · ${st.pads.length}/${owned ? d.pads.length : 1}</span></div>
        ${padsHtml}
      </div>
      <div class="og-list">${baysHtml}${wellsHtml}</div>
      <div>
        <div class="og-sec" style="margin-bottom:5px"><span>TANKS &amp; PLANTS</span><span class="og-sec-sub">bulk buys -10%</span></div>
        <div class="og-list">${tanksHtml}</div>
      </div>`;
  }

  return {
    kicker: 'Launch Complexes & Supply',
    title: d.name,
    badge: `<div class="og-flex-wrap">${actionBtns}</div>`,
    body: `<div class="og-list">${listHtml}</div>${detailHtml}`,
  };
}

// ---- 5. BASE (Moon & Mars) --------------------------------------------------------------
function renderBase(s, ctx) {
  const base = ctx.base;
  const mars = ctx.body === 'mars';
  const worldName = mars ? 'Mars' : 'Moon';
  const hasMoon = sim.basesOf(s, 'moon').length > 0;
  const hasMars = sim.basesOf(s, 'mars').length > 0;

  // World toggle if both Moon and Mars bases exist (or to let players inspect either)
  const worldSwitch = `<div class="og-flex-wrap">
    <button class="og-btn sm ${!mars ? 'on' : ''}" ${attr('setBaseBody', 'moon')}>Moon${hasMoon ? ` (${sim.basesOf(s, 'moon').length})` : ''}</button>
    <button class="og-btn sm ${mars ? 'on' : ''}" ${attr('setBaseBody', 'mars')}>Mars${hasMars ? ` (${sim.basesOf(s, 'mars').length})` : ''}</button>
  </div>`;

  if (!base) {
    const tips = mars
      ? ['Research <b>Mars Transfer Vehicle</b>, build a Habitat Skyship in Build, and launch it during a Mars window.', 'First module founds your base at Jezero Crater or Utopia Planitia. Only Utopia has subsurface ice for methalox.']
      : ['Research <b>Moon Habitat Core</b>, build a Habitat Skyship in Build, and launch it to a lunar landing site.', 'Fill your LEO Propellant Depot first — module ships burn depot propellant at launch.'];
    return {
      kicker: 'Off-World Surface Operations',
      title: `${worldName} Base`,
      badge: worldSwitch,
      body: `<div class="og-card" style="display:flex;flex-direction:column;gap:8px">
        <div style="font-weight:700;font-size:13px">No ${worldName} base founded yet</div>
        ${tips.map((t) => `<div class="t-muted" style="font-size:11.5px">${t}</div>`).join('')}
      </div>`,
    };
  }

  const siteName = DESTINATIONS[base.site].name;
  const open = ctx.view !== 'closed';
  const bases = sim.basesOf(s, ctx.body);
  const shortName = (id) => DESTINATIONS[id].name.replace(/^(Mare|Oceanus) /, '').replace(/ Crater$/, '');
  const baseChips = bases.length > 1
    ? `<div class="og-flex-wrap">${bases.map((b) =>
      `<button class="og-btn sm ${b === base ? 'on' : b.pending.length ? 'warn' : ''}" ${attr('selectBase', b.site)}>${esc(shortName(b.site))}${b.pending.length ? ` · ${b.pending.length}` : ''}</button>`
    ).join('')}</div>`
    : '';

  const subTabs = `<div class="og-flex-between">
    <div class="og-flex-wrap">
      <button class="og-btn sm ${ctx.sub === 'control' ? 'on' : ''}" ${attr('baseSub', 'control')}>Control</button>
      <button class="og-btn sm ${ctx.sub === 'modules' ? 'on' : ''}" ${attr('baseSub', 'modules')}>Modules &amp; Fabricator</button>
    </div>
    ${worldSwitch}
  </div>`;

  let bodyInner = '';
  if (ctx.sub === 'control') {
    const st = B.baseStatus(base);
    const powerOk = st.supply >= st.demand && st.unpowered === 0;
    const statsHtml = `<div class="og-grid-2">
      <div class="og-stock-tile"><small>Power Grid</small><b class="og-mono ${powerOk ? 't-green' : 't-red'}">${st.supply.toFixed(2)} / ${st.demand.toFixed(2)} MW</b></div>
      <div class="og-stock-tile"><small>Crew · Drones · Nets</small><b class="og-mono">${st.crew} · ${st.drones} · ${st.networks}</b></div>
    </div>`;

    const focusHtml = `<div class="og-flex-between">
      <span class="t-muted" style="font-size:11px">Drone Focus</span>
      <div class="og-flex-wrap">${Object.entries(DRONE_POLICIES).map(([id, p]) =>
        `<button class="og-btn sm ${base.policy === id ? 'on' : ''}" ${attr('setPolicy', id, p.hint)}>${esc(p.name)}</button>`
      ).join('')}</div>
    </div>`;

    const hop = base.pending.find((p) => p.id === ctx.hopModule);
    const hopBar = hop
      ? `<div class="og-card og-flex-wrap" style="padding:7px 9px;border-color:rgba(74,222,128,0.45)">
          <span class="t-green" style="font-size:10.5px;font-weight:700">Hop to:</span>
          ${sim.hopSites(s, base.site).map((id) => {
            const why = sim.hopBlocker(s, base.site, hop.id, id);
            return `<button class="og-btn sm" ${why ? 'disabled' : ''} ${attr('sendHop', id, why ?? `Skyship carries it in ${HOP[base.body].days}d for ${HOP[base.body].methalox} t methalox.`)}>${esc(shortName(id))}${sim.baseAt(s, id) ? '' : ' (new)'}</button>`;
          }).join('')}
        </div>`
      : '';

    const pendingHtml = base.pending.length
      ? base.pending.map((p) => {
        const on = ctx.mode.kind === 'place' && ctx.mode.pendingId === p.id;
        const warn = B.habitatWarning(base, p.type);
        return `<div class="og-row ${on ? 'on' : ''}" style="padding:6px 8px">
          <div style="min-width:0;flex:1">
            <b style="font-size:11.5px">${esc(MODULES[p.type].name)}</b>
            <div class="${warn ? 't-amber' : 't-muted'}" style="font-size:10px">${esc(warn ?? `${MODULES[p.type].len} tiles · ${MODULES[p.type].blurb}`)}</div>
          </div>
          <div class="og-flex-wrap" style="flex-shrink:0">
            <button class="og-btn sm ${p.id === ctx.hopModule ? 'on' : ''}" ${attr('pickHop', p.id, 'Ship to another landing site on this world.')}>Ship</button>
            <button class="og-btn sm ${on ? 'on' : ''}" ${attr('startPlace', p.id)}>${on ? 'Placing' : 'Place'}</button>
          </div>
        </div>`;
      }).join('')
      : `<div class="t-muted" style="font-size:11px">No modules waiting. Land a module Skyship or fabricate locally.</div>`;

    const risk = B.crewAtRisk(base);
    const modeBanner = ctx.mode.kind === 'place'
      ? `<div class="og-card t-amber" style="padding:6px 9px;font-size:11px">Click grid to place · <b>R</b> rotates · Right-click or <b>Esc</b> cancels.</div>`
      : ctx.mode.kind === 'duct'
        ? `<div class="og-card t-amber" style="padding:6px 9px;font-size:11px">Click two module end-ports to connect · Right-click or <b>Esc</b> stops.</div>`
        : risk
          ? `<div class="og-card t-red" style="padding:6px 9px;font-size:11px;border-color:rgba(251,113,133,0.5)"><b>Crew at risk:</b> ${risk} habitat(s) unpowered — connect to a reactor with a duct!</div>`
          : '';

    const toolsHtml = `<div class="og-flex-wrap">
      <button class="og-btn ${ctx.mode.kind === 'duct' ? 'on' : ''}" style="flex:1" ${attr('toggleDuct', '', 'Connect module ports so they share power and crew.')}>${ctx.mode.kind === 'duct' ? 'Stop Ducts' : `Ducts ($${DUCT_COST}M)`}</button>
      <button class="og-btn" ${ctx.mode.kind === 'place' ? '' : 'disabled'} ${attr('rotate')}>Rotate (R)</button>
      <button class="og-btn" ${B.undoBlocker(base) === null ? '' : 'disabled'} ${attr('undo', '', B.undoBlocker(base) ?? 'Undo last duct or module placement.')}>Undo (Z)</button>
    </div>`;

    const stock = base.stock;
    const surplus = Object.entries(STOCK_PRICES).reduce((n, [res, price]) => n + Math.max(0, stock[res] - STOCK_KEEP[res]) * price, 0);
    const stockHtml = `<div class="og-stock-grid">${[
      ['Regolith', stock.regolith], ['Oxygen', stock.oxygen], ['Iron', stock.iron],
      ['Silica', stock.silica], ['Ice', stock.ice], ['Methalox', stock.methalox],
    ].map(([nm, val]) => `<div class="og-stock-tile"><small>${nm}</small><b class="og-mono">${val.toFixed(1)} t</b></div>`).join('')}</div>`;

    const alerts = [
      base.storm ? `<div class="t-amber" style="font-size:10.5px">Dust storm active: surface ops at 50% (${base.storm.daysLeft}d left)</div>` : '',
      base.lastSpe ? `<div class="${base.lastSpe.dead ? 't-red' : 't-muted'}" style="font-size:10.5px">Last solar storm: Day ${base.lastSpe.day} (${base.lastSpe.dead} crew lost)</div>` : '',
    ].filter(Boolean).join('');

    bodyInner = `${statsHtml}${focusHtml}
      <div>
        <div class="og-sec" style="margin-bottom:5px"><span>WAITING MODULES · ${base.pending.length}</span><span class="og-sec-sub">${base.ducts.length} ducts</span></div>
        ${hopBar}
        <div class="og-list">${pendingHtml}</div>
      </div>
      ${modeBanner}
      ${toolsHtml}
      <div>
        <div class="og-sec" style="margin-bottom:5px"><span>STOCKPILE</span><button class="og-btn sm" ${surplus >= 0.1 ? '' : 'disabled'} ${attr('sellSurplus', '', `Keeps ${STOCK_KEEP.oxygen}t O2, ${STOCK_KEEP.iron}t Fe, ${STOCK_KEEP.silica}t Si.`)}>Sell $${surplus.toFixed(1)}M</button></div>
        ${stockHtml}
      </div>
      ${alerts}`;
  } else {
    const { byModule } = B.analyze(base);
    const modsHtml = base.modules.length
      ? base.modules.map((m) => {
        const net = byModule.get(m.id);
        const def = MODULES[m.type];
        const col = m.cover > 0.7 ? '#4ade80' : m.cover > 0.3 ? '#fbbf24' : '#fb7185';
        const status = net.powerFactor > 0
          ? `${def.crew ? `crew ${m.crew}/${def.crew} · ` : ''}${Math.round(net.powerFactor * 100)}% pwr`
          : 'NO POWER';
        return `<div class="og-row" style="padding:5px 8px">
          <div style="min-width:96px"><b style="font-size:11px">${esc(def.name)}</b></div>
          <div style="flex:1;padding:0 8px">
            <div class="og-track"><div class="og-fill" style="width:${m.cover * 100}%;background:${col}"></div></div>
            <div class="og-mono t-muted" style="font-size:9.5px;margin-top:2px">${Math.round(m.cover * 100)}% buried</div>
          </div>
          <span class="og-mono ${net.powerFactor > 0 ? 't-green' : 't-red'}" style="font-size:10px">${status}</span>
        </div>`;
      }).join('')
      : `<div class="t-muted" style="font-size:11px">No modules placed yet.</div>`;

    const hasFab = base.modules.some((m) => m.type === 'fab');
    const fabHtml = !hasFab
      ? `<div class="og-card t-muted" style="font-size:11px">Land and connect a <b>Fabricator</b> module (Lunar ISRU Mining) to build modules &amp; Skyships locally.</div>`
      : `<div class="og-grid-2">${Object.entries(LOCAL_RECIPES).map(([type, r]) => {
        const blocker = B.recipeBlocker(s, type, base);
        return `<button class="og-btn" style="flex-direction:column;align-items:flex-start;padding:6px 8px" ${blocker ? 'disabled' : ''} ${attr('queueLocal', type, blocker ?? `${r.days} days local fabrication.`)}>
          <span style="font-size:11px">${esc(r.name ?? MODULES[type].name)}</span>
          <span class="og-mono t-muted" style="font-size:9.5px">Fe${r.iron} Si${r.silica} O${r.oxygen} · $${r.cash}M</span>
        </button>`;
      }).join('')}</div>
      ${base.fabQueue.length ? `<div class="og-list" style="margin-top:6px">${base.fabQueue.map((q) => {
        const pct = Math.min(100, ((q.total - q.daysLeft) / q.total) * 100);
        return `<div class="og-row" style="padding:5px 8px">
          <b style="font-size:11px">${esc(LOCAL_RECIPES[q.type].name ?? MODULES[q.type].name)}</b>
          <div style="width:110px"><div class="og-track"><div class="og-fill" style="width:${pct}%;background:#38bdf8"></div></div></div>
          <span class="og-mono t-muted" style="font-size:10px">${Math.ceil(q.daysLeft)}d</span>
        </div>`;
      }).join('')}</div>` : ''}`;

    bodyInner = `
      <div>
        <div class="og-sec" style="margin-bottom:5px"><span>PLACED MODULES · ${base.modules.length}</span></div>
        <div class="og-list">${modsHtml}</div>
      </div>
      <div>
        <div class="og-sec" style="margin-bottom:5px"><span>LOCAL FABRICATOR</span></div>
        ${fabHtml}
      </div>`;
  }

  return {
    kicker: `${worldName} Surface Base`,
    title: siteName,
    badge: `<button class="og-btn sm ${open ? 'on' : ''}" ${attr(open ? 'closeBase' : 'openBase', ctx.body)}>${open ? 'Close Grid' : 'Zoom In'}</button>`,
    body: `${subTabs}${baseChips}${bodyInner}`,
  };
}

// ---- 6. R&D (Tech Tree) -----------------------------------------------------------------
function renderTech(s, ctx) {
  const fid = ctx.factorySite && s.sites[ctx.factorySite]?.lines ? ctx.factorySite : 'cape';
  const rows = TECH.map((t) => {
    const st = sim.techState(s, t.id);
    const afford = sim.canSpend(s, t.cost);
    if (st === 'testing') {
      const tr = s.trials[t.id];
      const p = PROTOS[t.id];
      const buildB = sim.testBuildBlocker(s, t.id, fid);
      const flyB = sim.testFlightBlocker(s, t.id);
      const tb = sim.testBuildAt(t.id, fid);
      return `<div class="og-row warn" style="flex-direction:column;align-items:stretch;gap:6px">
        <div class="og-flex-between">
          <b style="font-size:12px">${esc(t.name)}</b>
          <span class="og-badge warn og-mono">${Math.round(sim.testOdds(s, t.id) * 100)}% odds · ${tr.articles} ready</span>
        </div>
        <div class="og-flex-between" style="gap:6px">
          <span class="t-muted" style="font-size:10px">${tr.attempts} failed · ${p.t}t ${p.metal}</span>
          <div class="og-flex-wrap">
            <button class="og-btn sm" ${buildB ? 'disabled' : ''} ${attr('queueTest', `${t.id}:${fid}`, buildB ?? `${p.name}: ${p.t} t ${p.metal}.`)}>Build $${tb.cost}M · ${tb.days}d</button>
            <button class="og-btn sm warn" ${flyB ? 'disabled' : ''} ${attr('flyTest', t.id, flyB ?? `Failure closes pad for ${sim.rdAt(s.site).failClosed}d.`)}>Fly $${p.ops}M</button>
          </div>
        </div>
      </div>`;
    }
    const sub = st === 'locked' ? `Needs: ${sim.techBlockers(s, t.id).join(', ')}` : t.desc;
    const canBuy = st === 'available' && afford;
    return `<button class="og-row ${canBuy ? 'click' : ''} ${st === 'owned' ? 'done' : st === 'locked' ? 'dim' : ''}" ${canBuy ? attr('buyTech', t.id, t.desc) : attr('noop', '', sub)}>
      <div style="min-width:0;flex:1">
        <div style="font-weight:700;font-size:11.5px">${esc(t.name)}</div>
        <div class="t-muted" style="font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(sub)}</div>
      </div>
      <span class="og-mono ${st === 'owned' ? 't-green' : canBuy ? 't-cyan' : st === 'available' ? 't-red' : 't-dim'}" style="font-weight:800;font-size:11.5px;flex-shrink:0">${st === 'owned' ? 'DONE' : `$${t.cost}M`}</span>
    </button>`;
  }).join('');

  return {
    kicker: 'Aerospace Research & Prototypes',
    title: `R&D Tech Tree (${s.tech.size}/${TECH.length})`,
    sub: 'Prototype tests built & flown from Boca Chica run cheaper and learn 50% faster.',
    body: `<div class="og-list">${rows}</div>`,
  };
}

// ---- 7. SKYLINK -------------------------------------------------------------------------
function renderSkylink(s, ctx) {
  const cap = sim.skylinkCapacity(s);
  const load = sim.totalLoad(s);
  const q = sim.skylinkQuality(s);
  const rev = sim.dailyRevenue(s);
  const mobileOpen = s.tech.has('dtc');
  const tab = mobileOpen && ctx.skyTab === 'mobile' ? 'mobile' : 'broadband';
  const gens = [1, 2, 3].filter((g) => s.constellation[g] >= 0.5).map((g) => `${SATS[g].name} ${Math.round(s.constellation[g])}`).join(' · ');

  const summaryHtml = `<div class="og-card" style="display:flex;flex-direction:column;gap:7px">
    <div class="og-flex-between">
      <div><b style="font-size:14px" class="og-mono">${Math.round(sim.satCount(s))}</b> <span class="t-muted">satellites</span></div>
      <span class="og-mono ${q < 1 ? 't-red' : rev >= sim.OVERHEAD_PER_DAY ? 't-green' : 't-amber'}" style="font-weight:800">${q < 1 ? `CONGESTED ${Math.round(q * 100)}% · ` : ''}$${rev.toFixed(3)}M/d</span>
    </div>
    ${gens ? `<div class="og-mono t-muted" style="font-size:10px">${esc(gens)}</div>` : ''}
    <div>
      <div class="og-flex-between og-mono t-muted" style="font-size:10px;margin-bottom:3px"><span>Network Load ${load.toFixed(1)}k</span><span>Capacity ${cap.toFixed(1)}k</span></div>
      <div class="og-track"><div class="og-fill" style="width:${cap ? Math.min(100, (load / cap) * 100) : 0}%;background:${q < 1 ? '#fb7185' : load > cap * 0.85 ? '#fbbf24' : '#4ade80'}"></div></div>
    </div>
    <div class="og-flex-between" style="flex-wrap:wrap;gap:6px">
      <div class="og-flex-wrap">${Object.entries(PLANS).map(([id, p]) =>
        `<button class="og-btn sm ${s.plan === id ? 'on' : ''}" ${attr('setPlan', id, `${p.hint} Price ×${p.price}, demand ×${p.demand}.`)}>${esc(p.name)}</button>`
      ).join('')}</div>
      <div class="og-flex-wrap">
        <button class="og-btn sm ${tab === 'broadband' ? 'on' : ''}" ${attr('skyTab', 'broadband')}>Broadband</button>
        <button class="og-btn sm ${tab === 'mobile' ? 'on' : ''}" ${mobileOpen ? '' : 'disabled'} ${attr('skyTab', 'mobile', mobileOpen ? '' : 'Research Direct-to-Cell first.')}>Mobile</button>
      </div>
    </div>
  </div>`;

  const list = MARKETS.filter((m) => !!m.cell === (tab === 'mobile'));
  const marketsHtml = list.map((m) => {
    const st = s.markets[m.id];
    const blocker = sim.marketBlocker(s, m.id);
    const have = sim.satCount(s, m.cell ? 2 : 1);
    const hint = `${m.name}: up to ${Math.round(m.subs * sim.demandGrowth(s))}k subs now (grows over ${DEMAND_YEARS}y) at $${m.arpu}/mo. License $${m.license}M, ${m.lead}d approval, needs ${m.minSats}${m.cell ? ' Gen-2+' : ''} sats.`;
    let right = '';
    if (st.status === 'active') {
      right = `<div style="text-align:right">
        <div class="og-mono t-green" style="font-weight:800;font-size:11px">$${sim.marketRevenue(s, m).toFixed(3)}M/d</div>
        <div class="og-mono t-muted" style="font-size:9.5px">${st.subs.toFixed(1)}k / ${sim.demandCeiling(s, m).toFixed(1)}k</div>
      </div>`;
    } else if (st.status === 'pending') {
      right = `<span class="og-badge warn og-mono">approval ${Math.max(0, st.readyDay - s.day)}d</span>`;
    } else {
      right = `<button class="og-btn sm" ${blocker ? 'disabled' : ''} ${attr('applyLicense', m.id, blocker ?? hint)}>License $${m.license}M · ${m.lead}d</button>`;
    }
    return `<div class="og-row ${st.status === 'active' ? 'done' : st.status === 'locked' && have < m.minSats ? 'dim' : ''}" style="padding:6px 9px" ${attr('noop', '', hint)}>
      <div style="min-width:0">
        <b style="font-size:11.5px">${esc(m.name)}</b>
        ${st.status === 'locked' ? `<div class="t-muted" style="font-size:10px">${have >= m.minSats ? 'Ready to apply' : `Needs ${m.minSats}${m.cell ? ' Gen-2+' : ''} sats`}</div>` : ''}
      </div>
      ${right}
    </div>`;
  }).join('');

  const milestones = Object.values(s.milestones ?? {}).sort((a, b) => b.day - a.day).slice(0, 8);
  const timelineHtml = `<div>
    <div class="og-sec" style="margin-bottom:5px"><span>COMPANY TIMELINE</span></div>
    <div class="og-card og-list" style="gap:4px">${milestones.length ? milestones.map((m, i) =>
      `<div class="og-flex-between" style="font-size:11px"><span class="og-mono t-muted">${esc(sim.dateOf(m.day).text)}</span><span class="${i === 0 ? 't-amber' : ''}" style="font-weight:${i === 0 ? 700 : 500}">${esc(m.title)}</span></div>`
    ).join('') : `<span class="t-muted">No milestones yet.</span>`}</div>
  </div>`;

  return {
    kicker: 'Global Broadband & Direct-to-Cell',
    title: 'Skylink Constellation',
    body: `${summaryHtml}<div class="og-list">${marketsHtml}</div>${timelineHtml}`,
  };
}

// ---- 8. LEO DEPOT -----------------------------------------------------------------------
function renderDepot(s) {
  const f = s.depot.prop / DEPOT_CAP;
  const boil = s.depot.prop * BOILOFF_PER_DAY;
  const tg = s.depot.target ?? 0;
  const why = !tg ? 'manual mode' : sim.depotProjected(s) >= tg ? 'at target' : sim.autoTankerSite(s) ? 'tanker launching' : 'waiting on tanker / pad / cash';
  const step = TANKER_LOAD / 2;
  const tankers = sim.activeTrips(s).filter((t) => t.role === 'tanker');
  const d = DESTINATIONS[s.dest];
  const need = d.body === 'earth' ? 0 : s.rocket === 'skyship' ? sim.tliNeed(s) : sim.modulePropNeed(s);
  const halfDays = s.depot.prop ? Math.round(Math.log(0.5) / Math.log(1 - BOILOFF_PER_DAY)) : 0;

  return {
    kicker: 'Low Earth Orbit Refueling',
    title: 'LEO Propellant Depot',
    body: `
      <div class="og-card" style="display:flex;flex-direction:column;gap:8px">
        <div class="og-flex-between" style="align-items:baseline">
          <div><span class="og-mono ${f < 0.2 ? 't-amber' : 't-cyan'}" style="font-size:28px;font-weight:900">${Math.floor(s.depot.prop)} t</span> <span class="t-muted og-mono">/ ${DEPOT_CAP} t CH4/LOX</span></div>
          <span class="og-mono t-muted" style="font-size:10.5px">${boil >= 0.05 ? `-${boil.toFixed(1)} t/d boil-off` : 'no boil-off'}</span>
        </div>
        <div class="og-depot-gauge">
          <div class="og-depot-fill ${f < 0.2 ? 'low' : ''}" style="width:${Math.min(100, f * 100)}%"></div>
          <div class="og-depot-ticks"><span></span><span></span><span></span><span></span><span></span></div>
          ${tg ? `<div class="og-depot-target" style="left:${(tg / DEPOT_CAP) * 100}%"></div>` : ''}
        </div>
        <div class="t-muted" style="font-size:10px">Each segment = 1 tanker load (${TANKER_LOAD} t). ${halfDays ? `Boil-off halves an idle depot in ~${halfDays}d.` : ''}</div>
      </div>

      <div class="og-card" style="display:flex;flex-direction:column;gap:7px">
        <div class="og-sec"><span>AUTO-REFILL</span><span class="og-mono ${tg ? 't-green' : 't-muted'}" style="text-transform:none">${tg ? `${tg} t · ${why}` : 'off'}</span></div>
        <div class="og-flex-wrap">
          <button class="og-btn sm" ${tg > 0 ? '' : 'disabled'} ${attr('setDepotTarget', 0)}>Off</button>
          <button class="og-btn sm" ${tg > step ? '' : 'disabled'} ${attr('setDepotTarget', Math.max(step, tg - step))}>-${step} t</button>
          <button class="og-btn sm" ${tg < DEPOT_CAP ? '' : 'disabled'} ${attr('setDepotTarget', tg ? tg + step : TANKER_LOAD)}>+${step} t</button>
          <button class="og-btn sm on" ${tg < DEPOT_CAP ? '' : 'disabled'} ${attr('setDepotTarget', DEPOT_CAP)}>Full (${DEPOT_CAP} t)</button>
        </div>
        <div class="t-muted" style="font-size:10.5px">Automatically launches ready Skyship Tankers whenever stored + en-route propellant falls below target.</div>
      </div>

      <div>
        <div class="og-sec" style="margin-bottom:5px"><span>TANKERS EN ROUTE · ${tankers.length}</span></div>
        <div class="og-list">${tankers.length ? tankers.map((t) =>
          `<div class="og-row" style="padding:6px 9px"><b class="og-mono t-amber">${esc(t.serial)}</b><span class="og-mono">+${TANKER_LOAD} t in ${Math.max(1, t.arriveDay - s.day)}d</span></div>`
        ).join('') : `<div class="t-muted" style="font-size:11px">No tankers currently flying.</div>`}</div>
      </div>

      <div class="og-card">
        <div class="og-sec" style="margin-bottom:4px"><span>NEXT SELECTED MISSION</span></div>
        <div class="${!need ? 't-muted' : s.depot.prop >= need ? 't-green' : 't-amber'}" style="font-size:11.5px">
          ${!need ? `${esc(d.name)} requires no depot propellant.` : `${need} t for ${esc(d.name)} · ${s.depot.prop >= need ? 'enough on hand' : `short by ${Math.ceil(need - s.depot.prop)} t`}`}
        </div>
      </div>`,
  };
}

// ---- 9. MISSION LOG ---------------------------------------------------------------------
function renderLog(s, ctx) {
  const active = sim.activeTrips(s);
  const filter = ctx.logFilter ?? 'all';
  const all = [...s.log].reverse();
  const entries = filter === 'good' ? all.filter((m) => sim.kindOf(m) === 'good')
    : filter === 'bad' ? all.filter((m) => ['bad', 'warn'].includes(sim.kindOf(m)))
      : all;

  const activeHtml = active.length
    ? active.map((t) => `<div class="og-row" style="padding:5px 8px">
        <span class="og-mono ${roleClass[t.role] ?? 't-cyan'}" style="font-weight:700">${esc(t.serial)}</span>
        <span style="flex:1;margin:0 8px;font-size:11px">${esc(DESTINATIONS[t.dest].name)}</span>
        <span class="og-mono t-muted" style="font-size:10px">${Math.max(1, t.arriveDay - s.day)}d</span>
      </div>`).join('')
    : `<div class="t-muted" style="font-size:11px">Nothing currently in flight.</div>`;

  const filterBtns = [['all', 'All'], ['good', 'Good'], ['bad', 'Alerts']].map(([id, nm]) =>
    `<button class="og-btn sm ${filter === id ? 'on' : ''}" ${attr('setLogFilter', id)}>${nm}</button>`
  ).join('');

  const kindCls = { good: 't-green', warn: 't-amber', bad: 't-red', info: '' };
  const logHtml = entries.length
    ? entries.map((m, i) => `<div style="padding:5px 8px;border-radius:7px;background:rgba(255,255,255,0.025);border:1px solid rgba(148,163,184,0.1);font-size:11px" class="${kindCls[sim.kindOf(m)] || (i === 0 ? '' : 't-muted')}">${esc(m)}</div>`).join('')
    : `<div class="t-muted" style="font-size:11px">No entries for this filter.</div>`;

  return {
    kicker: 'Telemetry & History',
    title: 'Flights & Mission Log',
    body: `
      <div>
        <div class="og-sec" style="margin-bottom:5px"><span>IN TRANSIT · ${active.length}</span></div>
        <div class="og-list">${activeHtml}</div>
      </div>
      <div>
        <div class="og-sec" style="margin-bottom:6px"><span>LOG (${entries.length})</span><div class="og-flex-wrap">${filterBtns}</div></div>
        <div class="og-list">${logHtml}</div>
      </div>`,
  };
}

export function renderDrawerTab(tab, s, ctx) {
  switch (tab) {
    case 'mission': return renderMission(s);
    case 'fleet': return renderFleet(s);
    case 'factory': return renderFactory(s, ctx);
    case 'sites': return renderSites(s, ctx);
    case 'base': return renderBase(s, ctx);
    case 'tech': return renderTech(s, ctx);
    case 'skylink': return renderSkylink(s, ctx);
    case 'depot': return renderDepot(s);
    case 'log': return renderLog(s, ctx);
    default: return renderMission(s);
  }
}
