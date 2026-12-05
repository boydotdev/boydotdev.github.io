// Builds index.html and finboy/index.html from data/projects.json.
// Zero dependencies: `node scripts/build.mjs` from the repo root.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(join(root, "data/projects.json"), "utf8"));
const cats = Object.fromEntries(data.categories.map((c) => [c.id, c]));
const projects = data.projects.map((p, i) => ({ ...p, no: `BOY–${String(i + 1).padStart(2, "0")}` }));
const SITE = "https://boydotdev.github.io";
const GH = "https://github.com/boydotdev";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const hostOf = (u) => new URL(u).host;

function webpSize(rel) {
  const b = readFileSync(join(root, rel));
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === "VP8L") {
    const bits = b.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  }
  throw new Error(`unknown webp ${rel}`);
}
function shot(p, name, suffix = "") {
  const rel = `assets/screenshots/${p.id}/${name}${suffix}.webp`;
  if (!existsSync(join(root, rel))) throw new Error(`missing ${rel}`);
  const [w, h] = webpSize(rel);
  return { src: `/${rel}`, w, h };
}
function version(rel) {
  return createHash("sha1").update(readFileSync(join(root, rel))).digest("hex").slice(0, 10);
}
const cssV = version("assets/css/site.css");
const jsV = version("assets/js/site.js");

function viewerData(list) {
  const out = {};
  for (const p of list) {
    out[p.id] = {
      name: p.name, no: p.no, cat: cats[p.category].short, color: cats[p.category].color,
      pitch: p.pitch, stack: p.stack, license: p.license, platform: p.platform,
      repo: `${GH}/${p.id}`, live: p.live || null, cta: p.cta || null, page: p.page ? `/${p.page}` : null,
      shots: p.shots.map(([n, caption]) => ({ ...shot(p, n), caption })),
    };
  }
  return JSON.stringify(out).replace(/</g, "\\u003c");
}

const arrow = `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/></svg>`;
const ghIcon = `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.8.06 1.23.83 1.23.83.72 1.22 1.87.87 2.33.66.07-.52.28-.87.5-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.66 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z"/></svg>`;
const dl = `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v8M4.5 6.8 8 10.3l3.5-3.5M3 13.5h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/></svg>`;

function head({ title, desc, path, theme, ogImage }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="${theme}">
<link rel="canonical" href="${SITE}${path}">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/anybody.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/instrument-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v=${cssV}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}${ogImage}">
<meta name="twitter:card" content="summary_large_image">
</head>`;
}

const viewer = `
<dialog class="viewer" aria-labelledby="viewer-title">
  <div class="viewer-frame">
    <div class="viewer-stage">
      <img class="viewer-img" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/%3E" width="1" height="1" alt="" decoding="async">
      <button class="viewer-nav viewer-prev" type="button" aria-label="Previous screenshot"><span aria-hidden="true">←</span></button>
      <button class="viewer-nav viewer-next" type="button" aria-label="Next screenshot"><span aria-hidden="true">→</span></button>
    </div>
    <div class="viewer-info">
      <p class="viewer-meta"><span class="viewer-no"></span><span class="chip"><i class="led"></i><span class="viewer-cat"></span></span></p>
      <h2 id="viewer-title" class="viewer-title"></h2>
      <p class="viewer-caption" aria-live="polite"></p>
      <p class="viewer-pitch"></p>
      <ul class="stack viewer-stack"></ul>
      <div class="viewer-links"></div>
      <div class="viewer-thumbs"></div>
    </div>
    <button class="viewer-close" type="button" aria-label="Close viewer"><span aria-hidden="true">×</span></button>
  </div>
