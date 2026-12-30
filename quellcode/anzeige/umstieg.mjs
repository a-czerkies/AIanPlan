// Die Seite „Mit einem Agenten weitermachen“ mit vier Schritten, einer nach dem anderen.
import { T, dateiname } from '../logik/sprache.mjs';
import { el, knopf, mitDatei, symbol } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { achtungKi, agentenschritte, agentensatz, fremdhinweis, fuerKi, sprachwahl } from './uebergabe.mjs';
import { abgewaehltesGehtMit } from './team.mjs';
import { ordnername } from '../logik/ordnernamen.mjs';
import { UMSTIEG, umstiegsschritt, wartetAufChat } from '../logik/umstieg.mjs';

const schrittkopfzeile = (nr, titel, jetzt) => el('div', { klasse: 'schrittkopf' }, el('span', { klasse: 'schrittzahl', 'aria-hidden': 'true' }, String(nr)), el('h2', jetzt ? { id: 'schritttitel', tabindex: '-1' } : {}, titel));
const gelbzeile = (id, ...x) => el('div', { klasse: 'achtungzeile gelbkarte umstieghinweis', role: 'note', id }, symbol('warnung', 22), el('span', { klasse: 'luecke' }, x));

// Ein kleines Bild vom Ordner: Dorthin gehört die letzte Fassung.
const ordnerbild = (ordner, ziel, start) => el('div', { klasse: 'hellfeld ordnerbild', role: 'img', 'aria-label': T('umstieg-bild', ziel, ordner) },
  el('div', { klasse: 'ordnerzeile' }, symbol('ordner', 22), el('b', {}, ordner)),
  el('div', { klasse: 'ordnerzeile darin hierhin' }, symbol('ordner', 22), el('b', {}, ziel), el('span', { klasse: 'schild gelbschild' }, T('umstieg-hier-hinein'))),
  el('div', { klasse: 'ordnerzeile darin neben' }, 'AGENTS.md, ' + start + ' …'));

function fassungslage(zustand, s, ziel) {
  const i = (zustand.umstieg || {}).inhalt;
  if (s.zip || !i) return el('p', { id: 'umstiegfrage' }, el('b', {}, T('umstieg-alles-drin')));
  const zahl = [i.dateien === 1 ? T('zahl-eine-datei') : T('n-dateien', i.dateien), i.ordner ? (i.ordner === 1 ? T('umstieg-ein-ordner') : T('umstieg-n-ordner', i.ordner)) : ''].filter(Boolean).join(', ');
  return i.dateien ? el('p', { klasse: 'reihe eng', id: 'umstiegda' }, symbol('haken', 22), el('b', {}, T('umstieg-liegt-da', ziel, zahl))) : gelbzeile('umstiegleer', T('umstieg-leer', ziel));
}

