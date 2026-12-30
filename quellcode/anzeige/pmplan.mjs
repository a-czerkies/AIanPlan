// Reiter „Plan“ bei „Projektmanagement“: Etappen mit Zeitraum, darunter dieselben Einträge wie in den Reitern.
import { teilstandkarte } from './teilstand.mjs';
import { artVon } from '../logik/team.mjs';
import { N, T, zeigeText } from '../logik/sprache.mjs';
import { el, gelbhinweis, knopf } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { etappenfelder } from './begleitung.mjs';
import { etappengruppe, gruppenschild, leistentitel, randleiste, randpunkt, titelreihe } from './liste.mjs';
import { datumsfeld } from './sortierung.mjs';
import { abgleichknopf, hinweisschilder } from './pmteile.mjs';
import { quellzeile } from './pmquelle.mjs';
import { spaetSchild } from './pmaufgaben.mjs';
import { ERGEBNISWORT, ergebnisVon, etappenKurz, etappenTitel, etappenVon } from '../logik/plan.mjs';
import { istAbgeschlossen, statusName, zusatzMit } from '../logik/eintraege.mjs';
import { personName } from '../logik/personen.mjs';
import { TERMINSTAND, kurzMitTag, tagMitMonat, tagWort, terminStand } from '../logik/termine.mjs';
import { PM_STANDWORT, istUeberfaellig, laufendePm, pmEtappenstand, ueberfaelligePm, ueberfaelligSatz, zuEtappe } from '../logik/pmplan.mjs';
import { beginnVorschlag, etappenhinweis } from '../logik/unpassend.mjs';
import { offenesFeld } from './durchgang.mjs';
import { IM_PLAN } from '../logik/durchgang.mjs';
import { ST } from '../logik/sprache.mjs';

const STANDART = { zu: 'gut', laeuft: 'gelb', danach: '', ohne: 'fehler' };
const STANDPUNKT = { zu: 'gut', laeuft: 'laeuft', danach: 'leer', ohne: 'leer' };

export function ueberfaelligkarte(d, tun) {
  const liste = ueberfaelligePm(d);
  return !liste.length ? null : el('section', { klasse: 'karte rotkarte', id: 'ueberfaellig', 'aria-label': T('ueberfaellig') }, el('h2', {}, liste.length === 1 ? T('1-aufgabe-ueberfaellig') : T('n-aufgaben-ueberfaellig', liste.length)), liste.map((e) => el('p', {}, el('button', { type: 'button', klasse: 'textknopf', beiClick: () => tun.zeigeEintrag(e.eintrag_id) }, ueberfaelligSatz(d, e) + '.'))));
}

const planzeile = (e, rechts, schild, tun, dazu = null) => el('div', { klasse: 'eintragszeile pmplanzeile', id: 'plan-' + e.eintrag_id }, el('button', { type: 'button', klasse: 'textknopf luecke', beiClick: () => tun.zeigeEintrag(e.eintrag_id) }, el('b', { 'data-name-von': e.eintrag_id }, N(e))), rechts ? el('span', { klasse: 'neben' }, rechts) : null, schild, dazu);

function etappenabschnitte(d, id, tun) {
  const x = zuEtappe(d, id);
  const z = (e) => zusatzMit(d, e.eintrag_id);
  const teil = (name, liste) => (liste.length ? [el('h3', {}, name), liste] : null);
  return [teil(T('termine-wort'), x.termine.map((e) => { const s = terminStand(d, e); return planzeile(e, [kurzMitTag(z(e).datum), z(e).uhrzeit && s === 'kommt' ? z(e).uhrzeit : ''].filter(Boolean).join(', '), z(e).datum ? gruppenschild(TERMINSTAND(s), { fehlt: 'gelb', vorbei: 'gut' }[s]) : gruppenschild(T('datum-fehlt'), 'fehler'), tun, s === 'kommt' ? hinweisschilder(d, e) : s === 'fehlt' ? knopf(T('festhalten'), () => tun.zuErgebnissen(e.eintrag_id), '', { ...fuehrtZu('ergebnisse', e.eintrag_id), id: 'planfesthalten-' + e.eintrag_id, 'aria-label': T('festhalten') + ': ' + N(e) }) : null); })),
    teil(T('aufgaben-wort'), x.aufgaben.map((e) => planzeile(e, [personName(d, z(e).person_id), z(e).faellig_am ? T('bis-klein', tagWort(z(e).faellig_am)) : ''].filter(Boolean).join(', '), istAbgeschlossen(d, e) ? gruppenschild(ST(statusName(d, e)), 'gut') : istUeberfaellig(d, e) ? spaetSchild(d, e) : gruppenschild(z(e).person_id ? ST(statusName(d, e)) : T('wer-fehlt'), z(e).person_id ? '' : 'gelb'), tun))),
    teil(T('aenderungen-wort'), x.aenderungen.map((e) => planzeile(e, '', gruppenschild(ST(statusName(d, e)), istAbgeschlossen(d, e) ? 'gut' : ''), tun))),
    teil(T('tests'), x.tests.map((e) => { const erg = ergebnisVon(d, e.eintrag_id); return planzeile(e, '', gruppenschild(ERGEBNISWORT[erg] || T('noch-nicht-geprueft'), { bestanden: 'gut', nicht: 'fehler', 'mit Mangel': 'mangel' }[erg]), tun); }))];
}

export function zeitraumText(d, e) {
  const z = zusatzMit(d, e.eintrag_id);
  return !z.bis_am ? T('noch-kein-datum') : z.von_am === z.bis_am ? tagWort(z.bis_am) : T('bis-klein', tagWort(z.bis_am));
}

