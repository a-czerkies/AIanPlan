// Die Seiten des Kreislaufs beim Bauen: Prompt holen, Meldungen durchgehen, testen, alles zusammen zurück, abnehmen, Gesammeltes entscheiden.
// Auf jeder Seite steht nur, was jetzt zu tun ist. Welche es ist, sagt schleifenstand() aus den Projektdaten.
import { bautKi } from '../logik/projekt.mjs';
import { wuenscheHinweis } from '../logik/weg.mjs';
import { N, T, dateiname } from '../logik/sprache.mjs';
import { ablageflaeche, bildAdresse, el, kiHinweis, knopf, mehrzahl, mitDatei, symbol } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { testbilder } from '../logik/testbilder.mjs';
import { ordnerFuer } from '../logik/ordnernamen.mjs';
import { alteAntwortKarte, antwortkasten, codeStattBericht, eigenerPrompt, feldLeer, fuerKi, istAgent, passtNicht, uebergabe, uebergabestand } from './uebergabe.mjs';
import { eintragMit, istAbgeschlossen, zusatzMit } from '../logik/eintraege.mjs';
import { antwortdateiFuer, antwortdateiFuerAlle, antwortdateiImPrompt, dateienAbschnitt, fehlendeBilder, gruppenrundeFuer, letzteFassung, ohneEntwurf, rundeFuer, seitenOhneEntwurf } from '../logik/bauprompt.mjs';
import { deuteAenderungspruefung, deuteAlleBerichte, deuteEtappenbericht, spaeterBericht } from '../logik/etappenbericht.mjs';
import { ohneEigenenPrompt } from '../logik/mitgabe.mjs';
import { arbeitsordnerFuer } from '../logik/paket.mjs';
import { codedateiname, istNurCode } from '../logik/codedatei.mjs';
import { bestandenName, DEIN_TEST, deutePlan, ergebnisVon, etappeDerAenderung, etappenAufzaehlung, etappenTitel, etappenWort, etappenName, etappenVon, mangelVon, schnellgruppe, gewaehlteVariante, istErledigt, laufendeEtappe, mangelzeile, mitMangel, offeneAenderungenZu, ohneMangel, sollVon, spaetereBegonnen, testsVon, verlaufVon, schnellEtappen } from '../logik/plan.mjs';
import { istAenderbar, istErgebnis } from '../logik/verknuepfung.mjs';
import { versucheVon, versuchZu } from '../logik/versuche.mjs';
import { eintraegeVon } from '../logik/eintraege.mjs';
import { mangelfeld } from './verknuepfung.mjs';
import { bauweisewahl } from './bauweise.mjs';
import { anwendungsname, anwendungsordner, betroffeneEtappe, gesammelte, imAntwortordner, nichtDabei, istErsteRunde, naechsteSammelnummer, nenntAbschluss, ohneIstZustand, rueckgabeInhalt, sammelrunden, wartendeGruppe, wartendeRunde, zeigtAnwendungsort } from '../logik/rueckgabe.mjs';
import { aenderbareMeldungen, durchgangImKreis, etappeZurMeldung, faelligeImKreis, faelligeTests, gruppenmeldungen, istRundumFertig, meldungsstand, mitbauziel, nichtsMehrOffen, sammelstand, schleifenort, schleifenstand, wahlenZu, wartendeSammelrunde } from '../logik/schleife.mjs';
import { ausgegebenIn, meldungenIn } from '../logik/lesbar.mjs';

