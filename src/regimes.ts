// The six thermal regimes — one organ, six fates.
// Descending buys time (time.pct climbs) but costs recoverability (recovery.pct falls).
// Data verified against company sites / literature; see SPEC.md for the verification pass.

export type Tone = "good" | "warn" | "bad";

export interface Org {
  name: string;
  sub: string;
  href: string;
}

export interface ReadoutRow {
  k: string;
  v: string;
  note?: string;
}

export interface Complication {
  text: string;
  term?: { word: string; def: string };
}

export interface Regime {
  idx: number;
  temp: string; // e.g. "−5"
  unit: string; // "°C"
  name: string; // "Subzero unfrozen"
  family: string; // short eyebrow descriptor
  ice: number; // 0 warm → 1 fully vitrified/frozen
  stateShort: string; // for the specimen frame caption

  time: { v: string; unit: string; sub: string; pct: number };
  recovery: { label: string; tone: Tone; pct: number };

  readout: ReadoutRow[];
  complications: Complication[];
  shines: string[];
  orgs: Org[];
}

export const REGIMES: Regime[] = [
  {
    idx: 0,
    temp: "+37",
    unit: "°C",
    name: "Normothermic perfusion",
    family: "The warm baseline",
    ice: 0.0,
    stateShort: "Warm · perfused",
    time: { v: "≈24", unit: "h", sub: "function held, not extended", pct: 14 },
    recovery: { label: "Full — the organ is kept alive", tone: "good", pct: 96 },
    readout: [
      { k: "Holds at", v: "+37 °C · body temp" },
      { k: "Organ state", v: "Warm · perfused · metabolizing" },
      { k: "Cryoprotectant", v: "None", note: "oxygenated perfusate" },
      { k: "Clinical status", v: "Clinical · FDA-approved devices" },
    ],
    complications: [
      { text: "The window is hours, not days" },
      { text: "Pumps, oxygenators, perfusate — logistically heavy" },
      { text: "Cost per case runs high" },
      {
        text: " — circuit or sterility failure ends the run",
        term: {
          word: "Live system",
          def: "The organ stays metabolically active, so any pump, oxygenator or contamination fault is immediately catastrophic.",
        },
      },
    ],
    shines: [
      "Keeps the organ alive, not merely paused",
      "Lets you assess & resuscitate marginal organs",
      "Full function on transplant",
      "Already routine in heart, lung & liver programs",
    ],
    orgs: [
      { name: "TransMedics", sub: "OCS · heart / lung / liver", href: "https://www.transmedics.com/" },
      { name: "OrganOx", sub: "metra · liver", href: "https://www.organox.com/" },
    ],
  },
  {
    idx: 1,
    temp: "+4",
    unit: "°C",
    name: "Static cold storage",
    family: "The clinical default",
    ice: 0.06,
    stateShort: "Cold · on ice",
    time: { v: "≈24", unit: "h", sub: "kidney; hours for heart", pct: 20 },
    recovery: { label: "Full within the window", tone: "good", pct: 86 },
    readout: [
      { k: "Holds at", v: "0 to +4 °C" },
      { k: "Organ state", v: "Cold · metabolism ~12× slower" },
      { k: "Cryoprotectant", v: "None", note: "UW / preservation solution" },
      { k: "Clinical status", v: "Standard of care · universal" },
    ],
    complications: [
      {
        text: " accrues the whole time",
        term: {
          word: "Ischemia–reperfusion injury",
          def: "Damage that appears not during cold storage but when blood flow returns on transplant — the longer the cold time, the worse it bites.",
        },
      },
      { text: "No viability feedback — the organ is a black box" },
      { text: "Heart & lung windows are very short" },
      { text: "The clock starts the moment it's cooled" },
    ],
    shines: [
      "Simple, cheap, nothing to power",
      "Universal across every organ",
      "Ice slush + solution, nothing to fail",
      "The method every program already runs",
    ],
    orgs: [
      { name: "Paragonix", sub: "SherpaPak · controlled hypothermia", href: "https://www.paragonixtechnologies.com/" },
      { name: "Bridge to Life", sub: "Belzer UW solution", href: "https://www.bridgetolife.com/" },
    ],
  },
  {
    idx: 2,
    temp: "−5",
    unit: "°C",
    name: "Subzero unfrozen",
    family: "Cold without ice",
    ice: 0.34,
    stateShort: "Supercooled",
    time: { v: "≈120", unit: "h", sub: "vs ~24 h on ice", pct: 34 },
    recovery: { label: "Partial — temp held, not function", tone: "warn", pct: 38 },
    readout: [
      { k: "Holds at", v: "0 to −20 °C" },
      { k: "Organ state", v: "Supercooled · ice-free" },
      { k: "Cryoprotectant", v: "Antifreeze mimetics", note: "peptoids" },
      { k: "Clinical status", v: "FDA Breakthrough · pre-pivotal" },
    ],
    complications: [
      {
        text: " — one crystal can cascade the whole organ",
        term: {
          word: "Ice nucleation",
          def: "The instant the first ice crystal forms. It is the core enemy of cold preservation — not temperature itself.",
        },
      },
      { text: "Cryoprotectant / antifreeze toxicity at dose" },
      { text: "Continuous chemistry & monitoring is load-bearing" },
      { text: "Organ-scale clinical proof still thin" },
    ],
    shines: [
      "Ice-free transport held between 0 and −20 °C",
      "Days, not hours, of viable window",
      "Multi-organ translational",
      "FDA Breakthrough Device pathway",
    ],
    orgs: [
      { name: "X-Therma", sub: "XT-ViVo · TimeSeal", href: "https://x-therma.com/products/xt-vivo-timeseal/" },
      { name: "CryoStasis", sub: "winding down · 2026", href: "https://www.cryostasis.ca/" },
    ],
  },
  {
    idx: 3,
    temp: "−20",
    unit: "°C",
    name: "Isochoric & partial freezing",
    family: "Letting physics hold the ice",
    ice: 0.56,
    stateShort: "Frozen shell · live core",
    time: { v: "≈10", unit: "d", sub: "rat liver, demonstrated", pct: 54 },
    recovery: { label: "Partial — rodent-scale only", tone: "warn", pct: 30 },
    readout: [
      { k: "Holds at", v: "−10 to −20 °C" },
      { k: "Organ state", v: "Frozen shell · unfrozen core" },
      { k: "Cryoprotectant", v: "Low", note: "pressure does the work" },
      { k: "Clinical status", v: "Pre-clinical · rodent organs" },
    ],
    complications: [
      {
        text: " vessels are bulky & high-pressure",
        term: {
          word: "Isochoric",
          def: "Freezing at constant volume in a rigid, sealed chamber. The pressure that builds keeps part of the water liquid, so the core never turns to ice.",
        },
      },
      { text: "Scales hard from rodent to human organ" },
      { text: "Thermal gradients across a large organ" },
      { text: "The unfrozen fraction must be held precisely" },
    ],
    shines: [
      "Ice-free core without heavy CPA toxicity",
      "Physics does the work, not chemistry",
      "10-day rat livers, ice-controlled",
      "A days-to-weeks window in reach",
    ],
    orgs: [
      { name: "BioChoric", sub: "isochoric chambers · Berkeley", href: "https://www.biochoric.com/" },
      { name: "Sylvatica Biotech", sub: "partial freezing", href: "https://www.sylvaticabio.com/" },
    ],
  },
  {
    idx: 4,
    temp: "−135",
    unit: "°C",
    name: "Vitrification",
    family: "Cold enough to become glass",
    ice: 0.85,
    stateShort: "Vitreous · glassy",
    time: { v: "Months", unit: "+", sub: "no ice — a glass", pct: 82 },
    recovery: { label: "Cracks & devitrifies on rewarm", tone: "warn", pct: 22 },
    readout: [
      { k: "Holds at", v: "below −123 °C · glass transition" },
      { k: "Organ state", v: "Vitreous solid · no metabolism" },
      { k: "Cryoprotectant", v: "High", note: "vitrification cocktail" },
      { k: "Clinical status", v: "Proven small-scale · organ unsolved" },
    ],
    complications: [
      {
        text: " — ice reforms if rewarming is too slow",
        term: {
          word: "Devitrification",
          def: "On the way back up, a vitrified glass can re-crystallize into ice if it doesn't warm fast and evenly enough — undoing the whole point of vitrifying.",
        },
      },
      { text: "Cracking from thermal gradients" },
      { text: "The high CPA load is itself toxic" },
      { text: "Rewarming a whole organ evenly is unsolved" },
    ],
    shines: [
      "No ice at all — a true glass",
      "Theoretical storage in months, not days",
      "Works today for embryos, cornea, small tissue",
      "One rabbit kidney: vitrified, transplanted, lived",
    ],
    orgs: [
      { name: "Until Labs", sub: "reversible cryo · nanowarming", href: "https://www.untillabs.com/" },
      { name: "21st Century Medicine", sub: "vitrification pioneers", href: "https://www.21cm.com/" },
    ],
  },
  {
    idx: 5,
    temp: "−196",
    unit: "°C",
    name: "Liquid nitrogen",
    family: "The floor — and the wall",
    ice: 1.0,
    stateShort: "Vitreous · arrested",
    time: { v: "Indefinite", unit: "", sub: "decades, stable & cheap", pct: 100 },
    recovery: { label: "Unsolved — no organ has returned", tone: "bad", pct: 7 },
    readout: [
      { k: "Holds at", v: "−196 °C · liquid nitrogen" },
      { k: "Organ state", v: "Vitreous · all chemistry stopped" },
      { k: "Cryoprotectant", v: "Held", note: "from vitrification" },
      { k: "Clinical status", v: "Routine for cells · never for organs" },
    ],
    complications: [
      { text: "Descending is free — ascending is the wall" },
      {
        text: " — rewarm too slow and ice returns",
        term: {
          word: "Devitrification",
          def: "Re-crystallization on the way up. Warming a whole organ fast and evenly enough to avoid it is the central unsolved problem.",
        },
      },
      { text: "Cracking as the glass thaws unevenly" },
      { text: "No human organ has come back with function" },
    ],
    shines: [
      "Indefinite, rock-stable storage",
      "The cheapest state to simply hold",
      "The substrate for real organ banking",
      "Cells, embryos, sperm: already routine",
    ],
    orgs: [
      { name: "Until Labs", sub: "reversible cryo · rewarming", href: "https://www.untillabs.com/" },
      { name: "21st Century Medicine", sub: "nanowarming research", href: "https://www.21cm.com/" },
    ],
  },
];
