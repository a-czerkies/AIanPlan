// Das Gerüst der Seite: was oben stehen bleibt, was darunter scrollt und wie breit die Spalten sind.
// Stufen, abhängig von der gemessenen Höhe aller festen Leisten, auch der unteren:
//   ganz      Kopf, Reiter und Phasenstreifen stehen
//   streifen  der Phasenstreifen scrollt mit
//   lauf      gewöhnlicher Seitenlauf, oben steht nichts, keine getrennten Spalten
import { T } from '../logik/sprache.mjs';
import { el } from './bau.mjs';
import { schriftfaktor } from './fussleiste.mjs';

const ANTEIL = 0.4;
// Hier schrumpft die gelbe Warnung, dort wächst sie wieder. Zwei Stellen, damit sie nicht flackert.
const SCHMAL_BEI = 80;
const GROSS_BEI = 8;
const GRIFF = 24;
const LISTE = 260;
// Darunter stehen die Einzelheiten unter der Liste.
const NEBENEINANDER = 700;
// Die offene Hilfe steht rechts neben der Arbeit, wenn das Fenster bei normaler Schrift mindestens so breit ist. Sonst füllt sie deren Platz.
const HILFE_AB = 1200;
const HILFE = { anteil: 0.303, min: 400, max: 520 };
const SPALTEN = { rand: { start: 275, min: 230, anteil: 0.25 }, detail: { min: 330, anteil: 0.65 } };
const LAGER_BREITEN = 'cockpit-breiten';

let teile = null;
let breiten = {};
let ordnetGerade = false;
let warnhoehe = 44;
// Scrollt alles gemeinsam, beginnt ein gewählter Eintrag dort, wo man gerade ist.
let detailAb = 0;

const wurzel = () => document.documentElement;
const stufe = () => wurzel().dataset.geruest;
const finde = (wo) => teile.inhalt.querySelector(wo);
// '' ohne Hilfe, 'neben' rechts neben der Arbeit, 'fuellt' an deren Stelle
export const hilfelage = () => wurzel().dataset.hilfe || '';
// Hilfe und Ablauf: mindestens lesbar, höchstens das halbe Fenster
const hilfegrenzen = () => { const f = schriftfaktor(); const min = Math.round(HILFE.min * f); return { min, max: Math.max(min, Math.floor(innerWidth / 2)), start: Math.round(Math.max(min, Math.min(HILFE.max * f, innerWidth * HILFE.anteil))) }; };
const hilfebreite = () => { const g = hilfegrenzen(); return Math.round(imRahmen(g, breiten.hilfe ? breiten.hilfe * schriftfaktor() : g.start)); };
const arbeitsbreite = () => innerWidth - (hilfelage() === 'neben' ? hilfebreite() : 0);
// Stehen die Leisten oben nicht fest, scrollt alles gemeinsam. Dann ginge die Hilfe daneben mit weg.
export const passtDaneben = () => !!teile && innerWidth >= HILFE_AB * schriftfaktor() && ['ganz', 'streifen'].includes(stufe());
// Was die Hilfe scrollt
export const hilferoller = () => (stufe() === 'lauf' ? document.scrollingElement : teile.hilfe);

// Eine Seite aus festen Leisten und der Fläche, die scrollt. davor: was über dem Inhalt steht und mitscrollt. kacheln: die flache Übersicht darunter, sie scrollt immer mit
export function baueSeite(ansicht, { leiste = null, weg = null, davor = [], kacheln = null } = {}) {
  return [leiste || weg ? el('div', { klasse: 'leisten' }, leiste, weg) : null,
    el('div', { klasse: 'flaeche' }, leiste || davor.length ? el('div', { klasse: 'vorspann' }, davor) : null, kacheln, ansicht)].filter(Boolean);
}

// Was gerade scrollt, nach seiner Rolle
function roller() {
  if (stufe() === 'lauf') return { main: document.scrollingElement };
  if (hilfelage() === 'fuellt') return { hilfe: teile.hilfe };
  const zwei = wurzel().dataset.spalten === 'getrennt' && finde('.zweiteilig');
  if (!zwei) return { main: finde('.flaeche') };
  return Object.fromEntries([['main', zwei.querySelector(':scope > main')], ['punkte', zwei.querySelector(':scope > .punkte')]].filter(([, x]) => x));
}

