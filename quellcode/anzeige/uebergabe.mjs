// Eine Übergabe für alle Runden mit der KI: Prompt holen, der KI geben, Antwort einfügen. Nach dem Holen steht alles auf derselben Seite.
import { T, dateiname, mitSprache, oberflaechensprache } from '../logik/sprache.mjs';
import { beschildert, dateiwort, el, gelbhinweis, kiHinweis, knopf, mitDatei, symbol } from './bau.mjs';
import { hilfelink, hilfezeichen } from './hilfe.mjs';
import { kiKasten } from './pruefung.mjs';
import { ordnerliste } from '../logik/ordnernamen.mjs';
import { kiOffen } from '../logik/pruefung.mjs';
import { istBildname } from '../logik/mitgabe.mjs';

// Gewählt gilt vor dem Arbeitsordner, der Arbeitsordner vor der Sprache der Oberfläche.
const ordnersprache = (u) => (u.ort === 'pc' ? u.ordnersprache || (u.agent ? 'de' : null) : null);
export const ausgabespracheVon = (u) => u.sprache || ordnersprache(u) || oberflaechensprache();
// Nicht in diesem Browser angelegt: Die Vorgaben sind für die KI ein Auftrag, und wer sie geschrieben hat, weiß die App nicht. Sperrt nichts.
// Steht auf jeder Seite, von der etwas an die KI geht, auch nach dem Holen. In einer geöffneten Datei kann eine Übergabe schon laufen.
export const fremdhinweis = (tun) => (tun.vielleichtFremd() ? el('section', { klasse: 'karte gelbkarte stapel eng', id: 'fremdhinweis', 'aria-labelledby': 'fremdtitel' }, el('h2', { id: 'fremdtitel' }, T('fremd-frage')), el('p', {}, T('fremd-satz')), el('div', { klasse: 'reihe eng' }, knopf(T('vorgaben-ansehen'), () => tun.zeigeReiter('Vorgaben'), '', { id: 'fremdansehen' }), knopf(T('verstanden'), () => tun.fremdVerstanden(), '', { id: 'fremdverstanden' }))) : null);

export function sprachwahl(zustand, tun) {
  const u = zustand.uebergabe;
  const jetzt = ausgabespracheVon(u);
  const ordner = u.agent ? u.ordnersprache || 'de' : null;
  return el('div', { klasse: 'feld ausgabesprache', role: 'group', 'aria-label': T('sprache-der-ausgabe') }, el('div', { klasse: 'reihe eng' }, el('b', {}, T('sprache-der-ausgabe')), el('div', { klasse: 'umschalter sprachschalter' }, [['de', T('ausgabe-deutsch')], ['en', T('ausgabe-englisch')]].map(([w, n]) => el('button', { type: 'button', id: 'ausgabesprache-' + w, 'aria-pressed': String(jetzt === w), beiClick: () => tun.setzeAusgabesprache(w) }, n)))),
    jetzt === oberflaechensprache() ? null : el('p', { klasse: 'klein' }, T('ausgabe-sprache-hinweis')),
    ordner && ordner !== jetzt ? el('p', { klasse: 'achtungzeile', role: 'note', id: 'ordnersprache' }, symbol('warnung', 22), ordner === 'de' ? T('arbeitsordner-sprache-deutsch') : T('arbeitsordner-sprache-englisch')) : null);
}
// Sätze für die KI stehen in der Sprache, in der sie den Auftrag bekommen hat.
export const fuerKi = (zustand, schluessel, tu) => mitSprache(uebergabestand(zustand, schluessel).sprache || ausgabespracheVon(zustand.uebergabe), tu);

export const uebergabestand = (zustand, schluessel) => zustand.uebergabe.arten[schluessel] || { nr: 1, dateien: [], ordner: '', wann: '' };
export const achtungKi = () => el('p', { klasse: 'achtungstext' }, el('b', {}, T('vor-der-weitergabe-an-eine')), T('echte-daten-und'));

// Bei „Ohne KI“ bleibt alles mit Schloss sichtbar und lässt sich einzeln einschalten.
export function kiTor(daten, feld, titel, tun, ...kinder) {
  if (daten.PROJEKT[0].mit_ki !== false) return kinder;
  const k = kiKasten(daten, feld, titel, tun, el('p', {}, kiOffen(daten, feld) ? T('du-arbeitest-ohne-ki-hier-2') : T('du-arbeitest-ohne-ki-mit')));
  return [k, kiOffen(daten, feld) ? kinder : null];
}

// ---------- Chat oder Agent ----------
// Beide haben überall dieselbe Farbe und dasselbe Zeichen. Es steht nie nur die Farbe da.
export const istAgent = (zustand, schluessel = '') => { const s = schluessel ? uebergabestand(zustand, schluessel) : { nr: 1 }; return s.nr > 1 ? !!(s.ordner || s.imOrdner || s.agent) : zustand.uebergabe.ort === 'pc'; };
export const kiZeichen = (agent) => el('span', { klasse: 'kizeichen' }, symbol(agent ? 'ordner' : 'sprechblase', 26), el('span', { klasse: 'nurfuervorlesen' }, agent ? T('fuer-deinen-agenten') : T('fuer-den-ki-chat-kurz')));

// Die beiden großen Karten. bauen: beim Bauen bekommt man Dateien zurück, sonst Text.
export function ortkarten(zustand, tun, { bauen = false, gewaehlt = zustand.uebergabe.ort || 'chat' } = {}) {
  const karte = (w, agent, name, was, gut) => el('button', { type: 'button', id: 'ort-' + w, klasse: 'ortkarte', 'data-wer': agent ? 'agent' : 'chat', 'aria-pressed': String(gewaehlt === w), beiClick: () => tun.setzeOrt(w) },
    kiZeichen(agent), el('span', { klasse: 'ortinhalt' }, el('b', { klasse: 'ortname' }, name), el('span', {}, was), el('b', {}, gut), gewaehlt === w ? el('b', { klasse: 'ortgewaehlt' }, symbol('haken', 18), T('ausgewaehlt-2')) : null));
  return el('div', { klasse: 'feld', role: 'group', 'aria-label': bauen ? T('wer-baut-fuer-dich') : T('wo-arbeitest-du-mit-deiner') }, el('h2', {}, bauen ? T('wer-baut-fuer-dich') : T('wo-arbeitest-du-mit-deiner')),
    el('div', { klasse: 'ortreihe' }, karte('chat', false, T('ort-chat-name'), bauen ? T('ort-chat-bauen') : T('ort-chat-planen'), bauen ? T('ort-chat-gut-bauen') : T('ort-chat-gut')), karte('pc', true, T('ort-agent-name'), T('ort-agent-was'), T('ort-agent-gut'))),
    el('p', { klasse: 'klein', id: 'programmimordner' }, T('programm-im-ordner')), el('div', { klasse: 'einzeiler' }, gelbhinweis(el('b', {}, T('kostenlos-titel')), ' ', T('kostenlos-kurz'), ' ', T('kostenlos-stand'))));
}

