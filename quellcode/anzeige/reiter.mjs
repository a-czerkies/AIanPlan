// Die Reiter und ihr Verschieben mit der Maus.
import { T } from '../logik/sprache.mjs';
import { el } from './bau.mjs';
import { machVerschiebbar } from './verschieben.mjs';
import { offenAmReiter } from '../logik/eintraege.mjs';
import { reiterFolge } from '../logik/projekt.mjs';
import { termingruppen } from '../logik/termine.mjs';
import { reiterName } from '../logik/team.mjs';
import { offeneAnVorgaben, wartendeTests } from '../logik/uebersicht.mjs';

// Was noch nicht gebaut ist, wird nicht angezeigt. Seine Stelle in der Reihenfolge bleibt trotzdem erhalten.
const GEBAUTE_REITER = ['Vorgaben', 'Entwürfe', 'Plan', 'Termine', 'Tests', 'Ideen', 'Änderungen', 'Aufgaben'];

// Was noch kommt oder worauf Ergebnisse warten
const offeneTermine = (daten) => { const g = termingruppen(daten); return g.kommt.length; };
const zahl = (daten, name) => { const n = name === 'Termine' ? offeneTermine(daten) : name === 'Tests' ? wartendeTests(daten) : name === 'Vorgaben' ? offeneAnVorgaben(daten) : offenAmReiter(daten, name); return n ? el('span', { klasse: 'reiterzahl', 'aria-label': T('offen', n) }, String(n)) : null; };

export function reiterknoepfe(p, aktiv, tun) {
  let zug = null;
  const knoepfe = reiterFolge(p.daten).filter((r) => GEBAUTE_REITER.includes(r)).map((name) => el('button', {
    type: 'button', id: name === aktiv ? 'reiter-aktiv' : null, klasse: 'reiter' + (name === aktiv ? ' aktiv' : ''), 'data-reiter': name, 'aria-current': name === aktiv ? 'page' : null,
    title: GEBAUTE_REITER.length > 1 ? T('ziehen-oder-strg-umschalt') : null,
    beiKeydown: (e) => zug.taste(e),
    beiClick: () => { if (!zug.gesperrt()) tun.zeigeReiter(name); },
  }, reiterName(p.daten, name), zahl(p.daten, name)));
  zug = machVerschiebbar(knoepfe, (k, nachbar, dahinter) => tun.verschiebeReiter(k.dataset.reiter, nachbar.dataset.reiter, dahinter));
  return el('nav', { klasse: 'reiterreihe', 'aria-label': T('reiter-2') }, knoepfe);
}
