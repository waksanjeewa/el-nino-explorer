// ============================================================================
//  El Niño / ENSO dataset
//  Values sourced from NOAA Climate Prediction Center (Oceanic Niño Index),
//  NOAA Climate.gov, NASA, and peer-reviewed literature. See sources at bottom.
// ============================================================================

// ONI = Oceanic Niño Index: 3-month running mean SST anomaly (°C) in the
// Niño 3.4 region (5°N–5°S, 120°W–170°W). Classification thresholds (NOAA):
//   Weak 0.5–0.9 | Moderate 1.0–1.4 | Strong 1.5–1.9 | Very strong ≥ 2.0
export const CLASS_THRESHOLDS = [
  { name: "Neutral", min: -0.5, max: 0.5, color: "#9aa7b4" },
  { name: "Weak", min: 0.5, max: 1.0, color: "#ffe08a" },
  { name: "Moderate", min: 1.0, max: 1.5, color: "#ffb24c" },
  { name: "Strong", min: 1.5, max: 2.0, color: "#ff6b35" },
  { name: "Very strong", min: 2.0, max: 99, color: "#d7263d" },
];

export function classify(oni) {
  if (oni < 0.5) return CLASS_THRESHOLDS[0];
  for (let i = CLASS_THRESHOLDS.length - 1; i >= 1; i--) {
    if (oni >= CLASS_THRESHOLDS[i].min) return CLASS_THRESHOLDS[i];
  }
  return CLASS_THRESHOLDS[0];
}

