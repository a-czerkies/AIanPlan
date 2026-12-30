// „Gesamtausgabe“ und „Projekt abschließen“ bei „Projektmanagement“
import { T } from '../logik/sprache.mjs';
import { el, knopf, mehrzahl } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { fremdhinweis, sprachwahl } from './uebergabe.mjs';
import { datenschutzsatz, pmSchrittkopf } from './pmantwort.mjs';
import { CHATDATEIEN, abschlusslage } from '../logik/pmausgabe.mjs';
import { eintragMit } from '../logik/eintraege.mjs';
import { fragenKnopf, fragenListe } from './pruefung.mjs';
import { berichtskarte } from './bericht.mjs';
import { standabgabekarte, standmitgabe } from './teilstand.mjs';
import { nochBeiTeilenSatz } from '../logik/teilereignisse.mjs';
import { artVon } from '../logik/team.mjs';

const ausgabekarte = (id, titel, satz, ...inhalt) => el('section', { klasse: 'karte innen stapel', id, 'aria-labelledby': id + 'titel' }, el('h2', { id: id + 'titel' }, titel), el('p', {}, satz), ...inhalt);
const dokuknoepfe = (zustand, tun, klasse = '') => el('div', { klasse: 'reihe eng' }, knopf(T('dokumentation-holen'), () => tun.gibDokumentation('zip', ''), klasse, { id: 'dokuholen' }), zustand.kannOrdner ? knopf(T('ordner-speichern'), () => tun.gibDokumentation('ordner', ''), '', { id: 'dokuordner' }) : null);

export function ansichtPmAusgabe(p, zustand, tun) {
  const d = p.daten;
  const ki = d.PROJEKT[0].mit_ki !== false;
  const doku = ausgabekarte('dokukarte', T('dokumentation'), T('doku-satz'), ki ? null : sprachwahl(zustand, tun), dokuknoepfe(zustand, tun, ki ? '' : 'blau'));
  return el('main', { klasse: 'mitte ablaufseite', id: 'pmausgabe' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'punkttitel', tabindex: '-1' }, T('gesamtausgabe')), el('p', { klasse: 'neben' }, ki ? T('pm-ausgabe-satz') : T('pm-ausgabe-ohne-ki')), ki ? el('div', { klasse: 'reihe' }, fragenKnopf(d, zustand.fragenOffen, tun)) : null), zustand.fragenOffen && ki ? fragenListe(d, 'Allgemein', tun) : null,
    ki ? [fremdhinweis(tun), ausgabekarte('abgleichkarte', T('neues-abgleichen'), T('abgleich-karte-satz'), el('div', {}, knopf(T('neues-abgleichen'), () => tun.zumAbgleich(), 'kidunkel gross', { ...fuehrtZu('abgleich'), id: 'abgleichen' })), el('div', { klasse: 'klein' }, knopf(T('erinnerung-aendern'), () => tun.erinnerungAendern(), 'verweis', { id: 'erinnerungaendern' }))), berichtskarte(d, tun),
      ausgabekarte('neuerchatkarte', T('alles-fuer-neuen-chat'), T('alles-fuer-neuen-chat-satz'), el('div', { klasse: 'hellfeld' }, el('b', {}, T('das-steckt-darin')), el('ul', { klasse: 'schmalliste' }, CHATDATEIEN(d).map(([n, was]) => el('li', {}, n + ': ' + was)))), standmitgabe(d), sprachwahl(zustand, tun), el('div', {}, knopf(T('zip-datei-holen'), () => tun.gibPmChat(), '', { id: 'holen' })), datenschutzsatz(), el('p', { klasse: 'neben' }, T('nichts-zum-programmieren')))] : null, artVon(d) === 'teil' ? standabgabekarte(tun) : null, doku);
}

