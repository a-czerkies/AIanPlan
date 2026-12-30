// Der Kasten „Austausch“ auf beiden Seiten und die Seiten zum Abgeben und Holen. Alles aus fremden Dateien erscheint nur als Text.
import { N, T } from '../logik/sprache.mjs';
import { ablagefeld, el, gelbhinweis, knopf, mehrzahl, symbol } from './bau.mjs';
import { etappengruppe, gruppenschild, titelreihe } from './liste.mjs';
import { artschild } from './team.mjs';
import { fragenKnopf, fragenListe } from './pruefung.mjs';
import { abgabeschild, festerText, fremdeLinks } from './abgabe.mjs';
import { abgabeinhalt, abzugeben, eintraegeFuer, geaenderteFelder, jeAbgegeben, seitLetztemStand, vergleicheAbgabe, vergleicheStand } from '../logik/abgabe.mjs';
import { imBauauftrag } from '../logik/rueckgabe.mjs';
import { anhaengeVon } from '../logik/projekt.mjs';
import { istAbgeschlossen } from '../logik/eintraege.mjs';
import { KLASSEN, tagMitJahr } from '../logik/ideen.mjs';
import { tagWortLang, tagMitMonat, wannZuletzt } from '../logik/termine.mjs';
import { artVon } from '../logik/team.mjs';
import { vomHauptprojekt } from '../logik/zuordnung.mjs';

const tagGanz = (zeit) => tagMitJahr(new Date(zeit));

// ---------- Der Kasten ----------

const zahlschild = (reiter, text) => el('span', { klasse: 'schild austauschzahl', 'data-reiter': reiter }, text);
// Was null ist, steht nicht da. Zurückgezogenes ist eigens benannt.
const zahlschilder = ({ aufgabe = 0, aenderung = 0, aufgabeWeg = 0, aenderungWeg = 0 }) => [
  aufgabe ? zahlschild('Aufgaben', mehrzahl(aufgabe, T('aufgabe'), T('aufgaben-wort'))) : null, aenderung ? zahlschild('Änderungen', mehrzahl(aenderung, T('aenderung'), T('aenderungen-3'))) : null,
  aufgabeWeg ? zahlschild('Aufgaben', aufgabeWeg === 1 ? T('1-aufgabe-zurueckgezogen') : T('n-aufgaben-zurueckgezogen', aufgabeWeg)) : null, aenderungWeg ? zahlschild('Änderungen', aenderungWeg === 1 ? T('1-aenderung-zurueckgezogen') : T('n-aenderungen-zurueckgezogen', aenderungWeg)) : null].filter(Boolean);