export function nachOben() {
  if (!teile) { scrollTo(0, 0); return; }
  for (const x of [...new Set([document.scrollingElement, teile.haupt, ...Object.values(roller())])]) if (x) x.scrollTop = 0;
  warnstand();
}

// Rollstand merken und nach dem Neuzeichnen wieder einsetzen
export function rollstand() { return { werte: Object.entries(roller()).map(([k, x]) => [k, x ? x.scrollTop : 0]) }; }
export function setzeRollstand(alt, { gleicheSeite = true } = {}) {
  const jetzt = roller();
  for (const [k, wert] of alt.werte) {
    if (!jetzt[k]) continue;
    jetzt[k].scrollTop = gleicheSeite ? wert : 0;
  }
  warnstand();
}

// ---------- Die gelbe Warnung ----------

// Groß liegt sie über einem Streifen, der dafür frei bleibt. Deshalb springt beim Schrumpfen nichts.
function setzeWarnung(gross) {
  const w = teile.warnung.firstElementChild;
  if (w) w.classList.toggle('knapp', !gross);
  teile.haupt.classList.toggle('warngross', !!w && gross && ['ganz', 'streifen'].includes(stufe()));
}
function warnstand() {
  const w = teile.warnung.firstElementChild;
  if (!w) { teile.haupt.classList.remove('warngross'); return; }
  if (!['ganz', 'streifen'].includes(stufe()) || hilfelage()) { setzeWarnung(!hilfelage()); return; }
  const weit = Math.max(0, ...Object.values(roller()).map((x) => (x ? x.scrollTop : 0)));
  const schmal = w.classList.contains('knapp');
  if (!schmal && weit > SCHMAL_BEI) setzeWarnung(false);
  else if (schmal && weit < GROSS_BEI) setzeWarnung(true);
  else setzeWarnung(!schmal);
}

// ---------- Ordnen ----------

// Woran sich der Blick hält: das Feld, in dem man gerade ist, sonst je Spalte die Stelle etwas über der Mitte. Ändert sich das Gerüst, bleibt sie, wo sie ist.
const STELLEN = '.zeile, .karte, .feld, .baustein, .punkt, h1, h2, h3, textarea, p';
const oberkante = (x) => (x === document.scrollingElement ? 0 : x.getBoundingClientRect().top);
function sieht(roll, x) { const q = x.getBoundingClientRect(); const o = oberkante(roll); return q.height > 0 && q.bottom > o + 4 && q.top < o + roll.clientHeight; }
function mittlereStelle(roll) {
  const ziel = oberkante(roll) + roll.clientHeight * 0.4;
  let [beste, weit] = [null, Infinity];
  for (const y of roll.querySelectorAll(STELLEN)) {
    const q = y.getBoundingClientRect();
    if (q.height && Math.abs(q.top - ziel) < weit && teile.inhalt.contains(y) && sieht(roll, y)) { beste = y; weit = Math.abs(q.top - ziel); }
  }
  return beste;
}
function anker() {
  const aus = [];
  const war = document.activeElement;
  for (const x of new Set(Object.values(roller()))) {
    if (!x) continue;
    const imFeld = war && war !== document.body && x.contains(war) && teile.inhalt.contains(war) && sieht(x, war) ? war : null;
    // Wer ganz oben ist und nirgends schreibt, bleibt oben.
    const s = imFeld || (x.scrollTop > GROSS_BEI ? mittlereStelle(x) : null);
    if (s) aus.push({ roll: x, stand: x.scrollTop, breit: teile.inhalt.offsetWidth, x: s, oben: s.getBoundingClientRect().top, feld: !!imFeld });
  }
  return aus.sort((a, b) => b.feld - a.feld);
}
// Wird das Fenster schmaler, ist die Seite schon umgebrochen, bevor hier gemessen wird. Deshalb gilt die zuletzt gemerkte Lage, solange niemand gescrollt hat. Wird die Seite schmaler, verschiebt der Browser den Rollstand selbst, das zählt nicht als Scrollen.
let halt = [];
// Wo die Arbeit stand, als die Hilfe ihren Platz einnahm
let verdeckt = [];
let haltUhr = 0;
const merkeHalt = () => { cancelAnimationFrame(haltUhr); haltUhr = requestAnimationFrame(() => { if (!ordnetGerade) halt = anker(); }); };
const steht = (h) => h.x.isConnected && h.roll.isConnected && h.roll.scrollTop === h.stand && h.breit === teile.inhalt.offsetWidth;
// Nach dem Ordnen gilt dieselbe Stelle weiter. So kommt die Liste genau dorthin zurück, wo sie war.
function behalteHalt(alt) {
  cancelAnimationFrame(haltUhr);
  const jetzt = Object.values(roller()).filter(Boolean);
  halt = alt.map((h) => ({ ...h, roll: jetzt.find((y) => y !== document.scrollingElement && y.contains(h.x)) || jetzt[0] })).filter((h, i, a) => h.x.isConnected && a.findIndex((y) => y.roll === h.roll) === i)
    .map((h) => ({ ...h, stand: h.roll.scrollTop, breit: teile.inhalt.offsetWidth, oben: h.x.getBoundingClientRect().top }));
}
const altHalt = () => { if (hilfelage() === 'fuellt') return []; const jetzt = anker(); const gut = halt.filter((h) => h.x.isConnected && h.roll.isConnected && (h.roll.scrollTop === h.stand || h.breit !== teile.inhalt.offsetWidth) && (!h.feld || h.x === document.activeElement)); return [...gut, ...jetzt.filter((j) => !gut.some((h) => h.roll === j.roll))].sort((a, b) => b.feld - a.feld); };

