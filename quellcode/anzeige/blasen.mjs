// Blasen an einer Stelle: „Zeig mir, wo“ aus der Hilfe und der Hinweis am KI-Schalter. Immer nur eine, und nie über einem Feld, in das man schreibt.
import { T } from '../logik/sprache.mjs';
import { el, knopf, unterkante } from './bau.mjs';
import { TEXT_HILFE } from './texte.mjs';

const ueberdeckt = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

// Sucht einen Platz neben dem Ziel, der kein Eingabefeld und keinen Knopf des Ziels verdeckt.
// nah: dicht am Ziel, auch über gewöhnlichem Text
function platziere(blase, ziel, nah = false) {
  const z = ziel.getBoundingClientRect();
  const { width: b, height: h } = blase.getBoundingClientRect();
  // Neben der offenen Hilfe bleibt ein Hinweis zur Arbeit auch über der Arbeit.
  const hilfe = document.documentElement.dataset.hilfe === 'neben' && ziel.closest('.flaeche') ? document.getElementById('hilfe') : null;
  const [B, H] = [hilfe ? hilfe.getBoundingClientRect().left : document.documentElement.clientWidth, unterkante()];
  const quer = Math.min(Math.max(12, z.left), B - b - 12);
  const hoch = Math.min(Math.max(12, z.top), H - h - 12);
  const moeglich = [[z.left - b - 14, hoch], [z.right + 14, hoch], [quer, z.bottom + 12], [quer, z.top - h - 12], [12, H - h - 12], [B - b - 12, H - h - 12]];
  const felder = [z, ...[...document.querySelectorAll('main textarea, main input:not([type=checkbox]), .punkte input')].map((f) => f.getBoundingClientRect())];
  // Am liebsten auch neben Knöpfen, Links und Hinweisen. Geht das nicht, genügt es, kein Feld zu verdecken.
  const knoepfe = [...document.querySelectorAll('main button, main a, main summary, .hinweis')].map((f) => f.getBoundingClientRect());
  const ganz = [...document.querySelectorAll('header, .warnplatz, .reiterleiste, .weg')].map((f) => f.getBoundingClientRect());
  for (const raum of document.querySelectorAll('main, .punkte')) for (const w = document.createTreeWalker(raum, NodeFilter.SHOW_TEXT); w.nextNode();) { if (!w.currentNode.data.trim()) continue; const r = document.createRange(); r.selectNodeContents(w.currentNode); ganz.push(...r.getClientRects()); }
  // Alle Plätze im Raster, der nächste zum Ziel zuerst
  const raster = [];
  for (let y = 12; y + h <= H - 12; y += 24) for (let x = 12; x + b <= B - 12; x += 48) raster.push([x, y]);
  const weg = ([x, y]) => Math.hypot(Math.max(z.left - x - b, x - z.right, 0), Math.max(z.top - y - h, y - z.bottom, 0));
  raster.sort((p, q) => weg(p) - weg(q));
  // Ist nirgends alles frei, dann dort, wo am wenigsten Text verdeckt wird
  const verdeckt = ([x, y]) => ganz.reduce((s, f) => s + Math.max(0, Math.min(f.right, x + b) - Math.max(f.left, x)) * Math.max(0, Math.min(f.bottom, y + h) - Math.max(f.top, y)), 0);
  const wenigste = (l) => l.map((p) => ({ p, v: verdeckt(p) })).sort((p, q) => p.v - q.v).map((x) => x.p)[0];
  const passt = (weg) => ([x, y]) => x >= 8 && y >= 8 && x + b <= B - 8 && y + h <= H - 8 && !weg.some((f) => ueberdeckt({ left: x, top: y, right: x + b, bottom: y + h }, f));
  // Bei „Zeig mir, wo“ zählen Nähe und wenig verdeckter Text zusammen. Warnungen bleiben immer frei.
  const warnung = [...document.querySelectorAll('.achtungstext, main h1, main h2')].map((f) => f.getBoundingClientRect());
  const dicht = (plaetze) => plaetze.map((p) => ({ p, v: weg(p) + verdeckt(p) / 60 })).sort((p, q) => p.v - q.v).map((x) => x.p)[0];
  const plaetze = [...moeglich.slice(0, 4), ...raster];
  const frei = (nah && (dicht(plaetze.filter(passt([...felder, ...knoepfe, ...warnung]))) || dicht(plaetze.filter(passt([...felder, ...knoepfe]))))) || [...moeglich, ...raster].find(passt([...felder, ...knoepfe, ...ganz])) || wenigste(raster.filter(passt([...felder, ...knoepfe, ...[...document.querySelectorAll('.achtungstext')].map((f) => f.getBoundingClientRect())]))) || moeglich.find(passt(felder));
  blase.classList.toggle('imfluss', !frei);
  if (frei) Object.assign(blase.style, { left: frei[0] + 'px', top: frei[1] + 'px' });
  else { blase.style.left = ''; blase.style.top = ''; const m = document.querySelector('main'); if (m && blase.parentElement !== m) m.prepend(blase); }
}