// tun: Hier ist etwas zu tun. Dann hat der Knopf den gelben Rand.
const austauschknopf = (id, icon, text, noetig, tu) => knopf([symbol(icon, 22), el('span', {}, text)], tu, 'austauschknopf' + (noetig ? ' tunrand' : ''), { id });
function austauschkasten(titel, [holsatz, holknopf], [gebesatz, gebeknopf], nimm, dazu = null, hinweise = []) {
  const k = ablagefeld('austausch', nimm);
  k.id = 'austausch';
  k.setAttribute('role', 'region');
  k.setAttribute('aria-labelledby', 'austauschtitel');
  const kopf = el('h2', { id: 'austauschtitel' }, symbol('tausch', 26), titel);
  k.append(dazu ? el('div', { klasse: 'austauschkopf' }, kopf, dazu) : kopf, el('div', { klasse: 'austauschraster' }, el('div', { klasse: 'austauschsatz' }, holsatz), holknopf, el('hr'), el('div', { klasse: 'austauschsatz' }, gebesatz), gebeknopf), ...hinweise);
  return k;
}
// Die ruhige Zeile unter dem Satz zum Holen. Wo der Browser keine Ordner lesen kann, fehlt sie.
function ordnerzeile(tun, wort) {
  const name = tun.ordnername();
  if (name === null) return null;
  const klein = (id, text, tu) => knopf(text, tu, 'ordnerknopf', { id });
  return el('span', { klasse: 'ordnerzeile', id: 'ordnerzeile' }, name ? [el('span', { klasse: 'ordnername' }, el('b', { klasse: 'ordnerwort' }, T('aus-dem-ordner')), ' ', el('b', {}, name)), klein('ordneraendern', T('aendern-kurz'), () => tun.ordnerFestlegen(true)), klein('ordnervergessen', T('vergessen'), () => tun.ordnerVergessen())] : [el('span', {}, wort), klein('ordnerfestlegen', T('ordner-festlegen'), () => tun.ordnerFestlegen())]);
}
// Wie viel beim Holen neu wäre. Der Platz ist immer da, damit sich die Zahl austauschen lässt, ohne die Seite neu zu zeichnen.
export const neuplatz = (tun) => { const n = tun.neuzahl(); return el('span', { klasse: 'neuplatz', id: 'neuplatz' }, n ? el('span', { klasse: 'schild austauschzahl', id: 'neuzahl', 'data-reiter': 'Aufgaben' }, T('n-neu', n)) : null, tun.ordnerPruefbar() ? knopf(T('ordner-neu-pruefen'), () => tun.ordnerPruefen(), 'ordnerknopf', { id: 'ordnerpruefen' }) : null); };
const holsatz = (tun, ohne, mit) => [el('span', {}, tun.ordnername() ? mit : ohne), neuplatz(tun)];
const zuletztAbgegeben = (d) => (d.ABGABE || []).map((a) => a.abgegeben_am).sort((a, b) => Date.parse(a) - Date.parse(b)).pop();
// aufSeite: Der Kasten steht auf der Seite „Teilprojekte“ selbst.
function teilekasten(d, tun, aufSeite = false) {
  const teile = abzugeben(d);
  const liste = teile.flatMap((t) => t.liste);
  const gebaut = liste.filter((x) => x.was === 'neu' && imBauauftrag(d, x.id));
  // Ein Klick gibt gleich ab. Was man vorher wissen muss, steht deshalb schon hier.
  const hinweise = [teile.some((t) => tun.abgabeMitPasswort(t.id)) ? gelbhinweis(T('dateien-nicht-geschuetzt')) : null, gebaut.length ? gelbhinweis(gebaut.length === 1 ? T('eintrag-im-bauauftrag', gebaut[0].titel) : T('n-eintraege-im-bauauftrag', gebaut.length)) : null].filter(Boolean);
  const zahl = (art, weg) => liste.filter((x) => x.art === art && (x.was === 'zurueck') === weg).length;
  return austauschkasten(T('austausch-mit-teilen'), [[holsatz(tun, T('neue-dateien-bekommen'), T('neue-dateien-holen')), ordnerzeile(tun, T('liegen-alle-im-ordner'))], austauschknopf('teileholen', 'laden', T('von-teilprojekten-holen'), tun.neuzahl() > 0, () => tun.standEinlesen())],
    [liste.length ? [el('span', {}, T('noch-nicht-abgegeben') + ':'), zahlschilder({ aufgabe: zahl('aufgabe', false), aenderung: zahl('aenderung', false), aufgabeWeg: zahl('aufgabe', true), aenderungWeg: zahl('aenderung', true) })] : jeAbgegeben(d) ? T('alles-ist-abgegeben-zuletzt', wannZuletzt(zuletztAbgegeben(d))) : T('noch-nichts-zugeordnet'), austauschknopf('anteileabgeben', 'ausgabe', !teile.length ? T('an-teilprojekte-abgeben') : teile.length === 1 ? T('an-1-teilprojekt-abgeben') : T('an-n-teilprojekte-abgeben', teile.length), liste.length > 0, () => tun.gibAlleAb())],
    (dateien) => tun.standDateien(dateien), aufSeite ? null : knopf(T('zu-den-teilprojekten') + ' →', () => tun.zuTeilstaenden(), '', { id: 'zudenteilen' }), hinweise);
}
export function hauptkasten(d, tun) {
  const s = seitLetztemStand(d, tun.offenesHaupt());
  const fertig = s.aufgabe + s.aenderung > 0;
  const satz = fertig ? [el('span', {}, s.am ? T('seit-tag-nicht-abgegeben', tagWortLang(s.am)) : T('noch-nicht-abgegeben') + ':'), zahlschilder(s)] : s.neues ? T('haupt-kennt-stand-nicht') : s.am ? T('abgegeben-wann', wannZuletzt(s.am)) : T('zeig-dem-hauptprojekt');
  return austauschkasten(T('austausch-mit-haupt'), [[holsatz(tun, T('neues-vom-haupt'), T('neues-vom-haupt-holen')), ordnerzeile(tun, T('habt-ihr-ordner'))], austauschknopf('hauptholen', 'laden', T('vom-hauptprojekt-holen'), tun.neuzahl() > 0, () => tun.holeVomHaupt())],
    [satz, austauschknopf('anshauptabgeben', 'ausgabe', T('ans-hauptprojekt-abgeben'), fertig, () => tun.zumStandAbgeben())], (dateien) => tun.abgabeDateien(dateien));
}

