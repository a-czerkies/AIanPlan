// „Bericht erstellen“: was sich geändert hat, PDF, Word oder PowerPoint, ZIP-Datei holen, danach merken. Für beide Projekttypen, immer über einen KI-Chat.
import { T } from '../logik/sprache.mjs';
import { ablagefeld, beschildert, el, gelbhinweis, knopf, symbol } from './bau.mjs';
import { fremdhinweis, sprachwahl } from './uebergabe.mjs';
import { datenschutzsatz, pmSchrittkopf } from './pmantwort.mjs';
import { BERICHTSFORMEN, aenderungenSeit, berichteVon, berichtsdatei, berichtsstand, berichtsvergleich, letzterBericht, standtext, vergleichseintrag, vergleichssatz, wartenderBericht } from '../logik/bericht.mjs';
import { heuteTag } from '../logik/heute.mjs';
import { berichtLesbar } from '../logik/lesbar.mjs';
import { istPm } from '../logik/projekt.mjs';
import { abgewaehltesGehtMit } from './team.mjs';
import { tagMitMonat, tagWort } from '../logik/termine.mjs';

const holtag = (b) => tagWort(heuteTag(new Date(b.geholt_am)));
// Gemerkt wird der Stand vom Holen. Am selben Tag heißt er „heute“.
const inOrdnung = (b) => (heuteTag(new Date(b.geholt_am)) === heuteTag() ? T('gelesen-in-ordnung') : T('gelesen-in-ordnung-tag', holtag(b)));
const FARBSCHILD = { gut: ['gutschild'], neu: ['gutschild'], gelb: ['gelbschild'], rot: ['rotrandschild'] };
const schildwort = (z) => ({ 'aufgabe-ueberfaellig': T('ueberfaellig'), 'test-mangel': T('mangel-wort'), 'test-nicht': T('schild-achtung') }[z.art] || { gut: T('schild-gut'), neu: T('art-neu'), gelb: T('schild-geaendert'), rot: T('art-neu') }[z.farbe]);

function vergleichskarte(d, letzter, zustand, tun) {
  if (!letzter) return el('section', { klasse: 'karte stapel eng', id: 'ersterbericht' }, el('h2', {}, T('dein-erster-bericht')), el('p', {}, T('dein-erster-bericht-satz')));
  const zeilen = berichtsvergleich(letzter.stand, berichtsstand(d));
  const { auf } = zustand.berichtseite;
  return el('section', { klasse: 'karte stapel', id: 'berichtsvergleich' }, el('h2', {}, T('seit-letztem-bericht', tagWort(letzter.stand.tag))), el('p', { klasse: 'neben' }, T('app-hat-verglichen-kommt-so')),
    zeilen.length ? zeilen.map((z) => { const n = z.eintraege.length; const offen = auf.includes(z.art); return el('div', { klasse: 'eintragszeile vergleichszeile', id: 'vergleich-' + z.art }, el('div', { klasse: 'luecke' }, el('b', {}, vergleichssatz(z.art, n) + (n === 1 ? ': ' + vergleichseintrag(z.eintraege[0]) : '')), n > 1 && offen ? el('ul', { klasse: 'schmalliste' }, z.eintraege.map((x) => el('li', {}, vergleichseintrag(x)))) : null),
      el('span', { klasse: 'schild ' + FARBSCHILD[z.farbe][0] }, schildwort(z)), n > 1 ? knopf(offen ? T('zuklappen') : T('ansehen'), () => tun.berichtAuf(z.art), '', { id: 'ansehen-' + z.art, 'aria-expanded': String(offen), 'aria-label': (offen ? T('zuklappen') : T('ansehen')) + ': ' + vergleichssatz(z.art, n) }) : null); }) : el('p', {}, T('seitdem-nichts-geaendert')));
}

const FORMSATZ = { PDF: () => T('pdf-satz'), Word: () => T('word-satz'), PowerPoint: () => T('powerpoint-satz') };
const formwahl = (zustand, tun) => el('section', { klasse: 'karte stapel', id: 'formwahl', 'aria-labelledby': 'formtitel' }, el('h2', { id: 'formtitel' }, T('was-soll-es-werden')), BERICHTSFORMEN.map((f) => { const an = zustand.berichtseite.form === f; return el('div', { klasse: 'eintragszeile formwahlzeile' + (an ? ' gewaehlt' : '') }, el('div', { klasse: 'luecke' }, el('b', {}, f), el('div', {}, FORMSATZ[f]())), an ? el('b', { klasse: 'typhaken', id: 'form-' + f, tabindex: '-1' }, '✓ ' + T('ausgewaehlt')) : knopf(T('auswaehlen'), () => tun.berichtForm(f), 'hoch', { id: 'form-' + f, 'aria-label': T('auswaehlen') + ': ' + f })); }), el('p', { klasse: 'neben' }, T('nicht-jeder-chat-kann')));