// Der Satz, den der Nutzer seinem Agenten gibt. Er nennt Ordner und Datei.
export function agentensatz(s, deutscherName) {
  const start = dateiname(deutscherName);
  if (start === 'START_PROMPT.txt' && !s.unter && s.ordner) return T('lies-start-prompt');
  if (!s.ordner) return T('lies-in-der-neuesten', start);
  if (!s.unter) return T('lies-im-ordner-zuerst-die', s.ordner, start);
  const wo = T('lies-in-deinem', s.ordner, s.unter, start);
  return wo + (start === 'START_PROMPT.txt' ? T('vergleiche-die-dateien') : T('fuehre-aus-was-darin-steht'));
}

// ---------- Bausteine der Übergabe ----------
const wichtigerSatz = (text) => el('b', {}, text);
// Ein Schritt: der ganze wichtige Satz fett, dahinter die Erklärung
const folgeschritt = (wichtig, dazu = null, ...mehr) => el('li', {}, wichtigerSatz(wichtig), dazu ? [' ', dazu] : null, ...mehr);
const dateienOderBilder = (zahl, namen) => { const bilder = !namen.length || namen.every((n) => /\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(n)); return bilder ? (zahl === 1 ? T('ein-bild') : T('n-bilder', zahl)) : zahl === 1 ? T('eine-datei') : T('n-dateien', zahl); };
const entpackSatz = (name) => (name && /\.zip$/i.test(name) ? mitDatei('entpacke-datei-name', true, name) : T('entpacke-die-datei'));
const imSelbenOrdner = (ordner) => (ordner ? mitDatei('agentenfenster-zu-name', true, ordner) : [T('agentenfenster-zu')]).flatMap((x) => (typeof x === 'string' ? beschildert(x) : x));
const mitArtikel = (zahl, namen) => { const bilder = !namen.length || namen.every((n) => /\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(n)); return bilder ? (zahl === 1 ? T('das-bild-an') : T('die-n-bilder', zahl)) : zahl === 1 ? T('die-datei-an') : T('die-n-dateien', zahl); };
const grossVorn = (x) => x[0].toUpperCase() + x.slice(1);
const schrittnummer = (n) => el('span', { klasse: 'schrittzahl', 'aria-hidden': 'true' }, String(n));
// agent: die Namen hervorheben, weil der Nutzer sie auf seinem Rechner sucht
const namensliste = (namen, agent) => { const mehr = namen.length > 8 ? T('und-weitere-2', namen.length - 7).trim() : ''; return [...(mehr ? namen.slice(0, 7) : namen).map((n) => el('div', {}, agent === undefined ? n : dateiwort(n, agent))), mehr ? el('div', {}, mehr) : null]; };

// Der ganze Prompt zum Lesen. Er steht da, sobald der Text im Hintergrund fertig ist.
export function promptvorschau(zustand, schluessel) {
  const m = zustand.mitgabe && zustand.mitgabe.schluessel === schluessel ? zustand.mitgabe.text : '';
  return el('div', { klasse: 'hellfeld promptvorschau', id: 'promptvorschau', 'data-fuer': schluessel, tabindex: '0', role: 'group', 'aria-label': T('der-prompt') }, m || T('prompt-wird-vorbereitet'));
}

// Vor dem Kopieren: welche Bilder dazugehören. Es steht da, sobald der Text im Hintergrund fertig ist.
export function mitgabefeld(zustand, schluessel, zip = zipgruppen(zustand, schluessel).length > 0 && zustand.uebergabe.ort !== 'pc') {
  const huelle = el('div', { id: 'mitgabe', 'data-fuer': schluessel });
  const m = zustand.mitgabe && zustand.mitgabe.schluessel === schluessel ? zustand.mitgabe.namen : [];
  const gezeichnet = schluessel === 'plan' && zustand.uebergabe.chat && zustand.uebergabe.chat.gezeichnet.length > 0;
  if (m.length && !zip) huelle.append(el('div', { klasse: 'hellfeld' }, el('p', {}, wichtigerSatz(T('dazu-gehoeren', dateienOderBilder(m.length, m))), ' ', T('dazu-gehoeren-satz')), el('div', { klasse: 'klein' }, namensliste(m))));
  if (gezeichnet) huelle.append(el('p', { klasse: 'hellfeld' }, wichtigerSatz(T('bilder-nicht-mitschicken')), ' ', T('bilder-selbst-gezeichnet')));
  return huelle;
}

// Gehören Bilder oder andere Dateien zum Prompt, bekommt der KI-Chat alles in einer ZIP-Datei. Woran die Seite merkt, dass sich daran etwas geändert hat
const zipgruppen = (zustand, schluessel) => (zustand.mitgabe && zustand.mitgabe.schluessel === schluessel && zustand.mitgabe.namen.length ? zustand.mitgabe.gruppen : []);
export const zipkennung = (zustand, schluessel) => zipgruppen(zustand, schluessel).map((g) => g.id + ':' + g.bilder + ':' + g.dateien).join('|') + (zustand.mitgabe && zustand.mitgabe.zip ? '#' + zustand.mitgabe.zip : '');
const wieviel = (g) => [g.bilder ? (g.bilder === 1 ? T('zahl-ein-bild') : T('n-bilder', g.bilder)) : '', g.dateien ? (g.dateien === 1 ? T('zahl-eine-datei') : T('n-dateien', g.dateien)) : ''].filter(Boolean);
const mitZahl = (g, titel = g.titel) => (!g || g.eigen ? titel : T('mit-bildern', titel, wieviel(g).length > 1 ? T('und-4', ...wieviel(g)).replace(/\.$/, '') : wieviel(g)[0]));
// inhalt: [{ id, titel }], alles, was mitgeht, auch ohne Bild. Ohne ihn stehen nur die Einträge mit Dateien da.
function zipinhalt(zustand, schluessel, inhalt) {
  const gruppen = zipgruppen(zustand, schluessel);
  const { namen } = zustand.mitgabe;
  const nurBilder = namen.every(istBildname);
  const agent = zustand.uebergabe.ort === 'pc';
  const zahl = dateienOderBilder(namen.length, namen);
  const zusammen = T(nurBilder ? (namen.length === 1 ? 'das-bild' : 'die-bilder') : namen.length === 1 ? 'die-datei' : 'die-dateien');
  const zuWas = schluessel.startsWith('formulieren:') ? 'zu-dieser-aenderung' : ['sammel', 'aenderungspaket'].includes(schluessel.split(':')[0]) ? 'zu-aenderungen-gehoert' : 'mit-gehoert';
  const zeilen = inhalt ? [...inhalt.map((x) => { const g = gruppen.find((y) => y.id === x.id); return g ? mitZahl(g, x.titel) : x.titel; }), ...gruppen.filter((g) => !inhalt.some((x) => x.id === g.id)).map((g) => mitZahl(g))] : gruppen.map((g) => mitZahl(g));
  return [el('p', { id: 'zipsatz' }, T(namen.length === 1 ? zuWas + '-1' : zuWas + '-n', zahl), ' ', agent ? T(namen.length === 1 && nurBilder ? 'agent-bekommt-es' : 'agent-bekommt-sie') : T('zusammen-als-zip', zusammen)),
    el('div', { klasse: 'hellfeld', id: 'zipinhalt' }, wichtigerSatz(T('das-ist-darin')), el('ul', { klasse: 'schlicht' }, agent ? null : el('li', {}, T('der-auftrag-an-die-ki')), (agent ? gruppen.map((g) => mitZahl(g)) : zeilen).map((x) => el('li', {}, x))))];
}