// Kopf der Reiter „Aufgaben“ und „Änderungen“. Tauscht das Projekt aus, steht der Kasten zwischen „Neues abgleichen“ und den übrigen Knöpfen, sonst bleibt es eine Reihe.
export function austauschkopf(d, titel, zustand, tun, { satz, abgleich = null, davor = [], danach = [], ohneFrage = false }) {
  if (!['haupt', 'teil'].includes(artVon(d))) return titelreihe(d, titel, zustand, tun, { satz, knoepfe: [...davor, abgleich, ...danach], ohneFrage });
  const frage = ohneFrage ? null : fragenKnopf(d, zustand.fragenOffen, tun);
  if (frage) frage.classList.add('gross');
  const reihe = [...davor, ...danach, frage].filter(Boolean);
  return [titelreihe(d, titel, zustand, tun, { satz, knoepfe: [abgleich], ohneFrage: true }), artVon(d) === 'haupt' ? teilekasten(d, tun) : hauptkasten(d, tun), reihe.length ? el('div', { klasse: 'reihe eng', id: 'unterdemkasten' }, reihe) : null, frage && zustand.fragenOffen ? fragenListe(d, zustand.reiter, tun) : null];
}
// Alles vom Hauptprojekt steht oben in einer eigenen Gruppe und nicht noch einmal weiter unten: [vom Hauptprojekt, eigene]
export const teileNachHerkunft = (d, liste) => { const da = liste.filter((e) => vomHauptprojekt(d, e.eintrag_id)); return [da, da.length ? liste.filter((e) => !da.includes(e)) : liste]; };
export function hauptgruppe(d, liste, zeilen, zustand, tun, gewaehlt = null) {
  if (!liste.length) return null;
  const offen = liste.filter((e) => !istAbgeschlossen(d, e)).length;
  const auf = zustand.gruppen.vomhaupt !== false;
  const g = etappengruppe('vomhaupt', T('vom-hauptprojekt'), gruppenschild(T('n-offen', offen), offen ? 'offen' : 'null'), auf, (an) => tun.pmgruppeUm('vomhaupt', an), {}, el('p', {}, T('text-und-termin-vom-haupt')), zeilen);
  if (!auf && gewaehlt) g.append(el('div', { klasse: 'gruppeninhalt' }, gewaehlt));
  return g;
}

// ---------- Inhalt eines Eintrags ----------

const eintragsartWort = (art) => T(art === 'aufgabe' ? 'aufgabe' : 'aenderung');
const terminSatz = (tag) => (tag ? T('bis-termin', tagMitMonat(tag)) : '');
const angabenreihe = (...x) => x.filter(Boolean).join(' · ');
const artSatz = (x) => angabenreihe(eintragsartWort(x.art), x.art === 'aenderung' && x.klasse ? KLASSEN[x.klasse] : '', terminSatz(x.termin));
const HAUPTFELDNAME = { titel: () => T('titel'), termin: () => T('bis-wann'), text: () => T('text-vom-hauptprojekt'), klasse: () => T('was-ist-es'), wo: () => T('wo-ist-das'), ist: () => T('ist-wie-jetzt'), soll: () => T('soll-wie-sein'), schritte: () => T('schritte-bis-zum-fehler'), bleibt_gleich: () => T('was-nicht-aendern'), links: () => T('links-vom-hauptprojekt') };
const FELDER_AENDERUNG = ['ist', 'soll', 'wo', 'schritte', 'bleibt_gleich'];
const wertWort = (feld, wert) => (!wert || (Array.isArray(wert) && !wert.length) ? T('leer-klein') : feld === 'termin' ? tagMitMonat(wert) : feld === 'klasse' ? KLASSEN[wert] : feld === 'links' ? wert.map((l) => (l.name ? l.name + ': ' : '') + l.adresse).join('\n') : wert);