</dialog>`;

function card(p) {
  const c = cats[p.category];
  const n = p.shots.length;
  let media;
  if (p.id === "finboy") {
    const d = shot(p, "home-dark", "-card"), l = shot(p, "home-light", "-card");
    media = `<span class="shot-phones"><img src="${d.src}" width="${d.w}" height="${d.h}" alt="Finboy home screen, Abyss theme" loading="lazy" decoding="async"><img src="${l.src}" width="${l.w}" height="${l.h}" alt="Finboy home screen, Milk theme" loading="lazy" decoding="async"></span>`;
  } else {
    const s = shot(p, p.shots[0][0], "-card");
    media = `<img src="${s.src}" width="${s.w}" height="${s.h}" alt="${esc(`${p.name}: ${p.shots[0][1]}`)}" loading="lazy" decoding="async">`;
  }
  const links = [`<a class="btn-mini" href="${GH}/${p.id}">${ghIcon}<span>Source</span></a>`];
  if (p.cta) links.push(`<a class="btn-mini btn-mini--hot" href="${p.cta.href}">${dl}<span>APK v0.6.0</span></a>`);
  if (p.live) links.push(`<a class="btn-mini btn-mini--hot" href="${p.live}"><span>${hostOf(p.live)}</span>${arrow}</a>`);
  return `
      <article class="card${p.id === "finboy" ? " card--wide" : ""}" data-cat="${p.category}" data-color="${c.color}" id="p-${p.id}" style="view-transition-name: p-${p.id}">
        <header class="card-head"><span class="no">${p.no}</span><span class="chip"><i class="led"></i>${esc(c.short)}</span></header>
        <button class="shot" type="button" data-open="${p.id}" aria-label="Inspect ${n} ${p.name} screenshot${n > 1 ? "s" : ""}">
          ${media}
          <span class="shot-tag" aria-hidden="true">${n} shot${n > 1 ? "s" : ""} <b>⤢</b></span>
        </button>
        <div class="card-body">
          <h3><a href="${GH}/${p.id}">${esc(p.name)}</a></h3>
          <p class="platform">${esc(p.platform)}</p>
          <p class="pitch">${esc(p.pitch)}</p>
          <ul class="stack" aria-label="Stack">${p.stack.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
        </div>
        <footer class="card-foot"><span class="license" title="License">${esc(p.license)}</span><span class="card-links">${links.join("")}</span></footer>
      </article>`;
}

const counts = Object.fromEntries(data.categories.map((c) => [c.id, projects.filter((p) => p.category === c.id).length]));
const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
const fin = byId.finboy;

function pin(id, name, cls, label) {
  const s = shot(byId[id], name, "-card");
  return `<a class="pin ${cls}" href="#p-${id}" data-color="${cats[byId[id].category].color}"><img src="${s.src}" width="${s.w}" height="${s.h}" alt="" decoding="async"><span class="pin-label">${label}</span></a>`;
}

const footer = (extra = "") => `
<footer class="site-foot">
  <div class="foot-inner">
    <p class="foot-mark" aria-hidden="true">boy<span class="dot">.</span>dev</p>
    <div class="foot-cols">
      <p class="foot-line">Made by hand. ${projects.length} open-source repositories, each under its own license.${extra}</p>
      <nav class="foot-nav" aria-label="Elsewhere">
        <a href="https://boy.dev">boy.dev ${arrow}</a>
        <a href="${GH}">github.com/boydotdev ${arrow}</a>
        <a href="/finboy/">Finboy guide</a>
        <a href="/#catalogue">Catalogue</a>
      </nav>
    </div>
  </div>
</footer>`;

// ---------- index ----------
const index = `${head({
  title: "boy.dev · Boy Software Studio",
  desc: `An independent software studio. ${projects.length} open-source projects: browser instruments, native apps, games and firmware.`,
  path: "/", theme: "#ece6d9", ogImage: "/assets/img/og.jpg",
})}
<body class="page-home">
<a class="skip" href="#catalogue">Skip to the catalogue</a>
<header class="faceplate">
  <a class="brand" href="/" aria-label="boy.dev studio home"><i class="led led--on" aria-hidden="true"></i><span>Boy Software Studio</span></a>
  <p class="plate-id" aria-hidden="true">CAT. Nº 01 · ${projects.length} UNITS · OPEN SOURCE</p>
  <nav class="plate-nav" aria-label="Primary">
    <a href="#finboy">Finboy</a>
    <a href="#catalogue">Catalogue</a>
    <a href="${GH}">GitHub</a>
    <a class="plate-hot" href="https://boy.dev">boy.dev ${arrow}</a>
  </nav>
</header>

<main id="main">
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-copy">
      <p class="eyebrow"><span class="screw" aria-hidden="true"></span>Independent software studio · open source</p>
      <h1 id="hero-title" class="wordmark" aria-label="boy.dev"><span class="wm-l" aria-hidden="true">b</span><span class="wm-l" aria-hidden="true">o</span><span class="wm-l" aria-hidden="true">y</span><span class="wm-dot" aria-hidden="true"></span><span class="wm-l wm-dev" aria-hidden="true">dev</span></h1>
      <p class="manifesto">Small, sharp software made by hand: <em>browser instruments</em>, native apps, games and firmware that run on <em>your</em> machine and answer to nobody's cloud.</p>
      <div class="hero-actions">
        <a class="btn btn--lime" href="https://boy.dev">Visit boy.dev ${arrow}</a>
        <a class="btn btn--ghost" href="#catalogue">Browse the catalogue <span aria-hidden="true">↓</span></a>
      </div>
      <ul class="pills" aria-label="Repositories by category">
        <li><a class="pill pill--count" href="#catalogue" data-filter-link="all"><b>${projects.length}</b> repos</a></li>
        ${data.categories.map((c) => `<li><a class="pill" href="#catalogue" data-filter-link="${c.id}" data-color="${c.color}"><i class="led"></i>${esc(c.short)} <b>${counts[c.id]}</b></a></li>`).join("\n        ")}
      </ul>
    </div>
    <div class="pinboard" aria-hidden="true">
      ${pin("plantboy", "hero-garden", "pin--a", "Plantboy · garden roguelite")}
      ${pin("chordboy", "playable-voicings", "pin--b", "Chordboy · chord instrument")}
      ${pin("sailboy", "hero-sailing", "pin--c", "Sailboy · sailing sim")}
      ${pin("xyboy", "xyscreen-wavestack-glow", "pin--d", "XYBoy · OP-XY machines")}
      ${pin("kitboy", "midnight-relay", "pin--e", "Kitboy · drum kits")}
      <span class="sticker">open<br>source<br><b>×${projects.length}</b></span>
    </div>
  </section>

  <section class="spotlight" id="finboy" aria-labelledby="fin-title">
    <div class="bubbles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <div class="spot-copy">
      <p class="eyebrow eyebrow--abyss"><i class="led led--on"></i>Featured · Android &amp; Android TV</p>
      <div class="spot-title">
        <img class="fin-mascot" src="/assets/screenshots/finboy/fin-happy.webp" width="240" height="240" alt="Fin, the Finboy jellyfish, smiling">
        <h2 id="fin-title">Finboy</h2>
      </div>
      <p class="spot-lede">A native Jellyfin client for Android and Android TV. It streams, it downloads for offline viewing within a storage budget, and it has a squishy jellyfish design.</p>
      <ul class="spot-features">
        <li><b>Offline downloads that fit a budget.</b> Pick a quality per download, see the size first, set a storage cap.</li>
        <li><b>Media3 player.</b> Direct play or transcode, Skip Intro and Credits, trickplay scrubbing, picture-in-picture.</li>
        <li><b>Jellyseerr requests.</b> Browse trending titles and request a movie or a single season.</li>
        <li><b>Abyss &amp; Milk.</b> A dark violet theme and a light porcelain one, with gel buttons and glass surfaces.</li>
      </ul>
      <div class="spot-actions">
        <a class="btn btn--gel" href="${fin.cta.href}">${dl}Download APK (v0.6.0)</a>
        <a class="btn btn--glass" href="/finboy/">Gallery &amp; friend setup guide <span aria-hidden="true">→</span></a>
      </div>
      <p class="spot-fine">Android 12+ · MIT · No accounts, analytics or ads. It only talks to servers you add.</p>
    </div>
    <div class="spot-phones">
      <button class="phone phone--abyss" type="button" data-open="finboy" data-index="0" aria-label="Inspect Finboy screenshots, starting with the Abyss theme">
        <img src="${shot(fin, "home-dark", "-card").src}" width="${shot(fin, "home-dark", "-card").w}" height="${shot(fin, "home-dark", "-card").h}" alt="Finboy home screen in the dark Abyss theme" decoding="async">
        <span class="phone-label">Abyss</span>
      </button>
      <button class="phone phone--milk" type="button" data-open="finboy" data-index="1" aria-label="Inspect Finboy screenshots, starting with the Milk theme">
        <img src="${shot(fin, "home-light", "-card").src}" width="${shot(fin, "home-light", "-card").w}" height="${shot(fin, "home-light", "-card").h}" alt="Finboy home screen in the light Milk theme" decoding="async">
        <span class="phone-label">Milk</span>
      </button>
    </div>
  </section>

  <section class="catalogue" id="catalogue" aria-labelledby="cat-title">
    <div class="cat-head">
      <h2 id="cat-title">The catalogue</h2>
      <p class="cat-sub">Every repository on <a href="${GH}">github.com/boydotdev</a>. Tap a screenshot to look closer.</p>
    </div>
    <div class="selector" role="group" aria-label="Filter projects by category">
      <button type="button" class="sel" data-filter="all" aria-pressed="true"><i class="led"></i><span>All</span><b>${projects.length}</b></button>
      ${data.categories.map((c) => `<button type="button" class="sel" data-filter="${c.id}" data-color="${c.color}" aria-pressed="false"><i class="led"></i><span>${esc(c.label)}</span><b>${counts[c.id]}</b></button>`).join("\n      ")}
    </div>
    <p class="sr-only" id="filter-status" aria-live="polite"></p>
    <div class="grid">${projects.map(card).join("")}
      <aside class="endplate" data-endplate aria-label="End of catalogue">
        <span class="no"><i class="led led--on"></i>END OF CATALOGUE</span>
        <p class="end-big">That's all ${projects.length}. <em>For now.</em></p>
        <span class="card-links"><a class="btn-mini btn-mini--hot" href="https://boy.dev"><span>Play them at boy.dev</span>${arrow}</a><a class="btn-mini" href="${GH}">${ghIcon}<span>Follow on GitHub</span></a></span>
      </aside>
    </div>
  </section>
</main>
${footer()}
${viewer}
<script type="application/json" id="viewer-data">${viewerData(projects)}</script>
<script src="/assets/js/site.js?v=${jsV}" defer></script>
</body>
</html>
`;

// ---------- finboy ----------
const finShots = fin.shots.map(([n, caption], i) => ({ ...shot(fin, n), caption, i, n }));
const phoneShots = finShots.filter((s) => s.h > s.w && s.n !== "fin-mascot");
const land = finShots.find((s) => s.n === "player-landscape");
const mascot = finShots.find((s) => s.n === "fin-mascot");

const finPage = `${head({
  title: "Finboy · a native Jellyfin client for Android",
  desc: "Finboy is a native Android and Android TV Jellyfin client with offline downloads, a Media3 player and Jellyseerr requests. Download the APK and set it up in five minutes.",
  path: "/finboy/", theme: "#110d22", ogImage: "/assets/img/og-finboy.jpg",
})}
<body class="page-fin" data-theme="abyss">
<a class="skip" href="#guide">Skip to the setup guide</a>
<header class="fin-bar">
  <a class="fin-back" href="/"><span aria-hidden="true">←</span> boy.dev studio</a>
  <div class="theme-switch" role="group" aria-label="Page theme">
    <button type="button" data-theme-set="abyss" aria-pressed="true">Abyss</button>
    <button type="button" data-theme-set="milk" aria-pressed="false">Milk</button>
  </div>
  <a class="fin-gh" href="${GH}/finboy">${ghIcon}<span>Source</span></a>
</header>
<main id="main">
  <section class="fin-hero" aria-labelledby="fin-h1">
    <div class="bubbles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <div class="fin-hero-copy">
      <img class="fin-mascot fin-mascot--big" src="/assets/screenshots/finboy/fin-happy.webp" width="240" height="240" alt="Fin, the Finboy jellyfish">
      <h1 id="fin-h1">Finboy</h1>
      <p class="fin-lede">Your Jellyfin library, on your phone and your TV. It streams, it downloads within a storage budget, and it has a squishy jellyfish design.</p>
      <div class="spot-actions">
        <a class="btn btn--gel" href="${fin.cta.href}">${dl}Download APK (v0.6.0)</a>
        <a class="btn btn--glass" href="#guide">Friend setup guide <span aria-hidden="true">↓</span></a>
      </div>
      <ul class="fin-badges" aria-label="Facts">
        <li>Android 12+</li><li>Phone + Android TV</li><li>Kotlin · Compose · Media3</li><li>MIT</li><li>No accounts · no analytics · no ads</li>
      </ul>
    </div>
    <div class="spot-phones spot-phones--hero">
      <button class="phone phone--abyss" type="button" data-open="finboy" data-index="0" aria-label="Inspect the Abyss home screen">
        <img src="${finShots[0].src}" width="${finShots[0].w}" height="${finShots[0].h}" alt="Finboy home screen in the dark Abyss theme" decoding="async">
        <span class="phone-label">Abyss</span>
      </button>
      <button class="phone phone--milk" type="button" data-open="finboy" data-index="1" aria-label="Inspect the Milk home screen">
        <img src="${finShots[1].src}" width="${finShots[1].w}" height="${finShots[1].h}" alt="Finboy home screen in the light Milk theme" decoding="async">
        <span class="phone-label">Milk</span>
      </button>
    </div>
  </section>

  <section class="fin-section" aria-labelledby="gal-title">
    <div class="fin-section-head"><p class="eyebrow eyebrow--abyss">Gallery</p><h2 id="gal-title">Every screen, up close</h2></div>
    <div class="rail" tabindex="0" role="region" aria-label="Finboy screenshots, scrollable">
      ${phoneShots.map((s) => `<figure class="rail-item"><button class="phone phone--flat" type="button" data-open="finboy" data-index="${s.i}" aria-label="Inspect: ${esc(s.caption)}"><img src="${s.src}" width="${s.w}" height="${s.h}" alt="${esc(s.caption)}" loading="lazy" decoding="async"></button><figcaption>${esc(s.caption)}</figcaption></figure>`).join("\n      ")}
    </div>
    <figure class="landscape">
      <button class="phone phone--land" type="button" data-open="finboy" data-index="${land.i}" aria-label="Inspect: ${esc(land.caption)}"><img src="${land.src}" width="${land.w}" height="${land.h}" alt="${esc(land.caption)}" loading="lazy" decoding="async"></button>
      <figcaption>Video player: chapter-tick scrubber, Skip Intro, subtitle tracks, picture-in-picture.</figcaption>
    </figure>
  </section>

  <section class="fin-section" aria-labelledby="feat-title">
    <div class="fin-section-head"><p class="eyebrow eyebrow--abyss">What it does</p><h2 id="feat-title">Built for real libraries</h2></div>
    <ul class="feat-grid">
      <li><h3>Jellyfin browsing</h3><p>Continue Watching, Next Up, Continue Listening and Recently Added. Library browsing with sorting and filters, search, series and seasons. Cached pages stay browsable offline.</p></li>
      <li><h3>Media3 player</h3><p>Direct play or transcoding, audio and subtitle tracks, quality presets, trickplay thumbnails, and Skip Intro, Recap and Credits from Jellyfin media segments.</p></li>
      <li><h3>Downloads on a budget</h3><p>Pick a quality per download and see the size before you commit. Set a storage cap, limit downloads to Wi-Fi and auto-delete watched episodes.</p></li>
      <li><h3>Audio that resumes</h3><p>Audiobooks and podcasts remember your position on the device, even though Jellyfin doesn't track it for plain audio.</p></li>
      <li><h3>Jellyseerr requests</h3><p>Optional. Browse trending and upcoming titles, request a movie or a single season, and jump to the item when it arrives.</p></li>
      <li><h3>Android TV</h3><p>Finboy shows up in the TV launcher with its own banner. No touchscreen needed.</p></li>
      <li><h3>Several servers</h3><p>Switch between saved accounts. Each server can have a LAN or Tailscale address that Finboy prefers when it's reachable.</p></li>
      <li><h3>Abyss &amp; Milk</h3><p>Dark violet or light porcelain, or follow the system. Motion can be set to Lively, Calm or Still.</p></li>
    </ul>
  </section>

  <section class="fin-section guide" id="guide" aria-labelledby="guide-title">
    <div class="fin-section-head"><p class="eyebrow eyebrow--abyss">Friend setup guide</p><h2 id="guide-title">From zero to watching in five minutes</h2>
      <p class="guide-intro">Did a friend share their Jellyfin server with you? Ask them for two things: <b>the server address</b>, and either <b>a username and password</b> or a quick <b>Quick Connect</b> approval. Then:</p></div>
    <ol class="steps">
      <li><h3>Download the APK</h3><p>On your Android phone or TV (Android 12 or newer), open the <a href="${fin.cta.href}">latest release</a> and download <code>Finboy-v0.6.0.apk</code>.</p><a class="btn btn--gel btn--sm" href="${fin.cta.href}">${dl}Download APK (v0.6.0)</a></li>
      <li><h3>Install it</h3><p>Open the file. When Android asks, allow your browser or file manager to <b>install unknown apps</b>. To update later, install the newer APK over the top. Your sign-in and downloads are kept.</p></li>
      <li><h3>Add the server</h3><p>Open Finboy and enter the address your friend gave you, such as <code>https://jellyfin.example.com</code>.</p></li>
      <li><h3>Sign in</h3><p>Use <b>Quick Connect</b>: Finboy shows a short code, and your friend (or any app where you're already signed in) approves it from the Jellyfin dashboard. A username and password work too.</p></li>
      <li><h3>Optional: a direct address</h3><p>If you're on the same home network or tailnet as the server, tap <b>Direct / local URL</b> and add its LAN or Tailscale address. Finboy checks that it's the same server, uses it when it's reachable, and falls back to the main address when it isn't.</p></li>
      <li><h3>Optional: requests</h3><p>If your friend runs Jellyseerr, enter its URL on the <b>Requests</b> tab and sign in with your Jellyfin account to ask for new titles.</p></li>
    </ol>
    <div class="guide-split">
      <div class="addr">
        <h3>Which addresses work?</h3>
        <table>
          <thead><tr><th scope="col">Address</th><th scope="col">Example</th><th scope="col">OK?</th></tr></thead>
          <tbody>
            <tr><td>HTTPS, any host</td><td><code>https://jellyfin.example.com</code></td><td class="ok">Yes</td></tr>
            <tr><td>HTTP on a home network</td><td><code>http://192.168.1.20:8096</code></td><td class="ok">Yes</td></tr>
            <tr><td>HTTP on Tailscale</td><td><code>http://100.101.102.103:8096</code></td><td class="ok">Yes</td></tr>
            <tr><td>HTTP on mDNS or localhost</td><td><code>http://jellyfin.local:8096</code></td><td class="ok">Yes</td></tr>
            <tr><td>HTTP on a public host</td><td><code>http://jellyfin.example.com</code></td><td class="no">No, use HTTPS</td></tr>
          </tbody>
        </table>
        <p class="addr-note">Finboy won't send your password over plain HTTP to a public host. On a LAN or tailnet, plain HTTP is fine.</p>
      </div>
      <div class="tips">
        <h3>Tips</h3>
        <ul>
          <li><b>Settings → Download defaults</b> sets the default quality, storage cap, Wi-Fi only and auto-delete for watched items.</li>
          <li>Downloads play offline from the <b>Downloads</b> tab. Progress syncs when you're back online.</li>
          <li>If the server sends H.264, Settings explains how its admin can turn on HEVC for downloads about 35–45% smaller. Finboy never changes server settings.</li>
        </ul>
      </div>
    </div>
  </section>

  <section class="fin-section meet" aria-labelledby="meet-title">
    <button class="phone phone--flat meet-shot" type="button" data-open="finboy" data-index="${mascot.i}" aria-label="Inspect: Fin in four moods"><img src="${mascot.src}" width="${mascot.w}" height="${mascot.h}" alt="Fin in four moods: Float, Swim, Droop and Happy, plus the bead loader" loading="lazy" decoding="async"></button>
    <div>
      <p class="eyebrow eyebrow--abyss">Meet Fin</p>
      <h2 id="meet-title">Float, Swim, Droop, Happy</h2>
      <p>Fin is the jellyfish who lives in the app. Fin bobs while things load, droops when the server is unreachable, and cheers when a download lands. The jelly design language covers the gel buttons, the glass surfaces and the motion.</p>
      <div class="spot-actions">
        <a class="btn btn--gel" href="${fin.cta.href}">${dl}Download APK (v0.6.0)</a>
        <a class="btn btn--glass" href="${GH}/finboy">${ghIcon}Read the source</a>
      </div>
      <p class="spot-fine">Finboy is an independent project and isn't affiliated with Jellyfin or Jellyseerr.</p>
    </div>
  </section>
</main>
${footer()}
${viewer}
<script type="application/json" id="viewer-data">${viewerData([fin])}</script>
<script src="/assets/js/site.js?v=${jsV}" defer></script>
</body>
</html>
`;

writeFileSync(join(root, "index.html"), index);
mkdirSync(join(root, "finboy"), { recursive: true });
writeFileSync(join(root, "finboy/index.html"), finPage);
console.log(`built index.html + finboy/index.html (${projects.length} projects)`);
