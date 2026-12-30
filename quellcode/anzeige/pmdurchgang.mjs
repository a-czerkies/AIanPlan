// Was die KI in den Unterlagen gefunden hat, einzeln durchgehen: Widersprüche, Personen, Vorgaben, Aufgaben, Termine, Etappen, Entscheidungen und offene Fragen.
// Alles aus der Antwort ist Text. Nichts davon wird als HTML eingesetzt, und kein Link daraus lässt sich anklicken.
import { N, T } from '../logik/sprache.mjs';
import { el, gelbhinweis, tunhinweis, kiHinweis, knopf, mehrzahl } from './bau.mjs';
import { quellenDerAntwort } from './pmsuche.mjs';
import { angabequelle, quelleRot, quelleVoll, satzhinweis } from './pmquelle.mjs';
import { auswahlfeld, gelbeHinweise, mitName, werfeldNeu } from './pmteile.mjs';
import { datumAus, liesPm } from '../logik/pmformat.mjs';
import { etappenVon } from '../logik/plan.mjs';
import { ichPerson, personHeisst, personenListe } from '../logik/personen.mjs';
import { terminhinweise } from '../logik/unpassend.mjs';
import { andereAngabe, angabenMitQuelle, etappeHeisst, fundkarten, fundzahlen, gruende, klarerFund, letzterSammelschritt, moeglichePersonen, nimmbareKarten, offenerAbgleich, personenzahlen, pmAngabe, punktHeisst, sindTermine, unlesbareFunde, vorschlaegeZu, werVon, zeitraum } from '../logik/pmvorschlag.mjs';
import { textVon } from '../logik/projekt.mjs';
import { istTagwert, mitTagworten, tagWort } from '../logik/termine.mjs';
import { nichtErkanntes, unterlagenDer } from '../logik/lesbar.mjs';

// In welchem Reiter ein Teil steht
export const FUNDREITER = { widerspruch: 'Vorgaben', person: 'Vorgaben', vorgabe: 'Vorgaben', aufgabe: 'Aufgaben', termin: 'Termine', etappe: 'Plan', entscheidung: 'Vorgaben', frage: 'Vorgaben' };
const FUNDWORT = { widerspruch: () => [T('widersprueche'), T('fund-widerspruch'), T('zuerst-schild'), 'rot'], person: (x) => [T('personen-wort'), T('fund-person') + (x.unklar ? ' ' + (x.unklar === 1 ? T('eine-stelle-unklar') : T('n-stellen-unklar', x.unklar)) : ''), T('danach-2'), ''], vorgabe: (x) => [T('punkte-fuer-vorgaben'), x.namen, T('vorschlag-schild'), ''], aufgabe: () => [T('aufgaben-wort'), T('fund-aufgabe'), T('vorschlag-schild'), ''], termin: () => [T('termine-wort'), T('fund-termin'), T('vorschlag-schild'), ''], etappe: () => [T('etappen-gross'), T('fund-etappe'), T('vorschlag-schild'), ''], entscheidung: () => [T('entscheidungen-wort'), T('fund-entscheidung'), T('vorschlag-schild'), ''], frage: () => [T('offene-fragen'), T('fund-frage'), T('luecke-schild'), 'gelb'] };
const TEILTITEL = { person: () => T('diese-personen'), vorgabe: () => T('diese-punkte'), aufgabe: () => T('diese-aufgaben'), termin: () => T('diese-termine'), etappe: () => T('diese-etappen'), entscheidung: () => T('diese-entscheidungen'), frage: () => T('diese-fragen') };