export function ordne() {
  if (!teile || ordnetGerade) return;
  ordnetGerade = true;
  const { inhalt, kopf, warnung, haupt, hilfe, fuss } = teile;
  const war = document.activeElement;
  let alt = stufe() ? altHalt() : [];
  const lageAlt = hilfelage();
  const d = wurzel().dataset;
  const f = schriftfaktor();
  // Die Höhe der unteren Leiste steht im Stil. Hier wird sie nur gelesen.
  const [leisten, weg, vorspann, flaeche, zwei] = [finde('.leisten'), finde('.weg'), finde('.vorspann'), finde('.flaeche'), finde('.zweiteilig')];
  if (leisten && weg && weg.parentElement !== leisten) leisten.append(weg);
  const w = warnung.firstElementChild;
  const warSchmal = !!w && w.classList.contains('knapp');
  let [gross, klein] = [0, 0];
  if (w) { w.classList.remove('knapp'); gross = w.offsetHeight; w.classList.add('knapp'); klein = w.offsetHeight; w.classList.toggle('knapp', warSchmal); warnhoehe = klein; }
  // Die Warnung kommt beim ersten Buchstaben. Ihr Platz zählt deshalb immer mit, sonst wechselte die Seite mitten im Schreiben ihren Aufbau.
  const platzfuerWarnung = leisten ? klein || warnhoehe * f : klein;
  const grenze = innerHeight * ANTEIL;
  const messe = () => {
    const streifen = weg ? weg.offsetHeight : 0;
    // Die Zeile auf Mobilgeräten zählt nicht mit, sonst bekäme ein Tablet ihretwegen einen anderen Aufbau.
    const fest = kopf.offsetHeight + platzfuerWarnung + fuss.offsetHeight + (leisten ? leisten.offsetHeight - streifen : 0);
    return fest + streifen <= grenze ? 'ganz' : fest <= grenze ? 'streifen' : 'lauf';
  };
  const neu = messe();
  d.geruest = neu;
  const lage = hilfe.hidden || ('fuehrung' in hilfe.dataset && !passtDaneben()) ? '' : !('breit' in hilfe.dataset) && passtDaneben() ? 'neben' : 'fuellt';
  if (lage) d.hilfe = lage; else delete d.hilfe;
  if (lage === 'fuellt' && lageAlt !== 'fuellt') verdeckt = alt;
  if (lage !== 'fuellt' && lageAlt === 'fuellt') { alt = verdeckt.filter((h) => h.x.isConnected); verdeckt = []; }
  if (!hilfe.hidden) hilfe.setAttribute('role', lage === 'neben' ? 'complementary' : 'main');
  const nebenan = lage === 'neben';
  d.spalten = arbeitsbreite() >= (nebenan ? 800 : 1024) * (1 + (f - 1) * 0.6) ? 'getrennt' : 'eine';
  wurzel().style.setProperty('--b-hilfe', hilfebreite() + 'px');
  ordneHilfegriff(nebenan);
  const fest = neu === 'ganz' || neu === 'streifen';
  wurzel().style.setProperty('--warnmehr', (w && fest ? gross - klein : 0) + 'px');
  if (vorspann) {
    const platz = fest && d.spalten === 'getrennt' && zwei ? zwei.querySelector(':scope > main') : flaeche;
    if (vorspann.parentElement !== platz) platz.prepend(vorspann);
    const kacheln = finde('.uebersicht');
    if (kacheln && vorspann.nextElementSibling !== kacheln) vorspann.after(kacheln);
    if (weg && neu !== 'ganz') vorspann.prepend(weg);
  }
  if (nebenan && flaeche) wurzel().style.setProperty('--hilfe-ab', Math.round(flaeche.getBoundingClientRect().top - haupt.getBoundingClientRect().top) + 'px');
  // Unter der Hilfe an ihrer Stelle hat die Arbeit keine Maße. Sie wird geordnet, sobald sie wieder zu sehen ist.
  if (zwei && lage !== 'fuellt') { setzeGriffe(zwei); setzeBreiten(zwei); }
  // Von einem Vorspann mit mehreren Zeilen bleibt beim Scrollen nur „Als Nächstes“ stehen. Zu hoch, dann scrollt auch das mit.
  const naechstes = vorspann && vorspann.querySelector('.naechstes');
  const klebt = naechstes && naechstes.offsetHeight && neu !== 'lauf' && naechstes.offsetHeight < innerHeight * 0.25 ? naechstes.offsetHeight + 24 : 0;
  wurzel().style.setProperty('--klebt', klebt + 'px');
  wurzel().style.setProperty('--klebt-ab', (naechstes ? (klebt ? -naechstes.offsetTop + 14 : -9999) : 0) + 'px');
  for (const x of inhalt.querySelectorAll('.titelfeld, .testfeld textarea')) passeHoehe(x);
  // Umhängen nimmt den Fokus weg.
  if (war && war.isConnected && war !== document.activeElement && war !== document.body) war.focus({ preventScroll: true });
  if (fest || d.spalten === 'eine') setzeDetailAb(0);
  const r = [...new Set(Object.values(roller()))].filter(Boolean);
  const schon = new Set();
  for (const { x, oben } of alt) {
    const roll = x.isConnected && (r.find((y) => y !== document.scrollingElement && y.contains(x)) || (r.includes(document.scrollingElement) ? document.scrollingElement : null));
    if (!roll || schon.has(roll)) continue;
    schon.add(roll);
    const mehr = x.getBoundingClientRect().top - oben;
    if (Math.abs(mehr) > 1) roll.scrollTop += mehr;
  }
  warnstand();
  ordnetGerade = false;
  if (alt.length) behalteHalt(alt); else merkeHalt();
}