// Each event carries the parameters that drive the globe's SST-anomaly model:
//   peakOni       – peak ONI (°C); also drives warm-tongue intensity
//   warmExtentLon – how far west the warm tongue reaches (deg lon, negative = °W)
//   monthly       – Niño 3.4 monthly anomaly trajectory for the time animation
//                   (Apr of onset year → Mar of decay year, 12 steps)
export const EVENTS = [
  {
    id: "1877",
    label: "1877–78 · Great El Niño",
    short: "1877",
    era: "historical",
    peakOni: 2.5, // reconstructed; among strongest in 800-yr record
    estimated: true,
    warmExtentLon: -150,
    classOverride: "Very strong",
    headline: "The most destructive climate event in recorded history",
    summary:
      "A record-breaking El Niño combined with an extreme positive Indian Ocean Dipole and warm North Atlantic. Monsoons failed across India, China's rivers ran dry, and droughts struck Brazil and Africa simultaneously — the 'Great Drought'.",
    impacts: [
      "Global Famine of 1876–78 — fatalities estimated above 50 million",
      "Most intense drought over Monsoon Asia in 800 years",
      "Primed by the longest cool central-Pacific period on record (1870–76)",
      "Strongest Indian Ocean thermal contrast ever recorded",
    ],
    monthly: [0.3, 0.6, 1.0, 1.4, 1.8, 2.1, 2.35, 2.5, 2.45, 2.2, 1.7, 1.1],
  },
  {
    id: "1982",
    label: "1982–83 · Very Strong",
    short: "1982",
    era: "instrumental",
    peakOni: 2.2,
    warmExtentLon: -160,
    headline: "First of the modern 'super' El Niños",
    summary:
      "An exceptionally strong event that caught forecasters off guard. Caused severe drought in Australia/Indonesia and catastrophic flooding along the eastern Pacific.",
    impacts: [
      "Peak ONI +2.2 °C (Nov–Jan 1982–83)",
      "Severe Australian drought & bushfires (Ash Wednesday)",
      "Flooding in Peru, Ecuador and the US Gulf Coast",
      "Collapse of Peruvian anchovy fishery",
    ],
    monthly: [0.2, 0.5, 0.7, 1.0, 1.5, 1.9, 2.1, 2.2, 2.0, 1.5, 0.9, 0.4],
  },
  {
    id: "1997",
    label: "1997–98 · Very Strong",
    short: "1997",
    era: "instrumental",
    peakOni: 2.4,
    warmExtentLon: -165,
    headline: "'The climate event of the 20th century'",
    summary:
      "One of the strongest El Niños on record. Drove 1998 to be the warmest year at the time and produced extreme weather on nearly every continent.",
    impacts: [
      "Peak ONI +2.4 °C (Nov–Jan 1997–98)",
      "~$36 billion in global damages; thousands of deaths",
      "Massive flooding in California, Peru and East Africa",
      "Catastrophic Indonesian/SE-Asian wildfires & haze",
    ],
    monthly: [0.4, 0.8, 1.2, 1.7, 2.0, 2.2, 2.3, 2.4, 2.2, 1.8, 1.2, 0.6],
  },
  {
    id: "2015",
    label: "2015–16 · Very Strong",
    short: "2015",
    era: "instrumental",
    peakOni: 2.6, // strongest in the 1950-present ONI record
    warmExtentLon: -170,
    headline: "Strongest in the modern ONI record (since 1950)",
    summary:
      "Peaked at +2.6 °C ONI. Combined with background warming to make 2016 the hottest year on record at the time and triggered the third global coral-bleaching event.",
    impacts: [
      "Peak ONI +2.6 °C (Nov–Jan 2015–16) — record high",
      "2016 became the warmest year on record (then)",
      "Third global coral bleaching event (2014–17)",
      "Severe drought in southern Africa, floods in S. America",
    ],
    monthly: [0.7, 1.0, 1.2, 1.5, 1.9, 2.2, 2.4, 2.6, 2.5, 2.1, 1.4, 0.7],
  },
  {
    id: "2023",
    label: "2023–24 · Strong",
    short: "2023",
    era: "instrumental",
    peakOni: 2.0,
    warmExtentLon: -165,
    headline: "Strong event atop record ocean heat",
    summary:
      "Developed on a record-warm global ocean, helping push 2023 and 2024 to be the warmest years on record and driving the fourth global coral-bleaching event.",
    impacts: [
      "Peak ONI ~+2.0 °C (Nov–Jan 2023–24)",
      "2023 & 2024 became the warmest years on record",
      "Fourth global coral-bleaching event declared (2023–)",
      "Amazon drought; flooding in East Africa & Horn of Africa",
    ],
    monthly: [0.2, 0.5, 0.9, 1.3, 1.6, 1.8, 1.9, 2.0, 1.8, 1.4, 0.9, 0.5],
  },
  {
    id: "2026",
    label: "2026–27 · Developing 'Super'",
    short: "2026",
    era: "forecast",
    forecast: true,
    peakOni: 2.5, // CPC: strong-to-very-strong the most likely outcome
    warmExtentLon: -160,
    headline: "El Niño Advisory in effect — conditions present & strengthening",
    summary:
      "NOAA upgraded to an El Niño Advisory in June 2026: El Niño conditions are now present, with weekly Niño 3.4 at +0.9 °C and rising. The IRI plume holds a 97–98% chance through winter; intensification is outpacing the 1997 and 2015 super events.",
    impacts: [
      "El Niño Advisory in effect; 96–97% odds through winter 2026–27 (NOAA/IRI)",
      "~65% chance of strong+ intensity by October 2026 (CPC)",
      "Peak odds roughly even: very strong / strong / moderate (~25% each, NDJ)",
      "NMME mid-summer runs already exceed +3 °C in parts of the ENSO region",
    ],
    monthly: [0.5, 0.9, 1.2, 1.5, 1.8, 2.1, 2.35, 2.5, 2.5, 2.2, 1.6, 1.0],
  },
];