const rot = (x) => el('b', { klasse: 'rotwort' }, x);
const reihung = (teile) => teile.filter(Boolean).flatMap((t, i) => (i ? [' · ', ...[t].flat()] : [t].flat()));
const fundtag = (daten, v, feld, zu) => { const { wert, offen } = pmAngabe(daten, v, feld); return wert ? tagWort(wert) + (v.inhalt.errechnet ? ' ' + T('errechnet-klammer') : '') : offen ? (zu ? T('noch-nicht-geklaert') : rot(T('noch-nicht-geklaert'))) : v.inhalt.datumstext || (zu ? T('kein-datum') : rot(T('kein-datum'))); };
// Die Zeile unter dem Titel. zu: schon entschieden, dann ist nichts mehr rot.
export function angabenzeile(d, v, zu = !!v.entschieden_am) {
  const i = v.inhalt || {};
  const etappe = i.etappe ? T('etappe-ist', i.etappe) : null;
  if (v.art === 'aufgabe') { const w = werVon(d, v); const fehlt = w.unklar ? T('noch-unklar') : w.offen ? T('noch-nicht-geklaert') : T('niemand-genannt'); return reihung([[T('wer-wort') + ': ', w.name || (zu ? fehlt : rot(fehlt))], [T('bis') + ': ', fundtag(d, v, 'bis', zu)], etappe, i.erledigt ? T('schon-erledigt') : null]); }
  if (v.art === 'termin') { const uhr = pmAngabe(d, v, 'uhrzeit').wert; return reihung([[fundtag(d, v, 'datum', zu)], uhr ? T('uhr-kurz', uhr) : null, i.ort || null, etappe]); }
  if (v.art === 'etappe') return reihung([[T('von-wort') + ': ', fundtag(d, v, 'von', zu)], [T('bis') + ': ', fundtag(d, v, 'bis', zu)]]);
  if (v.art === 'entscheidung') { const am = pmAngabe(d, v, 'am').wert; return reihung([i.von ? T('beschluss-von', i.von) : null, istTagwert(am) ? tagWort(am) : null, i.grund || null]); }
  if (v.art === 'frage') return i.warum ? [i.warum] : [];
  return reihung([etappe]);
}
export const mehrzeilen = (v) => (v.art === 'etappe' ? [v.inhalt.inhalt ? el('p', { klasse: 'klein' }, v.inhalt.inhalt) : null, v.inhalt.fertig_wenn ? el('p', { klasse: 'klein' }, el('b', {}, T('fertig-wenn-wort') + ': '), v.inhalt.fertig_wenn) : null] : null);
export const weiteresZeile = (v) => ((v.inhalt.weiteres || []).length ? el('p', { klasse: 'klein' }, T('ausserdem-steht-da', v.inhalt.weiteres.join(' · '))) : null);

// Der Satz bleibt, wie die KI ihn geschrieben hat. Die App sagt nur, dass darin noch die andere Angabe steht.
// Passt der neue Termin nicht zu dem, was schon hier steht, sagt es die App. Übernehmen geht trotzdem.
export const fundterminhinweise = (d, v) => (v.art !== 'termin' || v.entschieden_am ? null : gelbeHinweise(terminhinweise(d, { datum: pmAngabe(d, v, 'datum').wert, uhrzeit: pmAngabe(d, v, 'uhrzeit').wert, etappe_id: (etappeHeisst(d, v.inhalt.etappe) || {}).eintrag_id })));
export const nochAnders = (d, fund) => (andereAngabe(d, fund) ? tunhinweis(T('andere-angabe-steht-noch')) : null);

// Übernommen oder verworfen, jeweils mit „Rückgängig“
export const entschiedenteil = (v, tun, worte = {}) => [el('span', { klasse: v.entscheidung === 'übernommen' ? 'entschiedenja' : 'entschiedennein' }, v.entscheidung === 'übernommen' ? '✓ ' + (worte.ja || T('uebernommen')) : v.entscheidung === 'erledigt' ? T('geklaert') : worte.nein || T('verworfen-wort')), knopf(T('rueckgaengig'), () => tun.fundZurueck(v.vorschlag_id), '', { id: 'fundzurueck-' + v.vorschlag_id, 'aria-label': T('rueckgaengig-zu', v.titel) })];