function setzeDetailAb(px) { detailAb = Math.max(0, Math.round(px)); wurzel().style.setProperty('--detail-ab', detailAb + 'px'); }
// Nach dem Klick auf einen Eintrag müssen seine Einzelheiten zu sehen sein, auch weit unten in der Liste.
export function zeigeDetail() {
  setzeDetailAb(0);
  const x = teile && finde('.mitdetail > .detail');
  if (!x) return;
  if (x.parentElement.dataset.lage !== 'neben') { x.scrollIntoView({ block: 'start' }); return; }
  // Auch die gewählte Zeile bleibt zu sehen. Neben den Einzelheiten ist die Liste kürzer als vorher.
  const zeile = finde('.kurzzeile.gewaehlt');
  const [z, m] = zeile ? [zeile.getBoundingClientRect(), roller().main.getBoundingClientRect()] : [];
  if (zeile && (z.bottom > Math.min(m.bottom, innerHeight) || z.top < m.top)) zeile.scrollIntoView({ block: 'nearest' });
  setzeDetailAb(oberkante(roller().main) + 14 - x.getBoundingClientRect().top);
}

// Titel wachsen mit. Wo der Browser das selbst kann, ist nichts zu tun.
const waechstSelbst = () => CSS.supports('field-sizing', 'content');
export function passeHoehe(x) { if (x.tagName !== 'TEXTAREA' || waechstSelbst()) return; x.style.height = 'auto'; x.style.height = x.scrollHeight + 2 + 'px'; }

