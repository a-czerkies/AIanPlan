// Kleine Helfer zum Aufbauen der Seite. Texte werden immer als Text eingesetzt, nie als HTML.
import { T, W, gebiet, oberflaechensprache } from '../logik/sprache.mjs';
import { beimNutzerIst } from './moment.mjs';

import { TEXT_BILD } from './texte.mjs';

// Die Prüfung des Browsers. In geschützten Projekten ist sie aus, denn mancher Browser schickt Getipptes zur Prüfung an seinen Hersteller.
let rechtschreibung = true;
export function setzeRechtschreibung(an) { rechtschreibung = an; }

export const ORDNERHINWEIS = () => T('waehle-einen-eigenen');
// Der Browser lässt nur Ordner in „Dokumente“ und Ähnlichem zu, nicht diese selbst. Das steht überall mit diesem Kasten.
// taste: wie der Knopf heißt, der die Auswahl öffnet. beispiel: Name für den neuen Ordner
let kastenSystem = 'windows';
export const setzeKastenSystem = (x) => { kastenSystem = x; };
export function ordnerkasten(beispiel = T('ordner-beispiel'), taste = T('ordner-waehlen')) {
  const fett = (satz) => satz.split('**').map((x, i) => (i % 2 ? el('b', {}, x) : x));
  const zwei = kastenSystem === 'mac' ? T('eigener-ordner-2-mac', beispiel) : kastenSystem === 'linux' ? T('eigener-ordner-2-linux', beispiel) : T('eigener-ordner-2', beispiel);
  return el('section', { klasse: 'karte gelbkarte ordnerkasten', 'aria-label': T('eigener-ordner-titel') }, el('h3', {}, T('eigener-ordner-titel')), el('p', {}, T('eigener-ordner-warum')),
    el('ol', {}, el('li', {}, T('eigener-ordner-1', taste)), el('li', {}, fett(zwei)), el('li', {}, T(kastenSystem === 'windows' ? 'eigener-ordner-3' : 'eigener-ordner-3-sonst'))));
}

// Der Auswahldialog des Browsers zeigt keine Dateien. Ohne diesen Satz wirkt ein voller Ordner leer.
export const NURORDNER = () => T('das-fenster-zeigt-nur');

// Zu jedem gesperrten Knopf sein Grund und der Ausweg, wenn es einen gibt. sperre.mjs zeigt beides.
export const sperrdaten = new WeakMap();
// s: Grund als Text, { grund, ausweg: [Text, tu] } oder leer. Leer hebt die Sperre auf.
export function sperre(k, s) {
  const x = !s ? null : typeof s === 'string' ? { grund: s } : s;
  k.querySelectorAll(':scope > .schlosszeichen').forEach((z) => z.remove());
  k.classList.toggle('gesperrt', !!x);
  if (!x) { sperrdaten.delete(k); k.removeAttribute('aria-disabled'); k.removeAttribute('aria-description'); return; }
  sperrdaten.set(k, x);
  k.setAttribute('aria-disabled', 'true');
  k.setAttribute('aria-description', x.grund);
  k.removeAttribute('title');
  // In Feldern und Auswahllisten hat das Schloss keinen Platz. Dort steht es daneben.
  if (!['INPUT', 'SELECT'].includes(k.tagName)) { const z = symbol('schloss', 16); z.setAttribute('class', 'schlosszeichen'); k.prepend(z); }
}

// Adressen, Dateinamen und Pfade: Ein Trennstrich darin sähe aus, als gehörte er dazu.
export const UNTRENNBAR = /:\/\/|\\|\bwww\.|\S@\S|\.[a-z][a-z0-9]{1,4}(?![\p{L}\d])|\S\/\S+\/|(^|\s)\/\S/iu;

