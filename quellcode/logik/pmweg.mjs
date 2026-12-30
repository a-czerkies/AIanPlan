// Der Weg bei „Projektmanagement“: fünf Schritte, ohne KI vier, und der eine nächste Schritt. Reine Logik.
import { N, T, W } from './sprache.mjs';
import { eintraegeVon, istAbgeschlossen, zusatzMit } from './eintraege.mjs';
import { hatInhalt, vorgabenListe } from './projekt.mjs';
import { etappenName, etappenVon } from './plan.mjs';
import { heuteTag } from './heute.mjs';
import { istTagwert, naechsterTermin, tagWort, termingruppen, terminzeit } from './termine.mjs';
import { vorschlagLesbar } from './lesbar.mjs';
import { laufendeSuche } from './unterlagensuche.mjs';
import { allesErledigt, istMeine, istZu, laufendePm, nachFrist } from './pmplan.mjs';

export const STAND_HOLEN = 'Stand holen';
const PM_MIT = ['Beschreiben', STAND_HOLEN, 'Planen', 'Umsetzen', 'Abschließen'];
const mitHilfe = (daten) => daten.PROJEKT[0].mit_ki !== false;
const faengtNeuAn = (daten) => (daten.PROJEKT[0].uebersprungene_schritte || []).includes(STAND_HOLEN);

export const offeneVorschlaege = (daten, art = null) => { const ids = new Set(daten.ABGLEICH.filter((a) => a.eingelesen_am && (!art || a.art === art)).map((a) => a.abgleich_id)); return daten.VORSCHLAG.filter((v) => ids.has(v.abgleich_id) && !v.entschieden_am && vorschlagLesbar(v)); };
// Worauf der Nutzer wartet: Ein Prompt ging hinaus, seine Antwort ist noch nicht da.
export const wartendePm = (daten) => { const suche = laufendeSuche(daten); if (suche) return suche.art; const a = [...daten.ABGLEICH].filter((x) => x.ausgegeben_am).sort((x, y) => (x.ausgegeben_am < y.ausgegeben_am ? 1 : -1))[0]; const r = daten.RUNDE.filter((x) => x.art === 'plan' && x.ausgegeben_am && !x.eingespielt_am).pop(); if (r && r.antwort_roh) return 'pmplanda'; if (r && !etappenVon(daten).length) return 'plan'; return a && !a.eingelesen_am ? a.art : ''; };
export const standUebernommen = (daten) => daten.ABGLEICH.some((a) => a.art === 'stand' && a.eingelesen_am);
// Der Tag, an dem der Prompt geholt wurde, dessen Antwort eingelesen ist
export const zuletztAbgeglichen = (daten) => daten.ABGLEICH.filter((a) => a.eingelesen_am && a.ausgegeben_am).map((a) => a.ausgegeben_am).sort().pop() || null;
// Der Tag, seit dem dieser Abgleich etwas Neues nennt
export const vorigerAbgleichstag = (daten, abgleich) => { const am = daten.ABGLEICH.filter((a) => a !== abgleich && a.eingelesen_am && a.ausgegeben_am && a.ausgegeben_am < abgleich.ausgegeben_am).map((a) => a.ausgegeben_am).sort().pop(); return am ? heuteTag(new Date(am)) : null; };
const leerePunkte = (daten) => vorgabenListe(daten).filter(({ eintrag, vorgabe }) => !vorgabe.uebersprungen_am && !hatInhalt(daten, eintrag.eintrag_id));

export function pmWeg(daten) {
  const etappen = etappenVon(daten);
  const [geplant, geholt] = [etappen.length > 0, standUebernommen(daten)];
  const leer = leerePunkte(daten).length;
  // Wer den Prompt geholt hat, ist beim zweiten Schritt, auch wenn er vorher „Nein, ich fange neu an“ gewählt hatte.
  const unterwegs = mitHilfe(daten) && (offeneVorschlaege(daten, 'stand').length > 0 || (!geplant && !geholt && daten.ABGLEICH.some((a) => a.art === 'stand' && (a.ausgegeben_am || (a.suche && !a.suche.beendet)))));
  const fertig = { Beschreiben: geplant || geholt || daten.RUNDE.some((r) => r.art === 'plan' && r.ausgegeben_am) || unterwegs || !leer, [STAND_HOLEN]: !unterwegs && (geplant || daten.RUNDE.some((r) => r.art === 'plan' && r.ausgegeben_am) || faengtNeuAn(daten) || geholt), Planen: geplant, Umsetzen: geplant && etappen.every((e) => istZu(daten, e)), 'Abschließen': !!daten.PROJEKT[0].archiviert_am };
  const namen = mitHilfe(daten) ? PM_MIT : PM_MIT.filter((n) => n !== STAND_HOLEN);
  const jetzt = namen.findIndex((n) => !fertig[n]);
  const schritte = namen.map((n, i) => ({ name: n, stand: i === jetzt ? 'jetzt' : fertig[n] ? 'fertig' : 'offen', uebersprungen: n === STAND_HOLEN && !geholt && fertig[n], leer: n === 'Beschreiben' && fertig[n] && !unterwegs ? leer : 0 }));
  const name = namen[jetzt] || null;
  return { schritte, jetzt, name, teil: name ? T('schritt-von', jetzt + 1, namen.length) : T('alles-fertig'), rest: '' };
}

