// Reiter „Termine“: Liste, Einzelheiten und „Was kam heraus?“.
import { N, T, jeSprache } from '../logik/sprache.mjs';
import { ablagefeld, el, knopf, mehrzahl, symbol } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { anhangblock } from './anhaenge.mjs';
import { angelegtZeile } from './paar.mjs';
import { bearbeitenKnopf, detailende, einzelheiten, frischeMitte, gruppenschild, kurzzeile, leistentitel, mitEinzelheiten, nichtsGefunden, notizfeld, randleiste, randpunkt, suchwort, titelfeld, titelreihe } from './liste.mjs';
import { datumsfeld } from './sortierung.mjs';
import { abgleichknopf, auswahlfeld, etappeKurz, etappenfeld, etappenwerte, gelbeHinweise, hinweisschilder, leereFelder, mitName, personenwerte, pmzeile, werfeldNeu } from './pmteile.mjs';
import { quellzeile } from './pmquelle.mjs';
import { eintraegeVon, eintragMit, istAbgeschlossen, zusatzMit } from '../logik/eintraege.mjs';
import { hinweiseZu } from '../logik/unpassend.mjs';
import { trefferkennungen } from '../logik/suche.mjs';
import { personName } from '../logik/personen.mjs';
import { ERGEBNISARTEN, TERMINSTAND, ergebnisseZu, kalenderblatt, terminName, terminStand, termingruppen, tagWort, wochentag } from '../logik/termine.mjs';

const TERMINFILTER = jeSprache(() => ({ alle: T('alle'), kommt: T('kommen-noch'), fehlt: T('ergebnisse-fehlen'), vorbei: T('vorbei') }));
export const ERGEBNISWORTE = jeSprache(() => ({ aufgabe: T('aufgabe'), aenderung: T('aenderung'), entscheidung: T('entscheidung-wort'), test: T('test'), idee: T('idee-wort') }));
const STANDFARBE = { kommt: '', fehlt: 'gelb', vorbei: 'gut' };
const filterJetzt = (zustand) => (Object.hasOwn(TERMINFILTER, zustand.filter.Termine || '') ? zustand.filter.Termine : 'alle');

function sichtbareTermine(d, zustand) {
  const treffer = trefferkennungen(d, suchwort(zustand));
  const etappe = zustand.pmfilter.etappe;
  return eintraegeVon(d, 'termin').filter((e) => (!treffer || treffer.has(e.eintrag_id)) && (!etappe || zusatzMit(d, e.eintrag_id).etappe_id === etappe));
}
export const ergebniszahl = (d, id) => { const n = ergebnisseZu(d, id).length; return n ? mehrzahl(n, T('ergebnis'), T('ergebnisse')) : ''; };

function terminzeile(d, e, stand, zustand, tun) {
  const z = zusatzMit(d, e.eintrag_id);
  const [tag, monat] = kalenderblatt(z.datum);
  const angaben = [[wochentag(z.datum), z.uhrzeit].filter(Boolean).join(', '), etappeKurz(d, z.etappe_id), stand === 'vorbei' ? (z.ohne_ergebnis ? T('kam-nichts-heraus') : ergebniszahl(d, e.eintrag_id)) : '', z.uhrzeit_pruefen ? T('uhrzeit-bitte-pruefen') : ''].filter(Boolean).join(' · ');
  return pmzeile(e, angaben, [hinweisschilder(d, e), !z.datum ? gruppenschild(T('datum-fehlt'), 'fehler') : gruppenschild(TERMINSTAND(stand), STANDFARBE[stand]), stand === 'fehlt' || (stand === 'vorbei' && !z.ergebnisse_am) ? knopf(T('festhalten'), () => tun.zuErgebnissen(e.eintrag_id), '', { ...fuehrtZu('ergebnisse', e.eintrag_id), id: 'festhalten-' + e.eintrag_id, 'aria-label': T('festhalten') + ': ' + N(e) }) : null, bearbeitenKnopf(e, tun)], tun,
    { gesucht: zustand.gesucht === e.eintrag_id, blatt: el('div', { klasse: 'kalenderblatt', 'aria-label': tagWort(z.datum) || T('datum-fehlt') }, el('b', {}, tag), el('span', {}, monat)) });
}