export function el(name, eigenschaften = {}, ...kinder) {
  const e = document.createElement(name);
  // Sonst schreibt der Browser Eingaben in seine Sitzungsdateien auf die Platte, auch aus verschlüsselten Projekten.
  if (name === 'textarea' || name === 'input' || name === 'select') e.setAttribute('autocomplete', 'off');
  if (name === 'textarea' || (name === 'input' && ['text', 'search'].includes(eigenschaften.type || 'text'))) { e.setAttribute('spellcheck', String(rechtschreibung)); e.setAttribute('lang', oberflaechensprache()); }
  let zu = null;
  for (const [k, w] of Object.entries(eigenschaften)) {
    if (w === undefined || w === null || w === false) continue;
    if (k === 'klasse') e.className = w;
    else if (k === 'sperre') zu = w;
    else if (k === 'farbe') e.style.backgroundColor = /^#[0-9a-f]{6}$/i.test(w) ? w : '#52606d';
    else if (k.startsWith('bei')) e.addEventListener(k.slice(3).toLowerCase(), w);
    else if (k === 'value') e.value = w;
    else e.setAttribute(k, w === true ? '' : w);
  }
  const teile = kinder.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false);
  if (teile.some((x) => typeof x === 'string' && UNTRENNBAR.test(x))) e.setAttribute('data-ungetrennt', '');
  e.append(...teile);
  if (zu) sperre(e, zu);
  return e;
}

const FORMEN = {
  tausch: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',
  speichern: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
  ausgabe: 'M12 15V3.5M7.5 8L12 3.5 16.5 8M5 13v7h14v-7',
  laden: 'M12 3.5V15M7.5 10.5L12 15l4.5-4.5M5 15v5h14v-5',
  warnung: 'M12 3.2L2.2 20.2h19.6zM12 9.8v4.4M12 17.2v.1',
  pfeil: 'M6 9.5l6 6 6-6',
  uhr: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 7.5V12l3 2',
  kreis: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 0 0 0-17',
  weiterpfeil: 'M5 12h14M13 6l6 6-6 6',
  datei: 'M6 3h8l4 4v14H6zM14 3v4h4',
  dokument: 'M6 3h8l4 4v14H6zM14 3v4h4M8.8 11h6.4M8.8 14h6.4M8.8 17h4.2',
  code: 'M8.5 6.5L3 12l5.5 5.5M15.5 6.5L21 12l-5.5 5.5',
  link: 'M10 14a4 4 0 0 0 5.7 0l3.6-3.6a4 4 0 0 0-5.7-5.7l-1.4 1.4M14 10a4 4 0 0 0-5.7 0l-3.6 3.6a4 4 0 0 0 5.7 5.7l1.4-1.4',
  info: 'M12 2.5a9.5 9.5 0 1 0 0 19a9.5 9.5 0 0 0 0-19M12 11v6M12 7.2v.2',
  haken: 'M4.5 12.5l5 5 10-11',
  erneut: 'M19 12a7 7 0 1 1-2.6-5.4M17.5 2.5l-.6 4.6-4.6-.6',
  sprechblase: 'M4 4h16v12H11l-5 4v-4H4z',
  ordner: 'M3 5h6l2 3h10v11H3z',
  dateiplus: 'M11 20.5H4.5v-17H13l4.5 4.5v4.5M13 3.5V8h4.5M17.5 15.5v6M14.5 18.5h6',
  oeffnen: 'M7 17L17 7M9 7h8v8',
  verlauf: 'M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.4M3.5 3.6v4.8h4.8M12 7.5V12l3 2.2',
  lupe: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13M15.4 15.4L20.5 20.5',
  kalender: 'M3.5 7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v11.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM3.5 10h17M8 2.8v4M16 2.8v4',
  liste: 'M4 6.5l1.8 1.8L9 5M4 13l1.8 1.8L9 11.5M4 19.5l1.8 1.8L9 18M12.5 7H20M12.5 13.5H20M12.5 20H20',
  fahne: 'M5 21V4M5 4.5h12.5l-2.5 4 2.5 4H5',
  frage: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M9.4 9.4a2.7 2.7 0 1 1 3.7 2.5c-.8.4-1.1.9-1.1 1.7M12 16.8v.1',
  geprueft: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M8 12.3l2.8 2.8L16.3 9.5',
  stift: 'M4 20l1-4.5L16.5 4a2 2 0 0 1 3 3L8 18.6zM14.5 6l3 3',
  archiv: 'M3.5 4.5h17v4h-17zM5 8.5V19.5h14V8.5M9.5 12.5h5',
  muell: 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5',
  kreuz: 'M6 6l12 12M18 6L6 18',
  sonne: 'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7',
  mond: 'M20 14.2A8.3 8.3 0 1 1 9.8 4a6.8 6.8 0 0 0 10.2 10.2z',
  ablauf: 'M3.5 4h7v5h-7zM13.5 15h7v5h-7zM7 9v8.5h6.5M11 15l2.5 2.5L11 20',
  ausgeben: 'M10 4.5H4.5v15h15V14M14 3.5h6.5V10M20.5 3.5L11 13',
  schloss: 'M7 11h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM8 11V8a4 4 0 0 1 8 0v3',
};