function pmetappenkarte(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const z = zusatzMit(d, id);
  const stand = pmEtappenstand(d, e);
  // Beim ersten Öffnen ist die laufende Etappe aufgeklappt.
  const auf = zustand.wahl.Plan === undefined ? laufendePm(d)[0] === e : zustand.wahl.Plan === id;
  const falsch = z.von_am && z.bis_am && z.von_am > z.bis_am;
  const [beginn, zugleich] = [beginnVorschlag(d, e), etappenhinweis(d, e)];
  const karte = etappengruppe(id, etappenTitel(d, e), [beginn && z.bis_am ? gruppenschild(T('beginn-fehlt'), 'gelb') : null, zugleich ? gruppenschild(T('ueberschneidung-wort'), 'gelb') : null, el('span', { klasse: 'zeitraum' }, zeitraumText(d, e)), gruppenschild((stand === 'zu' ? '✓ ' : '') + PM_STANDWORT(stand), STANDART[stand])], auf, () => tun.oeffneEtappe(auf ? null : id), { laeuft: stand === 'laeuft' },
    ...(!auf ? [] : zustand.bearbeitet === id ? etappenfelder(d, e, tun) : [
      z.inhalt ? el('div', { klasse: 'fliess' }, zeigeText(z.inhalt)) : null,
      el('p', { klasse: 'fliess' }, el('b', {}, T('fertig-wenn-3')), z.fertig_wenn || T('noch-nicht-festgelegt-kurz')),
      el('div', { klasse: 'reihe eng zeitfelder' }, el('label', { klasse: 'reihe eng' }, el('b', {}, T('von-wort')), datumsfeld('etappevon', z.von_am, (x) => tun.setzeZeitraum(id, 'von_am', x))), el('label', { klasse: 'reihe eng' }, el('b', {}, T('bis-wort')), datumsfeld('etappebis', z.bis_am, (x) => tun.setzeZeitraum(id, 'bis_am', x)))),
      falsch ? el('p', { klasse: 'fehlertext', role: 'alert' }, T('ende-vor-beginn')) : null, zugleich ? gelbhinweis(zugleich) : null,
      beginn ? gelbhinweis(el('button', { type: 'button', klasse: 'textknopf', id: 'beginnnehmen', beiClick: () => tun.setzeZeitraum(id, 'von_am', beginn) }, T('beginn-uebernehmen', tagMitMonat(beginn)))) : null, quellzeile(d, e), etappenabschnitte(d, id, tun),
      el('div', { klasse: 'reihe eng' }, knopf(T('plus-termin'), () => tun.neuZurEtappe('termin', id), 'hoch', { id: 'plustermin' }), knopf(T('plus-aufgabe'), () => tun.neuZurEtappe('aufgabe', id), 'hoch', { id: 'plusaufgabe' }),
        stand === 'zu' ? knopf(T('wieder-oeffnen-3'), () => tun.pmEtappeZu(id, false), 'hoch', { id: 'etappeauf', 'aria-label': T('wieder-oeffnen-2') + N(e) }) : knopf(T('etappe-abschliessen'), () => tun.pmEtappeZu(id, true), 'hoch', { id: 'etappezu' }), el('div', { klasse: 'luecke' }), knopf(T('bearbeiten'), () => tun.bearbeite(id), 'hoch', { id: 'bearbeiten', 'aria-label': T('bearbeiten-2') + N(e) }))]));
  karte.dataset.stand = stand;
  return karte;
}

const pmplanrand = (d, zustand, tun) => randleiste(d, zustand, tun, [leistentitel(T('etappen')), ...etappenVon(d).map((e) => { const s = pmEtappenstand(d, e); return randpunkt(e.eintrag_id, STANDPUNKT[s], etappenKurz(d, e), '', false, () => tun.oeffneEtappe(e.eintrag_id, true), PM_STANDWORT(s) + ', ' + zeitraumText(d, e)); }), knopf(T('plus-etappe'), () => tun.neueEtappe(), 'randbreit', { id: 'selbstanlegen' })]);

export function ansichtPmPlan(p, zustand, tun) {
  const d = p.daten;
  const etappen = etappenVon(d);
  const ki = d.PROJEKT[0].mit_ki !== false;
  const vorschlag = ki ? knopf(etappen.length ? T('plan-neu-vorschlagen-2') : T('plan-vorschlagen-lassen'), () => tun.zumPmPlan(), etappen.length ? 'gross' : 'weiter gross', { ...fuehrtZu('pmplan'), id: 'start-plan' }) : null;
  return el('div', { klasse: 'zweiteilig' }, el('main', { klasse: 'mitte' }, titelreihe(d, T('plan'), zustand, tun, { satz: etappen.length ? T('pm-plan-satz') : ki ? T('pm-plan-leer-ki') : T('pm-plan-leer'), knoepfe: [vorschlag, etappen.length ? abgleichknopf(d, tun) : null] }),
    offenesFeld(d, IM_PLAN, zustand, tun, T('fragen-zum-plan')), ueberfaelligkarte(d, tun), etappen.map((e) => pmetappenkarte(d, e, zustand, tun)), el('div', {}, knopf(T('plus-etappe'), () => tun.neueEtappe(), etappen.length || ki ? 'hoch' : 'weiter', { id: 'neueetappe' })), artVon(d) === 'haupt' ? teilstandkarte(d, zustand, tun) : null), pmplanrand(d, zustand, tun));
}
export const frischPmPlan = (p, zustand, tun) => [['.punkte', pmplanrand(p.daten, zustand, tun)]];
