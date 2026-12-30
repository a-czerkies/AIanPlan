// Reiter „Aufgaben“ bei „Projektmanagement“: wer macht was bis wann, nach Personen in Gruppen.
import { ausDemTest } from './verknuepfung.mjs';
import { N, T, jeSprache } from '../logik/sprache.mjs';
import { el, knopf } from './bau.mjs';
import { heutefeld, heuteknopf } from './aufgaben.mjs';
import { anhangblock } from './anhaenge.mjs';
import { angelegtZeile, prioUndFaellig, titelMitName, verknuepftBlock } from './paar.mjs';
import { bearbeitenKnopf, detailende, einzelheiten, etappengruppe, frischeMitte, gruppenschild, kurzzeile, leistentitel, mitEinzelheiten, nichtsGefunden, notizfeld, randleiste, randpunkt, statuskopf, suchwort } from './liste.mjs';
import { abgleichknopf, auswahlfeld, etappeKurz, etappenfeld, etappenwerte, leereFelder, mitName, personenwerte, pmzeile, terminblock, werfeldNeu, wermitlauter } from './pmteile.mjs';
import { quellzeile } from './pmquelle.mjs';
import { prioschild } from './sortierung.mjs';
import { eintraegeVon, eintragMit, istAbgeschlossen, zusatzMit } from '../logik/eintraege.mjs';
import { trefferkennungen } from '../logik/suche.mjs';
import { darfHeute, ichPerson, personName } from '../logik/personen.mjs';
import { aufgabengruppen, istMeine, istUeberfaellig, tageZuSpaet } from '../logik/pmplan.mjs';
import { tagWort } from '../logik/termine.mjs';
import { teilprojektVon, vomHauptprojekt } from '../logik/zuordnung.mjs';
import { abgabehinweise, abgabeschild, teilangaben, teilfehlt, teilknoepfe, teilwerte, teilwort } from './abgabe.mjs';
import { teillage } from '../logik/abgabe.mjs';
import { austauschkopf, hauptgruppe, teileNachHerkunft } from './austausch.mjs';
import { artVon } from '../logik/team.mjs';

const PMFILTER = jeSprache(() => ({ alle: T('alle'), offen: T('offen-2'), ueber: T('ueberfaellig'), erledigt: T('erledigt-2') }));
const pmFilter = (zustand) => (Object.hasOwn(PMFILTER, zustand.filter.Aufgaben || '') ? zustand.filter.Aufgaben : 'offen');
const PASSTPM = { alle: () => true, offen: (d, e) => !istAbgeschlossen(d, e), ueber: istUeberfaellig, erledigt: istAbgeschlossen };

function vorauswahl(d, zustand) {
  const treffer = trefferkennungen(d, suchwort(zustand));
  const { wer, etappe } = zustand.pmfilter;
  const z = (e) => zusatzMit(d, e.eintrag_id);
  return eintraegeVon(d, 'aufgabe').filter((e) => (!treffer || treffer.has(e.eintrag_id)) && (!etappe || z(e).etappe_id === etappe) && (!wer || (wer.startsWith('teil:') ? (teilprojektVon(d, e.eintrag_id) || {}).id === wer.slice(5) : wer === 'niemand' ? !z(e).person_id && !teilprojektVon(d, e.eintrag_id) : z(e).person_id === wer)));
}
export const spaetSchild = (d, e) => { const n = tageZuSpaet(d, e); return gruppenschild(n === 1 ? T('1-tag-ueberfaellig') : T('n-tage-ueberfaellig', n), 'fehler'); };