// ---------- Spalten breiter und schmaler ziehen ----------

function grenzen(art, zwei) {
  if (art === 'hilfe') return hilfegrenzen();
  const f = schriftfaktor();
  const s = SPALTEN[art];
  const raum = art === 'rand' ? arbeitsbreite() : zwei.clientWidth;
  // Ist es eng, behält die Liste ihre Mindestbreite.
  const max = Math.floor(art === 'detail' ? Math.min(raum * s.anteil, Math.max(raum - LISTE * f, 280 * f)) : raum * s.anteil);
  return { min: Math.min(Math.round(s.min * f), max), max, start: art === 'detail' ? Math.round((raum - 18) * 0.57) : Math.round(s.start * f) };
}
const imRahmen = (g, w) => Math.min(g.max, Math.max(g.min, w));

function setzeBreiten(zwei) {
  for (const [art, wo] of [['rand', '.zweiteilig > .punkte'], ['detail', '.mitdetail > .detail']]) {
    const x = zwei.querySelector(wo);
    if (!x) continue;
    if (art === 'detail') x.parentElement.dataset.lage = x.parentElement.clientWidth < NEBENEINANDER * schriftfaktor() ? 'unter' : 'neben';
    const g = grenzen(art, x.parentElement);
    if (art === 'rand' && !breiten.rand && zwei.clientWidth < 1000 * schriftfaktor()) g.start = g.min;
    const jetzt = Math.round(imRahmen(g, breiten[art] ? breiten[art] * schriftfaktor() : g.start));
    wurzel().style.setProperty('--b-' + art, jetzt - (art === 'rand' ? GRIFF : 0) + 'px');
    const griff = x.previousElementSibling;
    if (griff && griff.matches('.griff')) for (const [k, n] of [['min', g.min], ['max', g.max], ['now', jetzt]]) griff.setAttribute('aria-value' + k, n);
  }
}

function setzeGriffe(zwei) {
  for (const [art, wo, name] of [['detail', '.mitdetail > .detail', 'griff-detail'], ['rand', '.zweiteilig > .punkte', 'griff-rand']]) {
    const x = zwei.querySelector(wo);
    if (!x) continue;
    const da = x.previousElementSibling;
    if (da && da.matches('.griff')) continue;
    x.before(baueGriff(art, T(name), zwei, x.dataset.reiter));
  }
}