export function etappennamen(d, v) {
  const aus = vorschlaegeZu(d, v.abgleich_id).filter((x) => x.art === 'etappe' && x.entscheidung !== 'verworfen').map((x) => x.titel);
  return [...new Set([...etappenVon(d).map((e) => e.titel), ...aus, ...(v.inhalt.etappe ? [v.inhalt.etappe] : [])])];
}
// „Ändern“ öffnet den Vorschlag an Ort und Stelle.
export function fundformular(d, fund, tun, { los = T('uebernehmen-2'), nur = null } = {}) {
  const v = klarerFund(d, fund);
  const felder = {};
  const text = (name, wert, mehr = {}) => { const f = el('input', { type: 'text', id: 'fund-' + name, autocomplete: 'off', ...mehr }); f.value = wert || ''; felder[name] = () => f.value.trim() || null; return f; };
  const lang = (name, wert) => { const f = el('textarea', { id: 'fund-' + name, rows: '4' }); f.value = wert || ''; felder[name] = () => f.value.trim() || null; return f; };
  const tag = (name) => { const f = el('input', { type: 'date', id: 'fund-' + name }); f.value = pmAngabe(d, v, name).wert || ''; felder[name] = () => f.value || null; return f; };
  const etappe = () => { const f = auswahlfeld('fund-etappe', [['', T('keine-etappe')], ...etappennamen(d, v).map((n) => [n, n])], v.inhalt.etappe || '', () => {}); felder.etappe = () => f.value || null; return mitName(T('etappe-wort'), f); };
  let fehltName = () => false;
  // Auch Personen, die erst mit dieser Antwort kommen, stehen zur Wahl. Es gilt der Name.
  const wer = () => { const jetzt = werVon(d, v).name || ''; const namen = [...new Set([...personenListe(d).map((p) => p.name), ...vorschlaegeZu(d, v.abgleich_id).filter((x) => x.art === 'person' && !x.inhalt.unklar && x.entscheidung !== 'verworfen').map((x) => x.titel), ...(jetzt ? [jetzt] : [])])]; const w = werfeldNeu('fund-wer', namen.map((n) => [n, (ichPerson(d) || {}).name === n ? T('name-ich', n) : n]), jetzt); fehltName = w.fehltName; felder.wer = () => { const x = w.hole(); return x ? x.neu || x.id : null; }; return w.feld; };
  const titel = v.art === 'vorgabe' ? null : text('titel', v.titel);
  const je = {
    aufgabe: () => [mitName(T('wer'), wer()), mitName(T('bis'), tag('bis')), etappe()],
    termin: () => [mitName(T('datum-wort'), tag('datum')), mitName(T('uhrzeit-wort'), (() => { const f = el('input', { type: 'time', id: 'fund-uhrzeit' }); f.value = pmAngabe(d, v, 'uhrzeit').wert || ''; felder.uhrzeit = () => f.value || null; return f; })()), mitName(T('ort-wort'), text('ort', v.inhalt.ort)), etappe()],
    etappe: () => [mitName(T('von-wort'), tag('von')), mitName(T('bis'), tag('bis')), mitName(T('inhalt-wort'), lang('inhalt', v.inhalt.inhalt)), mitName(T('fertig-wenn-wort'), lang('fertig_wenn', v.inhalt.fertig_wenn))],
    entscheidung: () => [mitName(T('von-wem'), text('von', v.inhalt.von)), mitName(T('am-wort'), tag('am')), mitName(T('grund-wort'), text('grund', v.inhalt.grund))],
    vorgabe: () => [mitName(N({ art: 'vorgabe', titel: v.titel }), lang('text', v.inhalt.text))], frage: () => [], person: () => [], idee: () => [], aenderung: () => [etappe()], test: () => [etappe()],
  }[v.art]();
  const fehler = el('p', { klasse: 'fehlertext', role: 'alert' });
  return el('form', { klasse: 'karte stapel fundformular', id: 'fund-' + v.vorschlag_id, novalidate: true, beiSubmit: (e) => {
    e.preventDefault();
    const x = Object.fromEntries(Object.entries(felder).map(([k, hole]) => [k, hole()]));
    if ((titel && !x.titel) || (v.art === 'vorgabe' && !x.text)) { fehler.textContent = T('schreib-zuerst-etwas'); (titel || e.target.querySelector('textarea')).focus(); return; }
    if (fehltName()) return;
    tun.fundGeaendert(v.vorschlag_id, x, nur);
  } }, titel ? mitName(v.art === 'person' ? T('vor-und-nachname') : v.art === 'frage' ? T('frage-wort') : T('titel-wort'), titel) : null, fehler, je.length ? el('div', { klasse: v.art === 'vorgabe' ? 'stapel' : 'zweispaltig' }, je) : null, v.art === 'frage' && !v.fundstelle ? null : quelleVoll(d, v, tun),
  el('div', { klasse: 'reihe eng' }, el('button', { type: 'submit', klasse: 'knopf blau', id: 'fundspeichern' }, los), knopf(T('abbrechen'), () => tun.fundAendern(null, v.vorschlag_id), '', { id: 'fundabbrechen' })));
}

