// Gesperrte Knöpfe und Haken: blass mit Schloss. Den Grund zeigt ein kleines Fenster, dazu den Ausweg, wenn es einen gibt.
// Der Knopf bleibt anwählbar (aria-disabled statt disabled), sonst käme niemand mit Tastatur oder Finger an den Grund.
import { T } from '../logik/sprache.mjs';
import { el, sperrdaten, symbol, unterkante } from './bau.mjs';

const NACHLAUF = 350;
let sperrfenster = null;
let nachlauf = 0;
let ruhig = false;

export function schliesseSperre() {
  clearTimeout(nachlauf);
  if (!sperrfenster) return;
  const { raum } = sperrfenster;
  sperrfenster = null;
  raum.remove();
}

const baldZu = () => { clearTimeout(nachlauf); nachlauf = setTimeout(schliesseSperre, NACHLAUF); };
const bleibOffen = () => clearTimeout(nachlauf);

function legeSperre(raum, k, maus) {
  const z = k.getBoundingClientRect();
  const { width: b, height: h } = raum.getBoundingClientRect();
  const [x, unten, oben] = maus ? [maus.x - 12, maus.y + 20, maus.y - 12] : [z.left, z.bottom + 6, z.top - 6];
  const y = unten + h <= unterkante() - 4 ? unten : Math.max(4, oben - h);
  Object.assign(raum.style, { left: Math.max(8, Math.min(x, document.documentElement.clientWidth - b - 8)) + 'px', top: y + 'px' });
}

function zeigeSperre(k, maus) {
  clearTimeout(nachlauf);
  if (sperrfenster && sperrfenster.k === k) return;
  schliesseSperre();
  const s = sperrdaten.get(k);
  if (!s) return;
  const raum = el('div', { klasse: 'sperrfenster', id: 'sperrfenster', role: 'status', popover: 'manual', beiPointerenter: bleibOffen, beiPointerleave: baldZu,
    beiFocusout: (e) => { if (!raum.contains(e.relatedTarget) && e.relatedTarget !== k) baldZu(); }, beiFocusin: bleibOffen },
  el('p', {}, symbol('schloss', 18), el('span', {}, s.grund)), s.ausweg ? el('button', { type: 'button', id: 'sperrausweg', klasse: 'knopf', beiClick: () => { schliesseSperre(); s.ausweg[1](); } }, s.ausweg[0]) : null);
  sperrfenster = { k, raum };
  // Gleich hinter dem Knopf, damit die Tabulatortaste vom Knopf zum Ausweg führt. In der obersten Ebene schneidet es nichts ab.
  (k.closest('label') || k).after(raum);
  if (raum.showPopover) raum.showPopover();
  legeSperre(raum, k, maus);
}

const zuSperre = (e) => { const k = e.target instanceof Element && e.target.closest('[aria-disabled="true"], .mitsperre'); return !k ? null : k.matches('.mitsperre') ? k.querySelector('[aria-disabled="true"]') : k; };

export function starteSperren() {
  // Vor allen anderen: Ein gesperrter Knopf löst nichts aus, er erklärt sich.
  addEventListener('click', (e) => { const k = zuSperre(e); if (!k || !sperrdaten.has(k)) return; e.preventDefault(); e.stopImmediatePropagation(); if (sperrfenster && sperrfenster.k !== k) schliesseSperre(); zeigeSperre(k, null); }, true);
  // Eine Auswahlliste öffnet sich schon beim Drücken der Maustaste und lässt sich mit Tasten verstellen.
  const gesperrteListe = (e) => { const k = e.target instanceof Element && e.target.closest('select[aria-disabled="true"]'); return k && sperrdaten.has(k) ? k : null; };
  addEventListener('mousedown', (e) => { const k = gesperrteListe(e); if (k) { e.preventDefault(); k.focus({ preventScroll: true }); } }, true);
  addEventListener('keydown', (e) => { const k = gesperrteListe(e); if (!k || ['Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key) || ((e.ctrlKey || e.metaKey) && e.key.length === 1 && e.key !== ' ')) return; e.preventDefault(); if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) zeigeSperre(k, null); }, true);
  addEventListener('pointerover', (e) => { if (e.pointerType === 'touch') return; const k = zuSperre(e); if (k && sperrdaten.has(k)) zeigeSperre(k, { x: e.clientX, y: e.clientY }); });
  addEventListener('pointerout', (e) => { const k = zuSperre(e); if (k && sperrfenster && sperrfenster.k === k && !(e.relatedTarget instanceof Element && zuSperre({ target: e.relatedTarget }) === k)) baldZu(); });
  addEventListener('focusin', (e) => { const k = zuSperre(e); if (k && sperrdaten.has(k) && !ruhig && e.target.matches(':focus-visible')) zeigeSperre(k, null); });
  addEventListener('focusout', (e) => { if (sperrfenster && zuSperre(e) === sperrfenster.k && !(e.relatedTarget && sperrfenster.raum.contains(e.relatedTarget))) baldZu(); });
  addEventListener('pointerdown', (e) => { if (sperrfenster && !sperrfenster.raum.contains(e.target) && zuSperre(e) !== sperrfenster.k) schliesseSperre(); });
  // Wer mit der Tastatur auf dem Knopf steht, behält das Fenster. Es wandert mit.
  addEventListener('scroll', (e) => { if (!sperrfenster || (e.target instanceof Element && sperrfenster.raum.contains(e.target))) return; const { k, raum } = sperrfenster; if (k === document.activeElement || raum.contains(document.activeElement)) legeSperre(raum, k, null); else schliesseSperre(); }, { capture: true, passive: true });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !sperrfenster) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const { k, raum } = sperrfenster;
    const drin = raum.contains(document.activeElement);
    schliesseSperre();
    // Der zurückgesetzte Fokus soll das Fenster nicht gleich wieder öffnen.
    if (drin) { ruhig = true; k.focus(); ruhig = false; }
  }, true);
}

// Ausweg, der nur zu einer Stelle auf derselben Seite führt
export const zuStelle = (text, wo) => [text, () => { const f = document.querySelector(wo); if (f) { f.scrollIntoView({ block: 'center' }); f.focus({ preventScroll: true }); } }];