// In der ZIP-Datei liegt ein Ordner, der wie der Arbeitsordner heißt, und darin „4_Anhaenge“, in älteren Projekten „eingang“. Nur dieser kommt hinüber, sonst läge der Arbeitsordner danach in sich selbst.
const eingangHinueber = (ordner, s, tun) => { const eingang = (s.unter || '').split('/')[0] || tun.eingangsordner(s); return ordner ? mitDatei('zieh-eingang-aus-ordner', true, ordner, eingang) : mitDatei('zieh-eingang', true, eingang); };
// Ab der zweiten Runde geht der Prompt als Text in das Fenster des Agenten. Neue Bilder und Dateien hat er vorher als ZIP-Datei bekommen.
function agententext(schluessel, s, zustand, tun) {
  const ordner = zustand.uebergabe.agent || '';
  return { griff: 'agenttext', titel: T('jetzt-prompt-dem-agenten'), schritte: [folgeschritt(T('geh-ins-agentenfenster'), imSelbenOrdner(ordner)), folgeschritt(T('fueg-den-prompt-dort-ein'), T('einfuegen-klammer')), folgeschritt(T('drueck-enter-und-warte'))], hilfe: null, wichtig: null };
}

export function agentenschritte(s, start, satz, zustand, tun) {
  const satzfeld = [' ', el('span', { id: 'kisatz' }, T('zeichen', satz)), ' ', knopf(T('satz-kopieren'), () => tun.kopiere(satz), 'rahmen', { id: 'satzkopieren' })];
  // hinein: In der ZIP-Datei liegt nur etwas Neues für den Arbeitsordner, den es schon gibt.
  const hinein = s.zip && !!s.unter && s.ganz === false;
  const auspacken = s.zip ? [folgeschritt(entpackSatz(s.dateien[0]), s.neuStart && !hinein ? null : s.unter || !s.ordner ? eingangHinueber(s.ordner, s, tun) : mitDatei('zieh-den-ordner-auf', true, s.ordner))] : [];
  if (!s.neuStart) return { griff: 'agentsatz', titel: T('jetzt-auftrag-dem-agenten'), schritte: [...auspacken, folgeschritt(T('geh-ins-agentenfenster'), imSelbenOrdner(s.ordner)), folgeschritt(T('gib-ihm-diesen-satz'), null, ...satzfeld), folgeschritt(T('drueck-enter-und-warte'))], hilfe: null, wichtig: null };
  const erkenne = s.unter || s.imEingang ? 'AGENTS.md' : start;
  const wege = [[T('agent-fenster-titel'), T('agent-fenster-text')], [T('agent-editor-titel'), T('agent-editor-text')], [T('agent-terminal-titel'), T('agent-terminal-text')]];
  const zeilen = [['Windows:', T('terminal-windows')], ['Mac:', T('terminal-mac')], ['Linux:', T('terminal-linux')]];
  return { griff: 'agentordner', titel: T('jetzt-starte-deinen-agenten'), wichtig: null,
    schritte: [...auspacken, folgeschritt(s.zip && !hinein ? T('oeffne-entpackten') : s.ordner ? mitDatei('oeffne-ordner-agent', true, s.ordner) : T('oeffne-ordner-agent-ohne'), mitDatei('richtig-wenn', true, erkenne)), folgeschritt(T('gib-ihm-diesen-satz'), null, ...satzfeld)],
    hilfe: el('p', { klasse: 'wichtigfeld' }, wichtigerSatz(T('wichtig-dieser-ordner'))),
    darunter: el('details', { klasse: 'klapptnicht ordnerhilfe', id: 'ordnerhilfe' }, el('summary', { klasse: 'knopf hoch' }, el('span', { klasse: 'wennzu' }, T('wie-oeffne-ich')), el('span', { klasse: 'wennauf' }, T('zuklappen'))),
      el('section', { klasse: 'karte lieberanders' }, el('h2', {}, T('so-oeffnest-du-ordner')), el('p', {}, T('haengt-davon-ab')), wege.map(([titel, text], i) => el('p', { klasse: 'hellfeld' }, wichtigerSatz(titel), el('br'), text, i < 2 ? null : el('span', { klasse: 'neben' }, zeilen.map(([system, wie]) => [el('br'), system + ' ' + wie])))), el('p', {}, wichtigerSatz(T('agent-findet-nichts')), ' ', T('agent-findet-nichts-satz')))) };
}

// Der Satz, der mit der ZIP-Datei in den Chat geht. Er passt auch, wenn der Nutzer die Dateien einzeln anhängt.
const chatsatz = (zustand, schluessel) => fuerKi(zustand, schluessel, () => T(schluessel === 'paket' ? 'lies-auftrag-md' : 'lies-auftrag-in-zip'));
function chatschritte(schluessel, s, zustand, tun, { neu, haengAn, kopiere }) {
  const imBau = ['test', 'aenderungspaket', 'etappe', 'sammel'].includes(schluessel.split(':')[0]);
  const oeffnen = neu || s.neuerChat ? [beschildert(T('jetzt-ganz-neuer-chat')), folgeschritt(beschildert(T('oeffne-neuen-chat')))]
    : imBau ? [T('jetzt-in-den-bauchat'), folgeschritt(T('oeffne-den-bauchat'))]
    : s.ersterChat || !zustand.uebergabe.chat ? [T('jetzt-oeffne-einen-chat'), folgeschritt(T('oeffne-einen-chat'), T('zum-beispiel-chats'))]
    : [beschildert(T('jetzt-derselbe-chat')), zustand.uebergabe.bauchat ? folgeschritt(T('oeffne-den-planungschat'), T('nicht-den-bauchat')) : folgeschritt(T('oeffne-den-letzten-chat'))];
  const ganzNeu = neu || s.neuerChat;
  const griff = s.chatzip ? (ganzNeu ? 'zip-neu' : 'zip') : !s.kopiert ? 'chat-datei' : (s.dazuZahl || (s.dazu || []).length) ? 'chat-dazu' : ganzNeu ? 'chat-neu' : imBau ? 'chat-bau' : s.ersterChat || !zustand.uebergabe.chat ? 'chat-erst' : 'chat-gleich';
  const zahl = s.dazuZahl || (s.dazu || []).length;
  const was = dateienOderBilder(zahl, s.dazu || []);
  const satzkasten = () => el('div', { klasse: 'satzkasten' }, el('p', { id: 'kisatz' }, T('zeichen', chatsatz(zustand, schluessel))), knopf(T('satz-kopieren'), () => tun.kopiere(chatsatz(zustand, schluessel)), 'rahmen', { id: 'satzkopieren' }));
  if (s.chatzip && schluessel !== 'paket') return { griff, titel: oeffnen[0], schritte: [oeffnen[1], folgeschritt(T('zieh-zip-in-chat'), mitDatei(s.gespeichert ? 'eben-gespeichert-heisst' : 'zip-liegt-und-heisst', false, s.dateien[0] || ''), ' ', knopf(T('noch-einmal-speichern'), kopiere, 'rahmen', { id: 'zipnochmal' })), haengAn ? folgeschritt(...[haengAn].flat()) : null, folgeschritt(T('fueg-satz-und-zusammen'), null, satzkasten())].filter(Boolean),
    hilfe: el('div', { klasse: 'zipklemmt gelb', id: 'zusammen' }, el('p', {}, wichtigerSatz(T('datei-und-satz-zusammen')), ' ', T('chat-nimmt-keine-zip'), ' ', T('entpacke-und-zieh-hinein'))) };
  if (s.chatzip) return { griff, titel: oeffnen[0], schritte: [folgeschritt(T('haeng-die-zip-an'), T('zip-in-den-chat-ziehen')), haengAn ? el('li', { id: 'gebautefassung' }, wichtigerSatz([haengAn].flat()[0])) : null, folgeschritt(T('fueg-satz-dazu'), null, satzkasten())].filter(Boolean),
    hilfe: el('div', { klasse: 'zipklemmt', id: 'zipklemmt' }, el('p', {}, wichtigerSatz(T('chat-nimmt-zip-nicht'))), el('p', {}, T('entpacke-und-zieh-alle'))) };
  const dazu = s.kopiert && zahl ? [folgeschritt(T('haeng-an', mitArtikel(zahl, s.dazu || [])), s.dazuGeholt ? (s.dazuGespeichert ? mitDatei('eben-gespeichert-heisst', false, (s.dazu || [])[0] || '') : zahl === 1 ? T('liegt-alles-in-downloads') : T('du-findest-sie-in-downloads')) : T('hol-sie-zuerst'), el('div', { klasse: 'reihe' }, knopf(s.dazuGeholt ? T('noch-einmal-holen') : grossVorn(T('bilder-holen', was)), () => tun.holeDazu(schluessel), 'rahmen', { id: 'dazuholen' })))] : [];
  const einfuegen = s.kopiert ? folgeschritt(T('fueg-den-prompt-ein'), T('einfuegen-klammer')) : s.dateien.length === 1 ? folgeschritt(T(s.gespeichert ? 'haeng-gespeicherte-an' : 'haeng-die-datei-an')) : folgeschritt(T('haeng-alle-dateien-an'));
  return { griff, titel: oeffnen[0], schritte: [oeffnen[1], einfuegen, ...dazu, haengAn ? folgeschritt(...[haengAn].flat()) : null, folgeschritt(s.kopiert ? T('schick-ihn-ab') : T('schick-sie-ab-kurz'))].filter(Boolean) };
}