function pmaufgabenzeile(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const z = zusatzMit(d, id);
  const fertig = istAbgeschlossen(d, e);
  const teil = teilprojektVon(d, id);
  const wer = teil ? el('b', {}, teilwort(teil.name)) : z.person_id && !personMeine(d, z.person_id) ? el('b', {}, personName(d, z.person_id)) : null;
  const vomHaupt = !!vomHauptprojekt(d, id);
  const etappe = etappeKurz(d, z.etappe_id);
  const rest = [z.faellig_am ? T('bis-am', tagWort(z.faellig_am)) : '', vomHaupt ? '' : etappe].filter(Boolean).join(' · ');
  if (teil) return pmzeile(e, [wer, rest ? ' · ' : '', rest], [prioschild(z.prioritaet), teilknoepfe(d, e, tun), bearbeitenKnopf(e, tun)], tun, { gesucht: zustand.gesucht === id, darunter: abgabehinweise(d, id) });
  return pmzeile(e, [wer, wer && rest ? ' · ' : '', rest], [vomHaupt && etappe ? gruppenschild(etappe) : null, prioschild(z.prioritaet), fertig ? gruppenschild('✓ ' + T('erledigt-2'), 'gut') : istUeberfaellig(d, e) ? spaetSchild(d, e) : null, !fertig && !z.person_id ? gruppenschild(T('wer-fehlt'), 'gelb') : null, !fertig && z.person_id && !z.faellig_am ? gruppenschild(T('datum-fehlt'), 'fehler') : null,
    fertig || !darfHeute(d, e) ? null : heuteknopf(d, e, tun), knopf(fertig ? T('wieder-oeffnen-3') : T('erledigt-2'), () => tun.hakeAb(id), '', { id: 'haken-' + id, 'aria-label': (fertig ? T('wieder-oeffnen-2') : T('erledigt')) + N(e) }), bearbeitenKnopf(e, tun)], tun, { gesucht: zustand.gesucht === id, darunter: abgabehinweise(d, id) });
}
const personMeine = (d, id) => (ichPerson(d) || {}).person_id === id;

function pmaufgabenliste(d, zustand, tun) {
  const wahl = zustand.wahl.Aufgaben;
  const neben = !!eintragMit(d, wahl) && eintragMit(d, wahl).ablage === 'aktiv';
  const alle = vorauswahl(d, zustand);
  const liste = alle.filter((e) => PASSTPM[pmFilter(zustand)](d, e) || e.eintrag_id === wahl || e.eintrag_id === zustand.bleibt);
  const [vomHaupt, eigene] = teileNachHerkunft(d, liste);
  const g = aufgabengruppen(d, eigene);
  const ich = ichPerson(d);
  // Deine Gruppe steht auch leer da, solange du weder suchst noch Erledigtes oder jemand anderen ansiehst.
  const immer = ich && pmFilter(zustand) !== 'erledigt' && !suchwort(zustand) && ['', ich.person_id].includes(zustand.pmfilter.wer);
  const nichtsOffen = !eintraegeVon(d, 'aufgabe').some((e) => istMeine(d, e) && !istAbgeschlossen(d, e));
  const gruppen = [['meine', T('meine-aufgaben')], ['andere', ich ? T('aufgaben-anderer') : T('aufgaben-wort')], ['ohne', T('noch-ohne-namen')]].filter(([k]) => g[k].length || (k === 'meine' && immer));
  const kurz = (e) => { const z = zusatzMit(d, e.eintrag_id); const teil = teilprojektVon(d, e.eintrag_id); return teil ? kurzzeile(e, wahl === e.eintrag_id, [teilwort(teil.name), abgabeschild(teillage(d, e.eintrag_id).zeile).textContent], tun) : kurzzeile(e, wahl === e.eintrag_id, [z.person_id && !personMeine(d, z.person_id) ? personName(d, z.person_id) : '', istAbgeschlossen(d, e) ? T('erledigt-2') : istUeberfaellig(d, e) ? spaetSchild(d, e).textContent : z.faellig_am ? tagWort(z.faellig_am) : T('datum-fehlt'), z.person_id && !personMeine(d, z.person_id) ? '' : etappeKurz(d, z.etappe_id)].filter(Boolean), tun); };
  const leer = suchwort(zustand) ? nichtsGefunden(zustand, tun) : el('p', { klasse: 'neben' }, eintraegeVon(d, 'aufgabe').length ? T('keine-aufgabe-hier') : T('noch-keine-aufgaben'));
  const zeile = (e) => (neben ? kurz(e) : pmaufgabenzeile(d, e, zustand, tun));
  const gewaehlt = neben && vomHaupt.find((e) => e.eintrag_id === wahl);
  return el('div', { klasse: 'stapel', id: 'eintragsliste' }, hauptgruppe(d, vomHaupt, vomHaupt.map(zeile), zustand, tun, gewaehlt ? kurz(gewaehlt) : null), gruppen.map(([k, name]) => {
    const auf = zustand.gruppen['pm-' + k] !== false;
    const [spaet, offen] = [g[k].filter((e) => istUeberfaellig(d, e)).length, g[k].filter((e) => !istAbgeschlossen(d, e)).length];
    const gruppe = etappengruppe('pm-' + k, name, [spaet ? gruppenschild(T('n-ueberfaellig', spaet), 'fehler') : null, gruppenschild(T('n-offen', offen), offen ? 'offen' : 'null')].filter(Boolean), auf, (an) => tun.pmgruppeUm('pm-' + k, an), {}, g[k].length ? g[k].map(zeile) : el('p', { klasse: 'neben' }, nichtsOffen ? T('keine-offenen-meine') : T('keine-aufgabe-hier')));
    // Ist die Gruppe zugeklappt, bleibt die gewählte Aufgabe trotzdem zu sehen.
    const gewaehlt = neben && !auf && g[k].find((e) => e.eintrag_id === wahl);
    if (gewaehlt) gruppe.append(el('div', { klasse: 'gruppeninhalt' }, kurz(gewaehlt)));
    return gruppe;
  }), vomHaupt.length + g.meine.length + g.andere.length + g.ohne.length || (immer && nichtsOffen && eintraegeVon(d, 'aufgabe').length) ? null : leer, neben || !gruppen.length ? null : el('p', { klasse: 'neben', id: 'dubisthier' }, ich ? T('du-bist-hier-name', ich.name) : T('trag-deinen-namen-ein')));
}