const dreiKnoepfe = (v, tun) => [knopf(T('uebernehmen-2'), () => tun.fundUebernehmen(v.vorschlag_id), 'blau', { id: 'fundja-' + v.vorschlag_id, 'aria-label': T('uebernehmen-zu', v.titel) }), knopf(T('aendern-2'), () => tun.fundAendern(v.vorschlag_id), '', { id: 'fundaendern-' + v.vorschlag_id, 'aria-label': T('aendern-zu', v.titel) }), knopf(T('verwerfen'), () => tun.fundVerwerfen(v.vorschlag_id), 'rahmenrot', { id: 'fundnein-' + v.vorschlag_id, 'aria-label': T('verwerfen-zu', v.titel) })];
export function fundzeile(d, fund, zustand, tun, kopf = null) {
  const v = klarerFund(d, fund);
  const titel = kopf || v.titel;
  if (!v.entschieden_am && zustand.pmseite.auf === v.vorschlag_id) return fundformular(d, v, tun);
  const angaben = angabenzeile(d, v);
  return el('div', { klasse: 'eintragszeile fundzeile', id: 'fund-' + v.vorschlag_id }, el('div', { klasse: 'luecke' }, el('b', {}, titel), angaben.length ? el('div', { klasse: 'klein angaben' }, angaben) : null, mehrzeilen(v), weiteresZeile(v), v.art === 'frage' && !v.fundstelle ? null : quelleVoll(d, v, tun), fundterminhinweise(d, v), nochAnders(d, fund)), el('div', { klasse: 'reihe eng fundknoepfe' }, v.entschieden_am ? entschiedenteil(v, tun) : dreiKnoepfe(v, tun)));
}

// Steht zu einem Punkt schon etwas da, stehen beide Fassungen nebeneinander.
function vorgabenkarte(d, fund, zustand, tun) {
  const v = klarerFund(d, fund);
  if (!v.entschieden_am && zustand.pmseite.auf === v.vorschlag_id) return fundformular(d, v, tun);
  const punkt = punktHeisst(d, v.titel);
  const name = punkt ? N(punkt.eintrag) : N({ art: 'vorgabe', titel: v.titel });
  const heute = punkt ? textVon(d, punkt.eintrag.eintrag_id).trim() : '';
  const zu = !!v.entschieden_am;
  const beide = !zu && heute && heute !== v.inhalt.text.trim();
  const fassung = (kopf, text, id) => el('div', { klasse: 'hellfeld stapel eng', id }, el('b', {}, kopf), el('p', { klasse: 'fliess' }, text));
  const knoepfe = zu ? entschiedenteil(v, tun) : beide ? [knopf(T('vorschlag-nehmen'), () => tun.fundUebernehmen(v.vorschlag_id, 'neu'), 'blau', { id: 'fundja-' + v.vorschlag_id }), knopf(T('beides-behalten'), () => tun.fundUebernehmen(v.vorschlag_id, 'beides'), '', { id: 'fundbeides-' + v.vorschlag_id }), knopf(T('aendern-2'), () => tun.fundAendern(v.vorschlag_id), '', { id: 'fundaendern-' + v.vorschlag_id, 'aria-label': T('aendern-zu', name) }), knopf(T('meins-behalten'), () => tun.fundVerwerfen(v.vorschlag_id), 'rahmenrot', { id: 'fundnein-' + v.vorschlag_id })] : dreiKnoepfe(v, tun);
  return el('section', { klasse: 'karte stapel eng fundpunkt', id: 'fund-' + v.vorschlag_id }, el('div', { klasse: 'reihe eng' }, el('h2', { klasse: 'luecke' }, name), punkt || zu ? null : el('span', { klasse: 'schild' }, T('neuer-punkt-schild')), beide ? null : el('div', { klasse: 'reihe eng fundknoepfe' }, knoepfe)),
    beide ? el('div', { klasse: 'zweispaltig fassungen' }, fassung(T('steht-hier'), heute, 'heute-' + v.vorschlag_id), fassung(T('vorschlag-der-ki'), v.inhalt.text, 'neu-' + v.vorschlag_id)) : el('p', { klasse: 'fliess' }, v.inhalt.text), quelleVoll(d, v, tun), nochAnders(d, fund), beide ? el('div', { klasse: 'reihe eng' }, knoepfe) : null);
}