function terminliste(d, zustand, tun) {
  const wahl = zustand.wahl.Termine;
  const neben = !!eintragMit(d, wahl) && eintragMit(d, wahl).ablage === 'aktiv';
  const alle = sichtbareTermine(d, zustand);
  const gruppen = termingruppen(d, alle);
  const f = filterJetzt(zustand);
  const zeige = ['fehlt', 'kommt', 'vorbei'].filter((g) => (f === 'alle' || f === g) && gruppen[g].length);
  const kurz = (e, stand) => { const z = zusatzMit(d, e.eintrag_id); return kurzzeile(e, wahl === e.eintrag_id, [tagWort(z.datum) || T('datum-fehlt'), stand === 'fehlt' ? T('ergebnisse-fehlen') : stand === 'vorbei' && ergebniszahl(d, e.eintrag_id) ? ergebniszahl(d, e.eintrag_id) : etappeKurz(d, z.etappe_id)].filter(Boolean), tun); };
  const leer = suchwort(zustand) ? nichtsGefunden(zustand, tun) : el('p', { klasse: 'neben' }, eintraegeVon(d, 'termin').length ? T('kein-termin-hier') : T('noch-keine-termine'));
  return el('div', { klasse: 'stapel', id: 'eintragsliste' }, zeige.map((g) => [el('h2', { klasse: 'listengruppe' + (neben ? ' daneben' : '') }, TERMINFILTER[g]), gruppen[g].map((e) => (neben ? kurz(e, g) : terminzeile(d, e, g, zustand, tun)))]), zeige.length ? null : leer);
}

// Thema und Datum reichen. Eine Kalenderdatei geht auch über die Fläche darunter.
function neuerTerminKarte(tun) {
  const titel = el('input', { type: 'text', id: 'neuereintrag', 'data-halb': '1', placeholder: T('worum-geht-es-2'), 'aria-label': T('worum-geht-es-2'), maxlength: 300, autocomplete: 'off' });
  const datum = el('input', { type: 'date', id: 'neuesdatum', 'data-halb': '1', 'aria-label': T('datum-wort'), min: '2000-01-01', max: '2999-12-31' });
  const uhr = el('input', { type: 'time', id: 'neueuhrzeit', 'data-halb': '1', 'aria-label': T('uhrzeit-wort') });
  const fehler = el('div', { klasse: 'fehlertext', id: 'terminfehler', role: 'alert' });
  const flaeche = ablagefeld('ablage kalenderablage', (l) => tun.liesKalender(l));
  flaeche.append(el('span', { klasse: 'luecke' }, T('kalenderdatei-hierher')), knopf(T('datei-auswaehlen'), () => tun.kalenderWaehlen(), '', { id: 'kalenderwaehlen' }));
  return el('form', { klasse: 'karte neufeld terminneu', novalidate: true, beiSubmit: (x) => {
    x.preventDefault();
    if (!titel.value.trim()) { fehler.textContent = T('schreib-worum-es-geht'); titel.focus(); return; }
    if (!datum.value || datum.value < '2000') { fehler.textContent = T('waehl-ein-datum'); datum.focus(); return; }
    const werte = [titel.value, datum.value, uhr.value];
    [titel, datum, uhr].forEach((f) => { f.value = ''; });
    tun.neuerTermin(...werte);
  } }, el('b', {}, T('neuer-termin')), el('div', { klasse: 'reihe eng neuzeile' }, titel, datum, uhr, el('button', { type: 'submit', klasse: 'knopf blau', id: 'termindazu' }, T('hinzufuegen'))), fehler, flaeche);
}

function terminrand(d, zustand, tun) {
  const alle = sichtbareTermine(d, zustand);
  const gruppen = termingruppen(d, alle);
  const f = zustand.ablage ? '' : filterJetzt(zustand);
  const punkt = (w, zeichen) => randpunkt('termin-' + w, zeichen, TERMINFILTER[w], String(w === 'alle' ? alle.length : gruppen[w].length), f === w, () => tun.setzeFilter(w), TERMINFILTER[w]);
  return randleiste(d, zustand, tun, el('div', { id: 'filterteil' }, leistentitel(T('filter')), punkt('alle', 'leer'), punkt('kommt', 'leer'), punkt('fehlt', 'laeuft'), punkt('vorbei', 'gut'), leistentitel(T('etappe-wort')), auswahlfeld('etappenfilter', etappenwerte(d, T('alle-etappen')), zustand.pmfilter.etappe, (w) => tun.setzePmfilter('etappe', w), { 'aria-label': T('etappe-wort') })));
}

