// Shared parts of the website mockup: header, footer, cart, trading cards and journey maps.
// Everything runs in the page. Nothing is sent anywhere and no payment is taken.
const SETS = { ocean: ['Ocean', 'wave'], savanna: ['Savanna', 'acacia'], forest: ['Forest', 'pine'], skies: ['Skies', 'bird'] };
const IUCN = {
  EX: ['Extinct', '#1B1B1B'], EW: ['Extinct in the Wild', '#3D2B3D'], CR: ['Critically Endangered', '#D81E05'], EN: ['Endangered', '#FC7F3F'],
  VU: ['Vulnerable', '#F9E814'], NT: ['Near Threatened', '#CCE226'], LC: ['Least Concern', '#60C659'],
};
const PRICE = 2900, DIGITAL = 1000, SHIPPING = 500, FREE_FROM = 4000; // cents, from the live shop

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const km = (n) => n.toLocaleString('en-GB') + ' km';
/** Lower case inside a sentence, keeping proper names: "gray wolf", "African elephant". */
const low = (s) => s.toLowerCase().replace('african', 'African').replace('galápagos', 'Galápagos');
const money = (c) => '€' + (c % 100 ? (c / 100).toFixed(2) : c / 100);

// Icons from mobile/src/components/Icon.tsx (24 grid, 2 px round strokes).
const ICONS = {
  chevron: '<path d="M9 5l7 7-7 7"/>', back: '<path d="M15 5l-7 7 7 7"/>', down: '<path d="M5 9l7 7 7-7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  cart: '<path d="M2 3h3l2.6 12h11.2L21 7H6.2"/><circle class="f" cx="9.5" cy="19.5" r="1.6"/><circle class="f" cx="17.5" cy="19.5" r="1.6"/>',
  scan: '<path d="M4 9V6a2 2 0 012-2h3M15 4h3a2 2 0 012 2v3M20 15v3a2 2 0 01-2 2h-3M9 20H6a2 2 0 01-2-2v-3M7.5 12h9"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
  star: '<path class="f" d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>',
  wave: '<path d="M2 9c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 15c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0"/>',
  acacia: '<path d="M3.5 9.5c2-2.5 5.5-3.5 8.5-3.5s6.5 1 8.5 3.5c-2.6.9-5.5 1.2-8.5 1.2S6.1 10.4 3.5 9.5zM12 10.7V20M12 15l-3.5-4.3M12 14l3.5-3.3M8 20h8"/>',
  pine: '<path d="M12 2.5l5 6.5h-3l4 5.5h-3.5L19 19H5l4.5-4.5H6L10 9H7zM12 19v2.5"/>',
  bird: '<path d="M2.5 8.5c3 0 5.5 1.5 7 4 .9-3.5 3.6-6.5 7.5-7.5-.6 1.6-.8 3-.5 4.5 1.6.2 3 .9 4.5 2-2.4.4-4.4 1.6-6 3.5-1.6 2-4 3-6.5 2.5L9.5 13c-1.8-1.6-4-3.2-7-4.5z"/>',
  cards: '<rect x="8" y="3" width="12" height="16" rx="2"/><path d="M5.5 6.5L4 7a1.6 1.6 0 00-1 2l3.4 10.4a1.6 1.6 0 002 1l2.6-.9"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>',
  bag: '<path d="M5 8h14l-1.3 12H6.3zM9 10V7a3 3 0 016 0v3"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 018 0v3"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
};
const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const glyph = (k) => `<svg class="glyph" viewBox="0 0 100 100" aria-hidden="true">${GLYPHS[k]
  .map(([d, w, cut]) => (w ? `<path d="${d}" fill="none" stroke="${cut ? 'var(--cut)' : 'currentColor'}" stroke-width="${w}" stroke-linecap="round"/>` : `<path d="${d}"/>`)).join('')}</svg>`;
const LOGO = `<svg class="mark" viewBox="0 0 100 100" aria-hidden="true"><g style="clip-path:circle(46px at 50px 50px)"><path fill="#FFF4E4" d="M0 0h100v58H0z"/>${[-72, -48, -24, 0, 24, 48, 72]
  .map((a) => `<path fill="#F2503E" d="M46 20h8l-2 13h-4z" transform="rotate(${a} 50 58)"/>`).join('')}<path fill="#FFC53D" d="M31 58a19 19 0 0138 0z"/><path fill="#F2503E" d="M39 58a11 11 0 0122 0z"/><path fill="#11304D" d="M0 58h100v42H0z"/><g fill="none" stroke-width="5"><path stroke="#FFF6EA" d="M-4 69q8-6 16 0t16 0 16 0 16 0 16 0 16 0 16 0"/><path stroke="#FFC53D" d="M-4 83q8-6 16 0t16 0 16 0 16 0 16 0 16 0 16 0"/></g></g><circle cx="50" cy="50" r="46" fill="none" stroke="#11304D" stroke-width="4"/></svg>`;