export function ansichtUmstieg(p, zustand, tun) {
  const jetzt = umstiegsschritt(zustand);
  const s = zustand.uebergabe.arten[UMSTIEG] || {};
  const w = zustand.umstieg || {};
  const inOrdnersprache = (tu) => fuerKi(zustand, UMSTIEG, tu);
  const ordner = s.ordner || w.ordner || tun.arbeitsordnername();
  const ziel = inOrdnersprache(() => ordnername('anwendung', true));
  const start = inOrdnersprache(() => dateiname('START_PROMPT.txt'));
  const fertig = (titel, ...x) => el('section', { klasse: 'karte geholtzeile' }, el('div', { klasse: 'reihe' }, el('span', { klasse: 'geholthaken' }, symbol('haken', 22)), el('h2', { klasse: 'luecke geholtwort' }, titel)), x);
  const offen = (nr, titel) => el('section', { klasse: 'karte schrittnochzu' }, schrittkopfzeile(nr, titel), el('p', {}, T('das-kommt-gleich-danach')));
  const dran = (nr, titel, ...x) => el('section', { klasse: 'karte holkarte', 'aria-labelledby': 'schritttitel', 'data-schritt': nr }, schrittkopfzeile(nr, titel, true), x);

  const schritte = [
    [T('umstieg-1'), () => [el('p', {}, T(zustand.kannOrdner ? 'umstieg-1-waehlen' : 'umstieg-1-selbst')), el('p', { klasse: 'hinweisfeld' }, mitDatei('umstieg-name', true, ordner)),
      el('div', { klasse: 'reihe' }, zustand.kannOrdner ? [knopf(T('umstieg-ordner-waehlen') + ' →', () => tun.umstiegOrdner(), 'weiter hoch gross', { id: 'umstiegordner' }), knopf(T('umstieg-ohne-zugriff'), () => tun.umstiegOhneZugriff(), 'hoch', { id: 'umstiegzip' })] : knopf(T('umstieg-ordner-da') + ' →', () => tun.umstiegOhneZugriff(), 'weiter hoch gross', { id: 'umstiegordner' }))],
    () => el('p', {}, mitDatei('umstieg-dein-ordner', true, ordner))],
    [T('umstieg-2'), () => [w.nichtLeer ? gelbzeile('umstiegnichtleer', T('umstieg-nicht-leer', w.nichtLeer, ordner)) : null, el('p', {}, T('umstieg-2-was')), abgewaehltesGehtMit(p.daten, zustand, tun, T('in-der-gesamtausgabe')), sprachwahl(zustand, tun),
      el('div', { klasse: 'reihe' }, knopf(T(w.zip ? 'zip-datei-holen' : 'umstieg-paket-hinein') + ' →', () => tun.gibUmstieg(), 'weiter hoch gross', { id: 'umstiegpaket' }), knopf(T('umstieg-anderer-ordner'), () => tun.umstiegVonVorn(), 'hoch', { id: 'umstiegzurueck' })), achtungKi()],
    () => (s.zip ? el('p', {}, mitDatei('umstieg-zip-auspacken', true, s.dateien && s.dateien[0] ? s.dateien[0] : ordner + '.zip', ordner)) : el('p', {}, T('umstieg-paket-liegt')))],
    [T('umstieg-3'), () => [el('p', {}, mitDatei('umstieg-3-was', true, ziel)), ordnerbild(ordner, ziel, start), fassungslage(zustand, s, ziel),
      el('div', { klasse: 'reihe' }, knopf((s.zip || !w.inhalt ? T('umstieg-ja-drin') : T('weiter-pfeil')) + ' →', () => tun.uebergabeWeiter(UMSTIEG, 3), 'weiter hoch gross', { id: 'umstiegfassung' }), s.zip ? null : knopf(T('umstieg-nachsehen'), () => tun.umstiegNachsehen(), 'hoch', { id: 'umstiegnachsehen' }))],
    () => null],
    [T('umstieg-4'), () => { const a = agentenschritte({ ordner, unter: '', zip: false, neuStart: true, dateien: [] }, start, inOrdnersprache(() => agentensatz({ ordner, unter: '' }, 'START_PROMPT.txt')), zustand, tun);
      return [el('ol', {}, a.schritte), el('p', { klasse: 'hinweisfeld', id: 'umstiegantwort' }, el('b', {}, T('umstieg-antwort')), ' ', T('umstieg-antwort-was')), a.hilfe, a.darunter,
        el('div', { klasse: 'reihe' }, knopf(T('umstieg-fertig') + ' →', () => tun.umstiegFertig(), 'weiter hoch gross', { id: 'umstiegfertig' }), knopf('← ' + T('zurueck'), () => tun.uebergabeWeiter(UMSTIEG, 2), 'hoch', { id: 'umstiegschritt3' }))]; },
    () => null],
  ];
  return el('main', { klasse: 'mitte ablaufseite', id: 'umstiegseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'punkttitel', tabindex: '-1' }, T('mit-agent-weiter')), el('p', { klasse: 'neben hilfe' }, T('umstieg-satz'))),
    jetzt < 3 ? fremdhinweis(tun) : null,
    jetzt < 3 && wartetAufChat(p.daten) ? el('section', { klasse: 'karte gelbkarte tunrand', id: 'umstiegwartet' }, el('p', {}, el('b', {}, T('umstieg-erst-antwort'))), el('div', { klasse: 'reihe' }, knopf(T('umstieg-zur-antwort'), () => tun.zurSchleife(), 'hoch', { ...fuehrtZu('schleife'), id: 'umstiegzurantwort' }))) : null,
    el('div', { klasse: 'uebergabe', id: 'uebergabe-umstieg', 'data-wer': 'agent' }, schritte.map(([titel, inhalt, danach], i) => (i + 1 === jetzt ? dran(i + 1, titel, inhalt()) : i + 1 < jetzt ? fertig(titel, danach()) : offen(i + 1, titel)))));
}