// Der Stand von damals, nur zum Lesen
function damals(stand) {
  const teile = [];
  let liste = null;
  for (const z of standtext(stand).split('\n')) {
    const k = /^(#{1,3}) (.*)$/.exec(z);
    if (k) { liste = null; teile.push(el({ 1: 'h3', 2: 'h3', 3: 'h4' }[k[1].length], {}, k[2])); } else if (z.startsWith('- ')) { if (!liste) { liste = el('ul', { klasse: 'schmalliste' }); teile.push(liste); } liste.append(el('li', {}, z.slice(2))); } else if (z.trim()) { if (liste && z.startsWith('  ')) liste.lastChild.append(el('div', { klasse: 'klein' }, z.trim())); else { liste = null; teile.push(el('p', { klasse: 'fliess' }, z.replace(/^\\#/, '#'))); } }
  }
  return el('div', { klasse: 'hellfeld stapel eng standdamals' }, teile);
}
function fruehere(d, zustand, tun) {
  const l = berichteVon(d);
  return !l.length ? null : el('section', { klasse: 'karte stapel', id: 'fruehereberichte' }, el('h2', {}, T('fruehere-berichte')), el('p', { klasse: 'neben' }, T('fruehere-berichte-satz')), l.map((b) => { const id = b.eintrag_id; const auf = zustand.berichtseite.stand === id; const datei = berichtsdatei(d, id); const tag = tagMitMonat(heuteTag(new Date(b.geholt_am))); return el('div', { klasse: 'stapel eng', id: 'bericht-' + id }, el('div', { klasse: 'eintragszeile' }, el('b', { klasse: 'luecke' }, tag + (b.art === 'abschlussbericht' ? ', ' + T('art-abschlussbericht') : '')), el('span', { klasse: 'neben' }, (b.stand || {}).form || ''),
    datei ? knopf(T('herunterladen'), () => tun.sichereAnhang(datei), '', { 'aria-label': T('herunterladen-2', datei.name) }) : null, knopf(auf ? T('zuklappen') : T('stand-ansehen'), () => tun.berichtStand(id), '', { id: 'stand-' + id, 'aria-expanded': String(auf), 'aria-label': (auf ? T('zuklappen') : T('stand-ansehen')) + ': ' + tag }), knopf(T('loeschen'), () => tun.berichtLoeschen(id), 'rahmenrot', { 'aria-label': T('loeschen') + ': ' + tag })), auf ? berichtLesbar(b) ? damals(b.stand) : gelbhinweis(T('bericht-nicht-lesbar')) : null); }));
}

export function merkeknoepfe(d, w, tun) { return el('div', { klasse: 'reihe eng' }, knopf(T('ja-als-bericht-merken', holtag(w)), () => tun.berichtMerken(w.eintrag_id), 'blau', { id: 'berichtmerken' }), knopf(T('nein-nicht-merken'), () => tun.berichtNicht(w.eintrag_id), '', { id: 'berichtnicht' })); }

// Der Bericht enthält nichts aus dem Hauptprojekt, deshalb fehlt hier der Satz dazu.
const abgewaehltes = (d, zustand, tun) => abgewaehltesGehtMit(d, { ...zustand, projekte: [] }, tun, T('im-bericht'));

export function ansichtBericht(p, zustand, tun) {
  const d = p.daten;
  const w = wartenderBericht(d);
  const { art, vorne } = zustand.berichtseite;
  const schluss = art === 'abschlussbericht';
  const letzter = letzterBericht(d);
  const kopf = el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'punkttitel', tabindex: '-1' }, schluss ? T('abschlussbericht-erstellen') : T('bericht-erstellen')), w && !vorne ? null : el('p', { klasse: 'neben' }, istPm(d) ? T('bericht-satz') : T('bericht-satz-bauen')));
  const zurueck = el('div', { klasse: 'reihe' }, knopf('← ' + T('zurueck'), () => (w && vorne ? tun.berichtVorne(false) : schluss ? tun.zumAbschluss() : tun.zurAusgabe()), 'gross', { id: 'berichtzurueck' }));
  if (!w || vorne) return el('main', { klasse: 'mitte ablaufseite uebergabe pmuebergabe berichtseite', 'data-wer': 'chat' }, kopf, zurueck, fremdhinweis(tun), schluss ? null : vergleichskarte(d, letzter, zustand, tun), formwahl(zustand, tun),
    el('section', { klasse: 'karte holkarte', 'aria-labelledby': 'schritttitel' }, pmSchrittkopf(1, 'schritttitel', T('zip-datei-holen')), el('p', {}, letzter && !schluss ? T('bericht-darin') : T('bericht-darin-erster'), ' ', el('b', {}, T('das-beste-ergebnis'))), zustand.uebergabe.ort === 'pc' ? el('p', {}, T('bericht-immer-chat')) : null, sprachwahl(zustand, tun), abgewaehltes(d, zustand, tun),
      el('div', { klasse: 'reihe' }, knopf(T('zip-datei-holen'), () => tun.berichtHolen('zip'), 'weiter hoch gross', { id: 'holen' }), knopf(T('nur-den-prompt-kopieren'), () => tun.berichtHolen('text'), 'rahmen hoch', { id: 'holen-text' })), datenschutzsatz()),
    el('p', { klasse: 'bekommst', id: 'bekommst' }, el('b', {}, T('das-bekommst-du-zurueck')), ' ', T('bekommst-bericht'), ' ', el('b', {}, T('komm-danach-zurueck'))), fruehere(d, zustand, tun));
  const schritt = (fett, rest) => el('li', {}, el('b', {}, fett), rest ? [' ', rest] : null);
  const text = zustand.berichtseite.wie === 'text';
  const datei = berichtsdatei(d, w.eintrag_id);
  const ablage = ablagefeld('ablage dateienablage', (l) => tun.berichtDatei(w.eintrag_id, l));
  ablage.append(el('span', { klasse: 'luecke' }, datei ? T('wird-mit-aufgehoben', datei.name) : T('bericht-hierher-ziehen')), knopf(datei ? T('andere-datei-kurz') : T('datei-auswaehlen'), () => tun.berichtDateiWaehlen(w.eintrag_id), 'hoch', { id: 'berichtdatei' }));
  return el('main', { klasse: 'mitte ablaufseite uebergabe pmuebergabe berichtseite', 'data-wer': 'chat' }, kopf, fremdhinweis(tun),
    el('section', { klasse: 'karte geholtzeile', 'aria-labelledby': 'geholt' }, el('div', { klasse: 'reihe' }, el('span', { klasse: 'geholthaken' }, symbol('haken', 22)), el('h2', { klasse: 'luecke geholtwort', id: 'geholt', tabindex: '-1' }, text ? T('prompt-kopiert') : T('zip-datei-geholt')), knopf(text ? T('noch-einmal-kopieren') : T('noch-einmal-holen'), () => tun.berichtVorne(true), '', { id: 'nochmal' }))),
    el('section', { klasse: 'jetztkasten', 'aria-labelledby': 'schritttitel' }, pmSchrittkopf(2, 'schritttitel', beschildert(T('jetzt-ganz-neuer-chat'))), el('ol', { klasse: 'folge' }, text ? schritt(T('fueg-den-prompt-ein-kurz'), T('einfuegen-klammer')) : schritt(T('zieh-zip-hinein'), T('chat-nimmt-keine-zip-einzeln')), schritt(T('schick-alles-ab') + '.', T('ki-fragt-fuer-wen')), schritt(T('lade-bericht-herunter')))),
    el('section', { klasse: 'karte danachkasten stapel', 'aria-labelledby': 'danachtitel' }, pmSchrittkopf(3, 'danachtitel', T('danach-bericht-fertig')), el('p', { klasse: 'kihinweis', role: 'note' }, symbol('info', 24), el('span', {}, el('b', {}, T('ki-kann-fehler')), ' ', T('ki-fehler-lang'), ' ', T('lies-bericht-ganz'))), el('p', {}, inOrdnung(w)), ablage, merkeknoepfe(d, w, tun)), zurueck);
}

// „Letzter Bericht: 28. Dezember · seitdem 1 Änderung“
function letzterSatz(d) {
  const b = letzterBericht(d);
  if (!b) return null;
  const n = aenderungenSeit(b.stand, berichtsstand(d));
  return el('p', { klasse: 'neben', id: 'letzterbericht' }, T('letzter-bericht-am', tagWort(b.stand.tag), n === 1 ? T('seitdem-1') : n ? T('seitdem-n', n) : T('seitdem-keine-aenderung')));
}

// Die Karte in der Gesamtausgabe. Ist ein geholter Bericht noch offen, fragt sie danach.
export function berichtskarte(d, tun) {
  const w = wartenderBericht(d);
  return el('section', { klasse: 'karte innen stapel', id: 'berichtskarte', 'aria-labelledby': 'berichttitel' }, el('h2', { id: 'berichttitel' }, w ? T('ist-der-bericht-fertig', holtag(w)) : T('bericht-zum-projektstand')), el('p', {}, w ? inOrdnung(w) : istPm(d) ? T('bericht-karte-satz') : T('bericht-karte-satz-bauen')),
    letzterSatz(d), w ? merkeknoepfe(d, w, tun) : null, el('div', {}, knopf((w ? T('zum-bericht') : T('bericht-erstellen')) + ' →', () => tun.zumBericht(w ? w.art : 'zwischenbericht'), w ? '' : 'blau', { id: 'berichterstellen' })));
}