// ---------------------------------------------------------------------------
//  Official projections for the developing 2026–27 event.
//  Sources: IRI/CPC forecast plume (issued 19 May 2026) and the NOAA CPC
//  ENSO Diagnostic Discussion (El Niño Advisory, June 2026).
// ---------------------------------------------------------------------------
export const PROJECTIONS = {
  issued: "May–June 2026",
  status: "El Niño Advisory",
  statusDetail: "El Niño conditions present and expected to strengthen into winter 2026–27",
  // IRI plume: probability (%) that El Niño persists, by overlapping season
  plume: [
    { season: "MJJ", elnino: 98, neutral: 2 },
    { season: "JJA", elnino: 98, neutral: 2 },
    { season: "JAS", elnino: 98, neutral: 2 },
    { season: "ASO", elnino: 97, neutral: 3 },
    { season: "SON", elnino: 97, neutral: 3 },
    { season: "OND", elnino: 97, neutral: 3 },
    { season: "NDJ", elnino: 97, neutral: 3 },
    { season: "DJF", elnino: 97, neutral: 3 },
  ],
  // CPC peak-strength odds for Nov 2026 – Jan 2027
  strengthOdds: [
    { name: "Very strong", range: "≥ +2.0 °C — like 1997 & 2015", pct: 25, color: "#d7263d" },
    { name: "Strong", range: "+1.5 to +1.9 °C", pct: 25, color: "#ff6b35" },
    { name: "Moderate", range: "+1.0 to +1.4 °C", pct: 25, color: "#ffb24c" },
    { name: "Weak / neutral", range: "below +1.0 °C", pct: 25, color: "#9aa7b4" },
  ],
  // The headline takeaways — cumulative odds tell the story better than the
  // individual bins (which happen to be roughly even this far out).
  strengthStats: [
    { big: "~65%", label: "chance it reaches strong or stronger (≥ +1.5 °C) by October 2026" },
    { big: "1 in 4", label: "chance of a very strong, record-class peak (≥ +2.0 °C) — the 1997 / 2015 club" },
    { big: "75%", label: "chance of at least a moderate event at peak (Nov 2026 – Jan 2027)" },
  ],
  notes: [
    "Weekly Niño 3.4 reached +0.9 °C by mid-May 2026 and is rising rapidly.",
    "Intensification is currently outpacing the 1997 and 2015 super El Niños at the same stage.",
    "Forecasts issued near the spring predictability barrier carry extra uncertainty (IRI).",
    "Next official CPC Diagnostic Discussion: 11 June 2026.",
  ],
};

export const MONTH_LABELS = [
  "Apr", "May", "Jun", "Jul", "Aug", "Sep",
  "Oct", "Nov", "Dec", "Jan", "Feb", "Mar",
];