const eineZeileVon = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
// Alle Seiten des Ablaufs sehen gleich aus: Überschrift, darunter die Knöpfe zum Eintrag, dann der Inhalt.
const rundenseite = (titel, knoepfe, ...x) => el('main', { klasse: 'mitte ablaufseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'punkttitel', tabindex: '-1' }, titel), [knoepfe].flat().filter(Boolean).length ? el('div', { klasse: 'reihe eng' }, knoepfe) : null), ...x.flat(4));
const punktliste = (liste) => el('ul', { klasse: 'schlicht' }, liste.map((x) => el('li', {}, x)));
const fertigkarte = (titel, ...mehr) => el('section', { klasse: 'karte fertigkarte' }, el('div', { klasse: 'reihe eng' }, el('span', { klasse: 'geholthaken' }, symbol('haken', 22)), el('h2', { klasse: 'luecke' }, titel)), ...mehr);

// ---------- Das Feld für den Bericht ----------

// Was im Feld steht. art: leer, eigener, plan, gut, teils (im Schnellmodus fehlen Berichte), stumm (zu Punkten der Rückgabe steht nichts da) oder nicht. runde: wartende Runde oder null
export function berichtLage(d, runde, zustand) {
  const roh = zustand.roh2.runde || '';
  if (!roh.trim()) return { art: 'leer' };
  const { eigener, text } = ohneEigenenPrompt(roh);
  if (eigener) return { art: 'eigener' };
  if (runde && runde.art === 'plan') { const q = deutePlan(d, text); return q.zahl || q.fragen.length ? { art: 'plan', zahl: q.zahl, fragen: q.fragen.length, hinweise: q.hinweise, text } : { art: 'nicht', grund: 'kein plan' }; }
  if (!runde) return { art: 'nicht', grund: 'nichts wartet' };
  const q = runde.art === 'sammelprüfung' ? deuteAenderungspruefung(d, text, runde) : runde.gruppe_id ? deuteAlleBerichte(d, text, wartendeGruppe(d, runde)) : deuteEtappenbericht(d, text, runde);
  if (runde.gruppe_id && !q.grund && !q.vollstaendig && zustand.ohneRest !== roh) return { art: 'teils', q, text };
  if (!q.grund && (q.ohneAussage || []).length) return { art: 'stumm', q, text };
  return q.grund === 'eigener prompt' ? { art: 'eigener' } : q.grund ? { art: 'nicht', grund: q.grund, q } : { art: 'gut', q, text };
}
// Von selbst weiter geht es nur, wenn nichts fehlt und nichts zu warnen ist.
export const rundeOhneWarnung = (l) => (l.art === 'plan' ? !l.hinweise.length : l.art === 'gut' && !(l.q.nichtUebernommen || []).length && !(l.q.ohneMeldung || []).length);
const NICHT = () => ({ unbrauchbar: T('bericht-unbrauchbar'), 'unvollständig': T('bericht-unvollstaendig'), 'andere etappe': T('bericht-andere-etappe'), 'andere runde': T('bericht-andere-runde'), 'nichts wartet': T('es-wartet-keine-antwort'), 'kein plan': T('keine-etappe-erkannt-es') });

// Die Etappe ist abgenommen, und erst danach kommt die Antwort dazu. Sie geht nicht verloren, übernommen wird sie aber nur, wenn die Etappe wieder offen ist.
export function spaeteKarte(d, { runde, bericht: b }, tun) {
  const etappe = eintragMit(d, runde.etappe_id);
  const weiter = spaetereBegonnen(d, runde.etappe_id);
  const wort = etappenWort(d, etappe);
  const darin = [...b.rueckgabe, ...b.anders, ...b.entschieden, ...b.fragen].map((x) => eineZeileVon([x.titel, x.text].filter(Boolean).join(': '))).filter(Boolean);
  return el('div', { klasse: 'karte gelbkarte stapel eng tunrand', role: 'alert', id: 'spaeteantwort' }, el('h2', {}, T('spaete-antwort', wort)), darin.length ? [el('p', {}, el('b', {}, T('darin-steht-2'))), punktliste(darin)] : null,
    el('p', {}, T('noch-ist-nichts-uebernommen'), ' ', weiter ? T('spaete-antwort-weiter', etappenWort(d, weiter)) : T('spaete-antwort-oeffnen', wort)),
    el('div', { klasse: 'reihe' }, weiter ? knopf(T('plus-neue-aenderung'), () => tun.neueAenderungAuf({ betrifft: runde.etappe_id }), 'blau hoch', { id: 'spaetneu' }) : knopf(T('etappe-wieder-oeffnen'), () => tun.oeffneEtappeWieder(runde.etappe_id), 'blau hoch', { id: 'spaetoeffnen' })));
}
// Die Etappen des Schnellmodus, solange mehrere zusammen laufen und diese dazugehört. Sonst leer
const gruppeVon = (d, etappe) => { const g = schnellgruppe(d); return etappe && g.includes(etappe) ? g : []; };
const etappenschild = (d, id) => (gruppeVon(d, eintragMit(d, id)).length ? el('span', { klasse: 'etappenschild' }, etappenTitel(d, eintragMit(d, id))) : null);
const antwortname = (d, runde) => antwortdateiImPrompt(runde) || (runde.gruppe_id ? antwortdateiFuerAlle(gruppenrundeFuer(d)) : runde.art === 'sammelprüfung' ? T('antwortdatei-pruefung', runde.nummer) : antwortdateiFuer(d, runde.etappe_id, runde.nummer));
function alteRunde(d, runde, alt, schluessel, zustand, tun) {
  const fremde = alt.etappe_id !== runde.etappe_id ? eintragMit(d, alt.etappe_id) : null;
  return alteAntwortKarte({ schluessel, bericht: runde.art === 'etappe', woher: (fremde ? etappenWort(d, fremde) + ', ' : '') + T('runde-n', alt.nummer), datei: fuerKi(zustand, schluessel, () => antwortname(d, runde)), wo: imAntwortordner(runde) ? fuerKi(zustand, schluessel, () => ordnerFuer(d, 'antworten')) : '', start: 'START_PROMPT.txt', waehle: () => tun.rohdatei('runde') }, zustand, tun);
}

export function rundenergebnis(d, runde, schluessel, zustand, tun) {
  const raum = el('div', { klasse: 'stapel eng', id: 'rundenergebnis', 'data-runde': runde ? runde.runde_id : '', 'data-fuer': schluessel });
  const l = berichtLage(d, runde, zustand);
  if (l.art === 'leer') { if (zustand.rundeLeer) raum.append(feldLeer()); return raum; }
  if (l.art === 'eigener') { raum.append(eigenerPrompt()); return raum; }
  if (l.art === 'nicht' && l.q && l.q.gemeint) { raum.append(alteRunde(d, runde, l.q.gemeint, schluessel, zustand, tun)); return raum; }
  const spaet = l.art === 'nicht' && l.grund === 'andere etappe' ? spaeterBericht(d, zustand.roh2.runde) : null;
  if (spaet) { raum.append(spaeteKarte(d, spaet, tun)); return raum; }
  if (l.art === 'nicht' && l.grund === 'unbrauchbar' && wartetAufEntwuerfe(d, runde)) {
    const satz = fuerKi(zustand, schluessel, () => T('passt-so-bau-jetzt'));
    raum.append(el('div', { klasse: 'karte passtnicht', role: 'status', id: 'erstentwuerfe' }, el('h2', {}, T('wohl-erst-entwuerfe')), el('p', {}, T('uebernommen-ist-nichts'), ' ', T('passen-sie-schreib')), el('p', { klasse: 'fliess' }, el('b', {}, T('zeichen', satz))), el('div', { klasse: 'reihe' }, knopf(T('satz-kopieren'), () => tun.kopiere(satz), 'blau hoch', { 'aria-label': T('satz-fuer-die-ki-kopieren') })), el('p', { klasse: 'neben' }, T('ist-es-doch-der-bericht'), ' ', NICHT()[l.grund])));
    return raum;
  }
  if (l.art === 'nicht' && istNurCode(zustand.roh2.runde)) { raum.append(codeStattBericht()); return raum; }
  if (l.art === 'nicht') {
    // Eine fremde oder schon eingespielte Antwort behebt kein Satz an die KI. Dann genügt der Hinweis.
    raum.append(['unbrauchbar', 'unvollständig', 'kein plan'].includes(l.grund) ? passtNicht(NICHT()[l.grund], fuerKi(zustand, schluessel, () => T('gib-antwort-noch-einmal')), tun) : el('div', { klasse: 'karte offenkarte', role: 'status' }, el('b', {}, NICHT()[l.grund])));
    return raum;
  }
  if (l.art === 'stumm') { raum.append(ohneAussageKarte(d, runde, l.q, schluessel, zustand, tun)); return raum; }
  if (l.art === 'teils') { raum.append(fehltNoch(d, runde, l.q, schluessel, zustand, tun)); return raum; }
  const erkannt = l.art === 'plan' ? mehrzahl(l.zahl, T('etappe-3'), T('etappen'))
    : runde.art === 'sammelprüfung' ? mehrzahl(l.q.zeilen.length, T('einschaetzung-1'), T('einschaetzungen'))
      : [meldungszahl(l.q), l.q.neueTests.length].map((n, i) => (n ? mehrzahl(n, i ? T('test-wort') : T('meldung-1'), i ? T('tests') : T('meldungen')) : '')).filter(Boolean).join(' ' + T('und-wort') + ' ') || T('keine-meldungen');
  raum.append(el('p', { role: 'status', id: 'berichterkannt' }, el('b', {}, T('antwort-erkannt')), ' ', erkannt + '. ', T('noch-ist-nichts-uebernommen')));
  if (l.hinweise) raum.append(...l.hinweise.map((h) => el('p', { klasse: 'achtungzeile' }, symbol('warnung', 22), h)));
  const { nichtUebernommen = [], ohneMeldung = [] } = l.q || {};
  if (nichtUebernommen.length) raum.append(el('details', { klasse: 'karte offenkarte' }, el('summary', {}, T('nicht-uebernommen-n', nichtUebernommen.length)), el('p', {}, T('nicht-uebernommen-satz')), punktliste(nichtUebernommen)));
  if (ohneMeldung.length) raum.append(el('div', { klasse: 'karte offenkarte' }, el('b', {}, T('ohne-meldung')), punktliste(ohneMeldung.map((x) => x.titel)), el('p', {}, runde.art === 'sammelprüfung' ? T('ohne-meldung-sammel') : T('ohne-meldung-satz'))));
  return raum;
}
// Die KI soll zuerst Entwürfe zeigen, gebaut ist noch nichts.
const wartetAufEntwuerfe = (d, runde) => !!runde && runde.art === 'etappe' && !zusatzMit(d, runde.etappe_id).gebaut_am && ohneEntwurf(d);
const meldungszahl = (q) => q.eintraege - (q.neueTests.length && !q.teile ? 1 : 0);

// Der Bericht sagt zu Punkten der Rückgabe nichts. Die App nennt sie, und der Satz fordert genau diesen Abschnitt nach.
function ohneAussageKarte(d, runde, { ohneAussage }, schluessel, zustand, tun) {
  const agent = istAgent(zustand, schluessel);
  const satz = fuerKi(zustand, schluessel, () => {
    const ort = runde.gruppe_id ? (agent ? T('alle-berichte-datei', antwortname(d, runde), ordnerFuer(d, 'antworten')) : T('alle-berichte-block')) : agent ? T('bericht-noch-einmal-datei', antwortname(d, runde)) : T('bericht-noch-einmal-block');
    return T('aussage-fehlt-satz', ohneAussage.map((x) => '- ' + x.nr + ' ' + eineZeileVon(x.titel)).join('\n'), T('bericht-muster-rueckgabe')) + '\n\n' + ort + (agent ? '' : ' ' + T('codeblock-hier'));
  });
  return el('div', { klasse: 'karte gelbkarte stapel eng tunrand', role: 'alert', id: 'ohneaussage' }, el('h2', {}, ohneAussage.length === 1 ? T('aussage-fehlt-1') : T('aussage-fehlt-n', ohneAussage.length)),
    punktliste(ohneAussage.map((x) => eineZeileVon(x.titel))),
    el('p', {}, T('noch-ist-nichts-uebernommen'), ' ', T('aussage-fehlt-tun')),
    el('div', { klasse: 'kisatz' }, el('p', { id: 'fehltsatz', klasse: 'fliess langersatz' }, T('zeichen', satz)), knopf(T('satz-kopieren'), () => tun.kopiere(satz), 'blau hoch', { id: 'aussagekopieren', 'aria-label': T('satz-fuer-die-ki-kopieren') })),
    el('div', { klasse: 'reihe' }, knopf(T('trotzdem-testen'), () => tun.nimmRunde(null, 'ungeprueft'), 'rahmen hoch', { id: 'trotzdemtesten' })),
    el('p', { klasse: 'neben' }, T('trotzdem-testen-satz')));
}

// Im Schnellmodus fehlen Berichte oder das Ende. Übernommen wird dann nur, was der Nutzer ausdrücklich will.
function fehltNoch(d, runde, { teile, fehlt }, schluessel, zustand, tun) {
  const etappen = (runden) => runden.map((r) => eintragMit(d, r.etappe_id));
  const ohne = etappen(fehlt);
  const satz = fuerKi(zustand, schluessel, () => {
    const alle = istAgent(zustand, schluessel) ? T('alle-berichte-datei', antwortname(d, runde), ordnerFuer(d, 'antworten')) : T('alle-berichte-block');
    const chat = istAgent(zustand, schluessel) ? '' : ' ' + T('codeblock-hier') + (ohne.length ? '\n\n' + dateienAbschnitt(d) : '');
    return (ohne.length ? T('fehlende-berichte-satz', ohne.map((e) => T('zeichen', eineZeileVon(etappenName(d, e)))).join(', ')) : T('ende-fehlt-satz')) + ' ' + alle + chat;
  });
  return el('div', { klasse: 'karte gelbkarte stapel eng tunrand', role: 'alert', id: 'berichtefehlen' }, el('h2', {}, ohne.length ? T('berichte-fehlen', etappenAufzaehlung(d, ohne)) : T('ende-fehlt-titel')),
    ohne.length ? punktliste(ohne.map((e) => etappenTitel(d, e))) : null,
    el('p', {}, T('noch-ist-nichts-uebernommen'), ' ', T(ohne.length ? 'vielleicht-baut-sie-noch' : 'vielleicht-abgeschnitten')),
    el('div', { klasse: 'kisatz' }, el('p', { id: 'fehltsatz', klasse: 'fliess langersatz' }, T('zeichen', satz)), knopf(T('satz-kopieren'), () => tun.kopiere(satz), 'rahmen', { 'aria-label': T('satz-fuer-die-ki-kopieren') })),
    el('div', { klasse: 'reihe' }, knopf(T('ich-warte-noch'), () => tun.warteNoch(), 'blau hoch', { id: 'wartenoch' }), knopf(T('mit-etappen-weiter', etappenAufzaehlung(d, etappen(teile.map((t) => t.runde)))), () => tun.nimmRunde(null, true), 'rahmen hoch', { id: 'trotzdemweiter' })),
    ohne.length ? el('p', { klasse: 'neben' }, T('fehlende-gehen-mit')) : null);
}

export function rundenknopf(d, runde, zustand, tun) {
  return knopf(T('einfuegen-und-weiter'), () => { const f = document.getElementById('runderoh'); if (f) zustand.roh2.runde = f.value; tun.nimmRunde(); }, 'blau hoch', { id: 'rundedurch' });
}

// Kasten 3 aller Runden beim Bauen
export function rundenfeld(d, runde, schluessel, zustand, tun) {
  const feld = el('textarea', { id: 'runderoh', klasse: 'rohtext', 'aria-label': T('antwort-der-ki'), placeholder: T('hier-hineinklicken'), beiInput: () => { zustand.rundeLeer = false; tun.setzeRoh('runde', feld.value); } });
  feld.value = zustand.roh2.runde || '';
  const agent = istAgent(zustand, schluessel);
  const sammel = !!runde && runde.art === 'sammelprüfung';
  const bauen = !sammel && !(runde && runde.art === 'plan');
  const alle = !!runde && !!runde.gruppe_id;
  const datei = !agent || !runde || runde.art === 'plan' ? null : fuerKi(zustand, schluessel, () => antwortname(d, runde));
  return [bauen ? el('p', {}, T(alle ? (agent ? 'berichte-sind-datei' : 'berichte-sind-block') : !agent ? 'bericht-ist-block' : imAntwortordner(runde) ? 'bericht-ist-datei' : 'bericht-ist-datei-alt'), ' ', el('b', {}, T('anwendung-nicht-einfuegen'))) : null, alle && !agent ? el('p', { id: 'ersteinfuegen' }, T('erst-wenn-alle-da')) : null, ...antwortkasten({ schluessel, feld, ergebnis: rundenergebnis(d, runde, schluessel, zustand, tun), los: rundenknopf(d, runde, zustand, tun), waehle: (f) => tun.rohdatei('runde', f), weiter: () => { const l = berichtLage(d, runde, zustand); if (rundeOhneWarnung(l)) document.getElementById('rundedurch').click(); }, datei, bauen: true, ordner: imAntwortordner(runde) ? fuerKi(zustand, schluessel, () => ordnerFuer(d, 'antworten')) : '',
    stehengeblieben: alle && agent ? fuerKi(zustand, schluessel, () => T('mach-weiter-satz', dateiname('PLAN.md'))) : '' }, zustand, tun)].filter(Boolean);
}
// Im Schnellmodus baut die KI lange. Der Agent braucht den PC, der KI-Chat manchmal ein „Weiter“.
export function dauerhinweis(schluessel, zustand, tun) {
  if (istAgent(zustand, schluessel)) return el('p', { id: 'dauerlang' }, T('kann-lange-dauern'));
  const wort = fuerKi(zustand, schluessel, () => T('weiter'));
  return el('p', { klasse: 'reihe eng', id: 'dauerlang' }, el('span', {}, T('hoert-er-auf'), ' ', el('b', {}, wort)), knopf(T('wort-kopieren', wort), () => tun.kopiere(wort), 'rahmen', { id: 'weiterkopieren' }));
}
export const danachTitel = (runde, agent) => (runde && runde.art !== 'etappe' ? null : T(agent ? 'danach-bericht-agent' : 'danach-bericht-chat'));
// Fehlt zu einer Seite ein bestätigter Entwurf, zeigt die KI ihn zuerst. Das steht zwischen „Jetzt“ und „Danach“.
// spaeter: Ab der zweiten Runde und der zweiten Etappe ist schon etwas gebaut. Dafür zeigt die KI nichts mehr.
export const entwurfFehltKarte = (d, zustand, schluessel, tun, spaeter = false) => { const satz = fuerKi(zustand, schluessel, () => T('passt-so-bau-jetzt')); const ohne = seitenOhneEntwurf(d).map((e) => eineZeileVon(N(e))); return el('section', { klasse: 'karte gelbkarte tunrand', id: 'entwurffehlt' }, el('h2', {}, !ohne.length ? T('zu-manchen-fehlt') : T(ohne.length === 1 ? 'zu-dieser-fehlt' : 'zu-diesen-fehlt', ohne.join(', '))), spaeter ? el('p', { id: 'nurneueseiten' }, el('b', {}, T('nur-fuer-neue-seiten'))) : null, el('p', {}, el('b', {}, T('ki-zeigt-zuerst')), ' ', T('ki-zeigt-zuerst-satz')), el('div', { klasse: 'reihe eng' }, el('b', {}, T('zeichen', satz)), knopf(T('satz-kopieren'), () => tun.kopiere(satz), '', { id: 'passtsokopieren' }))); };
// Sind Entwürfe da, aber nicht bestätigt, gehen sie nicht mit. Vor dem Holen steht das über Schritt 1, danach über Schritt 2.
// Liefert { vorher, nachher, statt }. statt: Es steht schon eine Karte da, die auch die Seiten ohne Bild nennt.
export function bilderkarten(d, zustand, schluessel, tun) {
  const s = uebergabestand(zustand, schluessel);
  const paket = schluessel === 'paket';
  const karte = (x, geholt) => {
    const n = x.bilder;
    const namen = x.seiten.map(eineZeileVon).join(', ') + '.';
    const knoepfe = x.bestaetigt ? knopf(T('noch-einmal-holen'), () => tun.uebergabeZeige(schluessel, 1), 'weiter hoch', { id: 'entwuerfenochmal' }) : knopf(T('entwuerfe-ansehen-bestaetigen'), () => tun.zuDenEntwuerfen(), 'weiter hoch', { ...fuehrtZu('entwuerfe'), id: 'entwuerfezuerst' });
    return el('section', { klasse: 'karte gelbkarte tunrand', id: 'bilderfehlen', role: 'note' },
      el('h2', {}, x.bestaetigt ? T('bilder-jetzt-bestaetigt') : geholt ? (n === 1 ? T('halt-bild-nicht-dabei') : T('halt-bilder-nicht-dabei', n)) : n === 1 ? T('bild-nicht-bestaetigt') : T('bilder-nicht-bestaetigt', n)),
      el('p', {}, namen, ' ', x.bestaetigt ? [T('geholt-ohne-sie'), ' ', el('b', {}, T(paket ? 'hol-gesamtausgabe-nochmal' : 'hol-prompt-nochmal'))]
        : geholt ? [T(n === 1 ? 'es-ist-nicht-bestaetigt' : 'sie-sind-nicht-bestaetigt'), ' ', el('b', {}, T((paket ? 'bestaetige-gesamtausgabe' : 'bestaetige-prompt') + (n === 1 ? '-1' : '-n')))]
        : [el('b', {}, T(n === 1 ? 'ohne-bestaetigung-1' : 'ohne-bestaetigung-n')), ' ', T('dann-zeichnet-die-ki')]),
      x.ohne.length ? el('p', {}, T(x.ohne.length === 1 ? 'zu-dieser-fehlt' : 'zu-diesen-fehlt', x.ohne.map(eineZeileVon).join(', ')) + '.') : null,
      el('div', { klasse: 'reihe' }, knoepfe));
  };
  const vor = fehlendeBilder(d);
  const nach = s.nr > 1 ? fehlendeBilder(d, s) : null;
  return { vorher: vor && karte(vor, false), nachher: nach && karte(nach, true) };
}
export const frischRunde = (p, zustand, tun) => {
  const alt = document.getElementById('rundenergebnis');
  // „Antwort der KI einfügen“ erneuert sich selbst.
  if (!alt || document.getElementById('antwortergebnis')) return [];
  const runde = p.daten.RUNDE.find((r) => r.runde_id === alt.dataset.runde) || null;
  return [['#rundenergebnis', rundenergebnis(p.daten, runde, alt.dataset.fuer, zustand, tun)], ['#rundedurch', rundenknopf(p.daten, runde, zustand, tun)]];
};

// Ob die KI den Prompt schon hat, weiß die App nicht. Sicher ist nur, dass die Antwort fehlt.
export const stehtImPrompt = (d, etappe, zustand, teils = false) => { const agent = istAgent(zustand, rundenschluessel(d, etappe)); return teils ? T(agent ? 'teils-im-prompt-agent' : 'teils-im-prompt-chat') : T(agent ? 'steht-im-prompt-agent' : 'steht-im-prompt-chat'); };
export const promptknopf = (tun, id = '') => knopf(T('zum-prompt-und-zur-antwort'), () => tun.zurSchleife(), 'rahmen hoch', { ...fuehrtZu('schleife'), id: 'zumprompt' + (id ? '-' + id : '') });

// ---------- Prompt holen: nächste Etappe, Rückgabe ----------

// Im Schnellmodus gilt eine Übergabe für alle seine Etappen.
export const rundenschluessel = (d, etappe) => gruppeVon(d, etappe).length ? 'etappe:' + schnellgruppe(d)[0].eintrag_id + ':' + gruppenrundeFuer(d) : 'etappe:' + etappe.eintrag_id + ':' + rundeFuer(d, etappe.eintrag_id);
// Weiß der Browser nichts mehr, die Projektdatei aber schon, wartet die Seite weiter auf die Antwort.
export function merkeWartende(zustand, schluessel, runde) {
  const { arten, ort } = zustand.uebergabe;
  if (!runde || arten[schluessel]) return;
  arten[schluessel] = { nr: 2, kopiert: schluessel !== 'paket', agent: ort === 'pc', dateien: [], dazu: [], dazuZahl: 0, ordner: '', unter: '', wann: runde.ausgegeben_am };
}
const wuenscheSatz = (d) => { const n = gesammelte(d).length; return n === 1 ? T('ein-wunsch-gesammelt') : T('n-wuensche-gesammelt', n); };

// Sind alle Etappen fertig, stehen gesammelte Wünsche über dem Abschluss.
function sammelkarte(d, tun) {
  if (!gesammelte(d).length) return null;
  const ki = bautKi(d);
  return el('section', { klasse: 'karte gelbkarte', id: 'sammelkarte', 'aria-label': wuenscheSatz(d) }, el('h2', {}, wuenscheSatz(d)), el('p', {}, wuenscheHinweis(d)),
    el('div', { klasse: 'reihe' }, knopf((ki ? T('wuensche-pruefen-lassen') : T('jetzt-durchgehen')) + ' →', () => tun.zurSammelpruefung(), 'weiter', { id: 'sammelnpruefen', ...fuehrtZu('sammeln') })));
}

const VERBESSERT = ['verbesserungen', 'fehler'];
const kommenDazu = (d, etappe) => eintraegeVon(d, 'aenderung').filter((e) => !istAbgeschlossen(d, e) && (etappeDerAenderung(d, e) || {}).eintrag_id === etappe.eintrag_id);
const davor = (d, etappe) => { const alle = etappenVon(d); const e = alle[alle.indexOf(etappe) - 1]; return e && zusatzMit(d, e.eintrag_id).abgenommen_am ? e : null; };

// „Etappe 1 ist fertig. Wie geht es weiter?“ Zwei gleich große Wege, solange der nächste Prompt nicht geholt ist.
function auswahlseite(d, etappe, tun) {
  const liste = gesammelte(d);
  const n = liste.length;
  const vorige = davor(d, etappe);
  const wort = etappenWort(d, etappe);
  const weg = (klasse, zeichen, schild, titel, inhalt, satz, los) => el('section', { klasse: 'wegkarte ' + klasse }, el('b', { klasse: 'wegschild' }, schild), el('div', { klasse: 'reihe eng' }, symbol(zeichen, 34), el('h2', {}, titel)), el('div', { klasse: 'wegwas' }, inhalt), el('p', {}, satz), los);
  return rundenseite(vorige ? T('ist-fertig-wie-weiter', etappenWort(d, vorige)) : T('wie-geht-es-weiter'), null,
    el('p', { klasse: 'neben' }, n === 1 ? T('du-hast-1-wunsch') : T('du-hast-n-wuensche', n)),
    el('div', { klasse: 'wegwahl' },
      weg('petrol', 'lupe', T('zwischenschritt'), n === 1 ? T('meinen-wunsch-zuerst') : T('meine-wuensche-zuerst'), n === 1 ? [el('b', {}, T('wunsch-vorne')), ' ', eineZeileVon(N(liste[0]))] : punktliste(liste.map((e) => eineZeileVon(N(e)))), n === 1 ? T('ki-prueft-wunsch', wort) : T('ki-prueft-wuensche', wort), knopf((n === 1 ? T('wunsch-pruefen-lassen') : T('wuensche-pruefen-lassen')) + ' →', () => tun.zurSammelpruefung(), 'blau', { id: 'sammelnpruefen', ...fuehrtZu('sammeln') })),
      weg('orange', 'weiterpfeil', T('naechster-schritt'), T('weiterbauen'), [el('b', {}, wort + (wort === etappenName(d, etappe) ? '' : ':')), wort === etappenName(d, etappe) ? null : ' ' + eineZeileVon(N(etappe))], T(n === 1 ? 'weiter-wie-geplant-1' : 'weiter-wie-geplant-n', wort), knopf(T('etappe-n-bauen', wort) + ' →', () => tun.waehleWeg('weiter'), 'weiter still', { id: 'weiterbauen' }))));
}

const abschnitt = (titel, liste) => (liste.length ? el('div', { klasse: 'hellfeld' }, el('b', {}, titel), punktliste(liste)) : null);
// Vor dem Kopieren steht da, was mitgeht. Jede Entscheidung lässt sich bis dahin noch ändern.
function mitgehendes(d, etappe, tun) {
  const gruppe = gruppeVon(d, etappe);
  if (!gruppe.length) return mitgehendesVon(d, etappe, tun);
  // Entscheidungen, die keine Änderung sind, gelten für alles zusammen. Sie stehen einmal oben.
  const ungebaut = gruppe.filter((e) => !zusatzMit(d, e.eintrag_id).gebaut_am);
  const teile = gruppe.map((e) => [e, mitgehendesVon(d, e, tun, false).filter(Boolean)]).filter(([, l]) => l.length);
  return [ungebaut.length ? el('div', { id: 'bautnoch' }, abschnitt(T('diese-baut-die-ki-noch'), ungebaut.map((e) => etappenTitel(d, e)))) : null, mitgehendesVon(d, etappe, tun, true)[0],
    ...teile.map(([e, l]) => el('section', { klasse: 'stapel eng', 'aria-label': etappenTitel(d, e) }, el('div', {}, etappenschild(d, e.eintrag_id)), l))];
}
// nur: im Schnellmodus entweder nur die Entscheidungen (true) oder alles andere (false)
function mitgehendesVon(d, etappe, tun, nur = null) {
  const id = etappe.eintrag_id;
  const ganz = rueckgabeInhalt(d, id);
  const x = nur === null ? ganz : nur ? { entscheidungen: ganz.entscheidungen, aenderungen: [], durchgefallen: [], bestanden: [] } : { ...ganz, entscheidungen: [] };
  const herkunft = (e) => zusatzMit(d, e.eintrag_id).herkunft;
  const mitBetrifft = (e) => { const b = betroffeneEtappe(d, e); return eineZeileVon(N(e)) + (b ? ' (' + T('betrifft-etappe', etappenWort(d, b)) + ')' : ''); };
  const aenderbar = (nur ? gruppeVon(d, etappe).map((e) => e.eintrag_id) : [id]).flatMap((k) => aenderbareMeldungen(d, k));
  const aendern = (y, name) => (y ? [' ', knopf(T('aendern-2'), () => tun.aendereEntscheidung(y.meldung.kennung), '', { 'aria-label': T('aendern-2') + ': ' + name })] : null);
  // „Noch einmal versuchen“, „Verwerfen“ und „Mit Mangel annehmen“
  const zurRueckgabe = (sache) => aenderbar.find((y) => y.meldung.art === 'rueckgabe' && y.meldung.id === sache);
  const mitAendern = (text, e) => { const y = zurRueckgabe(e.eintrag_id); return y ? el('span', {}, text, aendern(y, N(e))) : text; };
  const eigene = x.aenderungen.filter((e) => !herkunft(e));
  const soDazu = (e) => { const y = aenderbar.find((z) => z.meldung.kennung === e.id); return y && y.meldung.wahl === 'ok' ? T('bleibt-so', eineZeileVon(y.meldung.text)) : ''; };
  const fehler = (e) => zusatzMit(d, e.eintrag_id).klasse === 'fehler';
  return [
    abschnitt(T('deine-entscheidungen'), [
      ...x.aenderungen.filter(herkunft).map((e) => { const z = zusatzMit(d, e.eintrag_id); const name = eineZeileVon(z.soll && z.soll !== T('wie-im-plan') ? z.soll : N(e)); return el('span', {}, el('b', {}, T('aendern-vorne')), ' ', /[.!?…]$/.test(name) ? name : name + '.', z.ist ? [' ', el('span', { klasse: 'neben' }, T('heute-ist', eineZeileVon(z.ist)))] : null, aendern(aenderbar.find((y) => y.eintrag === e) || zurRueckgabe(e.eintrag_id), name)); }),
      ...x.entscheidungen.map((e) => el('span', {}, soDazu(e) || eineZeileVon(e.zeile).replace(/^- /, '').replace(/\*\*/g, ''), aendern(aenderbar.find((y) => y.meldung.kennung === e.id) || zurRueckgabe(e.id), e.titel)))]),
    abschnitt(T('deine-eigenen-fehler'), eigene.filter(fehler).map((e) => mitAendern(mitBetrifft(e), e))),
    abschnitt(T('deine-eigenen-aenderungen'), eigene.filter((e) => !fehler(e)).map((e) => mitAendern(mitBetrifft(e), e))),
    abschnitt(T('nicht-bestandene-tests'), x.durchgefallen.map((t) => mitAendern(testMitIst(d, t), t))),
    abschnitt(T('mit-mangel-angenommen-2'), mitMangel(d, x.bestanden).map((t) => mitAendern(mangelzeile(d, t), t))),
    abschnitt(T('bestandene-tests'), ohneMangel(d, x.bestanden).map((t) => mitAendern(eineZeileVon(bestandenName(d, t.eintrag_id)), t)))];
}

// Was im geholten Prompt steht: nicht bestandene Tests und Änderungen mit Namen, Entscheidungen als Zahl
function darinSteht(runden) {
  const liste = (art) => runden.flatMap(ausgegebenIn).filter((x) => x.art === art);
  const zeile = (l, eins, viele) => (l.length ? [l.length === 1 ? T(eins) : T(viele, l.length), ' ', el('b', {}, l.map((x) => eineZeileVon(x.titel)).join(', '))] : null);
  const n = liste('entscheidung').length;
  return [zeile(liste('test'), 'darin-1-test', 'darin-n-tests'), zeile(liste('aenderung'), 'darin-1-aenderung', 'darin-n-aenderungen'), n ? (n === 1 ? T('darin-1-entscheidung') : T('darin-n-entscheidungen', n)) : null].filter(Boolean);
}

// Gesammeltes geht erst später an die KI. liste: aus dem Projekt vor dem Kopieren, danach aus genau dieser Runde
// bauen: Vor dem ersten Bauen bekommt der Agent offene Änderungen als Liste mit. „Nicht dabei“ wäre dort falsch.
export function nichtDabeiFeld(d, etappe, roh, bauen = false) {
  // Eine beschädigte Angabe darf die Seite nicht aufhalten.
  const liste = (Array.isArray(roh) ? roh : []).filter((x) => x && typeof x.titel === 'string' && x.titel.trim());
  if (!liste.length) return null;
  const mit = (x) => { const teile = [x.bilder ? (x.bilder === 1 ? T('1-bild') : T('n-bilder', x.bilder)) : '', x.dateien ? (x.dateien === 1 ? T('1-datei') : T('n-dateien', x.dateien)) : ''].filter(Boolean); return eineZeileVon(x.titel) + (teile.length ? ', ' + T('mit-anhaengen', teile.length > 1 ? T('und', teile[0], teile[1]) : teile[0]) : ''); };
  const namen = liste.slice(0, 3).map(mit);
  // Mit Anhängen stehen schon Kommas in einem Namen. Dann trennt ein Strichpunkt.
  const text = namen.join(namen.some((x) => x.includes(',')) ? '; ' : ', ') + (liste.length > 3 ? ' ' + T('und-n-weitere', liste.length - 3) : '');
  return el('div', { klasse: 'karte gelbkarte', id: 'nichtdabei' }, el('p', {}, el('b', {}, T(bauen ? 'wird-noch-nicht-gebaut' : 'nicht-dabei-vorne')), ' ' + text + '. ', T('fuer-spaeter-gesammelt'), !etappe ? null : [' ', (bauen ? schnellEtappen(d) : gruppeVon(d, etappe)).length ? T('danach-gefragt-alle') : T('danach-gefragt', etappenWort(d, etappe))]));
}

function promptseite(d, etappe, zustand, tun) {
  const id = etappe.eintrag_id;
  const schluessel = rundenschluessel(d, etappe);
  const gruppe = gruppeVon(d, etappe);
  const kreis = gruppe.length ? gruppe : [etappe];
  const runden = kreis.map((e) => wartendeRunde(d, e.eintrag_id)).filter(Boolean);
  const runde = runden[0] || null;
  merkeWartende(zustand, schluessel, runde);
  const geholt = uebergabestand(zustand, schluessel).nr > 1;
  // Im Schnellmodus steckt der erste Auftrag immer in der Gesamtausgabe. Hier geht es dann um die Rückgabe.
  const erste = !gruppe.length && istErsteRunde(d, id);
  const nieFertig = kreis.some((e) => !zusatzMit(d, e.eintrag_id).gebaut_am);
  const vorige = davor(d, etappe);
  // Ohne Ist-Zustand weiß die KI nicht, was sie beheben soll. Dann geht es zuerst zu diesem Feld.
  const ohneIst = erste ? [] : kreis.flatMap((e) => ohneIstZustand(d, e.eintrag_id));
  const zumIst = ohneIst.length ? () => tun.zumIst(zusatzMit(d, ohneIst[0].eintrag_id).etappe_id, ohneIst[0].eintrag_id) : null;
  const istKarte = !zumIst ? null : el('section', { klasse: 'karte gelbkarte tunrand', id: 'istfehltkarte', tabindex: '-1' }, el('h2', {}, ohneIst.length === 1 ? T('ist-fehlt-noch-1') : T('ist-fehlt-noch-n', ohneIst.length)), punktliste(ohneIst.map((t) => eineZeileVon(N(t)))), el('p', {}, T('ist-fehlt-noch-satz')), el('div', { klasse: 'reihe' }, knopf(T('ist-eintragen') + ' →', zumIst, 'weiter', { id: 'istnachtragen' })));
  const nennt = !!vorige && nenntAbschluss(d, id, vorige.eintrag_id);
  const bestanden = erste && nennt ? testsVon(d, vorige.eintrag_id).filter((t) => istErledigt(d, t.eintrag_id)) : [];
  const zwischen = VERBESSERT.includes(zusatzMit(d, id).herkunft);
  const vorn = !geholt || (zustand.uebergabeOffen && zustand.uebergabeOffen.schluessel === schluessel);
  const agent = istAgent(zustand, schluessel);
  const zurueck = erste ? (gesammelte(d).length && vorige && !geholt ? [T('zurueck-zur-auswahl'), () => tun.waehleWeg('zurueck')] : null) : !geholt && durchgangImKreis(d, id).length ? [T('zurueck-zu-den-tests'), () => tun.starteTests()] : null;
  return rundenseite(erste ? T('weiter-mit', etappenWort(d, etappe)) : T('gib-alles-zurueck'), null,
    erste && vorige && !geholt ? el('section', { klasse: 'karte fertigzeile' }, el('span', { klasse: 'geholthaken' }, symbol('haken', 22)), el('h2', {}, T('ist-abgeschlossen', etappenWort(d, vorige)))) : null, istKarte,
    uebergabe({ schluessel, alsText: true, oben: erste ? bauweisewahl(d, tun) : null, zu: zumIst ? { kasten: '#istfehltkarte' } : false, was: erste ? (nennt ? T('darin-steht-weiter', etappenWort(d, vorige), etappenWort(d, etappe)) : T('darin-steht-etappe', etappenWort(d, etappe))) : T('ein-einziger-prompt'), vorschau: true,
      mitdabei: erste ? [abschnitt(vorige ? T('abgeschlossen-bestanden-sind', etappenWort(d, vorige)) : '', ohneMangel(d, bestanden).map((t) => eineZeileVon(bestandenName(d, t.eintrag_id)))), abschnitt(T('mit-mangel-angenommen-2'), mitMangel(d, bestanden).map((t) => mangelzeile(d, t))), zwischen ? abschnitt(T('wird-zusammen-gebaut'), kommenDazu(d, etappe).map((e) => eineZeileVon(N(e)))) : null, mitgehendesVon(d, etappe, tun, zwischen ? true : null)] : mitgehendes(d, etappe, tun),
      bekommst: erste ? T('zurueck-etappe', etappenWort(d, etappe)) : nieFertig ? T('zurueck-paket') : T('zurueck-rueckgabe'), gib: () => tun.gibRunde(schluessel), ortAendern: () => tun.zurAusgabe(), zurueck,
      darin: !runde || (erste && !darinSteht(runden).length) ? null : darinSteht(runden), nichtDabei: nichtDabeiFeld(d, etappe, vorn ? nichtDabei(d) : runde && !(erste && !darinSteht(runden).length) && runde.nicht_dabei), bilder: bilderkarten(d, zustand, schluessel, tun), dazwischen: nieFertig && ohneEntwurf(d) ? entwurfFehltKarte(d, zustand, schluessel, tun, !erste || !!vorige) : null, dauer: gruppe.length && nieFertig ? dauerhinweis(schluessel, zustand, tun) : null,
      danach: { titel: danachTitel(runde, agent), inhalt: rundenfeld(d, runde, schluessel, zustand, tun) } }, zustand, tun));
}

// ---------- Gesammeltes prüfen lassen ----------

function sammelholen(d, zustand, tun) {
  const runde = wartendeSammelrunde(d);
  const schluessel = 'sammel:' + naechsteSammelnummer(d);
  merkeWartende(zustand, schluessel, runde);
  const liste = gesammelte(d);
  const naechste = laufendeEtappe(d);
  const geholt = uebergabestand(zustand, schluessel).nr > 1;
  const auswahl = !geholt && naechste && (schleifenstand(d) || {}).wahl;
  return rundenseite(T('gesammeltes-ist-dran'), null,
    uebergabe({ schluessel, alsText: true, was: T('ki-prueft-nur'), zu: liste.length ? false : { grund: T('nichts-gesammelt') }, mitdabei: [abschnitt(T('das-geht-mit'), liste.map((e) => { const b = betroffeneEtappe(d, e); return eineZeileVon(N(e)) + (b ? ' (' + T('betrifft-etappe', etappenWort(d, b)) + ')' : ''); }))],
      bekommst: T('zurueck-sammel'), vorschau: true, inhalt: liste.map((e) => ({ id: e.eintrag_id, titel: eineZeileVon(N(e)) })), gib: () => tun.gibRunde(schluessel), ortAendern: () => tun.zurAusgabe(), danach: { inhalt: rundenfeld(d, runde, schluessel, zustand, tun) },
      zurueck: geholt ? null : auswahl ? [T('zurueck-zur-auswahl'), () => tun.waehleWeg('zurueck')] : [T('zurueck'), () => tun.stufe2('Änderungen', null)] }, zustand, tun),
    !naechste || !geholt ? null : el('div', {}, knopf(T('spaeter-erst-bauen'), () => tun.sammelnSpaeter(), 'hoch', { id: 'sammelnspaeter' })));
}

// ---------- Einen Eintrag nach dem anderen ----------

const FARBE = { frage: 'orange', anders: 'orange', entschieden: 'orange', behoben: 'gruen', rueckgabe: 'rot', ungetestet: 'blau', tests: 'gruen', pruefung: 'blau' };
const dannSatz = (text) => el('p', { klasse: 'dannzeile' }, el('b', {}, T('was-passiert-dann')), ' ', text);

// Ein eigenes Textfeld, aufgeklappt oder als Knopf
function eigenes(m, name, wahl, zustand, tun, offen = false, platz = '', dazu = '') {
  const auf = offen || zustand.meldungAuf === m.kennung;
  if (!auf) return el('div', { klasse: 'antwortzeile' }, el('b', { klasse: 'luecke' }, name), knopf(T('selbst-schreiben'), () => tun.meldungAuf(m.kennung), 'hoch', { id: 'selbst' }));
  const feld = el('textarea', { id: 'eigenes', rows: 3, placeholder: platz, 'aria-label': name, beiInput: () => { zustand.meldungstext = { ...zustand.meldungstext, [m.kennung]: feld.value }; } });
  feld.value = (zustand.meldungstext || {})[m.kennung] || '';
  const beschriftet = el('label', { klasse: 'feld' }, el('span', {}, el('b', {}, name), dazu ? ' ' + dazu : null), feld);
  return wahl ? el('div', { klasse: 'antwortzeile offen' }, beschriftet, el('div', { klasse: 'reihe eng' }, knopf(T('eintragen'), () => tun.entscheide(m.kennung, wahl, feld.value), 'blau hoch', { id: 'eigenesan' }), offen ? null : knopf(T('abbrechen'), () => tun.meldungAuf(null), 'hoch'))) : beschriftet;
}

// Liefert { art, titel, knoepfe, inhalt, dann }. war: was vorher gewählt war und jetzt neu entschieden wird
function eintragskarte(d, m, zustand, tun, war = null) {
  const gewaehlt = (wahl, text = '') => !!war && war.wahl === wahl && (!text || war.antwort === text);
  const w = (wahl, text, klasse = '', mitText = false) => knopf((gewaehlt(wahl) ? '✓ ' : '') + text, () => tun.entscheide(m.kennung, wahl, mitText ? (zustand.meldungstext || {})[m.kennung] || '' : ''), (gewaehlt(wahl) ? 'gewaehlt' : klasse) + ' gross', { id: 'wahl-' + wahl });
  const steckt = el('b', {}, T('steckt-schon-drin'));
  const grund = m.grund ? T('grund-vorne', satzende(m.grund)) + ' ' : null;
  if (m.art === 'frage') {
    const wege = [...new Set([m.empfehlung, ...(m.wege || [])].filter(Boolean))].slice(0, 3);
    return { art: T('art-frage'), titel: m.text, knoepfe: [], dann: T('dann-frage-runde'), inhalt: [m.worum ? el('p', {}, m.worum) : null, wege.map((x, i) => el('div', { klasse: 'antwortzeile' + (x === m.empfehlung ? ' vorn' : '') }, el('div', { klasse: 'luecke fliess' }, el('b', {}, x), x === m.empfehlung ? [el('br'), T('empfehlung-der-ki') + (m.grund ? '. ' + satzende(m.grund) : '')] : null), knopf((gewaehlt('antwort', x) ? '✓ ' : '') + T('das-nehmen'), () => tun.entscheide(m.kennung, 'antwort', x), gewaehlt('antwort', x) ? 'gewaehlt hoch' : i ? 'hoch' : 'blau hoch', { id: 'antwortweg-' + i, 'aria-label': T('das-nehmen') + ': ' + x }))), !wege.length ? el('p', {}, T('das-weisst-nur-du')) : null, eigenes(m, wege.length ? T('eigene-antwort') : T('deine-antwort'), 'antwort', zustand, tun, !wege.length)] };
  }
  if (m.art === 'anders') return { art: T('art-anders'), titel: m.text, dann: T('dann-anders', eineZeileVon(m.geplant) || T('wie-im-plan')), knoepfe: [w('ok', T('ist-in-ordnung'), 'blau'), w('geplant', T('nein-wie-geplant'))], inhalt: [el('p', {}, m.geplant ? T('geplant-war', satzende(m.geplant)) + ' ' : null, grund, steckt)] };
  if (m.art === 'entschieden') return { art: T('art-entschieden'), titel: m.text, dann: T('dann-entschieden'), knoepfe: [w('ok', T('ist-in-ordnung'), 'blau')], inhalt: [el('p', {}, grund, steckt), eigenes(m, T('ich-will-es-anders'), 'anders', zustand, tun)] };
  if (m.art === 'tests') return { art: T('tests'), titel: m.liste.length === 1 ? T('ein-test-fuer-dich') : T('n-tests-fuer-dich', m.liste.length), dann: T('dann-tests'), knoepfe: [w('ok', T('tests-uebernehmen'), 'blau')], inhalt: [punktliste(m.liste.map((t) => t.titel))] };
  if (m.art === 'ungetestet') return { art: T('art-ungetestet'), titel: m.liste.length === 1 ? T('ein-technik-ungetestet') : T('n-technik-ungetestet', m.liste.length), dann: T('dann-ungetestet'), knoepfe: [w('ok', T('gesehen'), 'blau')], inhalt: [punktliste(m.liste.map((t) => t.titel + (t.text ? ': ' + t.text : '')))] };
  if (m.art === 'behoben') return { art: T('art-rueckgabe-ok'), titel: m.liste.length === 1 ? T('eine-sache-behoben') : T('n-sachen-behoben', m.liste.length), dann: T('dann-rueckgabe-ok'), knoepfe: [w('ok', T('gesehen'), 'blau')], inhalt: [punktliste(m.liste.map((x) => x.titel + (x.text ? ': ' + x.text : '')))] };
  if (m.art === 'rueckgabe') return { art: T('art-rueckgabe-nicht'), titel: m.titel, dann: m.von === 'test' ? T('dann-nicht-geschafft-test') : T('dann-nicht-geschafft'), knoepfe: [w('nochmal', T('noch-einmal-versuchen'), 'blau', true), m.von === 'test' ? (wahlenZu(m, meldungsstand(d, etappeZurMeldung(d, m.kennung)).runde).includes('mangel') ? w('mangel', T('mit-mangel-annehmen'), '', true) : null) : w('verwerfen', T('verwerfen'), '', true)], inhalt: [m.text ? el('p', { klasse: 'kisagt' }, el('b', {}, T('die-ki-sagt')), ' ', m.text) : null, eigenes(m, T('hinweis-fuer-die-ki'), null, zustand, tun, true, T('hinweis-freiwillig'), T('freiwillig-klammer'))] };
  // Eine gesammelte Änderung
  const e = eintragMit(d, m.id);
  const b = e && betroffeneEtappe(d, e);
  const ziel = mitbauziel(d, m);
  const vorsicht = m.passt === false;
  return { art: T('dein-wunsch'), titel: e ? N(e) : m.titel, dann: ziel ? T('dann-mitbauen', etappenWort(d, ziel)) : T('dann-pruefung'),
    knoepfe: [ziel ? w('mitbauen', T('in-etappe-mitbauen', etappenWort(d, ziel)), vorsicht ? '' : 'blau') : null, w('bauen', ziel ? T('als-eigene-etappe') : T('so-bauen'), vorsicht || ziel ? '' : 'blau'), w('verwerfen', T('doch-nicht'), vorsicht ? 'blau' : ''), w('spaeter', T('spaeter'))],
    inhalt: [b ? el('p', { klasse: 'neben' }, T('betrifft-gross', etappenWort(d, b))) : null, m.text ? el('p', { klasse: vorsicht ? 'kisagt vorsicht' : 'hellfeld' }, el('b', {}, T('die-ki-sagt')), ' ', vorsicht ? T('vorsicht-vorne', m.text) : m.text) : null] };
}
const satzende = (x) => { const y = eineZeileVon(x); return /[.!?…]$/.test(y) ? y : y + '.'; };

// Was die KI aus der Rückgabe behoben hat, ist zusammen ein Eintrag.
export function eintragsliste({ liste, offen }) {
  const behoben = liste.filter((m) => m.art === 'rueckgabe' && m.ok);
  const rest = liste.filter((m) => !behoben.includes(m));
  const alle = behoben.length ? [...rest.filter((m) => m.art !== 'rueckgabe' && m.art !== 'ungetestet' && m.art !== 'tests'), { art: 'behoben', kennung: behoben[0].kennung, liste: behoben, entschieden_am: behoben.every((m) => m.entschieden_am) ? behoben[0].entschieden_am : null }, ...rest.filter((m) => ['rueckgabe', 'ungetestet', 'tests'].includes(m.art))] : rest;
  return { liste: alle, offen: offen.length ? alle.filter((m) => !m.entschieden_am) : [] };
}

// Alles aus allen Etappen des Schnellmodus: Fragen zuerst, sonst in der Reihenfolge des Plans
export function gruppenliste(d, gruppe) {
  const teile = gruppenmeldungen(d, gruppe).teile.map(eintragsliste);
  const fragenVorn = (l) => [...l.filter((m) => m.art === 'frage'), ...l.filter((m) => m.art !== 'frage')];
  return { liste: fragenVorn(teile.flatMap((x) => x.liste)), offen: fragenVorn(teile.flatMap((x) => x.offen)) };
}

function eintragsseite(d, stand, zustand, tun) {
  const { liste, offen } = stand;
  const m = offen[0];
  const war = zustand.zurueckgenommen && zustand.zurueckgenommen.kennung === m.kennung ? zustand.zurueckgenommen : null;
  const k = eintragskarte(d, m, zustand, tun, war);
  return rundenseite(T('eintrag-von', liste.indexOf(m) + 1, liste.length), k.knoepfe, d.PROJEKT[0].mit_ki === false ? null : kiHinweis(),
    war ? el('p', { klasse: 'hellfeld', role: 'status', id: 'zurueckgenommen' }, el('b', {}, T('entscheidung-zurueckgenommen'))) : null, eintragsfeld(d, m, k),
    tun.kannZurueck() ? el('div', { klasse: 'reihe' }, knopf('← ' + T('vorheriger-eintrag'), () => tun.vorherigerEintrag(), 'hoch', { id: 'vorigereintrag' })) : null);
}
const eintragsfeld = (d, m, k) => el('section', { klasse: 'karte offenstelle einzeln r-' + FARBE[m.art], id: 'eintragskarte', 'data-kennung': m.kennung, 'aria-label': k.titel }, m.art === 'pruefung' ? null : etappenschild(d, etappeZurMeldung(d, m.kennung)), el('span', { klasse: 'stellenart' }, k.art), el('h2', {}, k.titel), k.inhalt, dannSatz(k.dann));

// Von der Rückgabe aus: eine Entscheidung noch ändern. Bis dahin gilt die alte.
function aenderungsseite(d, m, zustand, tun) {
  const k = eintragskarte(d, m, zustand, tun, m);
  return rundenseite(T('entscheidung-aendern'), k.knoepfe, d.PROJEKT[0].mit_ki === false ? null : kiHinweis(), eintragsfeld(d, m, k), el('div', { klasse: 'reihe' }, knopf('← ' + T('zurueck-zur-rueckgabe'), () => tun.aendereEntscheidung(null), 'hoch', { id: 'zurueckzurrueckgabe' })));
}

// ---------- Testen ----------

// Ein nicht bestandener Test mit dem, was stattdessen passiert ist. Steht das noch nicht da, nur sein Name
const testMitIst = (d, t) => { const ist = eineZeileVon((verlaufVon(d, t.eintrag_id).filter((y) => y.ergebnis === 'nicht').pop() || {}).notiz); return ist ? T('test-doppelpunkt', eineZeileVon(N(t)), ist) : eineZeileVon(N(t)); };
// Was gemerkt ist und mit der Rückgabe an die KI geht
const gemerktes = (d, etappe) => { const g = gruppeVon(d, etappe); return g.length ? [...g.flatMap((e) => gemerktesVon(d, e)), ...g.filter((e) => !zusatzMit(d, e.eintrag_id).gebaut_am).map((e) => T('wird-noch-gebaut', etappenTitel(d, e)))] : gemerktesVon(d, etappe); };
const gemerktesVon = (d, etappe) => { const x = rueckgabeInhalt(d, etappe.eintrag_id); return [...x.aenderungen.map((e) => { const v = versuchZu(d, e.eintrag_id); const ist = v && v.ergebnis === 'nicht' ? eineZeileVon(v.notiz) : ''; return ist ? T('test-doppelpunkt', eineZeileVon(N(e)), ist) : eineZeileVon(N(e)); }), ...x.durchgefallen.map((t) => testMitIst(d, t))]; };
const fassung = (d, etappe) => { if (gruppeVon(d, etappe).length) { const v = letzteFassung(d); return v ? T('fassung', v) : ''; } const r = d.RUNDE.filter((x) => x.etappe_id === etappe.eintrag_id && x.eingespielt_am && x.version).pop(); return r ? T('fassung', r.version) : ''; };

// Gebaut hat ein Agent in seinem Ordner oder ein KI-Chat. Was der Browser nicht mehr weiß, sagt der Projektverlauf.
const bautAgent = (d, zustand) => { const { ort, agent } = zustand.uebergabe; if (ort) return ort === 'pc'; const x = d.VERLAUF.filter((y) => y.art === 'Ausgegeben' && /^Gesamtausgabe /.test(y.titel)).pop(); return !!agent || (!!x && /für einen Agenten/.test(x.titel)); };
// Beim Agenten steht einmal vor dem ersten Test, wo die Anwendung liegt. Beim KI-Chat sagt es Schritt 1.
function anwendungsort(d, zustand) {
  const name = anwendungsname(d);
  const ordner = zustand.uebergabe.agent || fuerKi(zustand, 'paket', () => arbeitsordnerFuer(d));
  const schritte = [mitDatei('ort-agent-1', true, ordner), mitDatei('ort-agent-2', true, fuerKi(zustand, 'paket', () => anwendungsordner(d))), mitDatei('ort-agent-3', true, name + '.html')];
  return el('section', { klasse: 'karte gelbkarte', id: 'anwendungsort', 'aria-labelledby': 'anwendungsorttitel' }, el('h2', { id: 'anwendungsorttitel' }, T('hier-findest-du-anwendung')), el('ol', {}, schritte.map((x) => el('li', {}, x))), el('p', { klasse: 'neben' }, T('ort-agent-immer'), ' ', T('hinweis-nur-einmal')));
}
// Beim KI-Chat muss jede Fassung erst geholt werden, als Datei oder aus dem Code. Welche schon geholt ist, weiß nur dieses Fenster.
export const fassungsschluessel = (d) => [d.PROJEKT[0].projekt_id, letzteFassung(d), d.RUNDE.reduce((m, r) => (r.eingespielt_am > m ? r.eingespielt_am : m), '')].join('|');
export function fassungsstand(d, zustand) {
  const hier = zustand.fassung && zustand.fassung.von === fassungsschluessel(d) ? zustand.fassung : {};
  return { wahl: hier.wahl || d.PROJEKT[0].chat_liefert || '', fertig: !!hier.fertig, datei: hier.datei || '' };
}
function fassungskasten(d, zustand, tun) {
  const { wahl, fertig, datei } = fassungsstand(d, zustand);
  // Den Namen nennt die App nur, wenn die KI ihn aus dem Auftrag kennt.
  const name = anwendungsname(d) && letzteFassung(d) ? codedateiname(d) : '';
  const wechsel = !wahl ? null : knopf(T(wahl === 'code' ? 'diesmal-datei' : 'diesmal-code'), () => tun.waehleFassung(wahl === 'code' ? 'datei' : 'code'), 'verweis', { id: 'fassungwechseln' });
  if (fertig) return el('section', { klasse: 'karte fertigkarte fassungskasten', id: 'fassungda', 'aria-labelledby': 'codetitel' }, el('div', { klasse: 'reihe eng' }, el('span', { klasse: 'geholthaken' }, symbol('haken', 22)), el('div', { klasse: 'luecke' }, el('h2', { id: 'codetitel', tabindex: '-1' }, T(datei ? 'code-gespeichert' : 'fassung-geoeffnet')), datei ? el('p', { role: 'status', id: 'codeliegt' }, mitDatei('code-liegt', false, datei, 'Downloads')) : null)), wechsel);
  if (wahl === 'code') return codekasten(d, zustand, tun, wechsel);
  const einzeln = wahl === 'datei';
  const dateikachel = el('div', { klasse: 'wegkarte gruen' }, el('h3', {}, symbol('datei', 26), T('ich-habe-datei')), el('p', {}, name ? mitDatei('lade-datei-doppelklick', false, name) : T('lade-datei-doppelklick-ohne')), knopf(T('ist-geoeffnet') + ' →', () => tun.fassungGeoeffnet(), einzeln ? 'weiter' : 'rahmen hoch', { id: 'istgeoeffnet' }));
  const codekachel = einzeln ? null : el('div', { klasse: 'wegkarte lila' }, el('h3', {}, symbol('code', 26), T('ich-habe-code')), el('p', {}, T('code-ist-langer-text')), knopf(T('datei-daraus-machen') + ' →', () => tun.waehleFassung('code'), 'rahmen hoch', { id: 'codeauf' }));
  return el('section', { klasse: 'karte fassungskasten', id: 'fassungskasten', 'aria-labelledby': 'codetitel' }, schrittkopf(1, T('zuerst-neue-fassung')), einzeln ? null : el('p', {}, el('b', {}, T('was-hat-ki-gegeben'))), el('div', { klasse: 'wegwahl' }, dateikachel, codekachel), wechsel);
}
const schrittkopf = (n, titel, id = 'codetitel') => el('div', { klasse: 'reihe eng schrittkopf' }, el('span', { klasse: 'schrittzahl', 'aria-hidden': 'true' }, String(n)), el('h2', { id, klasse: 'luecke', tabindex: '-1' }, titel));

// Der KI-Chat hat Code statt einer Datei ausgegeben. Was im Feld steht, bleibt nur in diesem Fenster und nur, solange die Seite offen ist.
function codekasten(d, zustand, tun, wechsel) {
  const c = zustand.code || { text: '', fund: '' };
  const satz = fuerKi(zustand, rundenschluessel(d, schleifenstand(d).etappe), () => T('code-noch-einmal'));
  const meldung = !c.fund ? null : el('div', { klasse: 'karte passtnicht', role: 'alert', id: 'codefehlt' }, el('p', {}, el('b', {}, T({ leer: 'feld-ist-leer', abgeschnitten: 'code-unvollstaendig', bericht: 'code-ist-bericht', anderes: 'code-ist-anderes' }[c.fund])), c.fund === 'bericht' || c.fund === 'anderes' ? [' ', T('code-gehoert-hierher')] : null),
    c.fund === 'abgeschnitten' ? [el('p', {}, T('nicht-gespeichert-schreib')), el('p', { klasse: 'fliess' }, T('zeichen', satz)), el('div', { klasse: 'reihe' }, knopf(T('satz-kopieren'), () => tun.kopiere(satz), 'rahmen', { id: 'codesatz', 'aria-label': T('satz-fuer-die-ki-kopieren') }))] : null);
  const feld = el('textarea', { id: 'codefeld', klasse: 'rohtext', autocomplete: 'off', spellcheck: 'false', 'aria-label': T('code-der-anwendung'), placeholder: T('hier-hineinklicken'), beiInput: () => { zustand.code = { text: feld.value, fund: '' }; if (meldung) meldung.remove(); } });
  feld.value = c.text;
  return el('section', { klasse: 'karte fassungskasten codekasten', id: 'codekasten', 'aria-labelledby': 'codetitel' }, schrittkopf(1, T('zuerst-code-datei')), el('ol', {}, el('li', {}, el('b', {}, T('code-schritt-1')), ' ', T('code-schritt-1-satz')), el('li', {}, el('b', {}, T('code-schritt-2')), ' ', T('code-schritt-2-satz'))), feld, meldung,
    el('div', { klasse: 'reihe eng' }, knopf(T('als-datei-speichern-2') + ' →', () => tun.speichereCode(feld.value), 'weiter', { id: 'codespeichern' }), wechsel));
}

// tests: der ganze Durchgang. So steht hier dieselbe Zahl wie danach in „Test 1 von 3“.
function teststart(d, etappe, tests, zustand, tun) {
  const wartet = gemerktes(d, etappe);
  const n = tests.length;
  const chat = bautKi(d) && !bautAgent(d, zustand);
  const gesperrt = chat && !fassungsstand(d, zustand).fertig;
  const zahl = el('b', {}, n === 1 ? T('es-ist-1-test') : T('es-sind-n-tests', n));
  const probier = T(n === 1 ? 'oeffne-und-probier-1' : 'oeffne-und-probier', chat ? '' : fassung(d, etappe));
  const gruppe = gruppeVon(d, etappe);
  const gebaut = gruppe.filter((e) => zusatzMit(d, e.eintrag_id).gebaut_am);
  return rundenseite(!gruppe.length ? T('ist-gebaut', etappenWort(d, etappe)) : gebaut.length === gruppe.length ? T('alle-etappen-gebaut', gruppe.length) : T(gebaut.length === 1 ? 'ist-gebaut' : 'sind-gebaut', etappenAufzaehlung(d, gebaut)), null, !bautKi(d) ? null : kiHinweis(),
    wartet.length ? fertigkarte(T('entscheidungen-gemerkt'), el('p', {}, T('noch-nichts-zurueckgeben'), ' ', T('geht-nach-dem-testen'))) : fertigkarte(T('alles-durchgesehen')),
    chat ? fassungskasten(d, zustand, tun) : zeigtAnwendungsort(d) ? anwendungsort(d, zustand) : null,
    gesperrt ? el('section', { klasse: 'karte testjetzt nochzu', 'aria-labelledby': 'schritttitel' }, schrittkopf(2, T('jetzt-teste'), 'schritttitel'), el('p', {}, T('das-kommt-danach'), ' ', n === 1 ? T('es-ist-1-test') : T('es-sind-n-tests', n))) :
    el('section', { klasse: 'karte testjetzt', 'aria-labelledby': 'schritttitel' }, chat ? schrittkopf(2, T('jetzt-teste'), 'schritttitel') : el('h2', { id: 'schritttitel' }, T('jetzt-teste')), el('p', {}, zahl, ' ', probier), el('div', { klasse: 'reihe' }, knopf(T(n === 1 ? 'test-starten' : 'tests-starten') + ' →', () => tun.starteTests(), 'weiter', { id: 'testsstarten' }))));
}

// Kleine Bilder zu einem Testergebnis. Ein Klick zeigt sie groß.
export const testbildreihe = (liste, tun) => (liste.length ? el('div', { klasse: 'reihe eng testbilder' }, liste.map((a) => { const x = tun.anhanginhalt(a); return !x ? null : el('button', { type: 'button', klasse: 'testbild', title: a.name, 'aria-label': T('bild-gross-zeigen', a.name), beiClick: () => tun.zeigeBild(a) }, el('img', { src: bildAdresse(x, a.medientyp), alt: '' })); })) : null);
// Sie bleiben sichtbar, auch wenn der Test später besteht.
export const letzteTestbilder = (d, id, tun) => { const l = testbilder(d, id); return l.length ? el('div', { klasse: 'hellfeld', id: 'testbilder-' + id }, el('b', {}, T('bilder-letztes-nicht')), testbildreihe(l, tun)) : null; };

// Das Feld zu „Nicht bestanden“, im Testdurchgang und im Reiter „Tests“ dasselbe. Erst „Speichern“ trägt das Ergebnis ein.
// Beim Ändern steht die letzte Begründung schon im Feld. Sonst ist es ein neuer Versuch: Das Feld ist leer, und die letzte Begründung steht klein darüber.
// speichere bekommt den Text. Die Bilder dazu stehen in zustand.istbilder.
export function istEingabe(d, t, name, zustand, tun, speichere) {
  const id = t.eintrag_id;
  const aendern = tun.aendertIst(id);
  const nr = versucheVon(d, id).length;
  const letzter = istErgebnis(d, id);
  const feld = el('textarea', { id: 'istfeld', rows: 3, 'data-ist': id, placeholder: T('ist-platz'), 'aria-describedby': 'istwo istfehlt', beiInput: () => { zustand.meldungstext = { ...zustand.meldungstext, [id]: feld.value }; } });
  feld.value = (zustand.meldungstext || {})[id] ?? (aendern ? letzter.notiz || '' : '');
  return [letzter && !aendern ? el('div', { id: 'neuerversuch' }, el('b', {}, T('n-ter-versuch', nr + 1)), el('p', { klasse: 'klein fliess', id: 'letztegrund' }, T('letzte-begruendung', letzter.notiz || T('ohne-begruendung')))) : null,
    el('label', { klasse: 'feld' }, el('b', {}, aendern ? T('begruendung-aendern', nr) : name), feld), el('p', { klasse: 'neben', id: 'istwo' }, T('ist-wo')), el('p', { klasse: 'fehlertext', role: 'alert', id: 'istfehlt' }),
    el('div', { klasse: 'feld istbilder', role: 'group', 'aria-labelledby': 'istbildtitel' }, el('b', { id: 'istbildtitel' }, T('zeig-es-mit-bild')),
      ablageflaeche({ fett: T('screenshot-hineinziehen'), zusatz: !bautKi(d) ? '' : T('bild-geht-mit'), nimm: (l) => tun.istbildDazu(id, l), knoepfe: knopf(T('bild-auswaehlen'), () => tun.istbildWaehlen(id), '', { id: 'istbildwahl' }) }),
      ((zustand.istbilder || {})[id] || []).map((b, i) => el('div', { klasse: 'reihe eng istbild' }, el('img', { src: bildAdresse(b.inhalt, b.medientyp), alt: b.name }), el('span', { klasse: 'dateiname' }, b.name), knopf(T('entfernen-2'), () => tun.istbildWeg(id, i), 'rahmenrot', { 'aria-label': T('entfernen-4', b.name) })))),
    el('div', { klasse: 'reihe eng' }, knopf(T('speichern'), () => speichere(feld.value), 'blau hoch', { id: 'istan' }), knopf(T('abbrechen'), () => tun.istAuf(null), 'hoch', { id: 'istab' }))];
}

// vor: Nur ein Test mit Ergebnis hat auch einen Knopf nach vorn. Nach dem letzten geht es zur Übersicht, was noch offen oder ob alles fertig ist.
const vorigerTest = (ids, i, tun, vor = false) => (i > 0 || vor ? el('div', { klasse: 'reihe' }, i > 0 ? knopf('← ' + T('vorheriger-test'), () => tun.zeigeTest(ids[i - 1]), 'hoch', { id: 'vorigertest' }) : null, vor ? knopf(T(i + 1 < ids.length ? 'naechster-test' : 'zur-uebersicht') + ' →', () => tun.zeigeTest(ids[i + 1] || null), 'hoch', { id: 'testweiter' }) : null) : null);
// ids: der ganze Durchgang. Ein Test mit Ergebnis zeigt es an. Geändert wird es erst, wenn der Nutzer neu entscheidet.
function einTest(d, id, ids, zustand, tun) {
  const t = eintragMit(d, id);
  const i = ids.indexOf(id);
  const z = zusatzMit(d, id);
  const auf = zustand.istOffen === id;
  const wort = faelligeTests(d, z.etappe_id).includes(t) ? null : ergebnisVon(d, id);
  const letzte = eineZeileVon((verlaufVon(d, id).filter((x) => x.ergebnis === 'nicht').pop() || {}).notiz);
  const mitWahl = (w, text, klasse) => [wort === w ? '✓ ' + text : text, wort === w ? 'gewaehlt gross' : klasse + ' gross'];
  const [gut, gutKlasse] = mitWahl('bestanden', T('bestanden'), 'gruen');
  const [nicht, nichtKlasse] = mitWahl('nicht', T('nicht-bestanden'), 'rot');
  return rundenseite(T('test-n-von', i + 1, ids.length, N(t)), auf ? null : [knopf(gut, () => tun.testErgebnis(id, 'bestanden'), gutKlasse, { id: 'testgut' }), knopf(nicht, () => tun.istAuf(id), nichtKlasse, { id: 'testschlecht' }), wort ? null : knopf(T('spaeter'), () => tun.testImLaufSpaeter(id), 'gross', { id: 'testspaeter' })],
    el('section', { klasse: 'karte testschritt', id: 'testschritt', 'data-test': id }, etappenschild(d, z.etappe_id),
      wort && !auf ? el('p', { klasse: 'hellfeld', id: 'testergebnis' }, el('b', {}, T('dein-ergebnis')), ' ', { bestanden: T('bestanden'), nicht: T('nicht-bestanden') }[wort] || T('mit-mangel-angenommen-2'), wort === 'nicht' && letzte ? ': ' + letzte : null, istAenderbar(d, id) ? [' ', knopf(T('aendern-2'), () => tun.istAuf(id, true), '', { id: 'ist-' + id, 'aria-label': T('ist-das-ist-passiert') + ': ' + T('aendern-2') })] : null) : null, wort === 'mit Mangel' && !auf ? mangelfeld(d, id) : null,
      el('div', { klasse: 'hellfeld' }, el('b', {}, T('testablauf-das-machst-du')), el('p', { klasse: 'fliess' }, z.vorgehen || T('probier-es-aus'))), el('div', { klasse: 'hellfeld' }, el('b', {}, T('soll-das-muss-passieren')), el('p', { klasse: 'fliess' }, sollVon(d, id) || T('es-klappt-wie-geplant'))),
      !wort && letzte && !auf ? el('p', { klasse: 'neben' }, T('beim-letzten-mal-war', letzte)) : null,
      auf ? null : letzteTestbilder(d, id, tun),
      auf ? istEingabe(d, t, T('ist-was-ist-passiert'), zustand, tun, (text) => tun.testErgebnis(id, 'nicht', text)) : null,
      dannSatz(T('dann-test'))),
    vorigerTest(ids, i, tun, !!wort && !auf));
}

function testoffen(d, ids, faellig, tun) {
  const n = faellig.length;
  return rundenseite(T('noch-nicht-fertig'), null,
    el('section', { klasse: 'karte gelbkarte tunrand', id: 'nochoffen' }, el('h2', {}, n === 1 ? T('ein-test-noch-offen') : T('n-tests-noch-offen', n)), el('p', {}, T(schnellgruppe(d).length ? 'du-hast-spaeter-alle' : 'du-hast-spaeter')), punktliste(faellig.map((t) => eineZeileVon(N(t))))),
    el('div', { klasse: 'reihe' }, knopf((n === 1 ? T('offenen-test-jetzt') : T('offene-tests-jetzt')) + ' →', () => tun.starteTests(), 'weiter gross', { id: 'offenertest' }), knopf(T('spaeter-weitermachen'), () => tun.zeigeReiter('Tests'), 'hoch', { id: 'spaeterweiter' })), vorigerTest(ids, ids.length, tun));
}

// Angenommene Mängel mit ihrem Text, am Ende des Testdurchgangs und vor der Abnahme
const mangelliste = (d, tests) => (tests.length ? el('section', { klasse: 'karte gelbkarte', id: 'mangelliste' }, el('h2', {}, T('mit-mangel-angenommen-2')), punktliste(tests.map((t) => mangelzeile(d, t)))) : null);

function testende(d, etappe, ids, tun) {
  // Mit Mangel angenommen ist nicht bestanden.
  const gut = ids.filter((id) => ergebnisVon(d, id) === 'bestanden').length;
  const mangel = ids.filter((id) => ergebnisVon(d, id) === 'mit Mangel').length;
  const maengel = mitMangel(d, ids.map((id) => eintragMit(d, id)));
  const wartet = gemerktes(d, etappe);
  const weiter = (text) => el('div', { klasse: 'reihe' }, knopf(text + ' →', () => tun.zurSchleife(true), 'weiter', { ...fuehrtZu('schleife'), id: 'weiterschleife' }));
  return rundenseite(mangel ? T('fertig-getestet-mangel', gut, ids.length, mangel) : T('fertig-getestet', gut, ids.length), null, mangelliste(d, maengel),
    wartet.length ? el('section', { klasse: 'karte testschritt', id: 'gehtzurueck' }, el('h2', {}, wartet.length === 1 ? T('eine-sache-wartet') : T('n-sachen-warten', wartet.length)), punktliste(wartet), el('p', {}, T('alles-in-einem-prompt')), weiter(T('der-ki-zurueckgeben')))
      : el('section', { klasse: 'karte gutkarte' }, el('h2', {}, gruppeVon(d, etappe).length ? T('als-naechstes-alle', gruppeVon(d, etappe).length) : T('als-naechstes-abnehmen', etappenWort(d, etappe))), weiter(T('weiter'))),
    vorigerTest(ids, ids.length, tun));
}

// Der Nutzer hat aufgeschrieben, was nicht klappt, aber nicht „Speichern“ gedrückt. Der Satz geht nie still verloren.
// zuSehen: Tests, deren Feld gerade auf der Seite steht. Dort steht der Text schon.
export function offenerIstText(d, zustand, tun, zuSehen = []) {
  const [id, text] = Object.entries(zustand.meldungstext || {}).find(([k, x]) => !zuSehen.includes(k) && String(x || '').trim() && (eintragMit(d, k) || {}).art === 'test') || [];
  return !id ? null : el('section', { klasse: 'karte gelbkarte tunrand', role: 'status', id: 'textoffen' }, el('h2', {}, T('text-nicht-eingetragen')), el('p', {}, el('b', {}, T('test-vorne', N(eintragMit(d, id)))), el('br'), el('span', { klasse: 'fliess' }, text)), el('div', { klasse: 'reihe eng' }, knopf(T('speichern'), () => tun.testErgebnis(id, 'nicht', text), 'blau hoch', { id: 'textoffenan' }), knopf(T('verwerfen'), () => tun.verwirfIstText(id), 'rahmenrot hoch', { id: 'textoffenweg' })));
}

// ---------- Abnehmen und Ende ----------

// Eine offene Änderung hält die Abnahme nicht auf. Der Hinweis nennt sie und sagt, wo sie danach steht.
export function offenHinweis(d, ...ids) {
  const offen = ids.flatMap((id) => offeneAenderungenZu(d, id));
  if (!offen.length) return null;
  const fehler = !bautKi(d) ? 0 : offen.filter((e) => zusatzMit(d, e.eintrag_id).klasse === 'fehler').length;
  const namen = offen.map((e) => T('zeichen', eineZeileVon(N(e)))).join(', ');
  const wohin = !fehler ? T(offen.length === 1 ? 'bleibt-gesammelt-1' : 'bleiben-gesammelt-n') : fehler < offen.length ? T('bleiben-gemischt') : T(fehler === 1 ? 'fehler-kommt-danach-1' : 'fehler-kommen-danach-n');
  return el('div', { klasse: 'karte gelbkarte offenhinweis tunrand', id: 'offenhinweis' }, el('p', {}, el('b', {}, offen.length === 1 ? T('aenderung-noch-offen-1', namen) : T('aenderungen-noch-offen-n', offen.length, namen))), el('p', {}, T('trotzdem-abnehmen-geht'), ' ', wohin));
}
function abnahmeseite(d, etappe, tun) {
  const id = etappe.eintrag_id;
  const wort = etappenWort(d, etappe);
  // Ein Wunsch, der diese Etappe betrifft, ist noch offen. Dann steht das da und nicht „nichts mehr offen“.
  const offen = gesammelte(d).filter((e) => (betroffeneEtappe(d, e) || {}).eintrag_id === id);
  const zeile = (text) => el('div', { klasse: 'abnahmezeile' }, el('b', {}, '✓ ' + text));
  return rundenseite(T('etappe-abnehmen-frage', wort), knopf(T('jetzt-abnehmen', wort), () => tun.nimmAb(id, true), 'weiter gross', { id: 'abnehmen' }),
    el('section', { klasse: 'karte abnahmekarte' }, el('p', {}, T('mit-deiner-abnahme')), testsVon(d, id).some((t) => istErledigt(d, t.eintrag_id)) ? zeile(testsVon(d, id).some((t) => ergebnisVon(d, t.eintrag_id) === 'mit Mangel') ? T('kein-test-mehr-offen') : T('alle-tests-bestanden')) : null, mitMangel(d, testsVon(d, id)).map((t) => el('div', { klasse: 'abnahmezeile mangel' }, el('b', {}, '! ' + T('mit-mangel-angenommen-2') + ':'), ' ', mangelzeile(d, t))),
      offen.length ? el('div', { klasse: 'abnahmezeile offen reihe' }, el('div', { klasse: 'luecke' }, el('b', {}, T('noch-offen-dazu')), ' ', offen.map((e) => T('zeichen', eineZeileVon(N(e)))).join(', '), '. ', T('danach-wirst-du-gefragt')), knopf(T('ansehen'), () => tun.geheZiel('aenderungen'), 'hoch', { id: 'offeneansehen', ...fuehrtZu('aenderungen') })) : null, offenHinweis(d, id), nichtsMehrOffen(d, id) ? zeile(T('nichts-mehr-offen')) : null));
}
// Ein Knopf nimmt alle Etappen des Schnellmodus zusammen ab.
function alleAbnehmen(d, gruppe, tun) {
  const ids = gruppe.map((e) => e.eintrag_id);
  const wuensche = gesammelte(d).filter((e) => ids.includes((betroffeneEtappe(d, e) || {}).eintrag_id));
  const rahmen = (e) => {
    const alle = testsVon(d, e.eintrag_id);
    const meine = testsVon(d, e.eintrag_id, DEIN_TEST);
    const tests = meine.length ? meine : alle;
    return el('div', { klasse: 'abnahmezeile etappenrahmen' }, el('b', {}, '✓ ' + etappenTitel(d, e)), el('div', {}, T(tests.length === 1 ? 'n-von-1-test' : 'n-von-n-tests', tests.filter((t) => ergebnisVon(d, t.eintrag_id) === 'bestanden').length, tests.length)),
      mitMangel(d, alle).map((t) => el('div', { klasse: 'mangeltext' }, el('b', {}, T('mit-mangel-angenommen-2') + ':'), ' ', eineZeileVon(mangelVon(d, t.eintrag_id).text) || T('ohne-beschreibung'))));
  };
  return rundenseite(T('alle-abnehmen-frage', gruppe.length), knopf(T('alle-etappen-abnehmen', gruppe.length), () => tun.nimmAlleAb(), 'weiter gross', { id: 'abnehmen' }),
    el('section', { klasse: 'karte abnahmekarte' }, el('p', {}, T('mit-deiner-abnahme-alle')), gruppe.map(rahmen),
      wuensche.length ? el('div', { klasse: 'abnahmezeile offen reihe' }, el('div', { klasse: 'luecke' }, el('b', {}, T('noch-offen-dazu')), ' ', wuensche.map((e) => T('zeichen', eineZeileVon(N(e)))).join(', '), '. ', T('danach-wirst-du-gefragt')), knopf(T('ansehen'), () => tun.geheZiel('aenderungen'), 'hoch', { id: 'offeneansehen', ...fuehrtZu('aenderungen') })) : null, offenHinweis(d, ...ids)),
    el('p', { klasse: 'neben', id: 'nureinzelne' }, T('nur-einzelne-abnehmen')));
}
function endseite(d, tun) {
  return rundenseite(T('alle-etappen-abgeschlossen'), null, sammelkarte(d, tun),
    el('section', { klasse: 'karte gutkarte' }, el('h2', {}, T('fertig-gebaut', eineZeileVon(d.PROJEKT[0].name))), el('p', {}, T('benutz-es-einmal'), ' ', T('passt-alles')), el('div', { klasse: 'reihe' }, knopf(T('projekt-abnehmen'), () => tun.geheZiel('abnehmen'), gesammelte(d).length ? 'hoch' : 'weiter', { ...fuehrtZu('abnehmen'), id: 'projektabnehmen' }), knopf(T('etwas-aendern'), () => tun.neueAenderungAuf(), 'hoch', { id: 'etwasaendern' }))));
}

// Nach dem Entscheiden über die Wünsche: wohin sie gekommen sind
function wunschseite(d, etappe, tun) {
  const r = sammelrunden(d).filter((x) => x.eingespielt_am && x.meldungen).pop();
  const gebaut = meldungenIn(r).filter((m) => ['bauen', 'mitbauen'].includes(m.wahl)).map((m) => eintragMit(d, m.id)).filter((e) => e && etappeDerAenderung(d, e));
  if (!gebaut.length) return null;
  const wo = [...new Set(gebaut.map((e) => etappeDerAenderung(d, e)))];
  const neu = wo.find((e) => VERBESSERT.includes(zusatzMit(d, e.eintrag_id).herkunft));
  const zeile = (e, schild) => el('div', { klasse: 'abnahmezeile reihe eng' }, el('b', { klasse: 'luecke' }, N(e)), schild ? el('span', { klasse: 'schild' }, schild) : null);
  const los = (text) => el('div', { klasse: 'reihe' }, knopf(text + ' →', () => tun.waehleWeg('weiter'), 'weiter', { id: 'wunschweiter' }));
  if (neu) return rundenseite(T('neue-etappe-titel', etappenName(d, neu)), null, el('p', { klasse: 'neben' }, T('kommt-direkt-dran'), ' ', T('geplante-bleiben')), el('section', { klasse: 'karte abnahmekarte', id: 'neueetappe' }, gebaut.map((e) => zeile(e, etappeDerAenderung(d, e) === neu ? '' : etappenName(d, etappeDerAenderung(d, e)))), los(T('prompt-holen'))));
  const wort = etappenWort(d, wo[0]);
  return rundenseite(gebaut.length === 1 ? T('dein-wunsch-kommt-in', wort) : wo.length === 1 ? T('deine-wuensche-kommen-in', wort) : T('deine-wuensche-kommen-dazu'), null,
    el('section', { klasse: 'karte abnahmekarte', id: 'wunschkommt' }, gebaut.map((e) => zeile(e, etappenWort(d, etappeDerAenderung(d, e)) + ': ' + eineZeileVon(N(etappeDerAenderung(d, e))))), el('p', {}, gebaut.length === 1 ? T('steht-von-selbst', wort) : T('stehen-von-selbst')), los(T('etappe-n-bauen', etappenWort(d, etappe)))));
}

// ---------- Welche Seite? ----------

// Baut die KI zum ersten Mal, steht die Gesamtausgabe im Reiter „Plan“.
export const bautAusGesamt = (d, zustand) => { const s = zustand.stufe.Plan === 'schleife' ? schleifenstand(d) : null; return !!s && (s.schritt === 'ausgabe' || (s.schritt === 'antwort' && !s.runde.prompt)); };

const imDurchgang = (s, lauf, reiter) => reiter === 'Tests' && !!lauf && !!s.etappe && s.etappe.eintrag_id === lauf.etappe && ['testen', 'rueckgabe', 'abnehmen'].includes(s.schritt);
// Gibt es in diesem Reiter gerade wirklich eine Seite des Kreislaufs?
function hatRundenseite(d, reiter, zustand) {
  const stufe = zustand.stufe[reiter];
  if (stufe === 'sammel' && gesammelte(d).length) return true;
  if (stufe !== 'schleife') return false;
  const s = schleifenstand(d);
  return !s ? reiter === 'Plan' && istRundumFertig(d) : imDurchgang(s, zustand.testlauf, reiter) || schleifenort(s, zustand.auswahl) === reiter;
}
// Ist der Kreislauf inzwischen woanders, gilt der gemerkte Schritt dieses Reiters nicht mehr. Sonst stünde die gewohnte Liste ohne „Als Nächstes“ da.
export function vergissAlteStufen(d, zustand) {
  const alt = Object.keys(zustand.stufe).filter((reiter) => ['schleife', 'sammel'].includes(zustand.stufe[reiter]) && !hatRundenseite(d, reiter, zustand));
  if (alt.length) zustand.stufe = { ...zustand.stufe, ...Object.fromEntries(alt.map((reiter) => [reiter, null])) };
}

// Die offene Seite des Kreislaufs in diesem Reiter oder null. Passt der Stand nicht mehr hierher, zeigt der Reiter seine gewohnte Ansicht.
export function rundenansicht(d, reiter, zustand, tun) {
  const stufe = zustand.stufe[reiter];
  if (stufe === 'sammel' && gesammelte(d).length) return sammelholen(d, zustand, tun);
  if (stufe !== 'schleife') return null;
  const s = schleifenstand(d);
  if (!s) return reiter === 'Plan' && istRundumFertig(d) ? endseite(d, tun) : null;
  const lauf = zustand.testlauf;
  if (imDurchgang(s, lauf, reiter)) {
    const ids = durchgangImKreis(d, lauf.etappe).map((t) => t.eintrag_id);
    const faellig = faelligeImKreis(d, lauf.etappe);
    const naechster = faellig.find((t) => !lauf.spaeter.includes(t.eintrag_id));
    const id = ids.includes(zustand.istOffen) ? zustand.istOffen : ids.includes(lauf.zeige) ? lauf.zeige : naechster ? naechster.eintrag_id : null;
    return id ? einTest(d, id, ids, zustand, tun) : faellig.length ? testoffen(d, ids, faellig, tun) : testende(d, s.etappe, ids, tun);
  }
  if (schleifenort(s, zustand.auswahl) !== reiter) return null;
  if (s.schritt === 'sammeln') return eintragsseite(d, eintragsliste(sammelstand(d)), zustand, tun);
  if (s.schritt === 'sammelantwort') return sammelholen(d, zustand, tun);
  if (s.schritt === 'meldungen') return eintragsseite(d, s.gruppe ? gruppenliste(d, s.gruppe) : eintragsliste(meldungsstand(d, s.etappe.eintrag_id)), zustand, tun);
  if (s.schritt === 'abnehmen') return s.gruppe ? alleAbnehmen(d, s.gruppe, tun) : abnahmeseite(d, s.etappe, tun);
  if (s.schritt === 'testen') return teststart(d, s.etappe, durchgangImKreis(d, s.etappe.eintrag_id), zustand, tun);
  if (bautAusGesamt(d, zustand)) return null;
  if (reiter === 'Änderungen' && s.schritt === 'prompt') return auswahlseite(d, s.etappe, tun);
  if (s.schritt === 'prompt' && zustand.wunschKommt) { const x = wunschseite(d, s.etappe, tun); if (x) return x; }
  const aendern = s.schritt === 'rueckgabe' && zustand.aendern && (s.gruppe || [s.etappe]).flatMap((e) => aenderbareMeldungen(d, e.eintrag_id)).find((x) => x.meldung.kennung === zustand.aendern);
  return aendern ? aenderungsseite(d, aendern.meldung, zustand, tun) : promptseite(d, s.etappe, zustand, tun);
}