// „Zeig mir, wo“: eine Blase an einer Stelle. Sie löst nichts aus. dazu: [Wort, Tu] für einen zweiten Knopf
export function stelleBlase(ziel, titel, text, dazu = null) {
  const alt = document.getElementById('blase');
  if (alt) alt.schliesse();
  ziel.scrollIntoView({ block: 'center', inline: 'nearest' });
  // Die Wegleiste rollt ein Stück mit hinaus. Dann ganz nach oben.
  if (ziel.getBoundingClientRect().top < 0) for (let x = ziel.parentElement; x; x = x.parentElement) x.scrollTop = 0;
  ziel.classList.add('gezeigt');
  const weg = () => { blase.remove(); ziel.classList.remove('gezeigt'); };
  const zu = () => { weg(); if (ziel.isConnected && ziel.matches('button, input, textarea, [tabindex]')) ziel.focus({ preventScroll: true }); };
  const blase = el('section', { klasse: 'blase', id: 'blase', role: 'region', 'aria-label': titel }, el('b', {}, titel), el('p', { 'aria-live': 'polite' }, text),
    el('div', { klasse: 'reihe' }, el('button', { type: 'button', id: 'blaseweiter', klasse: 'blasenknopf', beiClick: zu }, TEXT_HILFE.verstanden), dazu ? el('button', { type: 'button', klasse: 'blasenlink', beiClick: () => { weg(); dazu[1](); } }, dazu[0]) : null));
  blase.schliesse = zu;
  document.body.append(blase);
  platziere(blase, ziel, true);
  blase.richte = () => { if (ziel.isConnected) platziere(blase, ziel, true); else weg(); };
  document.getElementById('blaseweiter').focus({ preventScroll: true });
}

// Unter dem Schalter „Ohne KI / Mit KI“, einmal nach dem Anlegen eines Projekts
export function zeigeKiblase(ziel, mitKi, danach) {
  if (!ziel) return;
  const zu = () => { blase.remove(); danach(); const f = ziel.isConnected && ziel.querySelector('[aria-pressed="true"]'); if (f) f.focus({ preventScroll: true }); };
  const blase = el('section', { klasse: 'kiblase' + (mitKi ? ' an' : ''), id: 'blase', role: 'region', 'aria-label': mitKi ? T('ki-ist-an') : T('ki-ist-aus') }, el('b', {}, mitKi ? T('ki-ist-an') : T('ki-ist-aus')),
    el('p', {}, mitKi ? T('ki-ist-an-satz') : T('ki-ist-aus-satz')), el('p', {}, T('hier-oben-kannst-du') + ' ', el('b', {}, T('jederzeit-umschalten')), '. ' + T('es-geht-nichts-verloren')),
    el('div', { klasse: 'reihe' }, el('button', { type: 'button', id: 'blaseweiter', klasse: 'knopf blau', beiClick: zu }, T('verstanden'))));
  blase.schliesse = zu;
  document.body.append(blase);
  // Der Pfeil zeigt auf die gewählte Hälfte des Schalters.
  blase.richte = () => {
    const [z, k] = [ziel.getBoundingClientRect(), ziel.querySelector('[aria-pressed="true"]').getBoundingClientRect()];
    const links = Math.max(12, Math.min(z.right, innerWidth - 12) - blase.offsetWidth);
    Object.assign(blase.style, { left: links + 'px', top: z.bottom + 18 + 'px' });
    blase.style.setProperty('--pfeil', Math.max(14, Math.min(blase.offsetWidth - 40, k.left + k.width / 2 - links - 12)) + 'px');
  };
  blase.richte();
}