// Lässt der Browser das Kopieren nicht zu, steht der Text zum Markieren da.
export function nichtKopiertKarte(schluessel, zustand, tun) {
  const q = zustand.nichtKopiert && zustand.nichtKopiert.schluessel === schluessel ? zustand.nichtKopiert.q : null;
  if (!q) return null;
  const text = el('textarea', { id: 'prompttext', klasse: 'rohtext', readonly: true, 'aria-label': T('der-prompt'), beiFocus: (x) => x.target.select() });
  text.value = q.text;
  return el('div', { klasse: 'karte gelbkarte tunrand', role: 'alert', id: 'nichtkopiert' }, el('h2', {}, T('der-browser-laesst-das')), el('p', {}, T('nicht-kopiert-satz'), ' ', wichtigerSatz(T('nicht-kopiert-tasten')), ' ', T('nicht-kopiert-oder')), text, el('div', { klasse: 'reihe' }, knopf(T('ich-habe-ihn-kopiert'), () => tun.vonHandKopiert(), 'blau hoch', { id: 'vonhand' })));
}

// Hat sich nach dem Holen etwas geändert, das in dieser Ausgabe steckt, kennt die KI nur den alten Stand.
export function veraltethinweis(zustand, schluessel, tun) {
  const s = uebergabestand(zustand, schluessel);
  const v = zustand.veraltet && zustand.veraltet.schluessel === schluessel && zustand.veraltet.wann === s.wann ? zustand.veraltet.ja : !s.inhalt && !!s.wann && tun.geaendertSeit(s.wann);
  return el('div', { id: 'veraltet', 'data-fuer': schluessel }, !v ? null : el('div', { klasse: 'achtungzeile veraltet tunrand', role: 'note' }, symbol('warnung', 22), el('span', { klasse: 'luecke' }, T('inhalt-seitdem-geaendert')), knopf(T('neu-holen'), () => tun.uebergabeZeige(schluessel, 1), 'rahmen', { id: 'neuholen' })));
}

// Schritt 1 und 2 für den Agenten, wenn Bilder oder Dateien zum Prompt gehören: zuerst die ZIP-Datei, dann der Prompt.
const gespeichertsatz = (s) => { const name = (s.vorab || {}).zip; if (!name) return T('zip-gespeichert-agent-ohne'); const [vorn, hinten] = T('zip-gespeichert-agent', '\n').split('\n'); return [vorn, el('b', {}, name), hinten]; };
const nochmalSpeichern = (schluessel, tun) => knopf(T('noch-einmal-speichern'), () => tun.holeDazu(schluessel), 'verweis', { id: 'zipnochmal' });
function agentenzip(schluessel, s, { kopiere, holeDazu, sperre, inhalt, was, mitdabei, fehlt, vorab }, zustand, tun) {
  const { namen, zip } = zustand.mitgabe;
  const fertig = !!s.vorab && s.vorab.abdruck === zip;
  const bilder = namen.every(istBildname);
  const titel = T(namen.length === 1 ? (bilder ? 'speicher-das-bild' : 'speicher-die-datei') : bilder ? 'speicher-die-bilder' : 'speicher-die-dateien');
  const erste = fertig ? el('section', { klasse: 'karte geholtzeile', id: 'zipgespeichert', 'aria-label': T('zip-datei-gespeichert') }, el('div', { klasse: 'reihe' }, el('span', { klasse: 'geholthaken' }, symbol('haken', 22)), el('h2', { klasse: 'luecke geholtwort' }, T('zip-datei-gespeichert'))), el('p', {}, gespeichertsatz(s)), el('div', {}, nochmalSpeichern(schluessel, tun)))
    : el('section', { klasse: 'karte holkarte zipagent', 'aria-labelledby': 'schritttitel' }, el('div', { klasse: 'schrittkopf' }, schrittnummer(1), el('h2', { id: 'schritttitel', tabindex: '-1' }, titel)), vorab, zipinhalt(zustand, schluessel, inhalt),
      el('p', { id: 'wohin' }, wichtigerSatz(T(zustand.kannSpeichern ? 'speicher-in-arbeitsordner' : 'zieh-in-arbeitsordner', zustand.uebergabe.agent || tun.arbeitsordnername()))),
      el('div', { klasse: 'reihe' }, knopf(T('zip-datei-speichern') + ' →', holeDazu, 'weiter hoch gross', { id: 'zipspeichern', sperre }), sperre && sperre.daneben ? el('span', { klasse: 'neben', id: 'sperrsatz' }, sperre.grund) : null));
  const zweite = fertig ? el('section', { klasse: 'karte holkarte', 'aria-labelledby': 'schritttitel' }, el('div', { klasse: 'schrittkopf' }, schrittnummer(2), el('h2', { id: 'schritttitel', tabindex: '-1' }, T('prompt-kopieren'))), el('p', {}, T('darin-steht-zipname')), inhalt ? null : [was ? el('p', {}, was) : null, mitdabei], fehlt,
    el('div', { klasse: 'reihe' }, knopf(T('prompt-kopieren') + ' →', kopiere, 'weiter hoch gross', { id: 'holen', sperre })), achtungKi(), nichtKopiertKarte(schluessel, zustand, tun))
    : el('section', { klasse: 'karte schrittnochzu', id: 'promptnochzu' }, el('div', { klasse: 'schrittkopf' }, schrittnummer(2), el('h2', {}, T('prompt-kopieren'))), el('p', {}, T('das-kommt-gleich-danach')));
  return [erste, zweite];
}