function personenzeile(d, v, zustand, tun) {
  if (zustand.pmseite.auf === v.vorschlag_id && !v.entschieden_am) return fundformular(d, v, tun, { los: T('speichern'), nur: 'person' });
  const x = personenzahlen(d, v);
  const zahl = [x.aufgaben ? mehrzahl(x.aufgaben, T('aufgabe-wort'), T('aufgaben-wort')) : T('keine-aufgabe'), x.unterlagen === 1 ? T('in-1-unterlage') : T('in-n-unterlagen', x.unterlagen)].join(' · ');
  const ich = v.inhalt.ich || (ichPerson(d) && personHeisst(d, v.titel) === ichPerson(d));
  return el('div', { klasse: 'eintragszeile fundzeile', id: 'fund-' + v.vorschlag_id }, el('div', { klasse: 'luecke' }, el('b', {}, v.titel), (v.inhalt.genannt || []).length ? el('div', { klasse: 'klein angaben' }, T('so-steht-es-da', v.inhalt.genannt.join(', '))) : null, el('p', { klasse: 'klein quelle' }, zahl), v.fundstelle ? null : quelleRot(null)),
    el('div', { klasse: 'reihe eng fundknoepfe' }, ich ? el('span', { klasse: 'schild gutschild' }, T('das-bist-du')) : v.entschieden_am || personHeisst(d, v.titel) ? null : el('span', { klasse: 'schild' }, T('neu-schild')), v.entschieden_am ? entschiedenteil(v, tun) : [knopf(T('aendern-2'), () => tun.fundAendern(v.vorschlag_id), '', { id: 'fundaendern-' + v.vorschlag_id, 'aria-label': T('aendern-zu', v.titel) }), ich ? null : knopf(T('verwerfen'), () => tun.fundVerwerfen(v.vorschlag_id), 'rahmenrot', { id: 'fundnein-' + v.vorschlag_id, 'aria-label': T('verwerfen-zu', v.titel) })]));
}
export function unklarkarte(d, v, tun) {
  const wort = v.titel;
  const i = v.inhalt;
  if (v.entschieden_am) return el('div', { klasse: 'eintragszeile fundzeile', id: 'fund-' + v.vorschlag_id }, el('div', { klasse: 'luecke' }, el('b', {}, T('wer-ist-name', wort)), el('div', { klasse: 'klein angaben' }, i.person ? T('das-ist-name', i.person) : T('bleibt-ohne-namen'))), el('div', { klasse: 'reihe eng fundknoepfe' }, entschiedenteil(v, tun)));
  const namen = moeglichePersonen(i.vielleicht);
  const wo = v.fundstelle ? T('dort-steht', mitTagworten(v.fundstelle), i.stelle || wort) : T('in-unterlagen-steht', i.stelle || wort);
  return el('section', { klasse: 'karte stapel unklarkarte', id: 'fund-' + v.vorschlag_id }, el('div', { klasse: 'reihe eng' }, el('span', { klasse: 'schild gelbschild' }, T('unklar-schild')), el('h2', {}, T('wer-ist-name', wort))), el('p', {}, wo, namen.length ? ' ' + T('koennte-sein', namen.join(T('oder'))) : ''), v.fundstelle ? null : quelleRot(null),
    el('div', { klasse: 'reihe eng' }, namen.map((n, k) => knopf(T('das-ist-name', n), () => tun.fundPerson(v.vorschlag_id, n), '', { id: 'person-ja-' + v.vorschlag_id + (k ? '-' + k : '') })), knopf(T('das-ist-jemand-anders'), () => tun.fundPersonAnders(v.vorschlag_id), '', { id: 'person-anders-' + v.vorschlag_id }), knopf(T('ich-weiss-es-nicht'), () => tun.fundPerson(v.vorschlag_id, ''), '', { id: 'person-offen-' + v.vorschlag_id })), el('p', { klasse: 'neben' }, T('unklar-landet')));
}

// ---------- Widerspruch ----------

