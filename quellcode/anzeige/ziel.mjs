// Wohin ein Knopf führt, als kurze Angabe. Im geführten Modus ist er orange, wenn er genau dorthin führt, wohin auch die Führung führt.
import { PRUEFEN, ENTWUERFE, naechsterSchritt, nachPunkt, offenePunkte, wegVon } from '../logik/weg.mjs';
import { antwortDa, durchgangsstand } from '../logik/durchgang.mjs';
import { etappenVon } from '../logik/plan.mjs';

const ZIELREITER = { plan: 'Plan', entwuerfe: 'Entwürfe', aenderungen: 'Änderungen' };
// Diese Ziele landen an derselben Stelle.
const ZIELGLEICH = { ende: 'schleife', pmetappe: 'etappe', beheben: 'eintrag' };
const ZIEL_MIT_KENNUNG = ['punkt', 'etappe', 'tests', 'eintrag', 'antwort', 'ergebnisse', 'reiter', 'etappegebaut'];
export function zielangabe(ziel, id = null) {
  if (ZIELREITER[ziel]) return 'reiter|' + ZIELREITER[ziel];
  const z = ZIELGLEICH[ziel] || ziel;
  return ZIEL_MIT_KENNUNG.includes(z) ? z + '|' + (id || '') : z;
}
export const fuehrtZu = (ziel, id = null) => ({ 'data-ziel': zielangabe(ziel, id) });

// Dieselben Wege wie in aktionen_weg.mjs: „Weiter“ nach dem letzten Punkt, „Weiter“ unter einem Punkt und „Zu den offenen Punkten“
const ZIEL_NACH_PUNKTEN = ['antwort', 'entwuerfe', 'ausgabe', 'pruefung', 'etappe', 'tests', 'schleife', 'ende'];
export function nachDenPunktenZu(daten, worauf = '') {
  if (daten.PROJEKT[0].mit_ki === false) return fuehrtZu(wegVon(daten).name === ENTWUERFE ? 'entwuerfe' : 'plan');
  if (!antwortDa(daten)) return fuehrtZu('pruefung');
  const { ziel, id } = naechsterSchritt(daten, worauf);
  return ZIEL_NACH_PUNKTEN.includes(ziel) ? fuehrtZu(ziel, id) : fuehrtZu('plan');
}
export function punktWeiterZu(daten, zustand, ort, worauf = '') {
  if (zustand.zurueckZumBauen) return {};
  const n = nachPunkt(daten, ort);
  if (n.ort) return fuehrtZu('punkt', n.ort);
  return antwortDa(daten) && [PRUEFEN, ENTWUERFE, 'Planen'].includes(wegVon(daten).name) && !etappenVon(daten).length ? {} : nachDenPunktenZu(daten, worauf);
}
export function offenePunkteZu(daten) {
  if (durchgangsstand(daten).spaeter) return {};
  const leer = offenePunkte(daten)[0];
  return leer ? fuehrtZu('punkt', leer.id) : fuehrtZu('durchgang');
}