// Genau ein nächster Schritt, überall derselbe. wartet: „stand“ oder „neues“, wenn der Prompt geholt und die Antwort noch nicht da ist.
export function pmSchritt(daten, wartet = '', jetzt = new Date()) {
  const ki = mitHilfe(daten);
  const heute = heuteTag(jetzt);
  const schritt = (titel, satz, knopf, ziel, mehr = {}) => ({ titel, satz, knopf, ziel, id: null, ueberspringen: null, hinweise: [], ...mehr });
  const offen = ki ? offeneVorschlaege(daten).length : 0;
  if (offen) return schritt(T('gefundenes-durchgehen'), offen === 1 ? T('ein-fund-wartet') : T('n-funde-warten', offen), T('weiter'), 'gefunden', { karte: 'gefunden' });
  if (ki && wartet === 'pmplanda') return schritt(T('dein-plan-ist-da'), T('dein-plan-ist-da-satz'), T('weiter'), 'pmplan', { karte: 'planda' });
  if (ki && wartet) return schritt(T('hat-die-ki-geantwortet'), T('antwort-wartet-satz'), T('weiter'), wartet === 'neues' ? 'abgleich' : wartet === 'plan' ? 'pmplan' : 'standholen', { karte: 'warten' });
  const etappen = etappenVon(daten);
  if (!etappen.length) {
    const leer = leerePunkte(daten);
    if (leer.length && !standUebernommen(daten)) return schritt(N(leer[0].eintrag), T('schreib-auf-was-du-weisst'), T('weiter'), 'punkt', { id: leer[0].eintrag.eintrag_id, karte: 'punkt' });
    if (ki && !standUebernommen(daten) && !faengtNeuAn(daten)) return schritt(T('stand-von-der-ki-holen'), T('stand-holen-satz'), T('weiter'), 'standholen', { ueberspringen: STAND_HOLEN, karte: 'standholen' });
    return schritt(ki ? T('plan-vorschlagen-lassen') : T('etappen-festlegen'), ki ? T('pm-plan-ki-satz') : T('pm-plan-selbst-satz'), T('weiter'), ki ? 'pmplan' : 'plan', { karte: ki ? 'planen' : 'etappen' });
  }
  const ohneErgebnis = termingruppen(daten, undefined, jetzt).fehlt[0];
  if (ohneErgebnis) return schritt(T('was-kam-bei-heraus', N(ohneErgebnis)), T('termin-war-am', tagWort(zusatzMit(daten, ohneErgebnis.eintrag_id).datum, heute)), T('ergebnisse-festhalten'), 'ergebnisse', { id: ohneErgebnis.eintrag_id, karte: 'ergebnisse', wort: N(ohneErgebnis) });
  const zuende = etappen.find((e) => !istZu(daten, e) && (allesErledigt(daten, e.eintrag_id, jetzt) || (istTagwert(zusatzMit(daten, e.eintrag_id).bis_am) && zusatzMit(daten, e.eintrag_id).bis_am < heute)));
  if (zuende) return schritt(T('etappe-abschliessen-frage', etappenName(daten, zuende)), allesErledigt(daten, zuende.eintrag_id, jetzt) ? T('darin-ist-alles-erledigt') : T('ihr-ende-war-am', tagWort(zusatzMit(daten, zuende.eintrag_id).bis_am, heute)), T('weiter'), 'pmetappe', { id: zuende.eintrag_id, zuende: true, karte: 'etappezu', wort: etappenName(daten, zuende) });
  if (etappen.every((e) => istZu(daten, e))) return schritt(T('projekt-abschliessen'), T('alle-etappen-sind-zu'), T('weiter'), 'abschluss', { karte: 'abschluss' });
  // Eine eigene Aufgabe, die heute fällig oder überfällig ist
  const aufgabe = nachFrist(daten, eintraegeVon(daten, 'aufgabe').filter((e) => !istAbgeschlossen(daten, e) && istMeine(daten, e)))[0];
  const frist = aufgabe && zusatzMit(daten, aufgabe.eintrag_id).faellig_am;
  if (istTagwert(frist) && frist <= heute) return schritt(N(aufgabe), frist < heute ? T('deine-aufgabe-war-faellig', tagWort(frist, heute)) : T('deine-aufgabe-bis', T('heute-klein')), T('ansehen'), 'eintrag', { id: aufgabe.eintrag_id, karte: 'aufgabe', wort: N(aufgabe) });
  // Nichts wartet. ruhig: Es gibt keinen Kasten „Als Nächstes“, nur die Kacheln.
  const termin = naechsterTermin(daten, jetzt);
  if (termin) return schritt(T('naechster-termin-ist', [N(termin), terminzeit(daten, termin, jetzt)].join(', ')), '', T('ansehen'), 'eintrag', { id: termin.eintrag_id, ruhig: true, karte: 'ruhigtermin', wort: N(termin), wann: terminzeit(daten, termin, jetzt), tag: zusatzMit(daten, termin.eintrag_id).datum });
  const e = laufendePm(daten, heute)[0];
  return schritt(T('etappe-laeuft-ruhig', etappenName(daten, e)), '', T('ansehen'), 'pmetappe', { id: e.eintrag_id, ruhig: true, karte: 'ruhigetappe', wort: etappenName(daten, e) });
}
