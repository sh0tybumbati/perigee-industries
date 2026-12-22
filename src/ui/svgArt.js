// Crisp inline SVG art for Orbital Glass HUD: nav icons, rocket silhouettes, fairing meter, sparkline & site scene.
import { ROCKETS, SITES } from '../data.js';
import * as sim from '../sim.js';

export function navIconSvg(id) {
  const paths = {
    mission: '<path d="M12 2c3.5 3.2 5 7 5 11l-5 3-5-3c0-4 1.5-7.8 5-11z"/><path d="M9 16l-2.5 4.5L12 18l5.5 2.5L15 16"/><circle cx="12" cy="9.5" r="1.5"/>',
    fleet: '<path d="M7 4l2.5 4v11h-5V8L7 4z"/><path d="M17 7l2.5 4v8h-5v-8L17 7z"/><path d="M4.5 19h5M14.5 19h5"/>',
    factory: '<path d="M3 20h18v-9l-5 3v-3l-5 3V5H3v15z"/><path d="M7 9h1M7 13h1"/>',
    sites: '<path d="M12 2C8.1 2 5 5.1 5 9c0 5.3 7 13 7 13s7-7.7 7-13c0-3.9-3.1-7-7-7z"/><circle cx="12" cy="9" r="2.5"/>',
    base: '<path d="M3 18h18"/><path d="M5 18a7 7 0 0 1 14 0"/><path d="M12 11V7M10 7h4"/>',
    tech: '<path d="M9 3h6v5l4.2 8.8A2 2 0 0 1 17.4 20H6.6a2 2 0 0 1-1.8-3.2L9 8V3z"/><path d="M8 14h8"/>',
    skylink: '<circle cx="12" cy="12" r="2.4"/><path d="M5.6 5.6a9 9 0 0 1 12.8 0M8.5 8.5a5 5 0 0 1 7 0M18.4 18.4a9 9 0 0 1-12.8 0M15.5 15.5a5 5 0 0 1-7 0"/>',
    depot: '<rect x="6" y="4" width="12" height="16" rx="4"/><path d="M6 12h12"/><ellipse cx="12" cy="12" rx="9" ry="2.5"/>',
    log: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[id] ?? paths.mission}</svg>`;
}

// Inline SVG rocket silhouette for vehicle buttons, fleet rows, factory cards & site scene.
export function rocketSvg(type, w = 20, h = 28) {
  const r = ROCKETS[type];
  if (!r) return '';
  if (r.role === 'module') {
    return `<svg width="${w}" height="${h}" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="8" width="20" height="8" rx="4" fill="#b9c4d4"/>
      <rect x="8" y="8" width="2" height="8" fill="#475569"/>
      <rect x="15" y="8" width="2" height="8" fill="#475569"/>
      <circle cx="5" cy="12" r="1.2" fill="#38bdf8"/>
    </svg>`;
  }
  const steel = !!r.catch;
  const bodyCol = steel ? '#b9c4d4' : '#eef3fb';
  const sideBoosters = type === 'peregrineHeavy'
    ? `<rect x="3" y="13" width="4" height="16" fill="#e2e8f0"/><polygon points="3,13 7,13 5,9" fill="#e2e8f0"/>
       <rect x="17" y="13" width="4" height="16" fill="#e2e8f0"/><polygon points="17,13 21,13 19,9" fill="#e2e8f0"/>`
    : '';
  const bx = steel ? 7.5 : 9;
  const bw = steel ? 9 : 6;
  const detail = steel
    ? `${type === 'skyship' || type === 'skyshipTanker' || type === 'skyshipDepot' ? `<rect x="${bx + bw / 2}" y="7" width="${bw / 2}" height="7" fill="#334155"/>` : ''}
       ${type === 'behemoth' ? `<rect x="${bx}" y="15" width="${bw}" height="4" fill="#334155"/>` : ''}
       ${type === 'skyshipTanker' ? `<rect x="${bx}" y="19" width="${bw}" height="2.4" fill="#fbbf24"/>` : ''}
       ${type === 'skyshipDepot' ? `<ellipse cx="12" cy="18" rx="7.5" ry="2" fill="none" stroke="#a78bfa" stroke-width="1.6"/>` : ''}
       <polygon points="${bx},23 ${bx - 3},29 ${bx},29" fill="#64748b"/>
       <polygon points="${bx + bw},23 ${bx + bw + 3},29 ${bx + bw},29" fill="#64748b"/>
       <rect x="${bx - 2}" y="10" width="2" height="3" fill="#64748b"/>
       <rect x="${bx + bw}" y="10" width="2" height="3" fill="#64748b"/>`
    : `<rect x="${bx - 2}" y="15" width="2" height="2" fill="#64748b"/>
       <rect x="${bx + bw}" y="15" width="2" height="2" fill="#64748b"/>
       <polygon points="${bx},26 ${bx - 2.5},29 ${bx},29" fill="#334155"/>
       <polygon points="${bx + bw},26 ${bx + bw + 2.5},29 ${bx + bw},29" fill="#334155"/>`;

  return `<svg width="${w}" height="${h}" viewBox="0 0 24 30" aria-hidden="true">
    ${sideBoosters}
    <rect x="${bx}" y="7" width="${bw}" height="22" fill="${bodyCol}"/>
    <polygon points="${bx},7 ${bx + bw},7 12,1" fill="${bodyCol}"/>
    <rect x="${bx}" y="14" width="${bw}" height="1.4" fill="#334155"/>
    ${detail}
  </svg>`;
}

// Visual fairing cross-section meter showing payload fill inside nosecone.
export function fairingSvg(volFrac, massFrac) {
  const vf = Math.max(0, Math.min(1, volFrac));
  const over = volFrac > 1 || massFrac > 1;
  const fillCol = over ? '#fb7185' : vf > 0.85 || massFrac > 0.85 ? '#fbbf24' : '#38bdf8';
  const fillH = Math.round(vf * 34);
  const fillY = 44 - fillH;
  return `<svg width="30" height="48" viewBox="0 0 30 48" aria-hidden="true">
    <defs>
      <clipPath id="og-fair-clip">
        <path d="M15 3 C23 11 25 20 25 29 L25 44 L5 44 L5 29 C5 20 7 11 15 3 Z"/>
      </clipPath>
    </defs>
    <path d="M15 3 C23 11 25 20 25 29 L25 44 L5 44 L5 29 C5 20 7 11 15 3 Z" fill="#060c1a" stroke="${over ? '#fb7185' : '#38bdf8'}" stroke-width="1.4"/>
    <rect x="4" y="${fillY}" width="22" height="${fillH}" fill="${fillCol}" opacity="0.72" clip-path="url(#og-fair-clip)"/>
    <line x1="6" y1="29" x2="24" y2="29" stroke="rgba(148,163,184,0.28)" stroke-dasharray="2 2"/>
  </svg>`;
}

// 90-day cash sparkline SVG for top telemetry pill.
export function sparklineSvg(data = []) {
  const w = 68;
  const h = 20;
  if (data.length < 2) return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"></svg>`;
  const lo = Math.min(...data);
  const hi = Math.max(...data);
  const span = Math.max(1, hi - lo);
  const up = data[data.length - 1] >= data[0];
  const col = up ? '#4ade80' : '#fb7185';
  const pts = data.map((v, i) => {
    const x = 1 + (i / (data.length - 1)) * (w - 2);
    const y = h - 2 - ((v - lo) / span) * (h - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <polyline fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/>
  </svg>`;
}

// Illustrated Site Scene card for Sites & Factory tabs (pads, catch towers, ready rockets, hangars, tank farm).
export function siteSceneSvg(s, siteId) {
  const st = s.sites[siteId];
  const d = SITES[siteId];
  if (!st || st.status === 'locked') return '';
  const w = 264;
  const h = 114;
  const gy = 98;
  const ready = s.fleet.filter((v) => (v.site ?? 'cape') === siteId && sim.vehicleState(s, v) === 'ready');
  const refit = s.fleet.filter((v) => (v.site ?? 'cape') === siteId && sim.vehicleState(s, v) === 'refit').length;

  let padsHtml = '';
  st.pads.slice(0, 3).forEach((p, i) => {
    const px = 22 + i * 46;
    const left = p.busyUntil - s.day;
    const hull = ready[i];
    const rocket = hull ? `<g transform="translate(${px - 9}, ${gy - 46})">${rocketSvg(hull.type, 18, 44)}</g>` : '';
    const arms = p.tower
      ? `<line x1="${px + 14}" y1="${gy - 52}" x2="${px + 3}" y2="${gy - 52}" stroke="#94a3b8" stroke-width="2"/>
         <line x1="${px + 14}" y1="${gy - 44}" x2="${px + 3}" y2="${gy - 44}" stroke="#94a3b8" stroke-width="2"/>`
      : '';
    const status = left > 3
      ? `<line x1="${px - 8}" y1="${gy - 38}" x2="${px + 8}" y2="${gy - 12}" stroke="#fb7185" stroke-width="2"/>
         <line x1="${px + 8}" y1="${gy - 38}" x2="${px - 8}" y2="${gy - 12}" stroke="#fb7185" stroke-width="2"/>`
      : left > 0
        ? `<ellipse cx="${px}" cy="${gy - 4}" rx="13" ry="4" fill="#fbbf24" opacity="0.55"/>`
        : '';
    padsHtml += `
      <rect x="${px - 12}" y="${gy - 3}" width="28" height="3" fill="#475569"/>
      <rect x="${px + 13}" y="${gy - 56}" width="3" height="53" fill="#64748b"/>
      ${arms}${rocket}${status}`;
  });
  if (st.pads.length > 3) {
    padsHtml += `<text x="148" y="${gy - 44}" fill="#94a3b8" font-size="9" font-family="monospace">+${st.pads.length - 3}</text>`;
  }

  let baysHtml = '';
  st.bays.slice(0, 4).forEach((b, i) => {
    const hx = 162;
    const hy = gy - 17 - i * 18;
    baysHtml += `
      <rect x="${hx}" y="${hy}" width="32" height="15" rx="2" fill="${b.tenure === 'owned' ? '#2c4866' : '#3f4552'}"/>
      <rect x="${hx + 4}" y="${hy + 5}" width="24" height="10" fill="#172438"/>
      ${i < refit ? `<rect x="${hx + 9}" y="${hy + 8}" width="14" height="4" rx="1" fill="#fbbf24"/>` : ''}`;
  });

  const fuels = [
    ['kerolox', '#fbbf24'],
    ['methalox', '#38bdf8'],
    ['lox', '#bae6fd'],
    ['steel', '#94a3b8'],
    ['aluminum', '#e2e8f0'],
  ];
  let tanksHtml = '';
  fuels.forEach(([f, col], i) => {
    const tx = 204 + i * 11;
    const frac = Math.min(1, st.cap[f] ? st.stock[f] / st.cap[f] : 0);
    const fh = Math.round(44 * frac);
    tanksHtml += `
      <rect x="${tx}" y="${gy - 44}" width="8" height="44" rx="1.5" fill="#0f172a" stroke="#334155" stroke-width="1"/>
      <rect x="${tx + 0.5}" y="${gy - fh}" width="7" height="${fh}" rx="1" fill="${col}"/>`;
  });

  return `
    <div class="og-flex-between" style="margin-bottom:4px">
      <span class="og-mono t-cyan" style="font-size:10.5px;font-weight:800">${d.letter} · ${d.short.toUpperCase()}</span>
      <span class="og-mono t-muted" style="font-size:9.5px">${st.pads.length} pads · ${st.bays.length} hangars</span>
    </div>
    <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;border-radius:7px;background:rgba(4,8,18,0.65)">
      <rect x="0" y="${gy}" width="${w}" height="${h - gy}" fill="#14231e"/>
      <line x1="0" y1="${gy}" x2="${w}" y2="${gy}" stroke="#274036" stroke-width="1"/>
      ${padsHtml}
      ${baysHtml}
      ${tanksHtml}
    </svg>`;
}