// Hier gibt es kein „Es kam nichts zurück“, unter dem sonst die geholten Dateien stehen.
const OHNE_RUECKFRAGE = ['entwurf', 'aenderungspaket', 'zweitpruefung'];
// schluessel: welche Übergabe. was: was drinsteht. bekommst: was gleich zurückkommt. name: { holen, geholt }, wenn es nicht „Prompt kopieren“ heißt.
// chatknopf(sperre): eigene Knöpfe, wenn es im Chat Dateien statt Text gibt. neu: immer ein ganz neuer Chat. haengAn: noch etwas zum Anhängen.
// alsText: auch beim Agenten geht der Prompt als Text hinaus. vorschau: der ganze Prompt vor dem Kopieren. mitdabei: was darin steht. ortAendern: ein anderer Weg als die Auswahl hier
// nummeriert: Der neue Arbeitsordner hat nummerierte Ordner. Dann steht dabei, wofür jeder da ist.
// dauer: Hinweis unter den Schritten, wenn die KI lange baut.
// gleichDanach: Überschrift, unter der Kasten 3 schon vor dem Holen als Schritt 2 dasteht.
// nichtDabei: Hinweis, was für später gesammelt ist, vor und nach dem Holen.
// darin: was im geholten Prompt steht, eine Zeile je Art. Es bleibt nach dem Holen sichtbar.
// bilder: { vorher, nachher }, Karten zu Entwürfen, die nicht mitgehen. Steht eine da, entfällt „dazwischen“.
// inhalt: [{ id, titel }], was mitgeht. In der Liste zur ZIP-Datei steht dann alles, auch was kein Bild hat.
// ohneMehr: kein „Mehr einstellen“. „weitere“ steht dann bei den Knöpfen zum Holen.
// danach: { titel, inhalt } ist Kasten 3. start: Datei, mit der die KI beginnt. gib(wie) gibt aus. karten: Auswahl Chat oder Agent immer zeigen.
// In Kasten 3 steht immer, dass die KI Fehler machen kann. Beim Feld für die Antwort steht es schon darin.
const mitHinweis = (inhalt) => (Array.isArray(inhalt) ? inhalt : [inhalt]).flat(9).some((x) => x instanceof Element && (x.matches('.kihinweis') || x.querySelector('.kihinweis'))) ? inhalt : [kiHinweis(true), inhalt];
// Was vor dem Holen fehlt, steht oben in einem gelben Kasten. Die Knöpfe zum Holen bleiben frei und führen dorthin.
export function zumKasten(wo) {
  const k = document.querySelector(wo);
  if (!k) return;
  k.scrollIntoView({ block: 'center' });
  k.focus({ preventScroll: true });
}
export const fehltKasten = (id, ...inhalt) => el('section', { klasse: 'karte gelbkarte fehltkarte tunrand', id, tabindex: '-1', 'aria-labelledby': id + '-titel' }, el('h2', { id: id + '-titel' }, T('es-fehlt-noch-etwas')), inhalt.flat(2));

