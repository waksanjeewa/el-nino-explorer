import { Globe } from "./globe.js";
import { EVENTS, MONTH_LABELS, IMPACTS, ENSO_INFO, SOURCES, classify, CLASS_THRESHOLDS,
  TELE_CATS, NEWS_FALLBACK, NEWS_PROXY, NEWS_FEEDS, NEWS_KEYWORDS, PROJECTIONS } from "./data.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const REF_PEAK = 2.6;

const state = {
  compare: false,
  intensity: 1,
  monthIdx: 7,
  playing: false,
  primaryId: "2026",
  secondaryId: "1877",
};

let globeA, globeB;
const eventById = (id) => EVENTS.find((e) => e.id === id);

// ---------------- builders ----------------
function buildEventChips() {
  const wrap = $("#eventChips");
  wrap.innerHTML = "";
  EVENTS.forEach((ev) => {
    const b = document.createElement("button");
    b.className = "chip"; b.dataset.id = ev.id;
    b.innerHTML = `<span class="chip-yr">${ev.short}</span><span class="chip-tag">${ev.forecast ? "Forecast" : ev.estimated ? "Reconstructed" : "Observed"}</span>`;
    b.addEventListener("click", () => { state.primaryId = ev.id; refresh(); });
    wrap.appendChild(b);
  });
}

function buildCompareSelects() {
  const fill = (sel) => {
    sel.innerHTML = "";
    EVENTS.forEach((ev) => { const o = document.createElement("option"); o.value = ev.id; o.textContent = ev.label; sel.appendChild(o); });
  };
  fill($("#selA")); fill($("#selB"));
  $("#selA").value = state.primaryId; $("#selB").value = state.secondaryId;
  $("#selA").addEventListener("change", (e) => { state.primaryId = e.target.value; refresh(); });
  $("#selB").addEventListener("change", (e) => { state.secondaryId = e.target.value; refresh(); });
}

function buildLegend() {
  $("#legendRamp").style.background = "linear-gradient(90deg,#2846a0,#3c82d2,#78bedc,#ffffff,#ffeb8c,#ffa53c,#ff5028,#b41432)";
  $("#classKey").innerHTML = CLASS_THRESHOLDS.map((c) => `<span class="ckey"><i style="background:${c.color}"></i>${c.name}</span>`).join("");
  $("#telKey").innerHTML =
    Object.values(TELE_CATS).map((c) => `<span class="ckey"><i class="patch" style="background:${c.color}"></i>${c.label}</span>`).join("") +
    `<span class="ckey"><i class="dot" style="background:#35c7ff"></i>Wet impact dot</span>` +
    `<span class="ckey"><i class="dot" style="background:#ff8a3d"></i>Dry impact dot</span>`;
}