// Steht überall, wo ein Ergebnis der KI zurückkommt. lang: beim Einfügen oder Holen, sonst der kurze Satz auf den Seiten danach.
export const kiHinweis = (lang = false, mehr = '') => el('p', { klasse: 'kihinweis', role: 'note' }, symbol('info', 24), el('span', {}, el('b', {}, T('ki-kann-fehler')), ' ', lang ? T('ki-fehler-lang') + ' ' : '', T('ki-fehler-pruef'), mehr ? ' ' + mehr : ''));

// Ein kleiner gelber Hinweis an einem Eintrag. Er sperrt nie etwas.
const hinweisMit = (klasse, inhalt) => el('div', { klasse }, symbol('info', 18), el('span', {}, ...inhalt));
export const gelbhinweis = (...inhalt) => hinweisMit('gelbhinweis', inhalt);
// Derselbe Hinweis mit gelbem Rand: Hier musst du etwas tun.
export const tunhinweis = (...inhalt) => hinweisMit('gelbhinweis tunrand', inhalt);

// Farbpunkt zu einem Status. Das Wort steht immer daneben.
export const farbpunkt = (farbe) => el('span', { klasse: 'farbpunkt s-' + farbe, 'aria-hidden': 'true' });
export const statuswort = (farbe, wort) => el('span', { klasse: 'statuswort' }, farbpunkt(farbe), W(wort));

export function svg(name, eigenschaften, ...kinder) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', name);
  // Zeichen wachsen mit der Schrift.
  for (const [k, w] of Object.entries(eigenschaften)) e.setAttribute(k, name === 'svg' && (k === 'width' || k === 'height') && typeof w === 'number' ? w / 16 + 'rem' : w);
  e.append(...kinder);
  return e;
}