// Im Hauptprojekt stehen in der Auswahl auch die Teilprojekte.
const werfrage = (d) => T(artVon(d) === 'haupt' ? 'wer-oder-teilprojekt' : 'wer');
function neueAufgabeKarte(d, zustand, tun) {
  const text = (id, platz) => el('input', { type: 'text', id, 'data-halb': '1', placeholder: platz, 'aria-label': platz, maxlength: 300, autocomplete: 'off' });
  const titel = text('neuereintrag', T('was-ist-zu-tun'));
  const wer = werfeldNeu('neuewer', [...personenwerte(d), ...teilwerte(d, zustand)], '', werfrage(d));
  const bis = el('input', { type: 'date', id: 'neuebis', 'data-halb': '1', 'aria-label': T('bis-wann'), min: '2000-01-01', max: '2999-12-31' });
  return el('form', { klasse: 'karte neufeld terminneu', novalidate: true, beiSubmit: (x) => {
    x.preventDefault();
    if (!titel.value.trim()) { titel.focus(); return; }
    if (wer.fehltName()) return;
    tun.neuePmAufgabe({ titel: titel.value, wer: wer.hole(), bis: bis.value >= '2000' ? bis.value : null }, () => leereFelder(x.target));
  } }, el('b', {}, T('neue-aufgabe')), el('div', { klasse: 'reihe eng neuzeile' }, titel, wer.feld, bis, el('button', { type: 'submit', klasse: 'knopf blau' }, T('hinzufuegen'))), artVon(d) === 'haupt' ? teilfehlt() : null);
}