// Was verknüpft ist, mit Art, Titel und den Angaben aus seinem Reiter
function ergebnisangaben(d, x) {
  if (x.zeile) return [x.zeile.wer ? T('beschlossen-von', x.zeile.wer) : '', T('steht-im-projektverlauf')].filter(Boolean).join(' · ');
  const z = zusatzMit(d, x.id);
  if (x.art === 'aufgabe') return [z.person_id ? T('wer-ist', personName(d, z.person_id)) : T('wer-fehlt'), z.faellig_am ? T('bis-am', tagWort(z.faellig_am)) : '', etappeKurz(d, z.etappe_id), istAbgeschlossen(d, x.eintrag) ? T('erledigt-2') : ''].filter(Boolean).join(' · ');
  return etappeKurz(d, z.etappe_id) || T('noch-keiner-etappe');
}
const ergebnistitel = (x) => (x.zeile ? x.zeile.titel : N(x.eintrag));
const zumErgebnis = (x, tun) => (x.zeile ? tun.zeigeVerlauf(x.id) : tun.zeigeEintrag(x.id));

function termindetail(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const z = zusatzMit(d, id);
  const stand = terminStand(d, e);
  const da = ergebnisseZu(d, id);
  const uhr = el('input', { type: 'time', id: 'terminuhrzeit', value: z.uhrzeit || '', beiChange: () => tun.setzeTermin(id, 'uhrzeit', uhr.value) });
  const ort = el('input', { type: 'text', id: 'terminort', value: z.ort || '', maxlength: 300, autocomplete: 'off', beiInput: () => tun.setzeFeld(id, 'ort', ort.value) });
  return einzelheiten(e, T('einzelheiten-zum-termin'),
    el('div', { klasse: 'reihe detailkopf' }, gruppenschild(TERMINSTAND(stand), STANDFARBE[stand]), el('div', { klasse: 'luecke' }), knopf(T('schliessen-kreuz'), () => tun.waehleEintrag(null), '', { id: 'detailzu', 'aria-label': T('schliessen') })),
    mitName(T('worum-geht-es-2'), titelfeld(e, tun)),
    el('div', { klasse: 'zweispaltig' }, mitName(T('datum-wort'), datumsfeld('termindatum', z.datum, (x) => tun.setzeTermin(id, 'datum', x))), mitName(T('uhrzeit-wort'), uhr)),
    gelbeHinweise(hinweiseZu(d, e)),
    z.uhrzeit_pruefen ? el('p', { klasse: 'achtungzeile tunrand' }, symbol('warnung', 22), T('uhrzeit-pruefen-satz')) : null,
    el('div', { klasse: 'zweispaltig' }, mitName(T('ort-wort'), ort), etappenfeld(d, id, tun)),
    quellzeile(d, e),
    el('div', { klasse: 'feld' }, el('b', {}, T('was-kam-heraus')), el('div', {}, knopf(z.ergebnisse_am ? T('ergebnisse-ergaenzen') : T('ergebnisse-festhalten'), () => tun.zuErgebnissen(id), 'blau', { ...fuehrtZu('ergebnisse', id), id: 'zuergebnissen' }))),
    el('section', { klasse: 'feld', 'aria-label': T('verknuepft-mit') }, el('b', {}, T('verknuepft-mit')),
      da.map((x) => el('div', { klasse: 'reihe eng' }, el('button', { type: 'button', klasse: 'kaertchen', beiClick: () => zumErgebnis(x, tun) }, el('b', {}, ERGEBNISWORTE[x.art] + ': ', ergebnistitel(x))), knopf(T('verknuepfung-loesen'), () => tun.ergebnisLoesen(id, x.id), '', { 'aria-label': T('verknuepfung-loesen') + ': ' + ergebnistitel(x) }))),
      el('div', { klasse: 'reihe eng' }, ERGEBNISARTEN.map((a) => knopf('+ ' + ERGEBNISWORTE[a], () => tun.zuErgebnissen(id, a), '', { id: 'dazu-' + a })))),
    notizfeld(d, e, T('notiz'), tun, { id: 'notiz', placeholder: T('nur-fuer-dich-ohne-ki') }),
    el('div', { klasse: 'feld' }, el('b', {}, T('links-und-anhaenge')), anhangblock(d, id, zustand, tun, T('datei-hierher-ziehen')), el('p', { klasse: 'neben' }, T('link-oeffnet-nur-die-seite'))), detailende(e, tun), angelegtZeile(e));
}

// ---------- „Was kam heraus?“ ----------

const ERGEBNISFRAGE = jeSprache(() => ({ aufgabe: [T('ergebnis-aufgabe-satz'), T('was-ist-zu-tun'), T('aufgabe-hinzufuegen')], aenderung: [T('ergebnis-aenderung-satz'), T('was-soll-anders-werden'), T('aenderung-hinzufuegen')], entscheidung: [T('ergebnis-entscheidung-satz'), T('was-wurde-entschieden'), T('entscheidung-hinzufuegen')], test: [T('ergebnis-test-satz'), T('was-soll-geprueft-werden'), T('test-hinzufuegen')], idee: [T('ergebnis-idee-satz'), T('was-ist-die-idee'), T('idee-hinzufuegen')] }));

