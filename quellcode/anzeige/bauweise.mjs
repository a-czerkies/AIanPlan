// „Wie soll gebaut werden?“: Etappe für Etappe oder im Schnellmodus. Die App fragt, nicht die KI.
import { T } from '../logik/sprache.mjs';
import { el, knopf, symbol } from './bau.mjs';
import { zuStelle } from './sperre.mjs';
import { bauwahlMoeglich, etappenVon, schnellFrage, schnellGewaehlt, vieleEtappen } from '../logik/plan.mjs';

// Beide Farben stehen immer da. Gewählt ist, was den kräftigen Rand und „✓ Ausgewählt“ hat.
function bauweisekarte(art, an, tun, titel, was, anfaenger, vorne, danach, dazu) {
  return el('button', { type: 'button', id: 'bauweise-' + art, klasse: 'bauweise b-' + art, 'aria-pressed': String(an), beiClick: () => tun.waehleBauweise(art) },
    el('b', { klasse: 'bauweisename' }, titel), el('span', {}, was), anfaenger ? el('b', { klasse: 'bauweiseblau' }, anfaenger) : null, el('span', {}, el('b', {}, vorne), ' ', danach), dazu ? el('span', {}, dazu) : null,
    el('span', { klasse: 'bauweiseblau' }, el('b', {}, T('ki-kann-fehler')), ' ', T('ki-kann-fehler-satz')), an ? el('b', { klasse: 'bauweisean' }, symbol('haken', 18), T('ausgewaehlt-2')) : null);
}

// Die zwei Karten und, wenn der Plan für den Schnellmodus lang ist, die Rückfrage. Steht die Wahl fest, kommt nichts.
export function bauweisewahl(d, tun) {
  if (!bauwahlMoeglich(d)) return null;
  const schnell = schnellGewaehlt(d);
  return [el('div', { klasse: 'feld', role: 'group', id: 'bauweise', 'aria-label': T('wie-soll-gebaut-werden') },
    el('div', { klasse: 'reihe bauweisekopf' }, el('h2', {}, T('wie-soll-gebaut-werden')), vieleEtappen(d) ? el('span', { klasse: 'bauweiseschild', id: 'vieleetappen' }, T('schnell-mehr-als-4')) : null),
    el('div', { klasse: 'ortreihe' }, bauweisekarte('etappen', !schnell, tun, T('bauweise-etappen'), T('bauweise-etappen-was'), '', T('bauweise-etappen-gut'), T('bauweise-etappen-dafuer')),
      bauweisekarte('schnell', schnell, tun, T('bauweise-schnell'), T('bauweise-schnell-was'), T('gut-fuer-anfaenger'), T('bauweise-schnell-gut'), T('bauweise-schnell-dafuer'), T('bauweise-schnell-agent')))),
  schnellFrage(d) ? el('section', { klasse: 'karte gelbkarte tunrand', id: 'schnellfrage', tabindex: '-1', 'aria-labelledby': 'schnellfragetitel' }, el('h2', { id: 'schnellfragetitel' }, T('schnell-viel', etappenVon(d).length)), el('p', {}, T('schnell-viel-rat')),
    el('p', {}, el('b', {}, T('schnell-viel-chat')), ' ', T('schnell-viel-chat-satz')),
    el('div', { klasse: 'reihe eng' }, knopf(T('etappen-bauen-knopf'), () => tun.waehleBauweise('etappen'), 'hoch bauweiseknopf b-etappen', { id: 'dochetappen' }), knopf(T('trotzdem-schnell'), () => tun.waehleBauweise('schnell', true), 'hoch bauweiseknopf b-schnell', { id: 'trotzdemschnell' }))) : null];
}
// Bis zur Entscheidung ist das Holen gesperrt. daneben: Der Grund steht sichtbar neben dem Knopf.
export const bauweisesperre = (d) => (schnellFrage(d) ? { grund: T('entscheide-zuerst'), daneben: true, ausweg: zuStelle(T('zur-auswahl'), '#schnellfrage') } : null);