function baueGriff(art, name, zwei, reiter) {
  const stelle = (px) => { breiten = { ...breiten, [art]: px === null ? undefined : imRahmen(grenzen(art, griff.parentElement), px) / schriftfaktor() }; if (art === 'hilfe') ordne(); else setzeBreiten(zwei); };
  const jetzt = () => Number(griff.getAttribute('aria-valuenow'));
  const sichere = () => teile.merke(LAGER_BREITEN, JSON.stringify(breiten));
  let zug = null;
  const griff = el('div', { klasse: 'griff griff-' + art, id: 'griff-' + art, role: 'separator', tabindex: '0', 'aria-orientation': 'vertical', 'aria-label': name, title: name + ' ' + T('griff-hilfe'), 'data-reiter': reiter || null,
    beiPointerdown: (e) => { if (e.button) return; zug = { x: e.clientX, b: jetzt() }; griff.setPointerCapture(e.pointerId); griff.classList.add('gezogen'); },
    beiPointermove: (e) => { if (zug) stelle(zug.b + zug.x - e.clientX); },
    beiLostpointercapture: () => { if (zug) { zug = null; griff.classList.remove('gezogen'); sichere(); } },
    beiDblclick: () => { stelle(null); sichere(); },
    beiKeydown: (e) => {
      const g = grenzen(art, griff.parentElement);
      const ziel = { ArrowLeft: jetzt() + 16, ArrowRight: jetzt() - 16, Home: g.min, End: g.max, Enter: null }[e.key];
      if (ziel === undefined || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault(); stelle(ziel); sichere();
    } });
  return griff;
}

// Der Griff links an Hilfe und Ablauf. Er bleibt stehen, wenn ihr Inhalt neu gezeichnet wird.
let hilfegriff = null;
function ordneHilfegriff(nebenan) {
  const name = T('griff-hilfebreite');
  if (nebenan && !hilfegriff) { hilfegriff = baueGriff('hilfe', name, null, null); teile.hilfe.before(hilfegriff); }
  if (!hilfegriff) return;
  hilfegriff.hidden = !nebenan;
  if (hilfegriff.getAttribute('aria-label') !== name) { hilfegriff.setAttribute('aria-label', name); hilfegriff.title = name + ' ' + T('griff-hilfe'); }
  const g = hilfegrenzen();
  for (const [k, n] of [['min', g.min], ['max', g.max], ['now', hilfebreite()]]) hilfegriff.setAttribute('aria-value' + k, n);
}

// ---------- Beginn ----------

// beimScrollen(): was sich an Stellen der Seite hält. hilfeNeu(): die Hilfe hat ihren Platz gewechselt
export function starteGeruest(x) {
  teile = x;
  try { const b = JSON.parse(x.merke(LAGER_BREITEN)); if (b && typeof b === 'object') for (const k of ['rand', 'detail', 'hilfe']) if (Number.isFinite(b[k])) breiten[k] = b[k]; } catch { /* dann gelten die üblichen Breiten */ }
  addEventListener('scroll', (e) => { const r = Object.values(roller()); if (e.target === document || r.includes(e.target)) { warnstand(); x.beimScrollen(); if (!halt.some((h) => h.roll === (e.target === document ? document.scrollingElement : e.target) && steht(h))) merkeHalt(); if (detailAb) { const s = finde('.mitdetail > .detail'); const weit = s ? oberkante(roller().main) + 14 - s.parentElement.getBoundingClientRect().top : 0; if (weit < detailAb) setzeDetailAb(weit); } } }, { capture: true, passive: true });
  // Bei Textfeldern holt der Browser nur die Schreibmarke ins Bild. Mit der Tabulatortaste soll das ganze Feld zu sehen sein.
  let mitTab = false;
  addEventListener('keydown', (e) => { mitTab = e.key === 'Tab'; }, true);
  addEventListener('pointerdown', () => { mitTab = false; }, true);
  addEventListener('focusin', (e) => {
    if (!x.inhalt.contains(e.target)) return;
    if (mitTab && e.target.matches('textarea') && e.target.offsetHeight < innerHeight / 2) e.target.scrollIntoView({ block: 'nearest' });
    merkeHalt();
  });
  addEventListener('input', merkeHalt);
  // „Bild ab“ und „Bild auf“ wirken auch, wenn gerade nichts Scrollbares gewählt ist, etwa nach einem Klick auf einen Reiter.
  addEventListener('keydown', (e) => {
    const hin = { PageDown: 0.9, PageUp: -0.9 }[e.key];
    const wo = document.activeElement || document.body;
    if (!hin || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || document.querySelector('dialog[open]') || wo.closest('textarea, select, [role="menu"]')) return;
    for (let y = wo; y && y !== document.body; y = y.parentElement) if (y.scrollHeight > y.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(y).overflowY)) return;
    const ziel = roller().hilfe || roller().main;
    if (!ziel) return;
    e.preventDefault();
    ziel.scrollBy({ top: hin * ziel.clientHeight });
  });
  // Neben den Spalten bewegt das Mausrad den Hauptteil.
  x.inhalt.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.defaultPrevented || !['ganz', 'streifen'].includes(stufe())) return;
    for (let y = e.target; y && y !== x.inhalt; y = y.parentElement) if (y.scrollHeight > y.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(y).overflowY)) return;
    const ziel = roller().main;
    if (ziel) ziel.scrollTop += e.deltaMode ? e.deltaY * 40 : e.deltaY;
  }, { passive: true });
  const neuOrdnen = () => { const war = hilfelage(); ordne(); if (war !== hilfelage()) x.hilfeNeu(); };
  addEventListener('resize', () => { neuOrdnen(); x.beimScrollen(); });
  const w = new ResizeObserver(neuOrdnen);
  for (const y of [x.kopf, x.warnung, x.fuss]) w.observe(y);
  // Was in einer Liste abgeschnitten ist, zeigt der Mauszeiger ganz.
  addEventListener('pointerover', (e) => { const z = e.target instanceof Element && e.target.closest('.zeile, .punkt, .projektzeile'); if (!z || z.title) return; const n = z.querySelector('.zeilentitel, .punktname, .zeilenname, b'); if (n) z.title = n.textContent; });
}