export function uebergabe({ schluessel, was, bekommst = '', name = '', kopiere = () => tun.kopierePrompt(schluessel), neu = false, haengAn = null, vorab = null, unten = null, nachher = null, danach, start, gib, zu = false, oben = null, karten = null, weitere = null, einstellen = null, zurueck = null, chatknopf = null, agentVorne = null, alsText = false, vorschau = false, dazwischen = null, bilder = null, mitdabei = null, darin = null, nichtDabei: fehlt = null, ortAendern = null, gleichDanach = '', dauer = null, nummeriert = false, inhalt = null, ohneMehr = false }, zustand, tun) {
  const s = uebergabestand(zustand, schluessel);
  const { ort } = zustand.uebergabe;
  const agent = zustand.uebergabe.neuStart && schluessel === 'paket' ? '' : zustand.uebergabe.agent;
  const vorne = s.nr === 1 || (zustand.uebergabeOffen && zustand.uebergabeOffen.schluessel === schluessel && zustand.uebergabeOffen.nr === 1);
  const pc = vorne ? agentVorne ?? ort === 'pc' : istAgent(zustand, schluessel);
  // zu: Steht der Grund gleich neben dem Knopf (daneben), ist er gesperrt. Sonst sagt es der Kasten oben. kasten: Er steht schon auf der Seite.
  const sperre = zu && zu.daneben ? zu : null;
  const halt = !zu || sperre || !vorne ? null : () => zumKasten(zu.kasten || '#fehltkarte');
  const holeDazu = halt || (() => tun.holeDazu(schluessel));
  if (halt) { kopiere = halt; gib = halt; }
  const kannZip = vorne && (!pc || alsText) && !chatknopf;
  const zipt = kannZip && zipgruppen(zustand, schluessel).length > 0;
  const zip = zipt && !pc;
  const azip = zipt && pc;
  const huelle = (griff, ...x) => el('div', { 'data-griff': griff, 'data-geholt': vorne ? null : schluessel + '|' + (s.wann || ''), 'data-zip': kannZip ? zipkennung(zustand, schluessel) : null, klasse: 'uebergabe', id: 'uebergabe-' + schluessel.split(':')[0], 'data-wer': pc ? 'agent' : 'chat', 'data-bereite': pc && !alsText ? null : schluessel, 'data-pruefe': vorne ? null : schluessel }, x.flat(5));

  if (vorne) {
    const ordner = zustand.kannOrdner;
    const zumHolen = pc && alsText ? [knopf(T('prompt-kopieren'), kopiere, 'weiter hoch gross', { id: 'holen', sperre })] : pc ? [knopf(ordner ? (agent || (zustand.uebergabe.planung && !karten) ? T('in-den-arbeitsordner-legen') : T('ordner-holen')) : name ? name.holen : T('als-download-zip'), () => gib(ordner ? 'ordner' : 'zip'), 'weiter hoch gross', { id: 'holen', sperre }), ordner ? knopf(T('als-download-zip'), () => gib('zip'), 'rahmen hoch', { id: 'holen-zip', sperre }) : null]
      : chatknopf ? chatknopf(sperre) : zip ? [knopf(T('zip-datei-holen'), kopiere, 'weiter hoch gross', { id: 'holen', sperre })] : [knopf(T('prompt-kopieren'), kopiere, 'weiter hoch gross', { id: 'holen', sperre }), knopf(T('als-datei-holen'), () => gib('datei'), 'rahmen hoch', { id: 'holen-datei', sperre })];
    const andere = alsText ? [] : weitere || (pc ? [['datei', T('eine-datei')]] : [...(zip ? [] : [['zip', 'ZIP']]), ...(ordner ? [['ordner', T('ordner')]] : [])]).map(([w, n], i) => [i ? T('oder') : '', knopf(n, () => gib(w), '', { id: 'holen-' + w, sperre, 'aria-label': T('ausgeben-als', n) })]);
    const andereZeile = andere.length ? el('p', { klasse: 'klein andereausgabe' }, T('andere-ausgabe'), andere) : null;
    // Wer nur kopieren will, braucht das nicht. Es bleibt zugeklappt, bis etwas davon gewählt ist.
    const ortwahl = karten ? null : ort && ortAendern ? el('p', { klasse: 'neben ortzeile' }, pc ? T('deine-ki-arbeitet-als') : T('du-arbeitest-im-ki-chat'), knopf(T('aendern-2'), ortAendern, '', { id: 'ortaendern', 'aria-label': T('aendern-wo-du-mit-deiner') })) : ortkarten(zustand, tun, { gewaehlt: pc ? 'pc' : 'chat' });
    const mehr = ohneMehr ? null : el('details', { klasse: 'klapptnicht mehrholen', id: 'mehrholen', open: !!zustand.mehrHolen || (pc && !karten && !alsText), beiToggle: (e) => { zustand.mehrHolen = e.target.open; } }, el('summary', { klasse: 'knopf' }, T('mehr-einstellen')), zipt ? sprachwahl(zustand, tun) : null, einstellen, ortwahl, andereZeile, vorschau ? [wichtigerSatz(T('der-prompt')), promptvorschau(zustand, schluessel)] : null, el('div', { klasse: 'reihe eng' }, hilfezeichen('k-ki', T('mit-einer-ki-arbeiten'), tun), T('mit-einer-ki-arbeiten')));
    return [halt && !zu.kasten ? fehltKasten('fehltkarte', el('p', {}, zu.grund), zu.ausweg ? el('div', { klasse: 'reihe' }, knopf(zu.ausweg[0] + ' →', zu.ausweg[1], 'weiter', { id: 'fehltausweg' })) : null) : null, fremdhinweis(tun), oben, karten, bilder && bilder.vorher,
      huelle(azip ? (s.vorab && s.vorab.abdruck === zustand.mitgabe.zip ? 'text' : 'datei') : pc && !alsText ? 'ordner' : chatknopf || zip ? 'datei' : 'text', azip ? agentenzip(schluessel, s, { kopiere, holeDazu, sperre, inhalt, was, mitdabei, fehlt, vorab }, zustand, tun) : el('section', { klasse: zip ? 'jetztkasten zipkarte' : 'karte holkarte', 'aria-labelledby': 'schritttitel' }, el('div', { klasse: 'schrittkopf' }, schrittnummer(1), el('h2', { id: 'schritttitel', tabindex: '-1' }, name ? name.holen : pc && !alsText ? T('ordner-fuer-deinen-agenten') : zip ? T('hol-alles-in-einer') : T('prompt-kopieren')), zip ? null : kiZeichen(pc)),
        vorab, zip ? [zipinhalt(zustand, schluessel, inhalt), inhalt ? null : mitdabei, fehlt] : [was ? el('p', {}, was) : null, mitdabei, fehlt], (pc && !alsText) || chatknopf ? null : mitgabefeld(zustand, schluessel, zip), zip ? null : sprachwahl(zustand, tun),
        (zip || schluessel === 'paket') && !pc && zustand.kannSpeichern ? el('p', { id: 'wohin' }, T('speicher-im-projektordner')) : null,
        el('div', { klasse: 'reihe' }, zumHolen, ohneMehr ? weitere : null, sperre && sperre.daneben ? el('span', { klasse: 'neben', id: 'sperrsatz' }, sperre.grund) : null), achtungKi(),
        nichtKopiertKarte(schluessel, zustand, tun)),
      bekommst && !azip ? el('p', { klasse: 'bekommst', id: 'bekommst' }, wichtigerSatz(gleichDanach ? T('das-bekommst-du-zurueck-2') : T('das-bekommst-du-zurueck')), ' ', bekommst, ' ', gleichDanach ? null : wichtigerSatz(T('komm-danach-zurueck'))) : null,
      gleichDanach ? el('section', { klasse: 'karte danachkasten', 'aria-labelledby': 'danachtitel' }, el('div', { klasse: 'schrittkopf' }, schrittnummer(2), el('h2', { id: 'danachtitel', tabindex: '-1' }, gleichDanach)), mitHinweis(danach.inhalt)) : null,
      unten, el('div', { klasse: 'fussreihe' }, s.nr > 1 ? knopf('← ' + T('zurueck'), () => tun.uebergabeZeige(schluessel, 2), 'hoch', { id: 'schrittzurueck' }) : zurueck ? knopf('← ' + (Array.isArray(zurueck) ? zurueck[0] : T('zurueck')), Array.isArray(zurueck) ? zurueck[1] : zurueck, 'hoch', { id: 'punktzurueck' }) : null, mehr))].flat(5).filter(Boolean);
  }

  const satz = pc && !alsText ? fuerKi(zustand, schluessel, () => agentensatz(s, start)) : '';
  const jetzt = pc && alsText ? agententext(schluessel, s, zustand, tun) : pc ? agentenschritte(s, fuerKi(zustand, schluessel, () => dateiname(start)), satz, zustand, tun) : chatschritte(schluessel, s, zustand, tun, { neu, haengAn, kopiere });
  const veraltet = veraltethinweis(zustand, schluessel, tun);
  const chatzip = s.chatzip && schluessel !== 'paket';
  const geholt = name ? name.geholt : chatzip ? T('zip-datei-geholt') : s.kopiert ? T('prompt-kopiert') : pc ? T('ordner-geholt') : s.dateien.length > 1 ? T('dateien-geholt') : T('datei-geholt');
  const nochmal = knopf(T(s.kopiert ? 'noch-einmal-kopieren' : 'noch-einmal-holen'), () => tun.uebergabeZeige(schluessel, 1), '', { id: 'nochmal' });
  const wo = chatzip ? null : s.chatzip ? el('p', { id: 'zipname' }, mitDatei(s.gespeichert ? 'gespeichert-ist' : 'in-downloads-liegt', false, s.dateien[0] || '')) : s.dateien.length ? el('details', { klasse: 'klapptnicht' }, el('summary', { klasse: 'knopf' }, T('welche-dateien')), el('div', { klasse: 'hellfeld' }, wichtigerSatz(T(s.gespeichert ? 'du-hast-gespeichert' : 'du-findest-im-ordner-downloads')), namensliste(s.dateien, pc))) : pc && s.ordner && !alsText ? el('p', { klasse: 'hellfeld' }, wichtigerSatz(T('dein-ordner-heisst')), ' ', dateiwort(s.ordner, true)) : null;
  const darinOrdner = pc && nummeriert && s.ganz ? el('div', { klasse: 'hellfeld', id: 'wofuerordner' }, wichtigerSatz(T('wofuer-die-ordner')), el('ul', { klasse: 'schlicht' }, fuerKi(zustand, schluessel, () => ordnerliste().map(([n]) => n)).map((n, i) => el('li', {}, dateiwort(n, true), ': ', ordnerliste()[i][1])))) : null;
  return [fremdhinweis(tun), huelle(jetzt.griff, el('section', { klasse: 'karte geholtzeile', 'aria-label': geholt }, el('div', { klasse: 'reihe' }, el('span', { klasse: 'geholthaken' }, symbol('haken', 22)), el('h2', { klasse: 'luecke geholtwort', id: 'geholt', tabindex: '-1' }, geholt), nochmal), veraltet, pc && alsText && s.vorab ? el('p', { id: 'zipsatz' }, gespeichertsatz(s), ' ', nochmalSpeichern(schluessel, tun)) : null,
    darin ? [darin.length ? el('div', { klasse: 'hellfeld', id: 'darinsteht' }, wichtigerSatz(T('darin-steht-2')), el('ul', { klasse: 'schlicht' }, darin.map((x) => el('li', {}, x)))) : null, fehlt,
      el('p', { id: 'hatihnnicht' }, ...(pc ? [wichtigerSatz(T('agent-hat-ihn-nicht')), ' ', T('fueg-ihn-jetzt-ein')] : s.kopiert ? [wichtigerSatz(T('chat-hat-ihn-nicht')), ' ', T('fueg-ihn-jetzt-in-den-chat')] : [wichtigerSatz(T('chat-hat-datei-nicht')), ' ', T('haeng-sie-jetzt-an')]))] : fehlt, s.dateien.length && !s.chatzip && !OHNE_RUECKFRAGE.includes(schluessel) ? null : wo, darinOrdner), bilder && bilder.nachher,
    el('section', { klasse: 'jetztkasten', 'aria-labelledby': 'schritttitel' }, el('div', { klasse: 'schrittkopf' }, schrittnummer(2), el('h2', { id: 'schritttitel', tabindex: '-1' }, jetzt.titel), kiZeichen(pc)), jetzt.wichtig || null, el('ol', { klasse: 'folge' }, jetzt.schritte), dauer, jetzt.hilfe || null, nachher), jetzt.darunter || null, bilder && bilder.nachher ? null : dazwischen,
    el('section', { klasse: 'karte danachkasten', 'aria-labelledby': 'danachtitel' }, el('div', { klasse: 'schrittkopf' }, schrittnummer(3), el('h2', { id: 'danachtitel', tabindex: '-1' }, danach.titel || (pc ? T('danach-agent') : T('danach-chat'))), kiZeichen(pc)), mitHinweis(danach.inhalt),
      // Was sonst noch klemmen kann, steht bei „Es kam nichts zurück“.
      zustand.nichtsDa !== schluessel ? null : el('div', { klasse: 'hellfeld stapel eng' }, s.dateien.length && !s.chatzip ? wo : null,
        !pc && s.kopiert ? el('p', {}, T('chat-nimmt-text-nicht'), ' ', knopf(T('als-datei-holen'), () => gib(chatknopf ? 'chat' : 'datei'), 'verweis', { id: 'dochdatei' })) : !pc && s.dateien.length > 2 ? el('p', {}, T('chat-nimmt-nicht-so-viele')) : null,
        pc || neu && schluessel !== 'paket' ? null : el('p', {}, T('chat-ist-voll'), ' ', knopf(T('alles-holen'), () => tun.neuerChat(schluessel), 'verweis', { id: 'neuerchat' })),
        el('div', { klasse: 'reihe eng' }, T('die-drei-haeufigsten'), hilfezeichen('k-huerden', T('die-drei-haeufigsten'), tun))))), unten].flat(5).filter(Boolean);
}