// ============================================================================
//  ENSO teleconnections — the canonical global wet/dry footprint of El Niño.
//  Pattern from NOAA CPC / IRI El Niño impact maps; Africa detail from the
//  IGAD Climate Prediction & Applications Centre (ICPAC), IGAD and FEWS NET.
//    type   : "wet" (above-normal rain/flooding) | "dry" (drought/fire)
//    lon/lat: marker centre ; lonR/latR : patch half-width (deg) for the overlay
//    minOni : event peak ONI at/above which this impact typically appears
//    season : when the impact concentrates
// ============================================================================
export const IMPACTS = [
  // ---- WET ----
  { id: "eafrica", type: "wet", name: "Greater Horn of Africa — enhanced short rains",
    lon: 42, lat: 2, lonR: 12, latR: 9, minOni: 0.8, season: "Oct–Dec (OND)",
    region: "Kenya · Somalia · S. Ethiopia · Uganda · Tanzania",
    desc: "El Niño typically boosts the OND 'short rains' (20–70% of annual total). 2023: >80% chance of wetter-than-usual — relief from drought but flash floods, displacement & damage in Kenya and Somalia.",
    source: "ICPAC / IGAD" },
  { id: "peru", type: "wet", name: "Peru / Ecuador — coastal flooding",
    lon: -79, lat: -7, lonR: 6, latR: 8, minOni: 0.7, season: "Dec–Mar",
    region: "Coastal Peru & Ecuador",
    desc: "Warm coastal water and onshore convection bring torrential rain, flooding and landslides; the Peruvian anchovy fishery collapses.",
    source: "NOAA" },
  { id: "ussouth", type: "wet", name: "Southern US / Gulf Coast — wetter & stormier",
    lon: -92, lat: 31, lonR: 16, latR: 7, minOni: 0.8, season: "Dec–Feb (DJF)",
    region: "California to Florida, US Gulf",
    desc: "A strengthened subtropical jet steers more storms across the southern tier — heavier rain, flooding and a cooler, wetter South.",
    source: "NOAA CPC" },
  { id: "sesa", type: "wet", name: "SE South America — above-normal rain",
    lon: -58, lat: -30, lonR: 11, latR: 8, minOni: 0.8, season: "Nov–Feb",
    region: "N. Argentina · Uruguay · S. Brazil · Paraguay",
    desc: "Reliable El Niño signal: wetter-than-normal conditions, river flooding and strong harvests interrupted by floods.",
    source: "NOAA / IRI" },
  // ---- DRY ----
  { id: "safrica", type: "dry", name: "Southern Africa — drought & crop failure",
    lon: 28, lat: -18, lonR: 12, latR: 9, minOni: 1.2, season: "Nov–Apr",
    region: "Zimbabwe · Zambia · Malawi · Mozambique · Botswana · S. Africa",
    desc: "Strong El Niños suppress rains over the maize belt. 2015/16: worst drought in 35 years, 40M+ needed aid. 2023/24: Zambia, Zimbabwe & Malawi declared national disasters; FEWS NET flagged Crisis (IPC-3) food insecurity.",
    source: "FEWS NET / WFP" },
  { id: "ethiopia", type: "dry", name: "Ethiopia / N. Horn — depressed long rains",
    lon: 38, lat: 11, lonR: 7, latR: 6, minOni: 1.2, season: "Jun–Sep (JJAS)",
    region: "N. & W. Ethiopia, Sudan",
    desc: "El Niño depresses JJAS rainfall in the northern IGAD region. 2015 brought devastating drought in Ethiopia affecting millions and driving severe food insecurity.",
    source: "IGAD / ICPAC" },
  { id: "maritime", type: "dry", name: "Indonesia / Maritime Continent — drought & fire",
    lon: 118, lat: -2, lonR: 16, latR: 9, minOni: 0.7, season: "Jun–Nov",
    region: "Indonesia · Malaysia · Philippines",
    desc: "Convection shifts east into the Pacific, leaving the Maritime Continent dry — severe drought, crop loss and catastrophic peatland wildfires & haze (1997, 2015).",
    source: "NOAA" },
  { id: "australia", type: "dry", name: "E. Australia — drought & bushfire",
    lon: 145, lat: -25, lonR: 11, latR: 9, minOni: 0.8, season: "Jun–Feb",
    region: "Eastern & northern Australia",
    desc: "El Niño is associated with reduced rainfall, heat and elevated bushfire risk across eastern Australia (1982 Ash Wednesday).",
    source: "BoM / NOAA" },
  { id: "india", type: "dry", name: "India — weakened monsoon",
    lon: 79, lat: 22, lonR: 11, latR: 8, minOni: 1.0, season: "Jun–Sep",
    region: "Indian subcontinent",
    desc: "El Niño often weakens the summer monsoon, raising drought risk. In 1877 the monsoon failed almost entirely, a central cause of the Great Famine.",
    source: "IMD / NOAA" },
  { id: "amazon", type: "dry", name: "Amazonia / N. South America — drought",
    lon: -62, lat: -3, lonR: 13, latR: 8, minOni: 1.0, season: "Year-round",
    region: "Amazon basin · N. Brazil · Colombia",
    desc: "Suppressed rainfall lowers river levels and stresses the rainforest; NE Brazil's sertão dried catastrophically in 1877 and again in recent strong events.",
    source: "NOAA" },
];

