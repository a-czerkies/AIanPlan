// Skizzenfeld: zeichnen und bearbeiten mit Maus, Stift oder Finger. Und das Bild daraus für die Ausgabe.
import { T, W } from '../logik/sprache.mjs';
import { beschreibungsfeld, eingabe, el, knopf, svg, symbol } from './bau.mjs';
import { RASTERSCHRITTE, deuteRaster, endeAufRaster, fangweite, naehergebracht, punktAufRaster, punkteAlle, tastenwegAufRaster, textAufRaster, wegAufRaster } from '../logik/raster.mjs';
import { BILDFARBEN, SKIZZENFARBEN, SKIZZE_BREITE, SKIZZE_HOEHE, SKIZZE_SCHRIFT, SKIZZE_ZEILE, artName, ausschnitt, begrenzeWeg, fangePunkt, fangeWeg, farbeVon, findeForm, findeGriff, formenVon, glaetteStrich, griffeVon, haengenAn, haengtAn, istPfeil, linienVon, loeseEnden, mitFarbe, ohneFormen, rahmenVon, rechneWinkel, setzeMitLinien, spitzeVon, TASTENFANG, trifftForm, verbindeEnden, verschiebeForm, zeilenVon, zieheGriff } from '../logik/skizze.mjs';

const WERKZEUGE = ['Auswählen', 'Stift', 'Linie', 'Pfeil', 'Winkelpfeil', 'Rechteck', 'Text', 'Radierer'];
// Was beim Ziehen entsteht
const NEUEFORM = { Stift: { art: 'stift' }, Linie: { art: 'linie' }, Pfeil: { art: 'linie', spitze: true }, Winkelpfeil: { art: 'linie', spitze: true, winkel: true }, Rechteck: { art: 'rechteck' } };
const runde = (p) => p.map((z) => Math.round(z * 100) / 100).join(' ');
const SCHRIFT = '600 ' + SKIZZE_SCHRIFT + "px 'Segoe UI', -apple-system, 'Helvetica Neue', 'Noto Sans', 'Open Sans', Arial, sans-serif";
// In Punkten auf dem Bildschirm: so nah greift der Fang, und so weit muss die Maus wandern, bis aus einem Klick ein Verschieben wird
const FANG = 10;
const RUHE = 4;
const AUFRAND = 0.05;
const PFEILE = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
let feldnummer = 0;
let werkzeug = 'Stift';
let farbe = 'schwarz';
let raster = deuteRaster(null);
let merkeRaster = () => {};
// Das Raster gilt wie Werkzeug und Farbe für alle Skizzen. Der Browser merkt es sich, die Projektdatei nicht.
export function starteRaster(merke) {
  raster = deuteRaster(merke('cockpit-raster'));
  merkeRaster = () => merke('cockpit-raster', JSON.stringify(raster));
}
// Werkzeug und Farbe gelten für alle Skizzen auf der Seite, also ziehen auch alle Leisten mit.
const leisten = new Map();
const maleAlleLeisten = () => leisten.forEach((male, huelle) => (huelle.isConnected ? male() : leisten.delete(huelle)));
// Frühere Stände je Skizze, nur solange das Projekt offen ist. An den Leisten hängt die Skizze selbst.
const rueckwege = new Map();
export const vergissRueckwege = () => { rueckwege.clear(); leisten.clear(); };

let messer = null;
function textbreite(t) {
  if (!messer) messer = document.createElement('canvas').getContext('2d');
  messer.font = SCHRIFT;
  return messer.measureText(t).width;
}

function zeichenVon(f) {
  const stift = ' farbe-' + (farbeVon(f));
  if (f.art === 'text') {
    const [x, y] = f.punkte[0];
    const zeilen = zeilenVon(f);
    return svg('text', { class: 'skizzentext' + stift, x, y, 'text-anchor': f.mitte ? 'middle' : 'start', 'font-size': SKIZZE_SCHRIFT }, ...(zeilen.length === 1 ? zeilen : zeilen.map((z, i) => svg('tspan', { x, y: y + i * SKIZZE_ZEILE }, z))));
  }
  const p = linienVon(f);
  return svg('path', { class: 'strich' + stift, d: 'M' + p.map((q) => q.join(' ')).join('L') + (p.length === 1 ? 'h0.1' : '') + (istPfeil(f) ? 'M' + runde(spitzeVon(f)[0]) + 'L' + runde(p.at(-1)) + 'L' + runde(spitzeVon(f)[1]) : '') });
}