const painting = (k) => `img/paint-${ANIMALS[k].art}.jpg`;
const photo = (f) => `img/photo-${f}.jpg`;
const crop = (f) => (f === 'osprey-1' ? ' style="object-position:18% 50%"' : ''); // its beak is near the edge
const bracelet = (k, colour = ANIMALS[k].colours[0][0]) => `img/${k}-${colour.toLowerCase()}.webp`;
const animalUrl = (k) => `animal.html?a=${k}`;
const medal = (k) => `<img class="medal ${ANIMALS[k].set}" src="${painting(k)}" alt="" style="object-position:${ANIMALS[k].focus}">`;
const chip = (code) => `<span class="iucn" style="--c:${IUCN[code][1]}"><b>${code}</b>${IUCN[code][0]}</span>`;

/** Layered waves between two sections, like the ones in our paintings. The last colour fills to the bottom. */
const WAVES = [
  'M0 52C160 18 330 22 520 48S880 92 1080 58 1330 20 1440 38V141H0z',
  'M0 78C200 48 360 56 560 80S900 112 1120 78 1340 52 1440 66V141H0z',
  'M0 106C170 82 390 84 600 108S960 128 1160 102 1350 84 1440 98V156H0z',
];
const wave = (...colours) => `<svg class="wave" viewBox="0 0 1440 140" preserveAspectRatio="none" aria-hidden="true">${colours
  .map((c, i) => `<path fill="var(--${c})" d="${WAVES[i + 3 - colours.length]}"/>`).join('')}</svg>`;

/** The app's trading card for one real animal. */
function tcard(name) {
  const p = PEOPLE[name], a = ANIMALS[p.of], [set, setIcon] = SETS[a.set];
  return `<div class="tcard ${a.set} ${p.rarity}"><div class="t1"><div class="t2"><div class="t3">
    <div class="art"><img src="${painting(p.of)}" alt="" style="object-position:${a.focus}"><span class="pill">${icon(setIcon)}${name}${p.rarity === 'common' ? '' : icon('star')}</span></div>
    <div class="panel"><b class="kind">${a.full}</b><i>${p.place}, ${p.years}</i>
      <span class="stats"><span>${icon('pin')}${km(p.km)}</span><span>${icon('calendar')}${p.days.toLocaleString('en-GB')} days</span></span>
      <span class="foot">${set} <em>${p.rarity[0].toUpperCase() + p.rarity.slice(1)}</em></span></div>
  </div></div></div></div>`;
}

const cardBack = (inner = LOGO) => `<div class="cardback">${inner}</div>`;
const phone = (screen) => `<div class="phone"><div class="screen">${screen}</div></div>`;
/** The app's journey screen, with the animal's recorded track. */
const journeyScreen = (name) => {
  const k = PEOPLE[name].of, p = PEOPLE[name];
  return `${trackMap(name, 270, 330)}<div class="sheet"><span class="grab"></span><div class="who">${medal(k)}<div><b>${name}</b><small>${ANIMALS[k].full}</small></div></div>
    <div class="nums"><span>${icon('pin')}${km(p.km)}</span><span>${icon('calendar')}${p.days} days</span></div></div>`;
};
const cardsScreen = (names) => `<div class="binder"><b>My cards</b><div>${names.map(tcard).join('')}</div></div>
  <div class="tabs">${icon('cards')}${icon('globe')}<span>${icon('scan')}</span>${icon('bag')}${icon('user')}</div>`;