// Text, Links und bei Änderungen die Felder, wie sie das Hauptprojekt bestimmt
export const hauptinhalt = (inhalt, tun) => [festerText(HAUPTFELDNAME.text(), inhalt.text), FELDER_AENDERUNG.map((f) => festerText(HAUPTFELDNAME[f](), inhalt[f])), fremdeLinks(inhalt.links, tun)];

const austauschzeile = (id, titel, klein, schild, ...darunter) => el('div', { klasse: 'eintragszeile austauschzeile', id }, el('div', { klasse: 'luecke austauschtext' }, el('b', {}, titel), klein ? el('div', { klasse: 'klein' }, klein) : null, ...darunter), schild);
const WASSCHILDER = { neu: () => ['gutvoll', T('neu-schild')], geaendert: () => ['gelb', T('zustand-geaendert')], wieder: () => ['gelb', T('zustand-wieder-geoeffnet')], zurueck: () => ['', T('zustand-zurueckgezogen')] };
const wasSchild = (was) => { const [art, wort] = WASSCHILDER[was](); return gruppenschild(wort, art); };
// Oben auf jeder dieser Seiten geht es zurück in den Reiter, aus dem man kam.
const ZURUECK = { Plan: () => T('zurueck-zum-plan'), 'Änderungen': () => T('zurueck-zu-aenderungen') };
export const austauschzurueck = (zustand, tun) => el('div', {}, knopf((ZURUECK[zustand.reiter] || (() => T('zurueck-zu-aufgaben')))(), () => tun.zeigeReiter(zustand.reiter), 'hoch', { id: 'austauschzurueck' }));
const austauschseitenkopf = (titel, satz, zustand, tun) => el('div', { klasse: 'seitenkopf' }, austauschzurueck(zustand, tun), el('h1', { id: 'punkttitel', tabindex: '-1' }, titel), satz ? el('p', { klasse: 'neben hilfe' }, satz) : null);
const austauschseite = (id, titel, satz, zustand, tun, ...x) => el('main', { klasse: 'mitte ablaufseite', id }, austauschseitenkopf(titel, satz, zustand, tun), ...x.flat(3));
const austauschgruppe = (id, titel, schilder, zustand, tun, ...x) => etappengruppe(id, titel, schilder, zustand.gruppen[id] !== false, (an) => tun.pmgruppeUm(id, an), {}, ...x);
const teilgruppentitel = (name) => [el('span', { klasse: 'teilwort' }, T('teilprojekt') + ':'), ' ', name, ' ', artschild({ PROJEKT: [{ projektart: 'teil' }] })];

// ---------- Geholt ----------

const uebernehmenreihe = (tun) => el('div', { klasse: 'reihe' }, knopf(T('uebernehmen-schlicht'), () => tun.uebernimmGeholtes(), 'weiter hoch gross', { id: 'geholtuebernehmen' }), knopf(T('nicht-uebernehmen'), () => tun.geholtWeg(), 'hoch gross', { id: 'geholtweg' }));

