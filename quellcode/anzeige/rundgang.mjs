// Der kurze Rundgang im ersten Projekt: Er zeigt nur, was wo ist.
import { T } from '../logik/sprache.mjs';
import { el, knopf } from './bau.mjs';

// Je Station: was hell umrandet ist, Überschrift und ein bis zwei Sätze
const stationen = (ohneKi, pm) => [
  ['.projektwahl', T('gang-1'), T('gang-1-satz')],
  ['.reiter', T('gang-2'), pm ? T('gang-2-satz-pm') : T('gang-2-satz')],
  ['.reiter', T('gang-reiter'), T('gang-reiter-satz')],
  ['#projektstand, #naechstes', T('gang-3'), pm ? T('gang-3-satz-pm') : T('gang-3-satz')],
  ['.punkte', T('gang-4'), T('gang-4-satz')],
  ['#suche, .suchplatz, #verlaufknopf', T('gang-5'), T('gang-5-satz')],
  ['#zuProjekten, #zurausgabe', ohneKi ? T('gang-6-ohne') : T('gang-6'), ohneKi ? T('gang-6-satz-ohne') : pm ? T('gang-6-satz-pm') : T('gang-6-satz')],
  ['.kischalter, #ablaufknopf, #infoknopf, #anzeige', T('gang-7'), T('gang-7-satz')],
  ['#diskette', T('gang-8'), T('gang-8-satz')],
  ['#vollbild, .sprachwahl, #barrierefrei', T('gang-9'), T('gang-9-satz')],
];
const sichtbare = (wo) => [...document.querySelectorAll(wo)].filter((x) => !x.closest('dialog') && x.getClientRects().length);
const GANGRAND = 7;

// Der Rahmen um alles, was zur Station gehört, höchstens so groß wie das Fenster
function rahmenUm(teile) {
  const r = teile.map((x) => x.getBoundingClientRect());
  const [links, oben, rechts, unten] = [Math.min(...r.map((x) => x.left)), Math.min(...r.map((x) => x.top)), Math.max(...r.map((x) => x.right)), Math.max(...r.map((x) => x.bottom))];
  const [l, o] = [Math.max(4, links - GANGRAND), Math.max(4, oben - GANGRAND)];
  return { left: l, top: o, right: Math.max(l + 20, Math.min(innerWidth - 4, rechts + GANGRAND)), bottom: Math.max(o + 20, Math.min(innerHeight - 4, unten + GANGRAND)) };
}

export function starteRundgang(ohneKi, pm, danach) {
  const alt = document.getElementById('rundgang');
  if (alt) alt.close();
  // Was es auf diesem Bildschirm nicht gibt, wird nicht gezeigt und nicht mitgezählt.
  const liste = stationen(ohneKi, pm).filter(([wo]) => sichtbare(wo).length);
  if (!liste.length) return;
  let i = 0;
  const licht = el('div', { klasse: 'ganglicht', 'aria-hidden': 'true' });
  const kasten = el('div', { klasse: 'gangkasten' });
  const d = el('dialog', { klasse: 'rundgang', id: 'rundgang', 'aria-labelledby': 'gangtitel', 'aria-describedby': 'gangtext' }, licht, kasten);
  const richte = () => {
    const teile = sichtbare(liste[i][0]);
    if (!teile.length) return;
    const z = rahmenUm(teile);
    Object.assign(licht.style, { left: z.left + 'px', top: z.top + 'px', width: z.right - z.left + 'px', height: z.bottom - z.top + 'px' });
    const { width: b, height: h } = kasten.getBoundingClientRect();
    const [x, y] = [Math.max(12, Math.min(innerWidth - b - 12, z.left + (z.right - z.left) / 2 - b / 2)), Math.max(12, Math.min(innerHeight - h - 12, z.top))];
    // Am liebsten darunter, sonst darüber oder daneben. Ist nirgends Platz, unten im Bild.
    const platz = [[x, z.bottom + 14], [x, z.top - h - 14], [z.left - b - 14, y], [z.right + 14, y]].find(([l, o]) => l >= 8 && o >= 8 && l + b <= innerWidth - 8 && o + h <= innerHeight - 8) || [x, Math.max(8, innerHeight - h - 12)];
    Object.assign(kasten.style, { left: platz[0] + 'px', top: platz[1] + 'px' });
  };
  const zeige = (n) => {
    i = n;
    const [wo, titel, text] = liste[i];
    // Die Leiste unten rückt für ihre Station ein Stück hoch, sonst läge der Rahmen auf den Knöpfen.
    document.documentElement.toggleAttribute('data-gangunten', wo.includes('#barrierefrei'));
    const letzte = i === liste.length - 1;
    kasten.replaceChildren(el('b', { klasse: 'gangzahl' }, T('gang-von', i + 1, liste.length)), el('h2', { id: 'gangtitel', tabindex: '-1' }, titel), el('p', { id: 'gangtext' }, text),
      el('div', { klasse: 'reihe eng' }, knopf(letzte ? T('fertig') : T('weiter') + ' →', () => (letzte ? d.close() : zeige(i + 1)), 'blau', { id: 'gangweiter' }), i ? knopf('← ' + T('zurueck'), () => zeige(i - 1), '', { id: 'gangzurueck' }) : null, letzte ? null : knopf(T('rundgang-beenden'), () => d.close(), 'verweis', { id: 'gangende' })));
    const teile = sichtbare(wo);
    if (teile.length) teile[0].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    richte();
    // Die Überschrift bekommt den Fokus, damit Vorlesehilfen jede Station vorlesen. Die Eingabetaste führt weiter.
    document.getElementById('gangtitel').focus({ preventScroll: true });
  };
  kasten.addEventListener('keydown', (e) => { if ((e.key === 'Enter' && e.target.id === 'gangtitel') || e.key === 'ArrowRight') { e.preventDefault(); document.getElementById('gangweiter').click(); } else if (e.key === 'ArrowLeft' && i) { e.preventDefault(); zeige(i - 1); } });
  d.richte = richte;
  addEventListener('resize', richte);
  d.addEventListener('close', () => { document.documentElement.removeAttribute('data-gangunten'); removeEventListener('resize', richte); d.remove(); danach(); });
  document.body.append(d);
  d.showModal();
  zeige(0);
}