/* ---------- maps ---------- */
const pairs = (flat) => flat.reduce((o, v, i) => (i % 2 ? o[o.length - 1].push(v) : o.push([v]), o), []);
/** A soft curve through every point (Catmull-Rom). */
function curve(p, closed) {
  const at = (i) => (closed ? p[(i + p.length) % p.length] : p[Math.max(0, Math.min(p.length - 1, i))]);
  const f = (n) => Math.round(n * 10) / 10;
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < p.length - (closed ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + (closed ? 'z' : '');
}
const PLACES = {
  Coral: [['Sicily', 14.1, 37.5], ['Tunisia', 9.45, 35.5], ['Sardinia', 9.05, 40]], Kaimana: [['Australia', 143.6, -35.2], ['New Zealand', 171.6, -42.2], ['Antarctica', 151, -69.6]],
  Kestrel: [['United States', -84.5, 37.5], ['Cuba', -72.6, 23.4], ['Colombia', -72, 6.5]], Talon: [['California', -118.6, 37.6], ['Mexico', -106.6, 29.4]],
  Koda: [['Alberta, Canada']], Tembo: [['Kruger National Park']], Diego: [['Santa Cruz Island']], // one place fills the whole map: name it in the corner
};
let mapId = 0;
function trackMap(name, w, h) {
  const a = ANIMALS[PEOPLE[name].of], t = TRACKS[name], id = 'm' + mapId++;
  const lon = t.map((p) => p[0]), lat = t.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...lon), Math.max(...lon), Math.min(...lat), Math.max(...lat)];
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, sq = Math.cos((cy * Math.PI) / 180);
  const s = Math.min((w * 0.72) / ((x1 - x0) * sq), (h * 0.7) / (y1 - y0)); // pixels per degree of latitude
  const xy = ([o, l]) => [(o - cx) * sq * s + w / 2, h / 2 - (l - cy) * s];
  const land = (name === 'Coral' ? MED : LAND).map((p) => pairs(p).map(xy))
    .filter((p) => p.some(([x]) => x > -w) && p.some(([x]) => x < 2 * w) && p.some(([, y]) => y > -h) && p.some(([, y]) => y < 2 * h));
  const q = t.map(xy), run = [0];
  for (let i = 1; i < q.length; i++) run.push(run[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const total = run[run.length - 1];
  const stops = a.stops.slice(0, -1).map(([day]) => { const i = t.findIndex((p) => p[2] >= day); return [q[i], run[i] / total]; });
  const bar = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].filter((k) => (k / 111.32) * s < w * 0.24).pop() || 0.5, bw = (bar / 111.32) * s;
  const line = curve(q);
  const r = Math.max(9, Math.min(w, h) / 34);
  return `<div class="tmap ${a.set}" style="aspect-ratio:${w}/${h}" role="img" aria-label="Map of ${name}'s recorded journey, ${km(PEOPLE[name].km)}"><svg viewBox="0 0 ${w} ${h}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--sea1)"/><stop offset="1" stop-color="var(--sea2)"/></linearGradient>
    <pattern id="${id}w" width="64" height="30" patternUnits="userSpaceOnUse"><path d="M0 9q8-6 16 0t16 0 16 0 16 0" fill="none" stroke="currentColor" stroke-width="1.6"/></pattern>
    <pattern id="${id}h" width="96" height="44" patternUnits="userSpaceOnUse"><path d="M-4 16q14-12 28 0t28 0M44 38q14-12 28 0t28 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></pattern>
    <path id="${id}l" d="${land.map((p) => curve(p, true)).join('')}"/></defs>
    <path fill="url(#${id})" d="M0 0h${w}v${h}H0z"/><path class="ripple" fill="url(#${id}w)" d="M0 0h${w}v${h}H0z"/>
    <use class="land" href="#${id}l"/><use class="hills" href="#${id}l" fill="url(#${id}h)"/>
    ${(PLACES[name] || []).map(([n, o, l]) => { const corner = o === undefined, size = Math.max(13, w / 46), half = n.length * size * 0.29 + 8, [at, y] = corner ? [w * 0.04, h * 0.09] : xy([o, l]);
      const x = corner ? at : Math.min(w - half, Math.max(half, at)); // never cut off by the edge
      return `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}"${corner ? ' style="text-anchor:start"' : ''} font-size="${size}">${n}</text>`; }).join('')}
    <path class="case" d="${line}"/><path class="run" d="${line}"/>
    ${stops.map(([[x, y], at], i) => `<g class="stop" data-at="${at}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(r / 9).toFixed(2)})"><path d="M0 0c-5-6-9-9.500-9-14.500a9 9 0 0118 0C9-9.500 5-6 0 0z"/><text y="-10.500">${i + 1}</text></g>`).join('')}
    <g class="scale" transform="translate(${w * 0.04} ${h - h * 0.045})"><path d="M0-5v5h${bw.toFixed(1)}v-5"/><text x="${bw / 2}" y="-8" font-size="${Math.max(12, w / 52)}">${bar} km</text></g>
    </svg><span class="now" style="left:${(q[q.length - 1][0] / w) * 100}%;top:${(q[q.length - 1][1] / h) * 100}%">${medal(PEOPLE[name].of)}</span></div>`;
}
/** Draws a track from its first point to its last, with the animal at the tip. */
function play(map, ms = 5200) {
  const [c, r] = [$('.case', map), $('.run', map)], now = $('.now', map), box = $('svg', map).viewBox.baseVal, L = r.getTotalLength();
  const set = (t) => {
    for (const p of [c, r]) { p.style.strokeDasharray = L; p.style.strokeDashoffset = L * (1 - t); }
    const at = r.getPointAtLength(L * t);
    now.style.left = (at.x / box.width) * 100 + '%'; now.style.top = (at.y / box.height) * 100 + '%';
    $$('.stop', map).forEach((s) => s.classList.toggle('wait', +s.dataset.at > t + 0.001));
  };
  cancelAnimationFrame(map.raf);
  if (calm) return set(1);
  const t0 = performance.now();
  const step = (n) => { const t = Math.min(1, (n - t0) / ms); set(t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2); if (t < 1) map.raf = requestAnimationFrame(step); };
  set(0); map.raf = requestAnimationFrame(step);
}
/** Runs `fn` the first time an element scrolls into view. */
function onSeen(el, fn) {
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); fn(el); } }, { threshold: 0.35 });
  io.observe(el);
}

/* ---------- cart (kept in this browser only) ---------- */
const DIGITAL_ITEM = { name: 'Digital adoption', price: DIGITAL };
const item = (l) => (l.k === 'digital' ? DIGITAL_ITEM : { name: ANIMALS[l.k].product, price: PRICE });
const readCart = () => { try { return JSON.parse(localStorage.getItem('ww-cart')) || []; } catch { return []; } };
function saveCart(lines) { localStorage.setItem('ww-cart', JSON.stringify(lines.filter((l) => l.q > 0))); drawCart(); }
function addToCart(k, c, q = 1) {
  const lines = readCart(), same = lines.find((l) => l.k === k && l.c === c);
  if (same) same.q = Math.min(10, same.q + q); else lines.push({ k, c, q });
  saveCart(lines); openCart();
}
function totals(lines = readCart()) {
  const sub = lines.reduce((s, l) => s + item(l).price * l.q, 0);
  const posted = lines.some((l) => l.k !== 'digital');
  const ship = !posted || sub >= FREE_FROM ? 0 : SHIPPING;
  return { sub, ship, posted, total: sub + ship, count: lines.reduce((s, l) => s + l.q, 0) };
}
const lineHtml = (l, i, edit) => `<li class="line">
  ${l.k === 'digital' ? `<span class="thumb night">${icon('cards')}</span>` : `<span class="thumb ${ANIMALS[l.k].set}"><img src="${bracelet(l.k, l.c)}" alt=""></span>`}
  <div><b>${item(l).name}</b>${l.c ? `<small>Colour: ${l.c}</small>` : '<small>Sent by email</small>'}
  ${edit ? `<span class="qty"><button type="button" data-q="${i},-1" aria-label="One fewer ${item(l).name}">${icon(l.q > 1 ? 'minus' : 'trash')}</button><output>${l.q}</output><button type="button" data-q="${i},1" aria-label="One more ${item(l).name}"${l.q >= 10 ? ' disabled' : ''}>${icon('plus')}</button></span>` : `<small>Quantity ${l.q}</small>`}</div>
  <strong>${money(item(l).price * l.q)}</strong></li>`;
function drawCart() {
  const lines = readCart(), t = totals(lines);
  $('.cartbtn').setAttribute('aria-label', `Open cart, ${t.count} ${t.count === 1 ? 'item' : 'items'}`);
  $('.cartbtn span').textContent = t.count || ''; $('.cartbtn span').hidden = !t.count;
  $('.drawer .body').innerHTML = lines.length
    ? `<p class="free">${!t.posted ? 'Nothing to post, so no shipping.' : t.ship ? `Add ${money(FREE_FROM - t.sub)} more and shipping is free.` : 'Your shipping is free.'}</p><ul class="lines">${lines.map((l, i) => lineHtml(l, i, true)).join('')}</ul>`
    : `<div class="empty"><img src="${bracelet('turtle')}" alt=""><h3>Your cart is empty</h3><p>Choose an animal and we’ll match you with a real one.</p><a class="btn alt" href="animals.html">Choose your animal</a></div>`;
  $('.drawer .pay').hidden = !lines.length;
  $('.drawer .pay').innerHTML = `<p><span>Subtotal</span><b>${money(t.sub)}</b></p><p><span>Shipping</span><b>${t.ship ? money(t.ship) : 'Free'}</b></p><a class="btn" href="checkout.html">Checkout, ${money(t.total)}</a>`;
  document.dispatchEvent(new Event('cart'));
}
const openCart = () => { const d = $('.drawer'); if (!d.open) d.showModal(); };

/* ---------- pieces used on more than one page ---------- */
/** One bracelet in the shop: a real photo, the bracelet in front of it, and its colours. */
const tile = (k) => { const a = ANIMALS[k]; return `<article class="tile ${a.set}" data-set="${a.set}">
  <a href="${animalUrl(k)}"><span class="shot"><img src="${photo(a.photos[0])}"${crop(a.photos[0])} alt="" loading="lazy"></span><img class="ring" src="${bracelet(k)}" alt="" loading="lazy"><span class="badge">${glyph(k)}</span>
  <h3>${a.name}</h3><p>${money(PRICE)}</p></a>
  <div class="dots" role="group" aria-label="Colours for ${a.name}">${a.colours.map(([c, hex], i) => `<button type="button" style="--c:${hex}" data-ring="${bracelet(k, c)}" aria-label="${c}" aria-pressed="${!i}"></button>`).join('')}</div></article>`; };
const seven = (skip) => Object.keys(ANIMALS).filter((k) => k !== skip).map((k) => `<li><a class="mini ${ANIMALS[k].set}" href="${animalUrl(k)}"><img src="${painting(k)}" alt="" style="object-position:${ANIMALS[k].focus}"><b>${ANIMALS[k].name}</b></a></li>`).join('');
const faq = (rows) => rows.map(([q, a]) => `<details class="fold"><summary>${q}${icon('down')}</summary><p>${a}</p></details>`).join('');
const FAQ = [ // the app's own answers, from mobile/src/content/faq.ts
  ['How does tracking work?', 'Every keepsake comes with a card and a QR code. Scan it in the app and you are matched with a real wild animal that scientists fitted with a tracking tag. You can follow its recorded journey on the map, step by step.'],
  ['Does the tag harm the animal?', "Tags are fitted by trained researchers under permits, and are sized to be a small fraction of the animal's weight. Many fall off or stop on their own after a season or two."],
  ["Why hasn't my animal moved?", 'Tags only report when they can reach a satellite or phone network, so there can be quiet stretches. Some journeys are from past seasons, and some locations are shown with a delay to keep the animal safe.'],
  ['Can I follow more than one animal?', 'Yes. Each keepsake unlocks a new animal, and you can follow as many as you like.'],
];

/* ---------- header, footer and cart, on every page ---------- */
document.body.insertAdjacentHTML('afterbegin', `<a class="skip" href="#main">Skip to content</a>
<p class="bar">Free shipping from ${money(FREE_FROM)}</p>
<header class="top"><div>
  <a class="brand" href="index.html" aria-label="Wanderling, home">${LOGO}<span>Wanderling</span></a>
  <nav id="nav" aria-label="Main"><div class="menu"><button type="button" aria-expanded="false" aria-controls="drop">Choose your animal ${icon('down')}</button>
    <ul id="drop" hidden>${Object.keys(ANIMALS).map((k) => `<li><a href="${animalUrl(k)}">${medal(k)}${ANIMALS[k].name}</a></li>`).join('')}</ul></div>
    <a href="shop.html">Bracelets</a><a href="index.html#how">How it works</a><a href="index.html#helps">Who it helps</a><a href="code.html">Have a code?</a></nav>
  <button type="button" class="cartbtn">${icon('cart')}<span hidden></span></button>
  <button type="button" class="burger" aria-expanded="false" aria-controls="nav" aria-label="Menu">${icon('menu')}</button>