const OFFENWORT = { etappe: () => [T('offene-etappe'), T('offene-etappen')], termin: () => [T('termin-wort'), T('termine-wort')], aufgabe: () => [T('aufgabe-wort'), T('aufgaben-wort')], aenderung: () => [T('aenderung-einzeln'), T('aenderungen-wort')], test: () => [T('test-wort'), T('tests')], frage: () => [T('eine-offene-frage'), T('mehr-offene-fragen')], fund: () => [T('ein-fund-der-ki'), T('mehr-funde-der-ki')] };
export function ansichtPmAbschluss(p, zustand, tun) {
  const d = p.daten;
  const lage = abschlusslage(d);
  const ki = d.PROJEKT[0].mit_ki !== false;
  const beiTeilen = nochBeiTeilenSatz(d);
  let nr = 0;
  const kopf = (id, titel, frei) => { nr += 1; const k = pmSchrittkopf(nr, id, titel); if (frei) k.querySelector('h2').after(el('span', { klasse: 'neben' }, T('freiwillig'))); if (nr !== 1 || !ki) k.querySelectorAll('.kizeichen').forEach((x) => x.remove()); return k; };
  const satz = !lage.etappen ? T('abschluss-ohne-etappen') : lage.zu === lage.etappen ? (lage.etappen === 1 ? T('abschluss-eine-zu') : T('abschluss-alle-zu', lage.etappen)) : T('abschluss-n-von-m', lage.zu, lage.etappen);
  const zeige = (x) => (x.art === 'fund' ? tun.zumGefundenen() : x.id && eintragMit(d, x.id) ? tun.zeigeEintrag(x.id) : tun.zeigeReiter('Vorgaben'));
  return el('main', { klasse: 'mitte ablaufseite', id: 'abschlussseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'punkttitel', tabindex: '-1' }, T('projekt-abschliessen')), el('p', { klasse: 'neben' }, satz)), el('div', { klasse: 'reihe' }, knopf('← ' + T('zurueck'), () => tun.zeigeReiter('Plan'), 'gross', { id: 'abschlusszurueck' })),
    beiTeilen ? el('p', { klasse: 'hellfeld', id: 'beiteilenoffen' }, beiTeilen) : null,
    lage.offen.length ? el('section', { klasse: 'karte stapel tunrand', id: 'nochoffen' }, el('h2', {}, T('das-ist-noch-offen')), el('p', {}, T('abschliessen-geht-trotzdem')), lage.offen.map((x) => { const [ein, mehr] = OFFENWORT[x.art](); return el('div', { klasse: 'eintragszeile' }, el('div', { klasse: 'luecke' }, el('b', {}, mehrzahl(x.zahl, ein, mehr)), el('div', { klasse: 'klein' }, x.namen.slice(0, 3).join(', ') + (x.namen.length > 3 ? ' ' + T('und-weitere-2', x.namen.length - 3) : ''))), knopf(T('ansehen'), () => zeige(x), '', { 'aria-label': T('ansehen') + ': ' + mehrzahl(x.zahl, ein, mehr) })); })) : null,
    ki ? el('section', { klasse: 'karte holkarte uebergabe', 'data-wer': 'chat' }, kopf('schlussbericht', T('abschlussbericht-holen'), true), el('p', {}, T('abschlussbericht-satz')), el('div', {}, knopf(T('abschlussbericht-holen'), () => tun.zumBericht('abschlussbericht'), 'rahmen', { id: 'abschlussbericht' }))) : null,
    el('section', { klasse: 'karte stapel' }, kopf('schlussdoku', T('dokumentation-holen'), true), el('p', {}, T('doku-satz-schluss')), dokuknoepfe(zustand, tun)),
    el('section', { klasse: 'karte stapel' }, kopf('schlussarchiv', T('ins-archiv-legen')), el('p', {}, T('ins-archiv-satz')), el('div', { klasse: 'reihe' }, knopf(T('abschliessen-und-archiv'), () => tun.projektArchivieren(), 'weiter gross', { id: 'projektabschliessen' }), knopf(T('noch-nicht'), () => tun.zeigeReiter('Plan'), 'hoch', { id: 'nochnicht' }))));
}