// ---------- Die Antwort ----------
// Eine Antwort, die schon übernommen ist. Die Karte sagt, welche fehlt und wie es weitergeht.
// woher: „Runde 1“. bericht: Etappenbericht statt Antwort. datei und wo: was der Agent hinlegt. start: Startdatei, wenn der Agent statt eines Prompts einen Satz bekam
export function alteAntwortKarte({ schluessel, woher, bericht = false, datei = '', wo = '', start = '', waehle }, zustand, tun) {
  const agent = istAgent(zustand, schluessel);
  const s = uebergabestand(zustand, schluessel);
  const satz = s.chatzip ? chatsatz(zustand, schluessel) : agent && !s.kopiert && start ? fuerKi(zustand, schluessel, () => agentensatz(s, start)) : '';
  return el('div', { klasse: 'karte gelbkarte tunrand', role: 'alert', id: 'alteantwort' }, el('h2', {}, T(bericht ? 'alter-bericht' : 'alte-antwort', woher)),
    el('p', {}, agent ? [T(bericht ? 'brauchst-den-neuen' : 'brauchst-die-neue'), ' ', dateiwort(datei, true), wo ? [' ', mitDatei('im-ordner-liegt-sie', true, wo)] : null] : T('brauchst-neue-antwort')),
    el('p', {}, el('b', {}, T(agent ? 'datei-nicht-im-ordner' : 'noch-keine-neue-antwort')), ' ', T(agent ? (satz ? 'agent-hat-satz-nicht' : 'agent-hat-prompt-nicht') : satz ? 'chat-hat-zip-nicht' : 'chat-hat-prompt-nicht')),
    el('div', { klasse: 'reihe' }, knopf(T(satz ? 'satz-noch-einmal' : 'prompt-noch-einmal'), () => (satz ? tun.kopiere(satz) : tun.kopierePrompt(schluessel)), 'weiter hoch', { id: 'promptnochmal' }), knopf(T('andere-datei'), () => waehle(), 'rahmen hoch', { id: 'anderedatei' })));
}

// Manche KI-Chats zeigen am Block keinen Kopierknopf. Mit diesem Satz kommt er noch einmal, mit Knopf.
// Zu sehen ist nur die Zeile zum Aufklappen. start.mjs hält sie beim Neuzeichnen offen, solange es dieselbe Seite ist, und data-seite trennt dabei Seiten, die sonst gleich hießen.
export const blocksatz = (zustand, schluessel, tun, id = 'blockhier') => { const satz = fuerKi(zustand, schluessel, () => T('gib-block-hier')); return el('div', { klasse: 'kisatz' }, el('p', {}, T('schreib-der-ki'), ' ', T('zeichen', satz)), knopf(T('satz-kopieren'), () => tun.kopiere(satz), 'rahmen', { id, 'aria-label': T('satz-fuer-die-ki-kopieren') })); };
export function keinKnopf(zustand, schluessel, tun) {
  const s = zustand.pmseite;
  return el('details', { klasse: 'knopfhilfe', id: 'keinknopf', 'data-seite': [schluessel, s && s.art, s && s.runde].join('|') }, el('summary', {}, T('kein-kopierknopf')), blocksatz(zustand, schluessel, tun));
}