</div></header>`);
document.body.insertAdjacentHTML('beforeend', `<footer class="end"><div class="wrap">
  <div class="about"><a class="brand" href="index.html" aria-label="Wanderling, home">${LOGO}<span>Wanderling</span></a>
    <ul><li><a href="animals.html">Choose your animal</a></li><li><a href="shop.html">Bracelets</a></li><li><a href="shop.html#digital">Digital adoption</a></li><li><a href="code.html">Have a code?</a></li></ul>
    <ul><li><a href="index.html#how">How it works</a></li><li><a href="index.html#helps">Who it helps</a></li><li><a href="index.html#map">The map</a></li><li><a href="mailto:support@meetwanderling.com">Contact</a></li></ul></div>
  <form class="news" novalidate><h2>Hear when a new animal joins</h2><p>One short email each time. Nothing else.</p>
    <div class="field"><label for="news">Email</label><input id="news" type="email" autocomplete="email" placeholder="you@example.com" required><button class="btn alt">Sign up</button></div><p class="say" role="status"></p></form>
  <details class="fold credits"><summary>Photo credits${icon('down')}</summary><ul>${PHOTO_CREDITS.map(([f, by, url]) => `<li><a href="${url}">${f.replace(/-\d$/, '').replace(/^./, (c) => c.toUpperCase())}</a>: ${by}</li>`).join('')}</ul></details>
  <p class="legal"><span>© 2026 Wanderling</span><a href="https://meetwanderling.com/terms">Terms</a><a href="https://meetwanderling.com/privacy">Privacy</a><span>Design mockup: nothing here is for sale yet.</span></p>