function ergebnisformular(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const z = zusatzMit(d, id);
  const art = ERGEBNISARTEN.includes(zustand.ergebnisart) ? zustand.ergebnisart : 'aufgabe';
  const [satz, frage, los] = ERGEBNISFRAGE[art];
  const fehler = el('div', { klasse: 'fehlertext', id: 'ergebnisfehler', role: 'alert' });
  const text = (kennung, platz = '') => el('input', { type: 'text', id: 'ergebnis-' + kennung, 'data-halb': '1', maxlength: 300, autocomplete: 'off', placeholder: platz });
  const titel = text('titel');
  const etappe = auswahlfeld('ergebnis-etappe', etappenwerte(d), z.etappe_id, () => {});
  const werte = { titel: () => titel.value };
  let felder = [];
  let fehltName = () => false;
  if (['aufgabe', 'aenderung', 'test'].includes(art)) werte.etappe = () => etappe.value || null;
  if (art === 'aufgabe') {
    const wer = werfeldNeu('ergebnis-wer', personenwerte(d));
    fehltName = wer.fehltName;
    const bis = el('input', { type: 'date', id: 'ergebnis-bis', 'data-halb': '1', min: '2000-01-01', max: '2999-12-31' });
    Object.assign(werte, { wer: wer.hole, bis: () => (bis.value >= '2000' ? bis.value : null) });
    felder = [mitName(T('wer'), wer.feld), mitName(T('bis-wann'), bis), mitName(T('gehoert-zur-etappe'), etappe)];
  } else if (art === 'aenderung') felder = [mitName(T('gehoert-zur-etappe'), etappe)];
  else if (art === 'entscheidung') {
    const [wer, grund] = [text('wer', T('freiwillig-klein')), text('grund', T('freiwillig-klein'))];
    Object.assign(werte, { wer: () => wer.value, grund: () => grund.value });
    felder = [mitName(T('von-wem'), wer), mitName(T('grund-wort'), grund)];
  } else if (art === 'test') {
    const zu = auswahlfeld('ergebnis-zu', [['', T('keine')], ...eintraegeVon(d, 'aenderung').map((x) => [x.eintrag_id, N(x)])], '', () => {});
    werte.zu = () => zu.value || null;
    felder = [mitName(T('gehoert-zur-etappe'), etappe), mitName(T('prueft-diese-aenderung'), zu)];
  }
  return el('form', { klasse: 'karte stapel', id: 'ergebnisformular', novalidate: true, beiSubmit: (x) => {
    x.preventDefault();
    if (!titel.value.trim()) { fehler.textContent = T('schreib-zuerst-etwas'); titel.focus(); return; }
    if (fehltName()) return;
    tun.neuesErgebnis(id, art, Object.fromEntries(Object.entries(werte).map(([k, hole]) => [k, hole()])), () => leereFelder(x.target));
  } }, el('h2', {}, T('neues-ergebnis-aus')), el('div', { klasse: 'feld', role: 'group', 'aria-label': T('was-ist-es-2') }, el('b', {}, T('was-ist-es-2')), el('div', { klasse: 'umschalter ergebnisarten' }, ERGEBNISARTEN.map((a) => el('button', { type: 'button', id: 'ergebnisart-' + a, 'aria-pressed': String(a === art), beiClick: () => tun.setzeErgebnisart(a) }, ERGEBNISWORTE[a])))),
  el('p', { klasse: 'neben' }, satz), mitName(frage, titel), fehler, felder.length ? el('div', { klasse: 'zweispaltig' }, felder) : null,
  el('p', { klasse: 'hellfeld' }, el('b', {}, T('wird-automatisch-verknuepft')), ' ', T('termin-zeichen', terminName(d, e))),
  el('div', { klasse: 'reihe eng' }, el('button', { type: 'submit', klasse: 'knopf blau', id: 'ergebnisdazu' }, los), knopf(T('vorhandenes-verknuepfen'), () => tun.vorhandenesVerknuepfen(id), '', { id: 'vorhandenes' })));
}