// kept for backward compatibility / the equatorial warm-tongue marker
export const TELECONNECTIONS = IMPACTS;

// ============================================================================
//  NOAA CPC "Warm Episode (El Niño) Relationships — December–February" map.
//  This is the canonical, typical pattern that applies to *every* El Niño
//  winter (it is not year-specific); event strength scales how strongly it
//  expresses. Categories & colors mirror the official NOAA/NWS NCEP graphic.
//    cat: warm | wet | dry | drywarm | wetcool | wetwarm
//    lon/lat = centre · lonR/latR = ellipse half-width (deg)
// ============================================================================
export const TELE_CATS = {
  warm:    { color: "#ff4b4b", label: "Warm" },        // bright red
  wet:     { color: "#21d39a", label: "Wet" },         // bright teal-green
  dry:     { color: "#d9852f", label: "Dry" },         // terracotta / brown-orange
  drywarm: { color: "#f7c33c", label: "Dry & Warm" },  // amber
  wetcool: { color: "#4f93ff", label: "Wet & Cool" },  // bright blue
  wetwarm: { color: "#5fdce8", label: "Wet & Warm" },  // bright cyan
};
export const TELE_MAP = [
  { cat: "warm",    lon: -112, lat: 58, lonR: 36, latR: 12, label: "Warm" },        // NW N. America / Canada
  { cat: "warm",    lon: 138,  lat: 40, lonR: 10, latR: 8,  label: "Warm" },        // Japan / Korea
  { cat: "warm",    lon: 72,   lat: 30, lonR: 15, latR: 9,  label: "Warm" },        // NW India / C. Asia
  { cat: "drywarm", lon: 92,   lat: 13, lonR: 16, latR: 12, label: "Dry & Warm" },  // India / SE Asia
  { cat: "wet",     lon: 103,  lat: 18, lonR: 6,  latR: 5,  label: "Wet" },         // Indochina
  { cat: "dry",     lon: 150,  lat: -8, lonR: 34, latR: 13, label: "Dry" },         // Maritime Continent → W. Pacific
  { cat: "warm",    lon: 143,  lat: -32, lonR: 11, latR: 8, label: "Warm" },        // SE Australia
  { cat: "wetwarm", lon: -150, lat: 0,  lonR: 40, latR: 9,  label: "Wet & Warm" },  // central–east equatorial Pacific
  { cat: "wet",     lon: 40,   lat: 0,  lonR: 9,  latR: 8,  label: "Wet" },         // equatorial E. Africa
  { cat: "drywarm", lon: 26,   lat: -24, lonR: 12, latR: 11, label: "Dry & Warm" }, // southern Africa
  { cat: "wet",     lon: -101, lat: 32, lonR: 12, latR: 7,  label: "Wet" },         // US South / SW
  { cat: "wetcool", lon: -82,  lat: 31, lonR: 11, latR: 7,  label: "Wet & Cool" },  // US Gulf / SE
  { cat: "dry",     lon: -55,  lat: -2, lonR: 13, latR: 9,  label: "Dry" },         // Amazon / N. South America
  { cat: "warm",    lon: -48,  lat: -22, lonR: 8, latR: 8,  label: "Warm" },        // SE Brazil
  { cat: "wet",     lon: -58,  lat: -36, lonR: 8, latR: 7,  label: "Wet" },         // SE South America
];