function vorherJetzt(x, tun) {
  if (!x.vorher) return null;
  const felder = geaenderteFelder(x.art, x.vorher, x.inhalt);
  return felder.map((f) => el('div', { klasse: 'vorherjetzt' }, f === 'titel' ? null : el('b', { klasse: 'klein' }, HAUPTFELDNAME[f]()), el('div', {}, T('vorher-doppelpunkt') + ' ', wertWort(f, x.vorher[f])), f === 'links' && x.inhalt.links.length ? [el('b', {}, T('jetzt-doppelpunkt')), fremdeLinks(x.inhalt.links, tun, false)] : el('div', {}, el('b', {}, T('jetzt-doppelpunkt') + ' ', wertWort(f, x.inhalt[f])))));
}
function geholtzeile(d, x, zustand, tun) {
  const wahl = zustand.geholt.wahl.get(x.kennung);
  const seit = x.seit ? tagGanz(x.seit) : '';
  const klein = x.was === 'zurueck' ? angabenreihe(eintragsartWort(x.art), T(x.zu ? 'bleibt-erledigt-stehen' : 'kommt-ins-archiv')) : x.was === 'wieder' ? angabenreihe(eintragsartWort(x.art), seit ? T('war-erledigt-am', seit) : T('war-erledigt')) : x.frage ? angabenreihe(eintragsartWort(x.art), seit ? T('bei-dir-erledigt-am', seit) : T('bei-dir-erledigt')) : artSatz({ ...x.inhalt, art: x.art });
  const knoepfe = (wert, text) => knopf(text, () => tun.geholtWahl(x.kennung, wert), 'wahl', { id: 'geholt-' + wert + '-' + x.kennung, 'aria-pressed': String(wahl === wert), 'aria-label': text + ': ' + x.inhalt.titel });
  const zeile = austauschzeile('geholt-' + x.kennung, x.was === 'zurueck' ? el('s', { klasse: 'durch' }, N(x.eintrag)) : x.inhalt.titel, klein, wasSchild(x.was), x.eintrag && imBauauftrag(d, x.eintrag.eintrag_id) ? gelbhinweis(T('steckt-im-bauauftrag')) : null, x.was === 'wieder' && x.grund ? el('div', { klasse: 'fliess' }, T('grund-doppelpunkt', x.grund)) : null, x.was === 'neu' ? hauptinhalt(x.inhalt, tun) : null, x.was === 'zurueck' ? null : vorherJetzt(x, tun),
    x.frage ? el('div', { klasse: 'reihe eng', role: 'group', 'aria-label': x.inhalt.titel }, knoepfe('bleibt', T('bleibt-erledigt')), knoepfe('offen', T('wieder-offen'))) : null, x.frage && !wahl && zustand.geholt.fehlt === x.kennung ? el('p', { klasse: 'fehlertext', role: 'alert', id: 'geholtfehlt' }, T('waehl-bleibt-oder-offen')) : null);
  if (x.was === 'zurueck') zeile.classList.add('tunrand', 'zurueckgezogen');
  return zeile;
}
export function ansichtVomHauptGeholt(p, zustand, tun) {
  const { abgabe } = zustand.geholt;
  const liste = vergleicheAbgabe(p.daten, abgabe);
  return austauschseite('hauptgeholt', T('vom-hauptprojekt-geholt'), T('schau-kurz-drueber'), zustand, tun, austauschgruppe('geholt-haupt', abgabe.name, gruppenschild(mehrzahl(liste.length, T('eintrag-wort'), T('eintraege-wort')), 'offen'), zustand, tun, el('p', {}, T('abgegeben-am', tagGanz(abgabe.erstellt_am))), liste.map((x) => geholtzeile(p.daten, x, zustand, tun))), uebernehmenreihe(tun));
}

// Was im Hauptprojekt neu ist und was noch offen steht. Schon bekannt Erledigtes fehlt.
const standmeldungen = (d, teil) => vergleicheStand(d, teil).filter((x) => x.was && (x.neu || x.was === 'offen'));
function meldungszeile(x) {
  const am = x.am ? tagGanz(x.am) : '';
  const art = eintragsartWort(x.art);
  const [klein, schild] = { erledigt: () => [angabenreihe(art, am ? T('erledigt-am-tag', am) : ''), gruppenschild(T('erledigt-2'), 'gutvoll')], verworfen: () => [angabenreihe(art, am ? T('verworfen-am', am) : ''), gruppenschild(T('verworfen-schild'))], zurueck: () => [angabenreihe(art, am ? T('war-dort-schon-erledigt', am) : ''), gruppenschild(T('zustand-zurueckgezogen'))],
    offen: () => [angabenreihe(art, terminSatz(x.termin)), x.neu ? gruppenschild(T('wieder-offen'), 'gelb') : gruppenschild(T('noch-offen-3'))] }[x.was]();
  return austauschzeile('meldung-' + x.id, x.titel, klein, schild, x.was === 'verworfen' && x.grund ? el('div', {}, T('grund-doppelpunkt', x.grund)) : null, x.was === 'offen' && x.meldung && x.meldung.zustand !== 'offen' && !x.gilt ? el('div', { klasse: 'neben' }, T('kennt-letzte-fassung-nicht')) : null);
}
const NEUWORT = { erledigt: 'art-neu-erledigt', verworfen: 'art-neu-verworfen', offen: 'art-neu-offen', zurueck: 'art-neu-zurueck' };
// „Aufgaben: 2 erledigt“, je Art und je Zustand, der hier neu ist
function neuschilder(liste) {
  const aus = [['aufgabe', 'aufgabe', 'aufgaben-wort'], ['aenderung', 'aenderung', 'aenderungen-3']].flatMap(([art, eins, viele]) => ['erledigt', 'verworfen', 'offen', 'zurueck'].map((was) => { const n = liste.filter((x) => x.neu && x.art === art && x.was === was).length; return n ? gruppenschild(T(NEUWORT[was], T(n === 1 ? eins : viele), n), 'offen') : null; })).filter(Boolean);
  return aus.length ? aus : gruppenschild(T('nichts-neu-erledigt'), 'null');
}
export function ansichtVonTeilenGeholt(p, zustand, tun) {
  const d = p.daten;
  const karte = (teil) => {
    const liste = standmeldungen(d, teil);
    return austauschgruppe('geholt-' + teil.teilprojekt_id, teil.name, [gruppenschild(T('teilprojekt')), neuschilder(liste)], zustand, tun, zustand.geholt.hier.includes(teil.teilprojekt_id) ? el('p', { klasse: 'vondiesemgeraet' }, T('stand-von-geraet', tagGanz(teil.erstellt_am))) : el('p', {}, T('stand-vom', tagGanz(teil.erstellt_am))), liste.length ? liste.map(meldungszeile) : el('p', { klasse: 'neben' }, T('stand-ohne-eintraege')));
  };
  return austauschseite('teilgeholt', T('von-teilprojekten-geholt'), T('schau-kurz-drueber'), zustand, tun, zustand.geholt.teile.map(karte), zustand.geholt.fehlt.map((x) => el('p', { klasse: 'keinedatei' }, T('keine-datei-im-ordner', x.name))), el('div', {}, knopf(T('weitere-dateien-auswaehlen'), () => tun.weitereStaende(), 'hoch', { id: 'weiterestaende' })), uebernehmenreihe(tun));
}