function auswahlrahmen(f) {
  // Ein Rechteck hat acht Griffe. Sie sitzen genau auf seinem Rand.
  if (f.art === 'rechteck') return svg('g', { 'aria-hidden': 'true' }, svg('path', { class: 'auswahlrahmen', d: 'M' + linienVon(f).map((q) => q.join(' ')).join('L') }), ...griffeVon(f).map(({ griff, punkt }) => svg('rect', { class: 'anfasser zieh-' + (griff[0] && griff[1] ? (griff[0] === griff[1] ? 'nwse' : 'nesw') : griff[0] ? 'ew' : 'ns'), x: punkt[0] - 6, y: punkt[1] - 6, width: 12, height: 12, rx: 2, 'data-griff': griff.join(' ') })));
  const [l, o, r, u] = rahmenVon(f, textbreite);
  return svg('rect', { class: 'auswahlrahmen', x: l - 7, y: o - 7, width: r - l + 14, height: u - o + 14, rx: 4 });
}

// b: Baustein oder null, wenn es noch keinen gibt. beispiel: Formen der Beispielskizze oder null.
export function skizzenfeld({ b, beispiel, hinweisText }, { setze, zeigeBeispiel, entferne, beschreibe }) {
  let formen = b ? formenVon(b.inhalt) : [];
  let istBeispiel = !!beispiel && (!b || !!b.ist_beispiel);
  let strich = null;
  let weggenommen = false;
  let kennung = b ? b.baustein_id : null;
  // gewaehlt: Stelle in formen oder -1. zug: läuft beim Verschieben, neu ist das Objekt am vorläufigen Platz. fang: der angezeigte Fangpunkt
  let gewaehlt = -1;
  // Beim Ziehen steht in zug.formen die ganze Skizze mit allem, was mitgeht.
  let zug = null;
  // Welche Enden der entstehenden Linie gerade eingerastet sind, und welche nach dem Loslassen einer Pfeiltaste einrasten dürfen
  let gerastet = [false, false];
  let tastenenden = null;
  let fang = null;
  // Den Doppelklick zählt die App selbst. Der Browser verliert ihn, weil die Skizze dazwischen neu gezeichnet wird.
  // Ein zweiter Finger zählt nicht mit.
  let zeiger = null;
  let klick = { zeit: -1000, x: 0, y: 0, mal: 0 };
  const feldname = ++feldnummer;
  // Der ganze Weg ohne Ziehen, auch für die Tastatur allein
  const tastenhilfe = el('p', { klasse: 'unsichtbar', id: 'tastenhilfe-' + feldname }, T('eingabetaste-fuegt-die'));
  const flaeche = svg('svg', { 'aria-describedby': tastenhilfe.id, class: 'zeichenflaeche', viewBox: '0 0 ' + SKIZZE_BREITE + ' ' + SKIZZE_HOEHE, role: 'application', tabindex: 0 });
  let beschrieben = (b && b.beschreibung) || '';
  const beschreibung = beschreibungsfeld('skizze-' + feldname, beschrieben, T('skizze'), (x) => { beschrieben = x.trim(); beschreibe(kennung, x); male(); });
  const leer = el('div', { klasse: 'skizzenhinweis' }, hinweisText);
  const leiste = el('div', { klasse: 'skizzenleiste' });
  const unten = el('div', { klasse: 'reihe eng skizzenfuss' });
  // Mit eigener Zeichnung wird das Beispiel nur darübergelegt. Die Zeichnung bleibt, wie sie ist.
  let zeigtBeispiel = false;
  const huelle = el('section', { klasse: 'skizze', 'aria-label': T('skizze') }, leiste, tastenhilfe, el('div', { klasse: 'skizzenraum' }, flaeche, leer), unten, el('p', {}, el('b', {}, T('groesse-aendern')), ' ', T('groesse-aendern-satz')), el('p', { klasse: 'neben' }, T('raster-satz')), beschreibung);
  // Ein Muster statt Tausender einzelner Punkte. Es gehört nur zum Zeichenfeld, nicht zum Bild.
  function rasterflaeche() {
    const a = punkteAlle(raster);
    const id = 'rasterpunkte-' + feldname;
    return svg('g', { class: 'rasterflaeche', 'aria-hidden': 'true' }, svg('pattern', { id, width: a, height: a, x: -a / 2, y: -a / 2, patternUnits: 'userSpaceOnUse' }, svg('circle', { class: 'rasterpunkt', cx: a / 2, cy: a / 2, r: 1.2 })), svg('rect', { width: SKIZZE_BREITE, height: SKIZZE_HOEHE, fill: 'url(#' + id + ')' }));
  }
  const rueckweg = () => rueckwege.get(kennung) || [];

  const sichtbar = () => (istBeispiel || zeigtBeispiel ? beispiel : zug && zug.formen ? zug.formen : formen);
  const verbundene = (liste) => (gewaehlt >= 0 ? liste[gewaehlt].punkte.filter((_, i) => haengtAn(liste, liste[gewaehlt], i) >= 0) : []);
  function male() {
    const liste = rechneWinkel(sichtbar());
    // Während des Ziehens sucht auch der neue Winkelpfeil schon seinen Weg.
    if (strich) rechneWinkel([...liste, strich]);
    flaeche.replaceChildren(...(raster.an ? [rasterflaeche()] : []), ...liste.map(zeichenVon), ...(strich ? [zeichenVon(strich)] : []), ...(gewaehlt >= 0 ? [auswahlrahmen(liste[gewaehlt])] : []), ...verbundene(liste).map((p) => svg('circle', { class: 'verbundenpunkt', cx: p[0], cy: p[1], r: 5 })), ...(fang ? [svg('circle', { class: 'fangpunkt', cx: fang[0], cy: fang[1], r: 6 })] : []));
    flaeche.classList.toggle('waehlen', werkzeug === 'Auswählen');
    leer.hidden = liste.length > 0 || !!strich;
    beschreibung.hidden = istBeispiel || !formen.length;
    const worte = liste.filter((f) => f.art === 'text').map((f) => zeilenVon(f).join(' ')).join(', ');
    flaeche.setAttribute('aria-label', (istBeispiel || zeigtBeispiel ? T('beispielskizze') : liste.length ? T('skizze') : T('leere-skizze')) + (!istBeispiel && beschrieben ? ': ' + beschrieben : '') + (worte ? T('mit', worte) : '') + (gewaehlt >= 0 ? T('ausgewaehlt-3', W(artName(liste[gewaehlt]))) + (verbundene(liste).length ? T('ist-verbunden') : '') : ''));
  }
  function maleLeiste() {
    if (werkzeug !== 'Auswählen') gewaehlt = -1;
    male();
    // Beim gesperrten „Abstand“ steht der Grund erst nach dem Klick da. Der Knopf „Raster“ daneben hebt die Sperre auf.
    const abstand = el('select', { klasse: 'rasterwahl', 'data-zeug': 'Abstand', 'aria-label': T('raster-abstand'), sperre: !raster.an && T('sperr-raster-aus'), beiChange: () => { raster = { ...raster, abstand: Number(abstand.value) }; merkeRaster(); maleAlleLeisten(); } }, RASTERSCHRITTE.map((x) => el('option', { value: x, selected: x === raster.abstand }, String(x))));
    const name1 = (k) => k.dataset.zeug || k.textContent;
    const war = leiste.contains(document.activeElement) || unten.contains(document.activeElement) ? name1(document.activeElement) : null;
    const schalter = (name, an, tu, klasse = '', mehr = {}) => el('button', { type: 'button', klasse: 'zeug ' + klasse, 'data-zeug': name, 'aria-pressed': String(an), beiClick: () => { zeigtBeispiel = false; tu(); maleAlleLeisten(); }, ...mehr }, klasse ? [el('span', { klasse: 'farbkreis', 'aria-hidden': 'true' }, an ? '✓' : ''), W(name)] : W(name));
    const gilt = gewaehlt >= 0 ? farbeVon(formen[gewaehlt]) : farbe;
    leiste.replaceChildren(...[
      el('div', { klasse: 'reihe eng' }, el('h2', {}, T('skizze')), istBeispiel || zeigtBeispiel ? el('span', { klasse: 'beispielschild' }, T('beispiel')) : null, el('div', { klasse: 'luecke' }), entferne ? knopf(T('skizze-entfernen'), () => entferne(kennung), 'rahmenrot') : null),
      el('div', { klasse: 'umschalter werkzeugleiste', role: 'group', 'aria-label': T('werkzeug') }, WERKZEUGE.map((w) => schalter(w, w === werkzeug, () => { werkzeug = w; }))),
      el('div', { klasse: 'reihe eng' }, el('b', { 'aria-hidden': 'true' }, T('farbe') + ':'), el('div', { klasse: 'farbreihe', role: 'group', 'aria-label': T('farbe') }, Object.entries(SKIZZENFARBEN).map(([w, name]) => schalter(name, w === gilt, () => faerbe(w), 'farbtopf farbe-' + w))),
      el('div', { klasse: 'rastergruppe', role: 'group', 'aria-label': T('raster') }, el('label', { klasse: 'haken', title: T('raster-tipp') }, el('input', { type: 'checkbox', 'data-zeug': 'Raster', checked: raster.an, beiChange: () => { raster = { ...raster, an: !raster.an }; merkeRaster(); maleAlleLeisten(); } }), el('b', {}, T('raster'))),
      el('label', { klasse: 'rasterabstand' + (raster.an ? '' : ' mitsperre') }, raster.an ? null : symbol('schloss', 16), T('raster-abstand'), abstand))),
    ].filter(Boolean));
    unten.replaceChildren(...[
      knopf(T('rueckgaengig') + ' (' + T('strg-z') + ')', nimmZurueck, '', { 'data-zeug': 'zurueck', sperre: !rueckweg().length && T('sperr-nichts-zurueck') }),
      knopf(T('bereinigen'), bereinige, '', { 'data-zeug': 'bereinigen', sperre: !istBeispiel && !formen.length && T('sperr-skizze-leer') }),
      beispiel && !istBeispiel ? knopf(zeigtBeispiel ? T('beispiel-ausblenden') : T('beispiel-zeigen'), () => { if (formen.length) zeigtBeispiel = !zeigtBeispiel; else { kennung = zeigeBeispiel(); istBeispiel = true; } maleLeiste(); }, '', { 'data-zeug': 'beispiel' }) : null,
    ].filter(Boolean));
    // Die Tastatur bleibt in der Skizze, auch wenn es den Knopf nicht mehr gibt.
    if (war !== null) ([...leiste.querySelectorAll('button:not([aria-disabled]), select, input'), ...unten.querySelectorAll('button:not([aria-disabled])')].find((k) => name1(k) === war) || flaeche).focus({ preventScroll: true });
  }
  // wahl: welches Objekt danach ausgewählt ist
  function uebernimm(neu, merken = true, wahl = -1) {
    const alt = formen;
    formen = rechneWinkel(neu);
    istBeispiel = zeigtBeispiel = false;
    zug = fang = tastenenden = null;
    gewaehlt = wahl;
    kennung = setze({ formen: neu });
    if (merken) rueckwege.set(kennung, [...rueckweg(), alt].slice(-100));
    maleLeiste();
  }
  function nimmZurueck() {
    const alt = rueckweg();
    if (!alt.length || strich || zug) return;
    rueckwege.set(kennung, alt.slice(0, -1));
    uebernimm(alt[alt.length - 1], false);
  }
  const bereinige = () => uebernimm([], !istBeispiel);
  const waehle = (i) => { if (gewaehlt !== i) { tastenenden = null; gewaehlt = i; maleLeiste(); } };
  function faerbe(neu) {
    farbe = neu;
    if (gewaehlt >= 0 && farbeVon(formen[gewaehlt]) !== neu) uebernimm(formen.with(gewaehlt, mitFarbe(formen[gewaehlt], neu)), true, gewaehlt);
  }
  const mitRasterText = (f) => (raster.an ? textAufRaster(f, raster.abstand, textbreite) : f);
  // frei: mit Alt geklickt, dann rastet nichts ein
  async function schreibeText(f, punkt, frei = false) {
    const roh = await eingabe({ titel: f ? T('text-aendern') : T('text-fuer-die-skizze'), feld: W('Text'), knopfText: f ? T('uebernehmen-2') : T('einfuegen'), text: f ? f.text : '', escBehaelt: true });
    if (roh === null) return;
    const text = roh.split('\n').map((z) => z.trimEnd()).join('\n').replace(/^\n+|\n+$/g, '').trim();
    if (!f) { if (text) uebernimm([...formen, mitFarbe((frei ? (x) => x : mitRasterText)({ art: 'text', punkte: [punkt], text }), farbe)]); return; }
    const i = formen.indexOf(f);
    if (i < 0 || text === f.text) return;
    if (text) uebernimm(formen.with(i, { ...f, text }), true, werkzeug === 'Auswählen' ? i : -1);
    else uebernimm(ohneFormen(formen, [i]));
  }

  // Fügt die gewählte Form in der Mitte ein, sonst geht die Auswahl reihum weiter.
  function mitEingabetaste(richtung) {
    const mitte = { Linie: [[450, 160], [650, 160]], Pfeil: [[450, 160], [650, 160]], Winkelpfeil: [[450, 110], [650, 210]], Rechteck: [[450, 110], [650, 210]] }[werkzeug];
    if (werkzeug === 'Text') { schreibeText(null, [500, 160]).then(() => flaeche.focus({ preventScroll: true })); return; }
    if (mitte) { const f = mitFarbe({ ...NEUEFORM[werkzeug], punkte: raster.an ? mitte.map((p) => punktAufRaster(p, raster.abstand)) : mitte }, farbe); werkzeug = 'Auswählen'; uebernimm([...formen, f], true, formen.length); } else if (formen.length) { werkzeug = 'Auswählen'; gewaehlt = gewaehlt < 0 ? (richtung > 0 ? 0 : formen.length - 1) : (gewaehlt + richtung + formen.length) % formen.length; }
    maleAlleLeisten();
    flaeche.focus({ preventScroll: true });
  }
  // Bewegt das Ende von Linie und Pfeil oder die zweite Ecke des Rechtecks. weit: mit Umschalt
  function aendereGroesse(richtung, weit, merken) {
    const f = formen[gewaehlt];
    if (f.art !== 'linie' && f.art !== 'rechteck') return;
    const [a, [x, y]] = f.punkte;
    const [dx, dy] = richtung.map((w) => w * (weit ? 30 : 10));
    const z = raster.an ? endeAufRaster([x, y], richtung, raster.abstand, weit ? Math.max(30, 2 * raster.abstand) : 0) : [Math.max(0, Math.min(SKIZZE_BREITE, x + dx)), Math.max(0, Math.min(SKIZZE_HOEHE, y + dy))];
    if (String(z) === String([x, y]) || Math.hypot(z[0] - a[0], z[1] - a[1]) < 4) return;
    const neu = loeseEnden({ ...f, punkte: [a, z] }, [1]);
    uebernimm(setzeMitLinien(formen, gewaehlt, neu), merken, gewaehlt);
    if (f.art === 'linie') tastenenden = naehergebracht(formen, f, neu, [1], TASTENFANG);
    flaeche.focus({ preventScroll: true });
  }

  function doppelklick(e) {
    const f = klick.mal === 2 && textBei(ort(e));
    if (f) schreibeText(f);
  }

  // Wie viele Einheiten der Skizze ein Punkt auf dem Bildschirm ist
  const mass = () => 1 / (flaeche.getScreenCTM().a || 1);
  const ort = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(flaeche.getScreenCTM().inverse());
    return [Math.max(0, Math.min(SKIZZE_BREITE, p.x)), Math.max(0, Math.min(SKIZZE_HOEHE, p.y))].map(Math.round);
  };
  const greifweite = () => fangweite(raster, FANG * mass());
  // Der Fang hilft Linie und Rechteck: zuerst andere Formen, sonst das Raster. Mit Alt ist beides aus.
  const mitFang = (e) => {
    const p = ort(e);
    const hilft = !e.altKey && ['Linie', 'Pfeil', 'Winkelpfeil', 'Rechteck'].includes(werkzeug);
    fang = !istBeispiel && hilft ? fangePunkt(p, formen, greifweite(), strich && strich.punkte[0]) : null;
    if (fang || !hilft || !raster.an) return fang || p;
    // Liegt der Rasterpunkt genau auf einem Rand, hängt das Ende auch daran.
    const q = punktAufRaster(p, raster.abstand);
    if (!istBeispiel) fang = fangePunkt(q, formen, AUFRAND, strich && strich.punkte[0]);
    return fang || q;
  };
  const treffer = (p) => (istBeispiel ? -1 : findeForm(formen, p, 9 * Math.max(1, mass()), textbreite));
  const textBei = (p) => (istBeispiel ? undefined : formen.findLast((f) => f.art === 'text' && trifftForm(f, p, 9, textbreite)));
  const radiere = (p) => {
    const weg = formen.flatMap((f, i) => (trifftForm(f, p, 9, textbreite) ? [i] : []));
    if (!weg.length) return;
    const rest = ohneFormen(formen, weg);
    // Ein Zug mit dem Radierer ist ein Schritt, auch wenn er mehreres trifft
    uebernimm(rest, !weggenommen);
    weggenommen = true;
  };
  // Mit dem Raster rastet die gezogene Kante ein, mit Alt nicht.
  function zieheAnGriff(e, p, f) {
    if (!zug.neu && Math.hypot(p[0] - zug.von[0], p[1] - zug.von[1]) < RUHE * mass()) return;
    zug.neu = zieheGriff(f, zug.griff, raster.an && !e.altKey ? punktAufRaster(p, raster.abstand) : p);
    zug.formen = setzeMitLinien(formen, gewaehlt, zug.neu);
    male();
  }
  function ziehe(e) {
    const p = ort(e);
    const f = formen[gewaehlt];
    if (zug.griff) { zieheAnGriff(e, p, f); return; }
    let weg = [p[0] - zug.von[0], p[1] - zug.von[1]];
    if (!zug.neu && Math.hypot(...weg) < RUHE * mass()) return;
    weg = begrenzeWeg(f, ...weg, textbreite);
    fang = null;
    // Die eigenen verbundenen Linien gehen mit und sind deshalb kein Ziel.
    const eigene = haengenAn(formen, gewaehlt);
    const ziele = formen.filter((g, i) => i !== gewaehlt && !eigene.includes(g));
    const x = e.altKey ? null : fangeWeg(f, ...weg, ziele, greifweite());
    // Ein Fangpunkt, für den das Objekt aus der Fläche müsste, gilt nicht.
    if (x && begrenzeWeg(f, ...x.weg, textbreite).every((w, i) => Math.abs(w - x.weg[i]) < 0.01)) { weg = x.weg; fang = x.punkt; } else if (raster.an && !e.altKey) { weg = wegAufRaster(f, ...weg, raster.abstand, textbreite); const y = fangeWeg(f, ...weg, ziele, AUFRAND); if (y) fang = y.punkt; }
    zug.neu = loeseEnden(verschiebeForm(f, ...weg));
    zug.formen = setzeMitLinien(formen, gewaehlt, zug.neu);
    if (f.art === 'linie' && fang) zug.formen = verbindeEnden(zug.formen, gewaehlt, [0, 1]);
    male();
  }
  flaeche.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || strich || zug) return;
    e.preventDefault();
    // Der erste Klick holt nur die eigene Zeichnung zurück.
    if (zeigtBeispiel) { zeigtBeispiel = false; maleLeiste(); return; }
    flaeche.focus({ preventScroll: true });
    flaeche.setPointerCapture(e.pointerId);
    zeiger = e.pointerId;
    const zweiter = klick.mal === 1 && e.timeStamp - klick.zeit < 500 && Math.hypot(e.clientX - klick.x, e.clientY - klick.y) < 6;
    klick = { zeit: e.timeStamp, x: e.clientX, y: e.clientY, mal: zweiter ? 2 : 1 };
    const p = ort(e);
    if (werkzeug === 'Auswählen') { const griff = !istBeispiel && gewaehlt >= 0 ? findeGriff(formen[gewaehlt], p, Math.max(9, (e.pointerType === 'mouse' ? 9 : 18) * mass())) : null; if (griff) { zug = { von: p, neu: null, formen: null, griff }; return; } waehle(treffer(p)); if (gewaehlt >= 0) zug = { von: p, neu: null, formen: null }; return; }
    if (werkzeug === 'Radierer') { weggenommen = false; if (!istBeispiel) radiere(p); return; }
    if (werkzeug === 'Text') return;
    const a = mitFang(e);
    gerastet = [!!fang, false];
    strich = mitFarbe({ ...NEUEFORM[werkzeug], punkte: werkzeug === 'Stift' ? [a] : [a, a] }, farbe);
  });
  const fremderZeiger = (e) => zeiger !== null && e.pointerId !== zeiger;
  flaeche.addEventListener('pointermove', (e) => {
    if (fremderZeiger(e)) return;
    if (!flaeche.hasPointerCapture(e.pointerId)) {
      // Schon vor dem Zeichnen zeigen, wo die Linie anfangen würde
      const war = fang;
      mitFang(e);
      if (String(war) !== String(fang)) male();
      return;
    }
    if (zug) { ziehe(e); return; }
    if (werkzeug === 'Radierer') { if (!istBeispiel) radiere(ort(e)); return; }
    if (!strich) return;
    if (strich.art === 'stift') for (const q of e.getCoalescedEvents ? e.getCoalescedEvents() : [e]) strich.punkte.push(ort(q));
    else { strich.punkte[1] = mitFang(e); gerastet[1] = !!fang; }
    male();
  });
  flaeche.addEventListener('pointerleave', () => { if (fang && !strich && !zug) { fang = null; male(); } });
  flaeche.addEventListener('pointerup', async (e) => {
    if (fremderZeiger(e)) return;
    zeiger = null;
    if (zug) {
      const { neu, formen: liste } = zug;
      const alt = formen[gewaehlt];
      zug = fang = null;
      if (neu && String(neu.punkte) !== String(alt.punkte)) uebernimm(liste, true, gewaehlt); else { male(); if (!neu) doppelklick(e); }
      return;
    }
    if (werkzeug === 'Text' && !strich && e.button === 0) {
      // Der Klick muss auch in der Skizze begonnen haben.
      if (!flaeche.hasPointerCapture(e.pointerId)) return;
      const p = ort(e);
      await schreibeText(textBei(p), p, e.altKey);
      return;
    }
    if (!strich) return;
    const f = strich;
    strich = fang = null;
    if (f.art === 'stift') f.punkte = glaetteStrich(f.punkte);
    const [a, z] = [f.punkte[0], f.punkte[f.punkte.length - 1]];
    // Ein bloßer Klick mit Linie oder Rechteck zeichnet nichts
    if (f.art !== 'stift' && (Math.hypot(a[0] - z[0], a[1] - z[1]) < 4 || Math.hypot(e.clientX - klick.x, e.clientY - klick.y) < RUHE)) { male(); doppelklick(e); return; }
    // Beim Doppelklick mit dem Stift ist vom ersten Klick schon ein Punkt da. Der war nicht gemeint.
    const punkt = formen[formen.length - 1];
    if (f.art === 'stift' && f.punkte.length === 1 && klick.mal === 2 && textBei(ort(e)) && punkt.art === 'stift' && punkt.punkte.length === 1) { nimmZurueck(); doppelklick(e); return; }
    uebernimm(f.art === 'linie' ? verbindeEnden([...formen, f], formen.length, [0, 1].filter((i) => gerastet[i])) : [...formen, f]);
  });
  flaeche.addEventListener('pointercancel', (e) => { if (fremderZeiger(e)) return; zeiger = strich = zug = fang = null; male(); });
  // Gilt nur, solange die Tastatur in der Skizze steht. Textfelder gibt es darin keine.
  huelle.addEventListener('keydown', (e) => {
    // Sonst springt die Tastatur unter Windows in das Menü des Browsers.
    if (e.key === 'Alt' && (strich || zug)) { e.preventDefault(); return; }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z') { e.preventDefault(); nimmZurueck(); return; }
    // Escape stufenweise: die angefangene Form, dann Auswahl und Werkzeug. Hilfe, Blase und Menü bleiben offen.
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (strich || zug) { if (zeiger !== null && flaeche.hasPointerCapture(zeiger)) flaeche.releasePointerCapture(zeiger); zeiger = strich = zug = fang = null; male(); return; }
      gewaehlt = -1;
      werkzeug = 'Auswählen';
      fang = null;
      maleAlleLeisten();
      flaeche.focus({ preventScroll: true });
      return;
    }
    if (e.key === 'Enter' && e.target === flaeche && !strich && !zug) { e.preventDefault(); mitEingabetaste(e.shiftKey ? -1 : 1); return; }
    if (e.key === 'F2' && gewaehlt >= 0 && formen[gewaehlt].art === 'text') { e.preventDefault(); schreibeText(formen[gewaehlt]).then(() => flaeche.focus({ preventScroll: true })); return; }
    // In der Auswahlliste „Abstand“ gehören die Tasten der Liste.
    if (gewaehlt < 0 || zug || e.metaKey || e.altKey || e.target.tagName === 'SELECT') return;
    if (e.ctrlKey && PFEILE[e.key]) { e.preventDefault(); aendereGroesse(PFEILE[e.key], e.shiftKey, !e.repeat); return; }
    if (e.ctrlKey) return;
    if (e.key === 'Delete') { e.preventDefault(); uebernimm(ohneFormen(formen, [gewaehlt])); flaeche.focus({ preventScroll: true }); }
    if (PFEILE[e.key]) {
      e.preventDefault();
      const f = formen[gewaehlt];
      const weg = raster.an ? tastenwegAufRaster(f, PFEILE[e.key], raster.abstand, textbreite, e.shiftKey ? Math.max(10, 2 * raster.abstand) : 0) : begrenzeWeg(f, ...PFEILE[e.key].map((w) => w * (e.shiftKey ? 10 : 1)), textbreite);
      // Eine gehaltene Taste ist ein Schritt.
      if (weg[0] || weg[1]) { const neu = loeseEnden(verschiebeForm(f, ...weg)); uebernimm(setzeMitLinien(formen, gewaehlt, neu), !e.repeat, gewaehlt); if (f.art === 'linie') tastenenden = naehergebracht(formen, f, neu, [0, 1], TASTENFANG); }
      flaeche.focus({ preventScroll: true });
    }
  });
  huelle.addEventListener('keyup', (e) => {
    if (e.key === 'Alt' && (strich || zug)) e.preventDefault();
    // Nach dem Loslassen rastet ein nahes Ende ein, wenn der letzte Druck es dem Rechteck nähergebracht hat. Das gehört zum selben Schritt wie die Bewegung.
    if (!PFEILE[e.key] || !tastenenden || gewaehlt < 0 || zug || strich) return;
    // Wurde inzwischen etwas anderes ausgewählt, gilt der letzte Druck nicht mehr.
    if (formen[gewaehlt].art !== 'linie') { tastenenden = null; return; }
    const neu = verbindeEnden(formen, gewaehlt, tastenenden, TASTENFANG);
    tastenenden = null;
    if (neu !== formen) { uebernimm(neu, false, gewaehlt); flaeche.focus({ preventScroll: true }); }
  });
  maleLeiste();
  leisten.set(huelle, maleLeiste);
  return huelle;
}

