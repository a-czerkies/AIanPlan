// Dauert etwas länger als eine halbe Sekunde, steht dort, wo der Knopf war, ein Kasten.
// Solange der Nutzer selbst an der Reihe ist (Ordner wählen, Frage beantworten), steht nichts da.
import { T } from '../logik/sprache.mjs';

const MOMENT_NACH = 500;
let gedrueckterKnopf = null;
// Ein entfernter Knopf hielte sonst die ganze alte Seite mit ihren Projektdaten fest.
export const vergissKnopf = () => { gedrueckterKnopf = null; };
let momentLauf = null;
let momentWecker = 0;
let momentGezeigt = null;
let momentBeimNutzer = 0;

if (typeof document !== 'undefined') document.addEventListener('click', (e) => { gedrueckterKnopf = e.target instanceof Element ? e.target.closest('button') : null; }, true);

function verbergeMoment() {
  clearTimeout(momentWecker);
  if (!momentGezeigt) return;
  const { knopf, kasten, fokus } = momentGezeigt;
  momentGezeigt = null;
  kasten.remove();
  if (!knopf) return;
  knopf.hidden = false;
  if (fokus && (document.activeElement === document.body || !document.activeElement)) knopf.focus({ preventScroll: true });
}

function teil(name, klasse, text = '') {
  const e = document.createElement(name);
  e.className = klasse;
  if (text) e.textContent = text;
  return e;
}

function zeigeMoment() {
  if (!momentLauf || momentBeimNutzer) return;
  if (document.querySelector('dialog[open]') && !(momentLauf.knopf && momentLauf.knopf.closest('dialog[open]'))) return stelleMoment();
  // Wurde die Seite inzwischen neu gezeichnet, steht derselbe Knopf unter seiner Kennung.
  const da = momentLauf.knopf && (momentLauf.knopf.isConnected ? momentLauf.knopf : momentLauf.knopf.id ? document.getElementById(momentLauf.knopf.id) : null);
  const knopf = da && da.classList.contains('knopf') && da.offsetParent ? da : null;
  const wort = momentLauf.wort().replace(/\s*…$/, '');
  const kasten = teil('div', 'momentkasten' + (knopf ? '' : ' schwebt'));
  const zeile = teil('p', 'momenttitel', wort);
  const punkte = teil('span', 'momentpunkte');
  punkte.setAttribute('aria-hidden', 'true');
  punkte.append(teil('i', ''), teil('i', ''), teil('i', ''));
  zeile.append(punkte);
  const balken = teil('div', 'momentbalken');
  balken.setAttribute('role', 'progressbar');
  balken.setAttribute('aria-label', wort);
  balken.append(teil('div', ''));
  // Vorleseprogramme hören es einmal. Die Zahl darunter ändert sich ständig und wird deshalb nicht gemeldet.
  const ansage = teil('p', 'nurfuervorlesen', wort + '. ' + T('kann-moment-dauern'));
  ansage.setAttribute('role', 'status');
  kasten.append(zeile, balken, teil('p', 'momentsatz'), ansage);
  momentGezeigt = { knopf, kasten, fokus: !!knopf && document.activeElement === knopf };
  zeigeMomentstand();
  if (!knopf) { document.body.append(kasten); return; }
  (knopf.closest('.reihe') || knopf).after(kasten);
  knopf.hidden = true;
}

function zeigeMomentstand() {
  if (!momentGezeigt || !momentLauf) return;
  const { kasten } = momentGezeigt;
  const { stand } = momentLauf;
  const balken = kasten.querySelector('.momentbalken');
  balken.hidden = !stand;
  kasten.querySelector('.momentsatz').textContent = [stand ? T('n-von-n-dateien', stand.fertig, stand.gesamt) : '', T('kann-moment-dauern')].filter(Boolean).join(' ');
  if (!stand) return;
  balken.firstChild.style.width = Math.round((stand.fertig / stand.gesamt) * 100) + '%';
  for (const [k, w] of [['min', 0], ['max', stand.gesamt], ['now', stand.fertig]]) balken.setAttribute('aria-value' + k, w);
}
// Wie viele Dateien schon fertig sind. Ohne diese Angabe zeigt der Kasten weder Balken noch Zahl.
export function setzeMomentstand(fertig, gesamt) {
  if (!momentLauf || gesamt < 2) return;
  momentLauf.stand = { fertig, gesamt };
  zeigeMomentstand();
}

function stelleMoment() { clearTimeout(momentWecker); momentWecker = setTimeout(zeigeMoment, MOMENT_NACH); }

// wort: Funktion, zum Beispiel () => T('ordner-wird-erstellt'). Liefert die Funktion zum Beenden.
export function beginneMoment(wort) {
  if (momentLauf) return () => {};
  const meins = { knopf: gedrueckterKnopf, wort };
  momentLauf = meins;
  stelleMoment();
  return () => { if (momentLauf === meins) { verbergeMoment(); momentLauf = null; } };
}
export const waehrend = async (wort, tu) => { const ende = beginneMoment(wort); try { return await tu(); } finally { ende(); } };

// Was darin läuft, wartet auf den Nutzer. Danach zählt die halbe Sekunde neu.
export async function beimNutzerIst(tu) {
  momentBeimNutzer += 1;
  verbergeMoment();
  try { return await tu(); } finally { momentBeimNutzer -= 1; if (momentLauf && !momentBeimNutzer) stelleMoment(); }
}