// Curated, real El Niño headlines (updated June 2026) — used as the live-feed
// fallback when the runtime RSS fetch is blocked by the browser/CORS.
export const NEWS_FALLBACK = [
  { title: "El Niño Advisory in effect — conditions present, strengthening into winter", source: "NOAA Climate Prediction Center", url: "https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml" },
  { title: "May 2026 ENSO Quick Look — 97–98% odds of El Niño through winter 2026–27", source: "IRI, Columbia University", url: "https://iri.columbia.edu/our-expertise/climate/forecasts/enso/current/" },
  { title: "Official CPC ENSO strength probabilities (relative ONI)", source: "NOAA CPC", url: "https://cpc.ncep.noaa.gov/products/analysis_monitoring/enso/roni/strengths.php" },
  { title: "ENSO conditions and global coral-bleaching guidance", source: "NOAA Coral Reef Watch", url: "https://coralreefwatch.noaa.gov/satellite/analyses_guidance/enso_current_conditions.php" },
  { title: "2026 Super El Niño trending toward record-breaking intensity", source: "Severe Weather Europe", url: "https://www.severe-weather.eu/long-range-2/super-el-nino-2026-record-breaking-intensity-forecast-weather-impacts-united-states-canada-europe-fa/" },
];

// Live feed: reliable RSS sources pulled via a CORS proxy, then filtered for
// El Niño / ENSO headlines. Falls back to NEWS_FALLBACK if nothing fresh.
export const NEWS_PROXY = (u) => "https://api.codetabs.com/v1/proxy/?quest=" + encodeURIComponent(u);
export const NEWS_FEEDS = [
  "https://www.theguardian.com/environment/rss",
  "http://feeds.bbci.co.uk/news/science_and_environment/rss.xml",
  "https://www.theguardian.com/world/rss",
];
export const NEWS_KEYWORDS = /(el\s*ni[ñn]o|la\s*ni[ñn]a|\benso\b|southern oscillation)/i;

export const SOURCES = [
  { name: "NOAA CPC — Oceanic Niño Index (ONI)", url: "https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/ensostuff/ONI_v5.php" },
  { name: "NOAA Climate.gov — ENSO blog & ONI dashboard", url: "https://www.climate.gov/news-features/blogs/enso" },
  { name: "NOAA CPC — ENSO Diagnostic Discussion", url: "https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml" },
  { name: "NASA / J. Climate — Climate and the Global Famine of 1876–78", url: "https://journals.ametsoc.org/view/journals/clim/31/23/jcli-d-18-0159.1.xml" },
  { name: "IRI Columbia — ENSO forecast Quick Look", url: "https://iri.columbia.edu/our-expertise/climate/forecasts/enso/current/" },
  { name: "ICPAC (IGAD) — Greater Horn of Africa seasonal forecasts", url: "https://www.icpac.net/" },
  { name: "IGAD — El Niño / La Niña implications for the region", url: "https://igad.int/understanding-el-nino-and-la-nina-implications-for-the-igad-region/" },
  { name: "FEWS NET — Southern & Eastern Africa food security", url: "https://fews.net/" },
  { name: "Golden Gate Weather — ONI event history", url: "https://ggweather.com/enso/oni.htm" },
];