// ---------- Seite „Teilprojekte“ ----------

// „Seit dem letzten Abgeben: 1 erledigt, 1 noch offen.“
function seitAbgeben(liste, teil) {
  const mit = liste.filter((x) => x.abgabe && x.zustand !== 'zurueck' && x.was !== 'neu');
  if (!mit.length) return '';
  const letzte = Math.max(...liste.filter((x) => x.abgabe).map((x) => Date.parse(x.abgabe.abgegeben_am)));
  if (!teil || Date.parse(teil.erstellt_am) <= letzte) return T('seit-abgeben-kein-stand');
  const zu = (x) => ['erledigt', 'verworfen'].includes(x.zustand);
  return T('seit-abgeben', mit.filter((x) => zu(x) && x.abgabe.dort_am && Date.parse(x.abgabe.dort_am) >= letzte).length, mit.filter((x) => !zu(x)).length);
}
// Was beim Abgeben hinausgeht. Bei Geändertem steht nur, was anders ist.
function abgabeangaben(d, x, tun) {
  if (!x.was || x.was === 'zurueck') return [];
  const jetzt = abgabeinhalt(d, x.id);
  const anders = x.was === 'neu' ? [] : vorherJetzt({ art: x.art, vorher: x.abgabe.inhalt, inhalt: jetzt }, tun);
  return [x.was === 'wieder' && x.abgabe.geoeffnet_grund ? el('div', { klasse: 'fliess' }, T('grund-doppelpunkt', x.abgabe.geoeffnet_grund)) : null, x.was === 'neu' || (x.was === 'wieder' && !anders.length) ? hauptinhalt(jetzt, tun) : anders,
    x.was === 'neu' && imBauauftrag(d, x.id) ? gelbhinweis(T('steckt-im-bauauftrag')) : null, anhaengeVon(d, x.id).length ? el('div', { klasse: 'neben' }, T('links-anhaenge-gehen-nicht-mit')) : null];
}
// Unten in der Gruppe: wohin die Datei kommt, was schon geschehen ist und die Knöpfe. mehrere: Auch andere Teilprojekte haben etwas Neues.
function abgabefuss(d, z, liste, mehrere, zustand, tun) {
  const neues = liste.some((x) => x.was);
  if (!neues && !jeAbgegeben(d, z.id)) return [null, []];
  const da = (zustand.abgegeben || {})[z.id];
  const ordner = !!tun.ordnername();
  const dazu = neues ? liste.filter((x) => !x.was && x.abgabe).length : 0;
  const k = (id, text, tu, klasse) => knopf(text, tu, klasse, { id: id + '-' + z.id, 'aria-label': text + ': ' + z.name });
  return [el('div', { klasse: 'stapel eng abgabefuss' }, dazu ? el('p', { klasse: 'neben' }, dazu === 1 ? T('dazu-kommt-abgegebenes-1') : T('dazu-kommt-abgegebenes', dazu)) : null, neues ? el('p', { klasse: 'neben' }, el('b', {}, T('stand-nicht-dabei')), ' ', T('abgabe-nicht-dabei-was')) : null,
    tun.abgabeMitPasswort(z.id) ? gelbhinweis(T('stand-nicht-geschuetzt')) : null,
    da ? el('p', { klasse: 'reihe eng', role: 'status' }, symbol('haken', 22), el('b', {}, T('stand-gespeichert', da.datei))) : null, da && da.ordner ? el('p', {}, T('liegt-im-ordner', da.ordner)) : da || (neues && tun.teilIstHier(z.id)) ? el('p', {}, T(tun.teilIstHier(z.id) ? 'abgabe-wohin-hier' : 'abgabe-wohin', z.name)) : null,
    ordner && !(da && da.ordner) ? el('p', { klasse: 'neben', id: 'wohin-' + z.id }, tun.wohinInOrdner(z.id)) : null),
  [ordner && (!neues || mehrere) ? k('inordner', neues ? T('nur-an-abgeben', z.name) : T('noch-einmal-in-ordner'), () => tun.legeInOrdner(z.id), neues ? 'blau hoch' : 'hoch') : null, k('gibab', neues ? T('datei-speichern') : T('noch-einmal-speichern'), () => tun.gibTeilAb(z.id), neues && !ordner ? 'blau hoch' : 'hoch')]];
}
export function teilgruppe(d, z, zustand, tun, { hinweis, kurz, inhalt }) {
  const liste = eintraegeFuer(d, z.id);
  const offen = liste.filter((x) => !['erledigt', 'verworfen', 'zurueck'].includes(x.zustand)).length;
  const neu = liste.filter((x) => x.was).length;
  const auf = !!z.teil && zustand.standAuf === z.id;
  const eintrag = (x) => austauschzeile('teileintrag-' + x.id + '-' + z.id, x.eintrag ? N(x.eintrag) : x.titel, angabenreihe(artSatz(x), x.abgabe && x.was !== 'neu' ? T('abgegeben-am-klein', tagGanz(x.abgabe.abgegeben_am)) : ''), [abgabeschild(x), x.eintrag && x.eintrag.ablage !== 'papierkorb' ? knopf(T('ansehen'), () => tun.zeigeEintrag(x.id), '', { id: 'ansehen-' + x.id + '-' + z.id, 'aria-label': T('ansehen') + ': ' + x.titel }) : null], abgabeangaben(d, x, tun), x.hinweis ? hinweis({ ...x.hinweis, name: z.name, eintragsart: x.art }) : null);
  const seit = seitAbgeben(liste, z.teil);
  const [fuss, knoepfe] = abgabefuss(d, z, liste, abzugeben(d).length > 1, zustand, tun);
  const alles = z.teil ? knopf(auf ? T('zuklappen') : T('alles-aus-teilprojekt'), () => tun.standAufklappen(z.id), 'hoch', { id: 'standauf-' + z.id, 'aria-expanded': String(auf), 'aria-controls': 'standinhalt-' + z.id, 'aria-label': (auf ? T('zuklappen') : T('alles-aus-teilprojekt')) + ': ' + z.name }) : null;
  const id = 'teil-' + z.id;
  return etappengruppe(id, T('teilprojekt') + ': ' + z.name, [neu ? gruppenschild(T('n-abzugeben', neu), 'gelb') : null, liste.length || jeAbgegeben(d, z.id) ? gruppenschild(T('n-offen', offen), offen ? 'offen' : 'null') : null], zustand.gruppen[id] !== false, (an) => tun.pmgruppeUm(id, an), { gezeigt: teilgruppentitel(z.name) }, el('p', {}, z.teil ? T('stand-vom', tagGanz(z.teil.erstellt_am)) + '. ' : T('noch-kein-stand') + ' ', seit ? el('b', {}, seit) : null), kurz, liste.map(eintrag), fuss,
    knoepfe.length || alles ? el('div', { klasse: 'reihe' }, knoepfe, alles) : null, auf ? inhalt : null);
}
export const teilekopf = (d, zustand, tun) => [austauschseitenkopf(T('teilprojekte-seite'), T('so-weit-sind-teile'), zustand, tun), teilekasten(d, tun, true)];