export function widerspruchtitel(d, v) {
  const n = new Set(v.inhalt.quellen || []).size;
  const tage = (v.inhalt.angaben || []).every((a) => datumAus(a.text));
  return n > 1 ? (n === 2 ? T(tage ? 'zwei-nennen-tage' : 'zwei-sagen-verschiedenes') : T(tage ? 'n-nennen-tage' : 'n-sagen-verschiedenes', n)) : T('beides-in-einer');
}
// Alle Angaben sehen genau gleich aus, damit keine bevorzugt wirkt.
export const angabenkacheln = (d, v, tun, kennung = (i) => 'stimmt-' + i) => [el('b', { klasse: 'angabenfrage' }, T('welche-angabe-stimmt')), el('div', { klasse: 'zweispaltig angabenpaar' }, angabenMitQuelle(d, v).map((a, i) => el('div', { klasse: 'angabenkachel' }, el('b', {}, mitTagworten(a.text)), angabequelle(d, v, a, tun), a.neuer ? el('p', { klasse: 'klein' }, T('unterlage-ist-neuer')) : null, knopf(T('das-stimmt'), () => tun.fundKlaeren(v.vorschlag_id, i), 'blau', { id: kennung(i), 'aria-label': T('das-stimmt-zu', a.text) }))))];
export function widerspruchteile(d, v, zustand, tun) {
  const feld = el('input', { type: 'text', id: 'widerspruchtext', placeholder: T('schreib-was-stimmt'), 'aria-label': T('keins-davon-allein'), autocomplete: 'off' });
  const trage = () => { if (!feld.value.trim()) { feld.focus(); return; } tun.fundKlaeren(v.vorschlag_id, null, feld.value); };
  feld.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); trage(); } });
  if (v.entschieden_am) return [el('div', { klasse: 'eintragszeile fundzeile', id: 'fund-' + v.vorschlag_id }, el('div', { klasse: 'luecke' }, el('b', {}, v.inhalt.offen ? T('steht-als-frage') : v.inhalt.beides ? T('beides-stimmt') : mitTagworten(v.inhalt.antwort)), quelleRot(v.fundstelle)), el('div', { klasse: 'reihe eng fundknoepfe' }, entschiedenteil(v, tun, { ja: T('geklaert') })))];
  return [el('section', { klasse: 'karte rotkarte', id: 'fund-' + v.vorschlag_id }, el('h2', {}, widerspruchtitel(d, v)), el('p', {}, T('ki-hat-nichts-entschieden'))),
    angabenkacheln(d, v, tun),
    el('section', { klasse: 'karte stapel' }, el('b', {}, T('keins-davon-allein')), feld, el('div', { klasse: 'reihe eng' }, knopf(T('eintragen'), trage, '', { id: 'widerspruchein' }), knopf(sindTermine(d, v) ? T('beides-zwei-termine') : T('beides-stimmt'), () => tun.fundBeides(v.vorschlag_id), '', { id: 'beidesstimmt' }), knopf(T('weiss-nicht-frage'), () => tun.fundAlsFrage(v.vorschlag_id), '', { id: 'alsfrage' }))),
    el('p', { klasse: 'neben' }, T('andere-angabe-bleibt'))];
}

// ---------- Übersicht ----------