// ---------------------------------------------------------------------------
//  Per-event impact emphasis + Africa notes.  `scale` multiplies an impact's
//  strength for that event (omitted = 1, 0 = effectively off) so the footprint
//  genuinely varies year to year; `africa` drives the dynamic Africa card.
// ---------------------------------------------------------------------------
export const EVENT_IMPACTS = {
  "1877": {
    scale: { india: 1.4, amazon: 1.4, maritime: 1.2, australia: 1.2, safrica: 1.1, ethiopia: 1.1, eafrica: 0.3, peru: 1.0, ussouth: 0.8, sesa: 0.9 },
    africa: {
      horn: "Drought across the Horn & Sahel contributed to famine; the OND signal is poorly documented for 1877.",
      south: "Southern African drought formed part of the worldwide 'Great Drought' of 1876–78.",
    },
  },
  "1982": {
    scale: { peru: 1.2, maritime: 1.1, australia: 1.3, eafrica: 1.0, ussouth: 1.0, safrica: 0.9, india: 1.0, amazon: 1.0, ethiopia: 0.9, sesa: 1.0 },
    africa: {
      horn: "Generally enhanced East-African short rains during the 1982/83 event.",
      south: "Reduced summer rainfall stressed the maize belt across southern Africa.",
    },
  },
  "1997": {
    scale: { peru: 1.4, maritime: 1.3, eafrica: 1.4, ussouth: 1.2, sesa: 1.2, australia: 1.1, india: 1.0, amazon: 1.1, safrica: 0.9, ethiopia: 0.9 },
    africa: {
      horn: "Catastrophic East-African floods (strong +IOD) triggered a major Rift Valley fever outbreak.",
      south: "Below-normal rains with localized drought across parts of the south.",
    },
  },
  "2015": {
    scale: { safrica: 1.4, maritime: 1.3, ethiopia: 1.3, india: 1.1, australia: 1.1, eafrica: 0.9, peru: 1.1, ussouth: 1.1, amazon: 1.2, sesa: 1.0 },
    africa: {
      horn: "Mixed short rains, but severe JJAS drought devastated Ethiopia (millions affected).",
      south: "Worst drought in 35 years — cereal deficit of 7.9 Mt; 40M+ people needed assistance.",
    },
  },
  "2023": {
    scale: { eafrica: 1.4, safrica: 1.4, amazon: 1.3, india: 1.0, maritime: 1.0, australia: 1.0, peru: 1.0, ussouth: 0.9, ethiopia: 1.0, sesa: 1.0 },
    africa: {
      horn: "Heavy OND rains ended a multi-year drought but caused deadly floods in Kenya & Somalia.",
      south: "2023/24 drought: Zambia, Zimbabwe & Malawi declared national disasters; FEWS NET flagged IPC-3 'Crisis'.",
    },
  },
  "2026": {
    scale: {},
    africa: {
      horn: "Forecast: enhanced Oct–Dec short rains are likely, especially if a positive IOD develops.",
      south: "Watch for maize-belt drought risk should the event reach strong/very-strong intensity.",
    },
  },
};

// merge per-event impact data onto the event objects
EVENTS.forEach((e) => {
  const x = EVENT_IMPACTS[e.id] || {};
  e.impactScale = x.scale || {};
  e.africa = x.africa || { horn: "", south: "" };
});

// ---------------------------------------------------------------------------
//  Educational content for the "What is ENSO?" panel.
// ---------------------------------------------------------------------------
export const ENSO_INFO = {
  intro:
    "ENSO — the El Niño–Southern Oscillation — is a natural climate cycle in the tropical Pacific that shifts rainfall and temperature patterns worldwide. It has three phases, tracked by the Oceanic Niño Index (ONI): the 3-month average sea-surface-temperature anomaly in the Niño 3.4 region (5°N–5°S, 120°–170°W).",
  phases: [
    { name: "El Niño", color: "#ff5a36", oni: "ONI ≥ +0.5 °C",
      desc: "Warm phase. Trade winds weaken and warm water spreads east across the Pacific. Brings flooding to Peru, the US South & East Africa, and drought to Indonesia, Australia & southern Africa." },
    { name: "Neutral", color: "#9aa7b4", oni: "−0.5 < ONI < +0.5 °C",
      desc: "Neither El Niño nor La Niña — tropical Pacific temperatures are near average." },
    { name: "La Niña", color: "#35a0ff", oni: "ONI ≤ −0.5 °C",
      desc: "Cool phase. Strengthened trade winds pile warm water in the west. Roughly the mirror image of El Niño's impacts." },
  ],
  classes: [
    { name: "Weak", range: "0.5 – 0.9" },
    { name: "Moderate", range: "1.0 – 1.4" },
    { name: "Strong", range: "1.5 – 1.9" },
    { name: "Very strong", range: "≥ 2.0" },
  ],
  note: "El Niño officially requires ONI ≥ +0.5 °C for at least five consecutive overlapping 3-month seasons (NOAA CPC).",
};