// Das Feld für die Antwort. Was eingefügt ist, wird sofort gelesen, übernommen ist damit noch nichts.
// feld: das Textfeld. ergebnis: was erkannt wurde. knoepfe: der Knopf zum Durchgehen. waehle: Datei auswählen. nichts: Satz für die KI, wenn nichts kam.
// stehengeblieben: Satz, mit dem ein Agent später weitermacht.
// datei: Name der Antwortdatei, wenn er nicht ANTWORT.md ist. bauen: Der Agent legt sie in seinen Arbeitsordner, ordner: in diesen Unterordner davon.
export function antwortkasten({ schluessel, feld, ergebnis = null, los, waehle, weiter = null, datei: eigene = null, bauen = false, ordner = '', frei = false, stehengeblieben = '' }, zustand, tun) {
  // frei: das eine Feld für jeden Block. Dort sind Feld und Datei immer beide zu sehen.
  const agent = !frei && istAgent(zustand, schluessel);
  const s = uebergabestand(zustand, schluessel);
  const datei = eigene || fuerKi(zustand, schluessel, () => dateiname('ANTWORT.md'));
  const wo = bauen ? s.ordner || zustand.uebergabe.agent || '' : s.ordner ? s.ordner + (s.unter ? '/' + s.unter : '') : '';
  const dateiknopf = knopf(T('datei-auswaehlen'), () => waehle(), agent ? (feld.value.trim() ? 'rahmen' : 'blau') + ' hoch' : 'rahmen hoch', { id: 'antwortdatei' });
  // Steht Text im Feld, ist „durchgehen“ der nächste Schritt und nicht mehr die Datei.
  if (agent) feld.addEventListener('input', () => { const leer = !feld.value.trim(); delete dateiknopf.dataset.blau; dateiknopf.classList.toggle('blau', leer); dateiknopf.classList.toggle('rahmen', !leer); }, true);
  // Nur nach dem Einfügen, Hineinziehen oder Auswählen einer Datei geht es von selbst weiter, nie beim Tippen.
  const gleich = () => { if (weiter) setTimeout(() => { if (feld.isConnected) weiter(); }, 0); };
  feld.addEventListener('input', (e) => { if (/^insertFrom(Paste|Drop)/.test(e.inputType || '')) gleich(); });
  feld.addEventListener('eingelesen', gleich);
  // Steht noch die alte Antwort im Feld, ersetzt die neue sie ganz.
  feld.addEventListener('paste', () => { if (document.getElementById('alteantwort')) feld.select(); }, true);
  feld.addEventListener('drop', (e) => { const [f] = e.dataTransfer.files; if (f) { e.preventDefault(); waehle(f); } });
  const nichts = knopf(agent ? T('keine-datei-da') : T('es-kam-nichts'), () => tun.nichtsDaUm(schluessel), 'rahmen hoch', { id: 'nichtsda', 'aria-expanded': String(zustand.nichtsDa === schluessel) });
  // Beim Agenten kommt der Text aus der Datei. Das Feld steht erst da, wenn etwas darin ist oder keine Datei zu finden war.
  const vonHand = !agent ? null : el('div', { klasse: 'stapel eng', id: 'vonhandfeld', hidden: !feld.value.trim() && zustand.nichtsDa !== schluessel && !zustand.rundeLeer }, el('p', { klasse: 'klein' }, T('oder-fueg-den-text-hier')), feld, ergebnis, el('div', { klasse: 'reihe' }, los));
  const satz = fuerKi(zustand, schluessel, () => (agent ? bauen && ordner ? T('leg-deine-antwort-bauen', datei, ordner) : T(bauen ? 'leg-deine-antwort-haupt' : 'leg-deine-antwort', datei) : T('gib-antwort-noch-einmal')));
  const hilfe = zustand.nichtsDa !== schluessel ? null : el('div', { klasse: 'hellfeld', id: 'nichtsdahilfe' }, el('p', {}, el('b', {}, agent ? T('keine-datei-zu-sehen') : T('kein-block-zu-sehen')), ' ', agent ? '' : T('block-ist') + ' ', agent ? T('schreib-dem-agenten') : T('schreib-der-ki')), el('div', { klasse: 'kisatz' }, el('p', {}, T('zeichen', satz)), knopf(T('satz-kopieren'), () => tun.kopiere(satz), 'rahmen', { 'aria-label': T('satz-fuer-die-ki-kopieren') })),
    !stehengeblieben ? null : [el('p', {}, el('b', {}, T('stehen-geblieben')), ' ', T('schreib-ihm-spaeter')), el('div', { klasse: 'kisatz', id: 'machweiter' }, el('p', {}, T('zeichen', stehengeblieben)), knopf(T('satz-kopieren'), () => tun.kopiere(stehengeblieben), 'rahmen', { 'aria-label': T('satz-fuer-die-ki-kopieren') }))]);
  return agent
    ? [el('p', { klasse: 'nimmdatei' }, el('b', {}, bauen && ordner ? mitDatei('nimm-datei-aus-ordner', true, ordner, datei) : mitDatei('nimm-diese-datei', true, [symbol('datei', 20), datei])), wo && !bauen ? ['. ', mitDatei('im-ordner-liegt-sie', true, wo)] : null), kiHinweis(true), el('div', { klasse: 'reihe' }, dateiknopf, nichts), hilfe, vonHand]
    : [frei ? null : el('p', {}, el('b', {}, T('kopiere-den-block'))), frei && istAgent(zustand, schluessel) ? null : keinKnopf(zustand, schluessel, tun), kiHinweis(true), feld, ergebnis, weiter ? el('p', { klasse: 'neben', id: 'vonselbst' }, T('danach-von-selbst')) : null, el('div', { klasse: 'reihe' }, los, dateiknopf, nichts), hilfe];
}
// „Erkannt: 4 Etappen und 2 Fragen.“ Was es nicht gibt, wird nicht genannt.
export const erkannteZahlen = ([a, wortA], [b, wortB]) => (a && b || !a && !b ? T('und-4', wortA, wortB) : (a ? wortA : wortB) + '.');
// Was unter dem Feld steht, wenn der Knopf bei leerem Feld gedrückt wird oder der eigene Prompt darin steht
export const feldLeer = () => el('p', { klasse: 'fehlertext', role: 'alert', id: 'feldleer' }, T('feld-ist-leer'));
export const eigenerPrompt = () => el('div', { klasse: 'karte offenkarte', role: 'status', id: 'eigenerprompt' }, el('b', {}, T('eigener-prompt-titel')), el('p', {}, T('eigener-prompt-satz')));

export const codeStattBericht = () => el('div', { klasse: 'karte offenkarte', role: 'status', id: 'codestattbericht' }, el('b', {}, T('code-nicht-bericht')), el('p', {}, T('code-nicht-bericht-satz')));

// Sagt, was an der Antwort fehlt, und gibt den passenden Satz für die KI.
export const passtNicht = (was, satz, tun) => el('div', { klasse: 'karte passtnicht', role: 'status' }, el('h2', {}, T('passt-noch-nicht')), el('p', {}, was, ' ', T('uebernommen-ist-nichts'), ' ', el('b', {}, T('schreib-der-ki'))), el('p', { klasse: 'fliess' }, T('zeichen', satz)), el('div', { klasse: 'reihe' }, knopf(T('satz-kopieren'), () => tun.kopiere(satz), 'blau hoch', { 'aria-label': T('satz-fuer-die-ki-kopieren') })));

// Einstieg in eine Übergabe, solange sie noch nicht offen ist
export function schrittstart(schluessel, titel, text, zustand, tu, mehr = {}) {
  const offen = uebergabestand(zustand, schluessel).nr > 1;
  const wort = offen ? T('weiter') : T('schritt-fuer-schritt');
  return el('section', { klasse: 'karte schrittstart', 'aria-label': titel }, el('div', { klasse: 'luecke' }, el('h2', {}, titel), el('p', {}, offen && !mehr.fest ? el('b', {}, T('hat-die-ki-geantwortet')) : text)), knopf(wort, tu, mehr.klasse || 'blau hoch', { id: 'start-' + schluessel.split(':')[0], 'aria-label': wort + ': ' + titel }));
}