// Zeilen, die die App nicht zuordnen konnte, und Zahlen, die nicht stimmen. Nichts davon verschwindet still.
export function leseprobleme(d, abgleich) {
  const kaputt = unlesbareFunde(d, abgleich.abgleich_id);
  const offen = nichtErkanntes(abgleich);
  const x = abgleich.antwort_roh ? liesPm(abgleich.antwort_roh, new Date(abgleich.eingelesen_am)) : { abweichungen: [], ende: true };
  const name = (a) => (a === 'geaendert' ? T('geaendertes') : a === 'neu' ? T('neues-wort') : a === 'widerspruch' ? T('widersprueche') : (FUNDWORT[a] ? FUNDWORT[a]({})[0] : a));
  const ungelesen = unterlagenDer(abgleich).filter((u) => !u.gelesen);
  return [kaputt ? gelbhinweis(kaputt === 1 ? T('fund-nicht-lesbar') : T('funde-nicht-lesbar', kaputt)) : null, x.abweichungen.length || !x.ende ? el('section', { klasse: 'karte gelbkarte stapel eng tunrand', id: 'zahlenstimmennicht' }, el('h2', {}, T('vielleicht-fehlt-etwas')), x.ende ? null : el('p', {}, T('antwort-war-nicht-ganz')), x.abweichungen.map((a) => el('p', {}, T('ki-nennt-gelesen', name(a.art), a.soll, a.ist)))) : null,
    ungelesen.length ? el('section', { klasse: 'karte gelbkarte stapel eng tunrand', id: 'nichtlesbar' }, el('h2', {}, T('nicht-lesbar-titel')), el('p', {}, T('nicht-lesbar-satz')), el('ul', { klasse: 'schmalliste' }, ungelesen.map((u) => el('li', {}, u.name || u.kennung)))) : null,
    offen.length ? el('details', { klasse: 'karte', id: 'nichterkannt' }, el('summary', {}, offen.length === 1 ? T('eine-zeile-nicht-erkannt') : T('n-zeilen-nicht-erkannt', offen.length)), el('p', {}, T('nicht-erkannt-satz')), el('ul', { klasse: 'schmalliste' }, offen.map((z) => el('li', { klasse: 'fliess' }, z)))) : null];
}
export function unterlagensatz(abgleich) {
  const n = unterlagenDer(abgleich).length;
  const zeit = zeitraum(abgleich);
  return (n === 1 ? T('aus-1-unterlage') : T('aus-n-unterlagen', n)) + (zeit ? ' ' + (zeit[0] === zeit[1] ? T('zeit-vom', tagWort(zeit[0])) : T('zeit-vom-bis', tagWort(zeit[0]), tagWort(zeit[1]))) : '') + '.';
}
function uebersicht(d, abgleich, tun) {
  const zahlen = fundzahlen(d, abgleich);
  const alle = vorschlaegeZu(d, abgleich.abgleich_id);
  const offen = alle.filter((v) => !v.entschieden_am).length;
  const namen = () => { const l = alle.filter((v) => v.art === 'vorgabe').map((v) => N({ art: 'vorgabe', titel: v.titel })); return l.length > 5 ? T('und-mehr', l.slice(0, 4).join(', ')) : l.join(', '); };
  return el('main', { klasse: 'mitte ablaufseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'listentitel', tabindex: '-1' }, T('das-hat-ki-gefunden')), el('p', { klasse: 'neben' }, unterlagensatz(abgleich), ' ', offen === alle.length ? T('uebernommen-noch-nichts') : offen ? T('n-von-m-entschieden', alle.length - offen, alle.length) : T('fund-alles-entschieden'))),
    el('div', { klasse: 'reihe' }, knopf((offen ? T('durchgehen') : T('weiter')) + ' →', () => tun.fundeDurchgehen(), 'weiter gross', { id: 'durchgehen' }), knopf(T('spaeter-weitermachen'), () => tun.pmZurueck(), 'gross', { id: 'spaeter' })), kiHinweis(false, T('zu-jedem-eintrag-quelle')), quellenDerAntwort(abgleich), leseprobleme(d, abgleich),
    zahlen.map((x) => { const [titel, satz, schild, farbe] = FUNDWORT[x.art]({ ...x, namen: x.art === 'vorgabe' ? namen() : '' }); return el('button', { type: 'button', klasse: 'karte fundart', id: 'fundart-' + x.art, beiClick: () => tun.fundteil(x.art) }, el('span', { klasse: 'fundzahl' }, String(x.zahl)), el('span', { klasse: 'luecke' }, el('b', {}, titel), el('span', { klasse: 'klein' }, satz)), x.offen ? el('span', { klasse: 'schild ' + (farbe === 'rot' ? 'fehlerschild' : farbe === 'gelb' ? 'gelbschild' : '') }, x.offen < x.da ? T('noch-n-offen', x.offen) : schild) : el('span', { klasse: 'entschiedenja' }, '✓ ' + T('fertig-wort'))); }));
}

// Oben steht, wie viel hier liegt und dass unten alles auf einmal geht.
export function fundkopf(d, karten) {
  const offen = karten.filter((k) => k.teile.some((v) => !v.entschieden_am)).length;
  if (!offen) return el('p', { klasse: 'neben', role: 'status' }, T('neues-alles-entschieden'));
  return el('p', { klasse: 'neben', role: 'status' }, el('b', {}, offen < karten.length ? T('n-von-m-entschieden', karten.length - offen, karten.length) : offen === 1 ? T('eintraege-1') : T('eintraege-n', offen)), ' ' + T(nimmbareKarten(d, karten).length > 1 ? 'unten-alle-uebernehmen' : 'nur-was-du-bestaetigst'));
}
// „Alle 12 übernehmen“ nimmt, was offen und eindeutig ist. Danach steht dort das eine „Rückgängig“ für alles zusammen. wo: Gruppe oder „alle“
export function alleknopf(d, karten, tun, { wo = 'alle', klasse = '' } = {}) {
  const n = nimmbareKarten(d, karten).length;
  const zurueck = letzterSammelschritt(karten);
  return [n ? knopf(n === 1 ? T('einen-uebernehmen') : T('alle-n-uebernehmen', n), () => tun.alleUebernehmen(wo), klasse, { id: wo === 'alle' ? 'alleuebernehmen' : 'alle-' + wo }) : null,
    zurueck ? [el('span', { klasse: 'entschiedenja', role: 'status' }, '✓ ' + T('n-zusammen-uebernommen', zurueck.zahl)), knopf(T('rueckgaengig'), () => tun.alleZurueck(wo), '', { id: wo === 'alle' ? 'allezurueck' : 'allezurueck-' + wo, 'aria-label': T('alle-zurueck', zurueck.zahl) })] : null].flat().filter(Boolean);
}
export function liegtnoch(d, karten) { const l = gruende(d, karten); return l.length ? el('p', { klasse: 'neben' }, l.map(([g, n]) => T(`liegt-${g}-${n === 1 ? 1 : 'n'}`, n)).join(' ')) : null; }

function teilseite(d, abgleich, zustand, tun) {
  const { teil } = zustand.pmseite;
  const liste = vorschlaegeZu(d, abgleich.abgleich_id).filter((v) => v.art === teil);
  const offen = liste.filter((v) => !v.entschieden_am);
  // „Weiter“ steht nur hier unten.
  const fuss = (weiter) => el('div', { klasse: 'reihe' }, knopf('← ' + T('zur-uebersicht'), () => tun.zumGefundenen(), '', { id: 'zuruebersicht' }), weiter);
  const zahlen = fundzahlen(d, abgleich);
  const ort = el('p', { klasse: 'klein listenort' }, T('liste-n-von-m', zahlen.findIndex((x) => x.art === teil) + 1, zahlen.length, FUNDWORT[teil]({})[0]));
  if (teil === 'widerspruch') {
    const nr = Math.min(zustand.pmseite.nr || 0, liste.length - 1);
    const v = liste[nr];
    return el('main', { klasse: 'mitte ablaufseite' }, el('div', { klasse: 'seitenkopf' }, ort, el('h1', { id: 'listentitel', tabindex: '-1' }, v.titel), el('p', { klasse: 'neben' }, T('widerspruch-n-von-m', nr + 1, liste.length))), satzhinweis([v]), widerspruchteile(d, v, zustand, tun), fuss(v.entschieden_am ? knopf(T('weiter') + ' →', () => tun.fundWeiter(), 'weiter gross', { id: 'fundweiter' }) : null));
  }
  const unklar = offen.some((v) => v.inhalt.unklar);
  const karten = fundkarten(d, liste);
  const personen = zahlen.find((x) => x.art === 'person');
  const kopf = el('div', { klasse: 'seitenkopf' }, ort, el('h1', { id: 'listentitel', tabindex: '-1' }, TEILTITEL[teil]()), teil === 'person' ? el('p', { klasse: 'neben', role: 'status' }, personen.unklar ? T('n-personen-kopf', mehrzahl(personen.zahl, T('person-wort'), T('personen-wort')), personen.unklar) : mehrzahl(personen.zahl, T('person-wort'), T('personen-wort'))) : fundkopf(d, karten));
  const alle = teil === 'person' ? [] : [alleknopf(d, karten, tun, { klasse: 'blau gross' }), liegtnoch(d, karten)];
  const weiter = teil === 'person' ? knopf((offen.some((v) => !v.inhalt.unklar) ? T('stimmt-weiter') : T('weiter')) + ' →', () => tun.personenStimmen(), (unklar ? '' : 'weiter ') + 'gross', { id: 'fundweiter' }) : knopf(T('weiter') + ' →', () => tun.fundWeiter(), (offen.length ? '' : 'weiter ') + 'gross', { id: 'fundweiter' });
  const inhalt = teil === 'person' ? [liste.filter((v) => !v.inhalt.unklar).map((v) => personenzeile(d, v, zustand, tun)), liste.filter((v) => v.inhalt.unklar).map((v) => unklarkarte(d, v, tun)), el('div', {}, knopf(T('plus-person'), () => tun.fundPersonDazu(), '', { id: 'persondazu' })), el('p', { klasse: 'neben' }, T('personen-stehen-danach'))]
    : [liste.map((v) => (teil === 'vorgabe' ? vorgabenkarte(d, v, zustand, tun) : fundzeile(d, v, zustand, tun))), teil === 'aufgabe' ? el('p', { klasse: 'neben' }, T('danach-genauso')) : teil === 'frage' ? el('p', { klasse: 'neben' }, T('fragen-stehen-danach')) : null];
  return el('main', { klasse: 'mitte ablaufseite', id: 'fundteil', 'data-teil': teil }, kopf, kiHinweis(), satzhinweis(liste), inhalt, alle[0] && alle[0].length ? el('div', { klasse: 'reihe', id: 'allezusammen' }, alle[0]) : null, alle[1] || null, fuss(weiter));
}

export function ansichtPmDurchgang(p, zustand, tun) {
  const d = p.daten;
  const abgleich = offenerAbgleich(d, 'stand');
  if (!abgleich) return el('main', { klasse: 'mitte ablaufseite' }, el('h1', { id: 'listentitel', tabindex: '-1' }, T('das-hat-ki-gefunden')), el('p', {}, T('hier-wartet-nichts')), el('div', {}, knopf('← ' + T('zurueck'), () => tun.pmZurueck(), 'gross')));
  return zustand.pmseite.teil && vorschlaegeZu(d, abgleich.abgleich_id).some((v) => v.art === zustand.pmseite.teil) ? teilseite(d, abgleich, zustand, tun) : uebersicht(d, abgleich, tun);
}