function ergebnisseite(d, e, zustand, tun) {
  const id = e.eintrag_id;
  const z = zusatzMit(d, id);
  const da = ergebnisseZu(d, id);
  return el('main', { klasse: 'mitte ablaufseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'listentitel', tabindex: '-1' }, T('was-kam-heraus')), el('p', { klasse: 'neben' }, [N(e), wochentag(z.datum), tagWort(z.datum)].filter(Boolean).join(', ')), el('div', { klasse: 'reihe eng' }, knopf('← ' + T('zurueck'), () => tun.stufe2('Termine', null), 'gross', { id: 'stufezurueck' }))),
    ergebnisformular(d, e, zustand, tun),
    da.length ? [el('h2', {}, T('schon-festgehalten')), da.map((x) => el('div', { klasse: 'eintragszeile ergebniszeile', id: 'ergebnis-' + x.id }, el('span', { klasse: 'ergebnisart' }, gruppenschild(ERGEBNISWORTE[x.art])), el('div', { klasse: 'luecke' }, el('b', {}, ergebnistitel(x)), el('div', { klasse: 'klein' }, ergebnisangaben(d, x))),
      knopf(T('bearbeiten'), () => (x.zeile ? tun.entscheidungAendern(x.id) : zumErgebnis(x, tun)), '', { 'aria-label': T('bearbeiten-2') + ergebnistitel(x) }), knopf(T('entfernen-2'), () => tun.ergebnisLoesen(id, x.id), 'rahmenrot', { 'aria-label': T('entfernen-4', ergebnistitel(x)) })))] : null,
    d.PROJEKT[0].mit_ki === false ? null : el('section', { klasse: 'karte stapel', id: 'gibtprotokoll' }, el('h2', {}, T('gibt-es-ein-protokoll')), el('p', {}, T('gibt-es-ein-protokoll-satz')), el('div', {}, knopf(T('von-der-ki-heraussuchen'), () => tun.zumAbgleich(id), 'ki', { id: 'heraussuchen' }))),
    el('div', { klasse: 'reihe eng' }, knopf(T('fertig-wort') + ' →', () => tun.terminFertig(id, false), 'weiter gross', { id: 'terminfertig' }), da.length ? null : knopf(T('es-kam-nichts-heraus'), () => tun.terminFertig(id, true), 'hoch', { id: 'nichtsheraus' })));
}

// Nach „Fertig“: was festgehalten ist und wo es jetzt steht
function danachkarte(d, id, tun) {
  const e = eintragMit(d, id);
  if (!e || !zusatzMit(d, id).ergebnisse_am) return null;
  const da = ergebnisseZu(d, id);
  const je = ERGEBNISARTEN.map((a) => da.find((x) => x.art === a)).filter(Boolean);
  return el('section', { klasse: 'karte gutkarte', id: 'festgehalten', role: 'status' }, el('h2', {}, el('span', { klasse: 'hakenkreis' }, symbol('haken', 18)), ' ', da.length ? T('festgehalten-zu', mehrzahl(da.length, T('ergebnis'), T('ergebnisse')), terminName(d, e)) : T('nichts-heraus-zu', terminName(d, e))), da.length ? el('p', {}, T('sie-stehen-jetzt-in')) : null,
    je.length ? el('div', { klasse: 'reihe eng' }, je.map((x) => knopf(T('art-ansehen', ERGEBNISWORTE[x.art]), () => zumErgebnis(x, tun), '', { id: 'ansehen-' + x.art }))) : null);
}

export function ansichtTermine(p, zustand, tun) {
  const d = p.daten;
  const e = eintragMit(d, zustand.wahl.Termine);
  const da = e && e.art === 'termin' && e.ablage === 'aktiv' ? e : null;
  if (zustand.stufe.Termine === 'ergebnisse' && da) return ergebnisseite(d, da, zustand, tun);
  return el('div', { klasse: 'zweiteilig' }, el('main', { klasse: 'mitte' }, danachkarte(d, zustand.pmDanach, tun),
    titelreihe(d, T('termine-wort'), zustand, tun, { satz: T('termine-satz'), knoepfe: [knopf(T('kalenderdatei-einlesen'), () => tun.kalenderWaehlen(), 'gross', { id: 'kalendereinlesen' }), abgleichknopf(d, tun)] }),
    mitEinzelheiten([da ? null : neuerTerminKarte(tun), terminliste(d, zustand, tun)], da ? termindetail(d, da, zustand, tun) : null)), terminrand(d, zustand, tun));
}
export const frischTermine = (p, zustand, tun) => (zustand.stufe.Termine ? [] : [...frischeMitte('#eintragsliste', () => terminliste(p.daten, zustand, tun)), ...frischeMitte('#filterteil', () => terminrand(p.daten, zustand, tun).querySelector('#filterteil'))]);