</div></footer>
<dialog class="drawer" aria-labelledby="cart-h"><div class="head"><h2 id="cart-h">Your cart</h2><button type="button" class="x" aria-label="Close cart">${icon('close')}</button></div><div class="body"></div><div class="pay"></div></dialog>`);

const menuBtn = $('.menu button'), drop = $('#drop'), burger = $('.burger');
const setMenu = (open) => { menuBtn.setAttribute('aria-expanded', open); drop.hidden = !open; };
menuBtn.onclick = () => setMenu(drop.hidden);
burger.onclick = () => { const open = burger.getAttribute('aria-expanded') !== 'true'; burger.setAttribute('aria-expanded', open); document.body.classList.toggle('nav-open', open); };
$('#nav').addEventListener('click', (e) => { if (e.target.closest('a') && burger.getAttribute('aria-expanded') === 'true') burger.click(); });
$('.cartbtn').onclick = openCart;
$('.drawer .x').onclick = () => $('.drawer').close();
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!drop.hidden) { setMenu(false); menuBtn.focus(); }
  else if (burger.getAttribute('aria-expanded') === 'true') { burger.click(); burger.focus(); }
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.menu')) setMenu(false);
  if (e.target === $('.drawer')) $('.drawer').close(); // a click on the backdrop
  const q = e.target.closest('[data-q]');
  if (q) { const [i, by] = q.dataset.q.split(',').map(Number), lines = readCart(); lines[i].q += by; saveCart(lines); ($(`.drawer [data-q="${q.dataset.q}"]:not(:disabled)`) || $('.drawer .x')).focus(); } // redrawing drops the focus
  const ring = e.target.closest('[data-ring]');
  if (ring) { $('.ring', ring.closest('.tile')).src = ring.dataset.ring; $$('button', ring.parentNode).forEach((b) => b.setAttribute('aria-pressed', b === ring)); }
  const add = e.target.closest('[data-add]');
  if (add) addToCart(add.dataset.add);
});
/** Marks a field right or wrong and says how to fix it. */
function check(input, message) {
  const bad = !input.value.trim() ? message : input.type === 'email' && !/^\S+@\S+\.\S+$/.test(input.value.trim()) ? 'That email looks incomplete. It should look like you@example.com.' : '';
  input.setAttribute('aria-invalid', !!bad); return bad;
}
$('.news').onsubmit = (e) => { e.preventDefault(); const i = $('#news'), bad = check(i, 'Type your email first.'); $('.news .say').textContent = bad || 'Thanks. This is a mockup, so nothing was sent.'; if (bad) i.focus(); };
/** Row of things you can slide with two arrow buttons. */
function slides(row, prev, next) {
  const go = (d) => row.scrollBy({ left: d * row.clientWidth * 0.8, behavior: calm ? 'auto' : 'smooth' });
  const ends = () => { prev.disabled = row.scrollLeft < 4; next.disabled = row.scrollLeft + row.clientWidth > row.scrollWidth - 4; };
  prev.onclick = () => go(-1); next.onclick = () => go(1); row.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends();
}
/** Painted loops play only while they are on screen, and never when the visitor asked for less motion. */
function loops() {
  const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting: on }) => (on && !calm ? v.play().catch(() => {}) : v.pause())));
  $$('video').forEach((v) => io.observe(v));
}
drawCart();
addEventListener('storage', drawCart);