// ---------------- live news feed ----------------
async function loadNews() {
  const list = $("#newsList");
  const render = (items, live) => {
    $("#newsBadge").textContent = live ? "LIVE" : "curated";
    $("#newsBadge").className = "news-badge " + (live ? "live" : "");
    list.innerHTML = items.slice(0, 5).map((n, i) =>
      `<a class="news-item" href="${n.url}" target="_blank" rel="noopener">
         <span class="news-num">${i + 1}</span>
         <span class="news-text">${n.title}<span class="news-src">${n.source}</span></span>
       </a>`).join("");
  };
  render(NEWS_FALLBACK, false); // show curated immediately
  const hostName = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return "news"; } };
  const fetchFeed = async (feed) => {
    try {
      const res = await fetch(NEWS_PROXY(feed), { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return [];
      const xml = new DOMParser().parseFromString(await res.text(), "text/xml");
      return [...xml.querySelectorAll("item")].map((it) => {
        const title = (it.querySelector("title")?.textContent || "").trim();
        const desc = it.querySelector("description")?.textContent || "";
        const url = (it.querySelector("link")?.textContent || "").trim();
        const date = it.querySelector("pubDate")?.textContent || "";
        return { title, desc, url, source: hostName(url) || hostName(feed), ts: Date.parse(date) || 0 };
      });
    } catch { return []; }
  };
  try {
    const all = (await Promise.all(NEWS_FEEDS.map(fetchFeed))).flat();
    const seen = new Set();
    const hits = all
      .filter((n) => n.title && NEWS_KEYWORDS.test(n.title + " " + n.desc))
      .filter((n) => (seen.has(n.title) ? false : seen.add(n.title)))
      .sort((a, b) => b.ts - a.ts);
    if (hits.length) {
      // fresh El Niño headlines exist → lead with them, top up to 5 with curated
      const merged = [...hits];
      for (const c of NEWS_FALLBACK) { if (merged.length >= 5) break; if (!seen.has(c.title)) merged.push(c); }
      render(merged, true);
    }
  } catch { /* keep curated fallback */ }
}

// Contextual region focus — shown only when a fly-to region is selected.
function showRegion(im) {
  state.region = im ? im.id : null;
  const box = $("#regionCard");
  if (!im) { box.style.display = "none"; return; }
  const typeLbl = im.type === "dry" ? "Drier / drought" : "Wetter / flooding";
  // event-specific Africa notes when applicable
  const evP = eventById(state.primaryId), evS = state.compare ? eventById(state.secondaryId) : null;
  let extra = "";
  if (im.id === "eafrica" || im.id === "ethiopia" || im.id === "safrica") {
    const key = im.id === "safrica" ? "south" : "horn";
    const line = (ev) => `<li><b>${ev.short}:</b> ${ev.africa[key]}</li>`;
    extra = `<div class="region-extra"><div class="region-extra-h">Per-event (ICPAC · IGAD · FEWS NET)</div><ul>${line(evP)}${evS ? line(evS) : ""}</ul></div>`;
  }
  box.innerHTML = `
    <button id="regionClose" class="region-close" aria-label="Close">×</button>
    <div class="region-h"><span class="tip-dot ${im.type}"></span>${im.name}</div>
    <div class="region-sub">${im.region}</div>
    <div class="region-meta"><span class="tip-tag ${im.type}">${typeLbl}</span><span class="tip-season">${im.season}</span></div>
    <p class="region-desc">${im.desc}</p>
    ${extra}
    <div class="region-src">Source: ${im.source}</div>`;
  box.style.display = "block";
  $("#regionClose").addEventListener("click", () => showRegion(null));
}

// ---------------- info ----------------
function renderInfo(target, ev, anom) {
  const cls = ev.classOverride || classify(anom).name;
  const clsColor = (CLASS_THRESHOLDS.find((c) => c.name === cls) || CLASS_THRESHOLDS[0]).color;
  target.innerHTML = `
    <div class="info-head">
      <div class="info-title">${ev.label}</div>
      <span class="badge" style="background:${clsColor}22;color:${clsColor};border-color:${clsColor}66">${cls}</span>
    </div>
    <p class="info-headline">${ev.headline}</p>
    <div class="oni-row">
      <div class="oni-num" style="color:${clsColor}">${anom >= 0 ? "+" : ""}${anom.toFixed(2)}<span>°C</span></div>
      <div class="oni-lbl">Niño 3.4 anomaly<br><b>${MONTH_LABELS[state.monthIdx]}</b> · peak ${ev.peakOni >= 0 ? "+" : ""}${ev.peakOni.toFixed(1)}°C${ev.estimated ? " (est.)" : ev.forecast ? " (proj.)" : ""}</div>
    </div>
    <p class="info-sum">${ev.summary}</p>
    <ul class="impacts">${ev.impacts.map((i) => `<li>${i}</li>`).join("")}</ul>`;
}

const currentAnom = (ev) => ev.monthly[state.monthIdx] * state.intensity;

function applyToGlobe(globe, ev) {
  const anom = currentAnom(ev);
  const factor = Math.max(0, Math.min(1.2, anom / REF_PEAK));
  globe.renderSST(anom, ev.warmExtentLon);
  globe.renderTele(factor);                 // NOAA warm-episode map (same all years)
  globe.updateMarkers(ev, factor, state.intensity);  // per-event dots
}

// ---------------- refresh ----------------
function refresh() {
  $$("#eventChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.id === state.primaryId && !state.compare));
  $("#stage").classList.toggle("compare", state.compare);
  document.body.classList.toggle("cmp", state.compare);
  $("#compareBar").style.display = state.compare ? "flex" : "none";
  $("#eventChips").style.display = state.compare ? "none" : "flex";

  const evA = eventById(state.primaryId);
  applyToGlobe(globeA, evA);
  renderInfo($("#infoA"), evA, currentAnom(evA));

  if (state.compare) {
    if (!globeB) initGlobeB();
    const evB = eventById(state.secondaryId);
    applyToGlobe(globeB, evB);
    renderInfo($("#infoB"), evB, currentAnom(evB));
    $("#labelA").textContent = evA.short;
    $("#labelB").textContent = evB.short;
  }
  $("#selA").value = state.primaryId;        // keep chips ↔ dropdowns in sync
  $("#selB").value = state.secondaryId;
  $("#monthOut").textContent = MONTH_LABELS[state.monthIdx];
  $("#intensityOut").textContent = state.intensity.toFixed(2) + "×";
  $("#syncRow").style.display = state.compare ? "flex" : "none";
  if (state.region) showRegion(IMPACTS.find((i) => i.id === state.region)); // refresh per-event notes
}

function initGlobeB() {
  globeB = new Globe($("#globeB"), { onHover: (im, px) => showTip(im, px) });
  globeB.setMarkersVisible($("#toggleMarkers").checked);
  globeB.setImpactsVisible($("#togglePatches").checked);
  globeB.setSSTOpacity(parseFloat($("#opacity").value));
}

// ---------------- tooltip ----------------
function showTip(im, px) {
  const tip = $("#tooltip");
  if (!im) { tip.style.display = "none"; return; }
  tip.innerHTML = `
    <div class="tip-head"><span class="tip-dot ${im.type}"></span>${im.name}</div>
    <div class="tip-region">${im.region}</div>
    <div class="tip-meta"><span class="tip-tag ${im.type}">${im.type === "dry" ? "Drier / drought" : "Wetter / flooding"}</span><span class="tip-season">${im.season}</span></div>
    <p class="tip-desc">${im.desc}</p>
    <div class="tip-src">Source: ${im.source}</div>`;
  tip.style.display = "block";
  const pad = 16, w = tip.offsetWidth, h = tip.offsetHeight;
  let x = px.x + pad, y = px.y + pad;
  if (x + w > window.innerWidth) x = px.x - w - pad;
  if (y + h > window.innerHeight) y = px.y - h - pad;
  tip.style.left = x + "px"; tip.style.top = y + "px";
}

// ---------------- timeline ----------------
let animTimer = null;
function setPlaying(v) {
  state.playing = v;
  $("#playBtn").textContent = v ? "❚❚ Pause" : "▶ Play timeline";
  $("#playBtn").classList.toggle("on", v);
  if (animTimer) clearInterval(animTimer);
  if (v) animTimer = setInterval(() => {
    state.monthIdx = (state.monthIdx + 1) % MONTH_LABELS.length;
    $("#monthSlider").value = state.monthIdx; refresh();
  }, 650);
}

// ---------------- compare sync ----------------
function syncOnce() {
  if (globeB && globeA) globeB.setView(globeA.getView());
}
// Bidirectional lock: drag EITHER globe and the other follows.
let syncGuard = false;
function setLink(on) {
  state.linked = on;
  if (!globeB) return;
  if (on) {
    syncOnce();
    // auto-rotate drives A only; B follows through the change events
    globeB.setAutoRotate(false);
    globeA.onViewChange = () => { if (syncGuard) return; syncGuard = true; globeB.setView(globeA.getView()); syncGuard = false; };
    globeB.onViewChange = () => { if (syncGuard) return; syncGuard = true; globeA.setView(globeB.getView()); syncGuard = false; };
  } else {
    globeA.onViewChange = null; globeB.onViewChange = null;
    globeB.setAutoRotate($("#toggleRotate").checked);
  }
  $("#syncBtn").disabled = on;
}

// ---------------- About / education panel ----------------
function oniChartSVG() {
  const W = 520, H = 230, padL = 46, padR = 14, padT = 14, padB = 38;
  const min = -1, max = 3;                              // ONI axis range
  const y = (v) => padT + (max - v) / (max - min) * (H - padT - padB);
  const bands = [
    { lo: 0.5, hi: max, color: "rgba(255,90,54,0.16)", label: "El Niño" },
    { lo: -0.5, hi: 0.5, color: "rgba(154,167,180,0.14)", label: "Neutral" },
    { lo: min, hi: -0.5, color: "rgba(53,160,255,0.16)", label: "La Niña" },
  ];
  const lines = [
    { v: 0.5, c: "#ff5a36", t: "+0.5 El Niño" },
    { v: 1.5, c: "#ff8c3c", t: "+1.5 Strong" },
    { v: 2.0, c: "#d7263d", t: "+2.0 Very strong" },
    { v: -0.5, c: "#35a0ff", t: "−0.5 La Niña" },
    { v: 0, c: "#7d8aa0", t: "0" },
  ];
  const ev = EVENTS.filter((e) => !e.estimated || e.id === "1877");
  const bw = (W - padL - padR) / ev.length * 0.56;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="oni-chart" preserveAspectRatio="xMidYMid meet">`;
  bands.forEach((b) => { s += `<rect x="${padL}" y="${y(b.hi)}" width="${W - padL - padR}" height="${y(b.lo) - y(b.hi)}" fill="${b.color}"/>`; });
  lines.forEach((l) => {
    const yy = y(l.v);
    s += `<line x1="${padL}" y1="${yy}" x2="${W - padR}" y2="${yy}" stroke="${l.c}" stroke-width="1" stroke-dasharray="${l.v === 0 ? "0" : "4 4"}" opacity="0.8"/>`;
    s += `<text x="${padL - 6}" y="${yy + 3}" text-anchor="end" class="oni-axis">${l.v > 0 ? "+" : ""}${l.v.toFixed(1)}</text>`;
  });
  ev.forEach((e, i) => {
    const cx = padL + (i + 0.5) * (W - padL - padR) / ev.length;
    const top = y(e.peakOni), base = y(0);
    const cls = classify(e.peakOni);
    s += `<rect x="${cx - bw / 2}" y="${top}" width="${bw}" height="${base - top}" rx="3" fill="${cls.color}"><title>${e.label}: peak ONI +${e.peakOni.toFixed(1)}°C</title></rect>`;
    s += `<text x="${cx}" y="${top - 5}" text-anchor="middle" class="oni-val">+${e.peakOni.toFixed(1)}</text>`;
    s += `<text x="${cx}" y="${H - padB + 16}" text-anchor="middle" class="oni-lab">${e.short}</text>`;
  });
  s += `<text x="${padL}" y="${H - 4}" class="oni-cap">Peak ONI (°C) by event — colour = NOAA intensity class</text>`;
  s += `</svg>`;
  return s;
}

function buildAbout() {
  const i = ENSO_INFO;
  const phases = i.phases.map((p) => `
    <div class="phase">
      <div class="phase-head"><span class="phase-dot" style="background:${p.color}"></span><b>${p.name}</b><span class="phase-oni">${p.oni}</span></div>
      <p>${p.desc}</p>
    </div>`).join("");
  const classes = i.classes.map((c) => `<span class="cls-chip">${c.name}<i>${c.range}°C</i></span>`).join("");
  $("#aboutBody").innerHTML = `
    <p class="about-intro">${i.intro}</p>
    <div class="phases">${phases}</div>
    <div class="chart-wrap">${oniChartSVG()}</div>
    <div class="cls-row"><span class="cls-lbl">El Niño intensity classes (NOAA):</span>${classes}</div>
    <p class="about-note">${i.note}</p>`;
}
function openAbout(v) { $("#aboutOverlay").classList.toggle("open", v); }

// ---------------- Projections panel (IRI plume + CPC strength odds) ----------------
function plumeChartSVG() {
  const W = 520, H = 200, padL = 40, padR = 12, padT = 16, padB = 30;
  const data = PROJECTIONS.plume;
  const x = (i) => padL + (i + 0.5) * (W - padL - padR) / data.length;
  const y = (v) => padT + (100 - v) / 100 * (H - padT - padB);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="oni-chart" preserveAspectRatio="xMidYMid meet">`;
  [0, 25, 50, 75, 100].forEach((g) => {
    s += `<line x1="${padL}" y1="${y(g)}" x2="${W - padR}" y2="${y(g)}" stroke="#2a3550" stroke-width="1"/>`;
    s += `<text x="${padL - 6}" y="${y(g) + 3}" text-anchor="end" class="oni-axis">${g}%</text>`;
  });
  // area under the El Niño probability line
  let area = `M ${x(0)} ${y(data[0].elnino)}`;
  data.forEach((d, i) => { area += ` L ${x(i)} ${y(d.elnino)}`; });
  area += ` L ${x(data.length - 1)} ${y(0)} L ${x(0)} ${y(0)} Z`;
  s += `<path d="${area}" fill="rgba(255,90,54,0.18)"/>`;
  let line = `M ${x(0)} ${y(data[0].elnino)}`;
  data.forEach((d, i) => { line += ` L ${x(i)} ${y(d.elnino)}`; });
  s += `<path d="${line}" fill="none" stroke="#ff5a36" stroke-width="2.5" stroke-linejoin="round"/>`;
  data.forEach((d, i) => {
    s += `<circle cx="${x(i)}" cy="${y(d.elnino)}" r="3.5" fill="#ff5a36"><title>${d.season}: ${d.elnino}% El Niño</title></circle>`;
    s += `<text x="${x(i)}" y="${y(d.elnino) - 8}" text-anchor="middle" class="oni-val">${d.elnino}</text>`;
    s += `<text x="${x(i)}" y="${H - padB + 16}" text-anchor="middle" class="oni-lab">${d.season}</text>`;
  });
  s += `</svg>`;
  return s;
}

function strengthOddsHTML() {
  const stats = PROJECTIONS.strengthStats.map((s) =>
    `<div class="stat-card"><div class="stat-big">${s.big}</div><div class="stat-lbl">${s.label}</div></div>`).join("");
  const max = Math.max(...PROJECTIONS.strengthOdds.map((o) => o.pct));
  const rows = PROJECTIONS.strengthOdds.map((o) => `
    <div class="odds-row">
      <div class="odds-name"><b style="color:${o.color}">${o.name}</b><span>${o.range}</span></div>
      <div class="odds-track"><div class="odds-fill" style="width:${(o.pct / max) * 100}%;background:${o.color}"></div></div>
      <div class="odds-val">${o.pct}%</div>
    </div>`).join("");
  return `
    <div class="stat-grid">${stats}</div>
    <p class="odds-intro">How strong will the peak be? This far out, the individual bins are still roughly even —
      what matters is the cumulative picture above. Bin odds (NOAA CPC):</p>
    <div class="odds-list">${rows}</div>`;
}

function buildProjections() {
  const p = PROJECTIONS;
  $("#projBody").innerHTML = `
    <div class="proj-status">
      <span class="proj-pill">● ${p.status}</span>
      <span class="proj-detail">${p.statusDetail}</span>
    </div>
    <h3 class="proj-h">Probability El Niño persists, by season <small>IRI/CPC plume · issued ${p.issued}</small></h3>
    <div class="chart-wrap">${plumeChartSVG()}</div>
    <h3 class="proj-h">How strong could it get? <small>peak Nov 2026 – Jan 2027 · NOAA CPC</small></h3>
    ${strengthOddsHTML()}
    <ul class="impacts proj-notes">${p.notes.map((n) => `<li>${n}</li>`).join("")}</ul>`;
}
function openProj(v) { $("#projOverlay").classList.toggle("open", v); }

// ---------------- wiring ----------------
function wire() {
  $("#compareToggle").addEventListener("change", (e) => {
    state.compare = e.target.checked;
    if (state.compare && !globeB) initGlobeB();
    if (!state.compare) { $("#linkToggle").checked = false; setLink(false); }
    refresh();
    setTimeout(() => { globeA._resize(); globeB && globeB._resize(); }, 60);
  });
  $("#intensity").addEventListener("input", (e) => { state.intensity = parseFloat(e.target.value); refresh(); });
  $("#monthSlider").addEventListener("input", (e) => { state.monthIdx = parseInt(e.target.value); refresh(); });
  $("#playBtn").addEventListener("click", () => setPlaying(!state.playing));
  $("#opacity").addEventListener("input", (e) => { const v = parseFloat(e.target.value); globeA.setSSTOpacity(v); globeB && globeB.setSSTOpacity(v); });
  $("#toggleMarkers").addEventListener("change", (e) => { globeA.setMarkersVisible(e.target.checked); globeB && globeB.setMarkersVisible(e.target.checked); });
  $("#togglePatches").addEventListener("change", (e) => { globeA.setImpactsVisible(e.target.checked); globeB && globeB.setImpactsVisible(e.target.checked); });
  $("#toggleRotate").addEventListener("change", (e) => {
    globeA.setAutoRotate(e.target.checked);
    // when locked, B follows A via sync — keep its own motor off
    globeB && globeB.setAutoRotate(state.linked ? false : e.target.checked);
  });

  const rf = $("#regionFocus");
  IMPACTS.forEach((im) => {
    const b = document.createElement("button");
    b.className = `region-btn ${im.type}`; b.textContent = im.name.split(" — ")[0]; b.title = im.name;
    b.addEventListener("click", () => {
      $("#toggleRotate").checked = false; globeA.setAutoRotate(false); globeB && globeB.setAutoRotate(false);
      globeA.focus(im.lon, im.lat); globeB && globeB.focus(im.lon, im.lat);
      $$("#regionFocus .region-btn").forEach((x) => x.classList.remove("sel"));
      b.classList.add("sel");
      showRegion(im);
    });
    rf.appendChild(b);
  });

  // teleconnection-map controls
  $("#teleOpacity").addEventListener("input", (e) => {
    const v = parseFloat(e.target.value);
    globeA.setTeleOpacity(v); globeB && globeB.setTeleOpacity(v);
  });
  $("#toggleLabels").addEventListener("change", (e) => {
    globeA.setLabelsVisible(e.target.checked); globeB && globeB.setLabelsVisible(e.target.checked);
  });

  $("#sources").innerHTML = SOURCES.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.name}</a>`).join("");

  // sync controls
  $("#syncBtn").addEventListener("click", syncOnce);
  $("#linkToggle").addEventListener("change", (e) => setLink(e.target.checked));

  // about panel
  $("#aboutBtn").addEventListener("click", () => openAbout(true));
  $("#aboutClose").addEventListener("click", () => openAbout(false));
  $("#aboutOverlay").addEventListener("click", (e) => { if (e.target.id === "aboutOverlay") openAbout(false); });

  // projections panel
  $("#projBtn").addEventListener("click", () => openProj(true));
  $("#statusPill").addEventListener("click", () => openProj(true));
  $("#projClose").addEventListener("click", () => openProj(false));
  $("#projOverlay").addEventListener("click", (e) => { if (e.target.id === "projOverlay") openProj(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { openAbout(false); openProj(false); } });

  // mobile navigation — Controls slides in as a drawer over the globe so you
  // can watch the globe react live; Info is a full view; Globe closes both.
  const setMTab = (view) => {
    $$(".mtab").forEach((x) => x.classList.toggle("on", x.dataset.view === view));
  };
  const closeDrawer = () => { document.body.classList.remove("drawer-open"); };
  $$(".mtab").forEach((t) => t.addEventListener("click", () => {
    const v = t.dataset.view;
    if (v === "controls") {
      const open = document.body.classList.toggle("drawer-open");
      document.body.dataset.mview = "globe";       // globe stays visible behind
      setMTab(open ? "controls" : "globe");
    } else {
      closeDrawer();
      document.body.dataset.mview = v;
      setMTab(v);
    }
    setTimeout(() => { globeA._resize(); globeB && globeB._resize(); }, 60);
  }));
  $("#drawerClose").addEventListener("click", () => { closeDrawer(); setMTab("globe"); });
}

// ---------------- boot ----------------
function boot() {
  globeA = new Globe($("#globeA"), { onHover: (im, px) => showTip(im, px) });
  buildEventChips(); buildCompareSelects(); buildLegend(); buildAbout(); buildProjections(); wire(); loadNews();
  state.compare = true; $("#compareToggle").checked = true;
  initGlobeB();
  refresh();
  setTimeout(() => { globeA._resize(); globeB && globeB._resize(); }, 100);
  if (typeof window !== "undefined") window.__globes = () => ({ a: globeA, b: globeB, state });
}
boot();