// Das gefüllte Dreieck vor „Fehler“
export const fehlerzeichen = (groesse = 15) => svg('svg', { width: groesse, height: groesse, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': 'true' }, svg('path', { 'fill-rule': 'evenodd', d: 'M12 2L1 21.5h22zM10.9 9h2.2v6.2h-2.2zM10.9 16.8h2.2v2.2h-2.2z' }));

// Ein Strichbild aus eigenen Pfaden, etwas feiner als symbol()
export const strichbild = (groesse, pfade) => svg('svg', { width: groesse, height: groesse, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, ...pfade.map((d) => svg('path', { d })));
export function symbol(name, groesse = 18) {
  return svg('svg', { width: groesse, height: groesse, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': name === 'warnung' ? 2 : 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' },
    svg('path', { d: FORMEN[name] }));
}

// Farbiger Punkt für einen Stand. Das Wort dazu steht immer daneben oder im Namen des Knopfs.
export function punktzeichen(art, groesse) {
  return svg('svg', { class: 'zeichen ' + art, width: groesse, height: groesse, viewBox: '0 0 18 18', 'aria-hidden': 'true' },
    svg('circle', { cx: 9, cy: 9, r: 7.2 }), ...(art === 'gut' && groesse > 16 ? [svg('path', { d: 'M5.6 9.3l2.3 2.3 4.4-4.8' })] : []), ...(art === 'fehl' ? [svg('path', { d: 'M6.2 6.2l5.6 5.6M11.8 6.2l-5.6 5.6' })] : []));
}

// Bilder liegen nur im Speicher. Beim nächsten Aufbau der Seite werden alte Adressen freigegeben.
let bildAdressen = [];
// Nur die Bildarten der App. Aus einer fremden Projektdatei käme sonst jede Art, zum Beispiel eine Webseite.
export const BILDARTEN = /^image\/(png|jpeg|gif|webp|bmp|avif)$/;
export function bildAdresse(bytes, medientyp) {
  const a = URL.createObjectURL(new Blob([bytes], { type: BILDARTEN.test(medientyp) ? medientyp : '' }));
  bildAdressen.push(a);
  return a;
}
export function gibBilderFrei() {
  bildAdressen.forEach((a) => URL.revokeObjectURL(a));
  bildAdressen = [];
}

// Feld, auf das sich Dateien ziehen lassen
export function ablagefeld(klasse, nimm) {
  const f = el('div', { klasse,
    beiDragover: (e) => { e.preventDefault(); f.classList.add('drueber'); },
    beiDragleave: () => f.classList.remove('drueber'),
    beiDrop: (e) => { e.preventDefault(); f.classList.remove('drueber'); nimm([...e.dataTransfer.files]); } });
  return f;
}

// Die eine Ablagefläche der App: Symbol, fette Zeile, was hier hineingehört, darunter „Oder einfügen mit Strg+V.“, rechts der Knopf zum Auswählen.
// fuer: Mehrere Flächen auf der Seite. Dann muss beim Einfügen klar sein, welche gemeint ist.
export function ablageflaeche({ klasse = 'bildfeld', fett, zusatz = '', nimm, knoepfe, fuer = '' }) {
  const f = ablagefeld(klasse + ' ablageflaeche', nimm);
  f.nimmBilder = nimm;
  f.tabIndex = 0;
  f.setAttribute('role', 'group');
  f.setAttribute('aria-label', fuer ? T('neues-bild-fuer', fuer) : fett);
  if (fuer) f.dataset.fuer = fuer;
  f.append(symbol('dateiplus', 38), el('div', { klasse: 'ablagetext' }, el('b', {}, fett), el('span', {}, [T('einfuegen-strg-v'), zusatz].filter(Boolean).join(' '))), el('div', { klasse: 'reihe eng' }, knoepfe));
  return f;
}

export const knopf = (text, tu, klasse = '', mehr = {}) => el('button', { type: 'button', klasse: 'knopf ' + klasse, beiClick: tu, ...mehr }, text);

// Heutiges mit dem Wort „heute“ davor, zum Beispiel „heute, 16:33“
export const zeitpunkt = (zeit) => (new Date(zeit).toDateString() === new Date().toDateString() ? T('heute-uhrzeit', uhrzeit(zeit)) : uhrzeit(zeit));
export const tagesdatum = (zeit) => new Date(zeit).toLocaleDateString(gebiet(), { day: '2-digit', month: '2-digit', year: 'numeric' });
export function uhrzeit(zeit) {
  const d = new Date(zeit);
  const heute = d.toDateString() === new Date().toDateString();
  const u = d.toLocaleTimeString(gebiet(), { hour: '2-digit', minute: '2-digit' });
  return heute ? u : d.toLocaleDateString(gebiet(), { day: '2-digit', month: '2-digit', year: 'numeric' }) + ', ' + u;
}

// Unterer Rand des nutzbaren Fensters. Darunter liegt die Randleiste.
export const unterkante = () => innerHeight - (document.getElementById('fussleiste') || { offsetHeight: 0 }).offsetHeight;

// Freiwillige Beschreibung für Vorleseprogramme und die KI. Fehlt sie, wird nichts erfunden.
export function beschreibungsfeld(id, wert, name, setze) {
  const f = el('input', { type: 'text', id: 'beschreibung-' + id, klasse: 'beschreibung', value: wert || '', maxlength: 500, placeholder: TEXT_BILD.platz, 'aria-label': TEXT_BILD.kopf + ': ' + name, beiInput: () => setze(f.value) });
  return el('label', { klasse: 'beschreibungszeile' }, el('span', { klasse: 'klein' }, TEXT_BILD.kopf), f);
}

export const mehrzahl = (n, eins, viele) => n + ' ' + (n === 1 ? eins : viele);

// Fragt nach einem Text mit mehreren Zeilen. Bei Abbrechen oder Escape kommt null.
// escBehaelt: Escape beendet das Schreiben und behält den Text, verworfen wird nur mit „Abbrechen“.
// zeile: ein einzeiliges Feld. pruefe(text) nennt, was gegen den Text spricht. Dann bleibt das Fenster offen.
export function eingabe({ titel, feld, knopfText, text = '', escBehaelt = false, zeile = false, platzhalter = '', nachsatz = '', pruefe = () => null }) {
  return new Promise((gut) => {
    let wert = null;
    const fehler = el('p', { klasse: 'fehlertext', id: 'eingabefehler', role: 'alert' });
    const f = zeile ? el('input', { type: 'text', maxlength: Math.max(120, text.length), value: text, placeholder: platzhalter || null, autocomplete: 'off', 'aria-describedby': 'eingabefehler', beiInput: () => { fehler.textContent = ''; } }) : el('textarea', { klasse: 'niedrig', rows: 3, maxlength: Math.max(500, text.length), value: text,
      beiKeydown: (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); f.form.requestSubmit(); } } });
    const d = el('dialog', { 'aria-labelledby': 'eingabetitel' }, el('h2', { id: 'eingabetitel' }, titel),
      el('form', { klasse: 'stapel', beiSubmit: (e) => { e.preventDefault(); const grund = pruefe(f.value); if (grund) { fehler.textContent = grund; f.focus(); return; } wert = f.value; d.close(); } }, el('label', { klasse: 'feld' }, el('b', {}, feld), f), nachsatz ? el('p', {}, nachsatz) : null, zeile ? fehler : el('p', { klasse: 'klein' }, T('enter-beginnt-eine-neue')),
        el('div', { klasse: 'reihe' }, el('button', { type: 'submit', klasse: 'knopf blau' }, knopfText), knopf(T('abbrechen'), () => d.close()))));
    d.addEventListener('cancel', () => { if (escBehaelt) wert = f.value; });
    d.addEventListener('close', () => { d.remove(); gut(wert); });
    document.body.append(d);
    d.showModal();
    f.focus();
  });
}

// Fenster mit mehreren Feldern. felder: { id, name, platz, hoch, wahl: [[wert, text]] }. Das erste Feld ist Pflicht. Bei Abbrechen oder Escape kommt null.
export function formular({ titel, felder, knopfText, nachsatz = '', fehlt, pruefe = () => null }) {
  return new Promise((gut) => {
    let wert = null;
    const werte = Object.fromEntries(felder.map((f) => [f.id, f.wahl ? f.wahl[0][0] : '']));
    const fehler = el('p', { klasse: 'fehlertext', id: 'formularfehler', role: 'alert' });
    const zeilen = felder.map((f, i) => {
      if (f.wahl) {
        const knoepfe = f.wahl.map(([w, text]) => el('button', { type: 'button', 'aria-pressed': String(werte[f.id] === w), beiClick: () => { werte[f.id] = w; knoepfe.forEach((k, n) => k.setAttribute('aria-pressed', String(f.wahl[n][0] === w))); } }, text));
        return el('div', { klasse: 'feld', role: 'group', 'aria-label': f.name }, el('b', {}, f.name), el('div', { klasse: 'umschalter' }, knoepfe));
      }
      const x = el(f.hoch ? 'textarea' : 'input', { type: f.hoch ? null : 'text', rows: f.hoch ? 2 : null, id: 'formular-' + f.id, placeholder: f.platz || null, maxlength: f.hoch ? 4000 : 200, autocomplete: 'off', 'aria-describedby': i ? null : 'formularfehler', beiInput: () => { werte[f.id] = x.value; fehler.textContent = ''; } });
      return el('label', { klasse: 'feld' }, el('b', {}, f.name), x);
    });
    const erstes = zeilen[0].querySelector('input, textarea');
    const d = el('dialog', { 'aria-labelledby': 'formulartitel' }, el('h2', { id: 'formulartitel' }, titel),
      el('form', { klasse: 'stapel', novalidate: true, beiSubmit: (e) => { e.preventDefault(); const grund = werte[felder[0].id].trim() ? pruefe(werte) : fehlt; if (grund) { fehler.textContent = grund; erstes.focus(); return; } wert = werte; d.close(); } }, zeilen, fehler, nachsatz ? el('p', {}, nachsatz) : null,
        el('div', { klasse: 'reihe' }, el('button', { type: 'submit', klasse: 'knopf blau' }, knopfText), knopf(T('abbrechen'), () => d.close()))));
    d.addEventListener('close', () => { d.remove(); gut(wert); });
    document.body.append(d);
    d.showModal();
    erstes.focus();
  });
}

// Liefert zu einem Titel die Lösung aus dem Handbuch. Wird beim Start gesetzt, damit dieses Modul das Handbuch nicht kennt.
let loesungZu = () => null;
let kapitelZu = () => null;
export const setzeDialoghilfe = (f, k) => { loesungZu = f; kapitelZu = k; };
export const kapitelhilfe = (id) => kapitelZu(id);

// Fragt nach und liefert den Wert des gedrückten Knopfs, bei Escape null.
export function frage({ titel, text = [], punkte = [], nachsatz = '', knoepfe = [{ text: T('schliessen'), wert: null }] }) {
  return beimNutzerIst(() => new Promise((gut) => {
    let wert = null;
    const d = el('dialog', { 'aria-labelledby': 'dialogtitel' },
      el('h2', { id: 'dialogtitel' }, titel),
      [text].flat().map((t) => (t instanceof Element ? t : el('p', {}, t))),
      punkte.length ? el('ul', { klasse: 'fundliste', tabindex: '0' }, punkte.map((p) => el('li', {}, el('b', {}, p.stelle), el('br'), p.text))) : null,
      loesungZu([titel, ...punkte.map((p) => p.text)]),
      el('div', { klasse: 'reihe' }, knoepfe.map((k) => knopf(k.text, () => { wert = k.wert; d.close(); }, k.klasse || ''))), nachsatz ? el('p', { klasse: 'neben' }, nachsatz) : null);
    d.addEventListener('close', () => { d.remove(); gut(wert); });
    document.body.append(d);
    d.showModal();
  }));
}
// Teilt einen Satz an den Wörtern, die ein Schild bekommen: gelb mit Zeichen für „ganz neuen“, grün ohne Zeichen für „denselben“.
// Der Text bleibt, wie er ist. Die Großbuchstaben macht die Gestaltung.
const achtungsdreieck = () => svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { d: 'M12 2.6L1.6 20.8h20.8z', fill: '#000000', stroke: '#000000', 'stroke-width': 2, 'stroke-linejoin': 'round' }), svg('path', { d: 'M12 9v5.4M12 17.4v.2', fill: 'none', stroke: '#ffd21f', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
export function beschildert(satz) {
  const neu = T('schild-neu').split('|');
  const alle = [...neu, ...T('schild-derselbe').split('|')];
  return satz.split(new RegExp('(' + alle.join('|') + ')')).filter(Boolean).map((x) => (neu.includes(x) ? el('span', { klasse: 'chatschild neuer' }, achtungsdreieck(), x) : alle.includes(x) ? el('span', { klasse: 'chatschild derselbe' }, x) : x));
}
// Namen von Dateien und Ordnern, die der Nutzer finden muss, fallen auf: beim Agenten in dessen Farbe, beim Chat in der des Chats.
export const dateiwort = (name, agent) => el('span', { klasse: 'dateiwort', 'data-wer': agent ? 'agent' : 'chat' }, name);
// Ein Satz aus den Texten, in dem die Namen hervorgehoben sind. Die Anführungszeichen darum entfallen dann.
export function mitDatei(schluessel, agent, ...namen) {
  const teile = T(schluessel, ...namen.map((n, i) => (n === '' ? '' : '\uE000' + i + '\uE000'))).split(/[„“]?\uE000(\d+)\uE000[“”]?/);
  return teile.map((x, i) => (i % 2 ? dateiwort(namen[Number(x)], agent) : x)).filter((x) => x !== '');
}