function pmaufgabendetail(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const z = zusatzMit(d, id);
  const teil = teilprojektVon(d, id);
  const wer = auswahlfeld('werwahl', wermitlauter([...personenwerte(d), ...teilwerte(d, zustand, id)]), teil ? 'teil:' + teil.id : z.person_id, (w) => tun.setzeWer(id, w));
  return einzelheiten(e, T('einzelheiten-zur-aufgabe'), statuskopf(d, e, tun), titelMitName(d, e, T('was-ist-zu-tun'), zustand, tun),
    prioUndFaellig(d, e, tun, [mitName(werfrage(d), wer), etappenfeld(d, id, tun)], T('bis-wann')), artVon(d) === 'haupt' ? teilfehlt() : null, teilangaben(d, e, zustand, tun), quellzeile(d, e), darfHeute(d, e) ? heutefeld(d, e, tun) : null, ausDemTest(d, e, tun), verknuepftBlock(d, e, zustand, tun, terminblock(d, e, tun)),
    notizfeld(d, e, T('notiz'), tun, { id: 'notiz', placeholder: T('nur-fuer-dich-ohne-ki') }), el('div', { klasse: 'feld' }, el('b', {}, T('links-und-anhaenge')), anhangblock(d, id, zustand, tun, T('e-mail-oder-datei-hierher'))), detailende(e, tun), angelegtZeile(e));
}

// Auch Teilprojekte, die hier inzwischen fehlen, aber noch Aufgaben haben
const teilfilter = (d, zustand) => { const m = new Map(teilwerte(d, zustand)); for (const e of eintraegeVon(d, 'aufgabe')) { const t = teilprojektVon(d, e.eintrag_id); if (t && !m.has('teil:' + t.id)) m.set('teil:' + t.id, T('teilprojekt-doppelpunkt', t.name)); } return [...m]; };

function pmaufgabenrand(d, zustand, tun) {
  const alle = vorauswahl(d, zustand);
  const f = zustand.ablage ? '' : pmFilter(zustand);
  const punkt = (w, zeichen) => randpunkt('aufgabe-' + w, zeichen, PMFILTER[w], String(alle.filter((e) => PASSTPM[w](d, e)).length), f === w, () => tun.setzeFilter(w), PMFILTER[w]);
  return randleiste(d, zustand, tun, el('div', { id: 'filterteil' }, leistentitel(T('filter')), punkt('alle', 'leer'), punkt('offen', 'leer'), punkt('ueber', 'laeuft'), punkt('erledigt', 'gut'),
    leistentitel(T('wer-kurz')), auswahlfeld('werfilter', [['', T('alle')], ...personenwerte(d).map(([id, name]) => [id, personMeine(d, id) ? T('nur-ich') : name]), ...teilfilter(d, zustand), ['niemand', T('noch-ohne-namen')]], zustand.pmfilter.wer, (w) => tun.setzePmfilter('wer', w), { 'aria-label': T('wer-kurz') }),
    leistentitel(T('etappe-wort')), auswahlfeld('etappenfilter', etappenwerte(d, T('alle-etappen')), zustand.pmfilter.etappe, (w) => tun.setzePmfilter('etappe', w), { 'aria-label': T('etappe-wort') }), knopf(T('status-hinzufuegen'), () => tun.statusVerwalten(), 'randbreit', { id: 'statusneu' })));
}

export function ansichtPmAufgaben(p, zustand, tun) {
  const d = p.daten;
  const e = eintragMit(d, zustand.wahl.Aufgaben);
  const da = e && e.art === 'aufgabe' && e.ablage === 'aktiv' ? e : null;
  return el('div', { klasse: 'zweiteilig' }, el('main', { klasse: 'mitte' }, austauschkopf(d, T('aufgaben-wort'), zustand, tun, { satz: T('wer-macht-was') + (d.PROJEKT[0].mit_ki === false ? '' : ' ' + T('ki-bekommt-aufgaben-mit')), abgleich: abgleichknopf(d, tun), davor: [da ? knopf(T('plus-aufgabe'), () => { tun.waehleEintrag(null); document.getElementById('neuereintrag').focus(); }, 'gross', { id: 'plusaufgabe' }) : null] }),
    mitEinzelheiten([da ? null : neueAufgabeKarte(d, zustand, tun), pmaufgabenliste(d, zustand, tun)], da ? pmaufgabendetail(d, da, zustand, tun) : null)), pmaufgabenrand(d, zustand, tun));
}
export const frischPmAufgaben = (p, zustand, tun) => [...frischeMitte('#eintragsliste', () => pmaufgabenliste(p.daten, zustand, tun)), ...frischeMitte('#filterteil', () => pmaufgabenrand(p.daten, zustand, tun).querySelector('#filterteil'))];