// Macht aus einer Skizze ein PNG mit weißem Hintergrund, doppelt so fein wie auf dem Bildschirm.
export async function skizzeAlsPng(formen) {
  const a = ausschnitt(formen, 24, textbreite);
  const c = document.createElement('canvas');
  c.width = Math.ceil(a.breite * 2);
  c.height = Math.ceil(a.hoehe * 2);
  const z = c.getContext('2d');
  z.fillStyle = '#ffffff';
  z.fillRect(0, 0, c.width, c.height);
  z.scale(2, 2);
  z.translate(-a.x, -a.y);
  z.lineWidth = 2.4;
  z.lineCap = z.lineJoin = 'round';
  z.font = SCHRIFT;
  for (const f of formen) {
    z.fillStyle = z.strokeStyle = BILDFARBEN[farbeVon(f)];
    if (f.art === 'text') { z.textAlign = f.mitte ? 'center' : 'left'; zeilenVon(f).forEach((t, i) => z.fillText(t, f.punkte[0][0], f.punkte[0][1] + i * SKIZZE_ZEILE)); continue; }
    const p = linienVon(f);
    z.beginPath();
    p.forEach(([x, y], i) => (i ? z.lineTo(x, y) : z.moveTo(x, y)));
    if (p.length === 1) z.lineTo(p[0][0] + 0.1, p[0][1]);
    if (istPfeil(f)) { const [q, r] = spitzeVon(f); z.moveTo(...q); z.lineTo(...p.at(-1)); z.lineTo(...r); }
    z.stroke();
  }
  const blob = await new Promise((gut) => c.toBlob(gut, 'image/png'));
  if (!blob) throw new Error(T('aus-der-skizze-liess-sich'));
  return new Uint8Array(await blob.arrayBuffer());
}
