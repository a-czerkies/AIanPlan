// Die vier flachen Kacheln über jeder Seite: das Wichtigste auf einen Blick. Reine Logik.
import { N, T } from './sprache.mjs';
import { offenAmReiter, zusatzMit } from './eintraege.mjs';
import { etappenVon, istFrei, naechsteEtappe, schnellEtappen, schnellgruppe } from './plan.mjs';
import { istPm, rolleVon, vorgabenListe } from './projekt.mjs';
import { laufendePm } from './pmplan.mjs';
import { istTagwert, naechsterTermin, tagWort, terminzeit } from './termine.mjs';
import { IM_PLAN, durchgangsliste } from './durchgang.mjs';
import { faelligeImKreis, schleifenstand } from './schleife.mjs';
import { heuteTag } from './heute.mjs';
import { reiterName } from './team.mjs';

// Was an den Reitern steht. Bei den Tests zählt, was in der laufenden Etappe noch auf den Nutzer wartet.
export const wartendeTests = (daten) => { const s = schleifenstand(daten); return s && s.etappe ? faelligeImKreis(daten, s.etappe.eintrag_id).length : 0; };
export const offeneAnVorgaben = (daten) => durchgangsliste(daten).filter((x) => x.stand === 'offen' && !x.orte.includes(IM_PLAN)).length;

const offenWort = (n) => (n ? T('n-offen', n) : T('keine-offen'));

// Je Kachel: { art, reiter, klein, fett, ziel, id }. Leer, solange es keinen Plan gibt.
export function kachelwerte(daten, jetzt = new Date()) {
  const etappen = etappenVon(daten);
  if (!etappen.length || (!istPm(daten) && !istFrei(daten))) return [];
  const aufgaben = offenAmReiter(daten, 'Aufgaben');
  if (istPm(daten)) {
    const t = naechsterTermin(daten, jetzt);
    const laufend = laufendePm(daten, heuteTag(jetzt));
    const [e] = laufend;
    const bis = e && zusatzMit(daten, e.eintrag_id).bis_am;
    const punkt = vorgabenListe(daten).find(({ vorgabe }) => rolleVon(vorgabe) === 'offen');
    return [{ art: 'termin', reiter: 'Termine', klein: [T('termin-wort'), t ? terminzeit(daten, t, jetzt) : ''].filter(Boolean).join(' · '), fett: t ? N(t) : T('kein-termin'), ziel: t ? 'eintrag' : 'reiter', id: t ? t.eintrag_id : 'Termine' },
      { art: 'aufgaben', reiter: 'Aufgaben', klein: T('aufgaben-wort'), fett: offenWort(aufgaben), ziel: 'offeneaufgaben', id: null },
      e ? { art: 'etappe', reiter: 'Plan', klein: [T('etappe-5', etappen.indexOf(e) + 1), istTagwert(bis) ? T('bis-klein', tagWort(bis, heuteTag(jetzt))) : '', laufend.length > 1 ? T('und-n-weitere', laufend.length - 1) : ''].filter(Boolean).join(' · '), fett: N(e), ziel: 'pmetappe', id: e.eintrag_id }
        : { art: 'etappe', reiter: 'Plan', klein: T('etappen-wort'), fett: T('alle-abgeschlossen'), ziel: 'reiter', id: 'Plan' },
      { art: 'fragen', reiter: 'Vorgaben', klein: T('offene-fragen-wort'), fett: offenWort(offeneAnVorgaben(daten)), ziel: punkt ? 'punkt' : 'reiter', id: punkt ? punkt.eintrag.eintrag_id : 'Vorgaben' }];
  }
  const e = naechsteEtappe(daten);
  const gruppe = schnellgruppe(daten).length > 1 ? schnellgruppe(daten) : schnellEtappen(daten);
  const schnell = gruppe.length > 1 ? gruppe : null;
  const nr = (x) => etappen.indexOf(x) + 1;
  const tests = wartendeTests(daten);
  return [{ art: 'aenderungen', reiter: 'Änderungen', klein: reiterName(daten, 'Änderungen'), fett: offenWort(offenAmReiter(daten, 'Änderungen')), ziel: 'reiter', id: 'Änderungen' },
    { art: 'aufgaben', reiter: 'Aufgaben', klein: reiterName(daten, 'Aufgaben'), fett: offenWort(aufgaben), ziel: 'reiter', id: 'Aufgaben' },
    { art: 'tests', reiter: 'Tests', klein: reiterName(daten, 'Tests'), fett: tests ? T('n-noch-offen', tests) : T('keine-offen'), ziel: 'reiter', id: 'Tests' },
    !e ? { art: 'etappe', reiter: 'Plan', klein: T('etappen-wort'), fett: T('alle-abgenommen-wort'), ziel: 'reiter', id: 'Plan' }
      : { art: 'etappe', reiter: 'Plan', klein: (schnell ? T('etappen-von-bis', nr(schnell[0]), nr(schnell.at(-1))) + ' · ' + T('laufen-klein') : T('etappe-von', nr(e), etappen.length) + ' · ' + T('laeuft-klein')), fett: N(e), ziel: 'etappe', id: e.eintrag_id }];
}
