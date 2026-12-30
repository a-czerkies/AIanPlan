// Hin und zurück mit der KI bei „Projektmanagement“: Prompt kopieren, neuer Chat, Antwort einfügen. Immer im KI-Chat, die Unterlagen hängt der Nutzer selbst an.
import { N, T, mitSprache } from '../logik/sprache.mjs';
import { beschildert, el, knopf, symbol } from './bau.mjs';
import { fuehrtZu } from './ziel.mjs';
import { ansichtSuche, suchangaben, wegwahl } from './pmsuche.mjs';
import { datenschutzsatz, holeknoepfe, pmAntwortfeld, pmSchrittkopf } from './pmantwort.mjs';
import { kiName, laufendeSuche, wegVonAbgleich } from '../logik/unterlagensuche.mjs';
import { fremdhinweis, sprachwahl } from './uebergabe.mjs';
import { eintragMit } from '../logik/eintraege.mjs';
import { heuteTag } from '../logik/heute.mjs';
import { wartenderAbgleich } from '../logik/pmprompts.mjs';
import { zuletztAbgeglichen } from '../logik/pmweg.mjs';
import { artVon } from '../logik/team.mjs';
import { standmitgabe } from './teilstand.mjs';
import { tagWort } from '../logik/termine.mjs';

const punkte = (...x) => el('ul', { klasse: 'schmalliste' }, x.map((y) => el('li', {}, y)));

// Was sich zwischen den drei Wegen unterscheidet
function wegworte(d, art, termin, nochmal) {
  const am = zuletztAbgeglichen(d);
  if (art === 'neues') return { ueber: T('neues-abgleichen'), satz: termin ? T('abgleich-satz-termin', N(termin)) : am ? T('abgleich-satz-seit', tagWort(heuteTag(new Date(am)))) : T('abgleich-satz-erstes'), was: T('abgleich-darin'), anhaengen: T('haeng-nur-neue-an'), dazu: T('alten-stand-kennt-sie'), liste: [T('das-passt-gut'), [T('protokoll-der-letzten'), T('neue-mails'), T('geaenderte-terminliste')], ''], bekommst: T('abgleich-bekommst') };
  if (art === 'plan') return { ueber: T('plan-vorschlagen-lassen'), satz: nochmal ? T('plan-neu-holen-satz') : T('pmplan-satz'), was: T('pmplan-darin'), anhaengen: '', dazu: '', liste: null, bekommst: T('pmplan-bekommst') };
  return { ueber: T('stand-von-der-ki-holen'), satz: '', was: T('stand-darin'), anhaengen: T('haeng-unterlagen-an'), dazu: T('einfach-hineinziehen'), liste: [T('das-kannst-du-mitgeben'), [T('protokolle-und-notizen'), T('mails-als-text'), T('terminlisten-angebote')], T('zuerst-das-neueste')], bekommst: T('stand-bekommst') };
}

// Ging der Prompt als Datei hinaus, braucht die KI einen Satz dazu, in der Sprache der Datei.
function dateisatz({ name, sprache: ihre }, mitUnterlagen, tun) {
  const satz = mitSprache(ihre, () => T('lies-pm-datei', name) + (mitUnterlagen ? ' ' + T('andere-sind-unterlagen') : ''));
  return el('div', { klasse: 'satzkasten' }, el('p', { id: 'kisatz' }, T('zeichen', satz)), knopf(T('satz-kopieren'), () => tun.kopiere(satz), 'rahmen', { id: 'satzkopieren' }));
}

const bekommst = (w) => el('p', { klasse: 'bekommst', id: 'bekommst' }, el('b', {}, T('das-bekommst-du-zurueck')), ' ', w.bekommst, ' ', el('b', {}, T('komm-danach-zurueck')));
// Der Pfad steht nur in diesem Feld und im Prompt. Er kommt weder in die Daten noch in den Zustand des Fensters.
function ordnerkarte(d, art, zustand, tun) {
  const feld = el('input', { type: 'text', id: 'ordnerpfad', placeholder: T('beispiel-ordnerpfad'), 'aria-label': T('pfad-zum-ordner'), 'aria-describedby': 'pfadnur', autocomplete: 'off', beiInput: () => { const f = document.getElementById('pfadfehlt'); if (f) f.hidden = true; } });
  feld.setAttribute('spellcheck', 'false');
  return el('section', { klasse: 'karte holkarte', 'aria-labelledby': 'schritttitel', id: 'ordnerkarte' }, pmSchrittkopf(1, 'schritttitel', T('ordner-nennen-und-kopieren'), true), el('p', {}, el('b', {}, T('nur-agent-kommt-an-ordner'))),
    el('label', { klasse: 'feld' }, el('b', {}, T('pfad-zum-ordner')), feld), el('p', { klasse: 'rotwort', role: 'alert', id: 'pfadfehlt', hidden: true }, T('pfad-fehlt')), el('p', { klasse: 'neben', id: 'pfadnur' }, T('pfad-nur-im-prompt')), el('p', { klasse: 'neben' }, T('pfad-so-findest-du')),
    art === 'stand' ? null : standmitgabe(d), sprachwahl(zustand, tun), holeknoepfe((wie) => tun.holePmOrdner(wie), false), datenschutzsatz());
}

export function ansichtPmUebergabe(p, zustand, tun) {
  const d = p.daten;
  const { art, termin_id = null, vorne = false, neu = false } = zustand.pmseite;
  const termin = eintragMit(d, termin_id);
  const w = wegworte(d, art, termin, zustand.pmseite.nochmal);
  const holt = art === 'plan';
  const a = holt ? null : wartenderAbgleich(d, art, termin_id);
  // Kam nach diesem Prompt schon eine andere Antwort, wartet er nicht mehr.
  const wartet = holt ? d.RUNDE.some((r) => r.art === 'plan' && r.ausgegeben_am && !r.eingespielt_am) : !!a && !d.ABGLEICH.some((x) => x.art === art && x.eingelesen_am && x.ausgegeben_am > a.ausgegeben_am);
  const womit = holt ? 'haengt' : wegVonAbgleich(a);
  if (!holt && !neu) {
    const suche = laufendeSuche(d, art, termin_id) || (wartet && womit === 'schritt' && (vorne || zustand.pmseite.liste || zustand.pmseite.runde !== undefined) ? a : null);
    if (suche) return ansichtSuche(p, suche, zustand, tun, w.ueber);
  }
  const weg = holt ? 'haengt' : zustand.pmseite.weg || (wartet ? { zug: 'sucht', schritt: 'sucht' }[womit] || womit : 'haengt');
  const kopf = el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'listentitel', tabindex: '-1' }, w.ueber), w.satz ? el('p', { klasse: 'neben' }, w.satz) : null);
  const zurueck = el('div', { klasse: 'reihe' }, knopf('← ' + T('zurueck'), () => (wartet && (vorne || neu) ? tun.pmUebergabeVorne(false) : tun.pmZurueck()), 'gross', { id: 'pmzurueck' }));
  const bevor = [fremdhinweis(tun), art === 'stand' ? el('section', { klasse: 'karte gelbkarte stapel eng', id: 'bevordu' }, el('h2', {}, T('bevor-du-weitergibst')), el('p', {}, T('in-mails-stehen'), ' ', el('b', {}, T('gib-nur-weiter')), ' ', T('bist-du-unsicher'))) : null];
  const vorn = !wartet || vorne || neu;
  if (vorn && weg === 'sucht') return el('main', { klasse: 'mitte ablaufseite uebergabe pmuebergabe', 'data-griff': 'suche', 'data-wer': 'chat' }, kopf, zurueck, wegwahl(weg, tun), bevor, suchangaben(p, zustand, tun, { art }));
  if (vorn && weg === 'ordner') return el('main', { klasse: 'mitte ablaufseite uebergabe pmuebergabe', 'data-griff': 'pfad', 'data-wer': 'agent' }, kopf, zurueck, wegwahl(weg, tun), bevor, ordnerkarte(d, art, zustand, tun), bekommst(w));
  if (vorn) return el('main', { klasse: 'mitte ablaufseite uebergabe pmuebergabe', 'data-griff': 'text', 'data-wer': 'chat' }, kopf, zurueck, holt ? null : wegwahl(weg, tun),
    bevor,
    el('section', { klasse: 'karte holkarte', 'aria-labelledby': 'schritttitel' }, pmSchrittkopf(1, 'schritttitel', T('prompt-kopieren')), el('p', {}, w.was), art === 'stand' ? null : standmitgabe(d), sprachwahl(zustand, tun), el('div', { klasse: 'reihe' }, knopf(T('prompt-kopieren'), () => tun.holePmPrompt(art), 'weiter hoch gross', { id: 'holen' }), knopf(T('als-datei-holen'), () => tun.holePmPrompt(art, 'datei'), 'rahmen hoch', { id: 'holen-datei' })), art === 'stand' ? null : datenschutzsatz()),
    w.liste ? el('section', { klasse: 'karte stapel eng', id: 'mitgeben' }, el('h2', {}, w.liste[0]), punkte(...w.liste[1]), w.liste[2] ? el('p', { klasse: 'neben' }, w.liste[2]) : null) : null,
    art === 'stand' && artVon(d) === 'teil' ? el('p', { klasse: 'neben', id: 'nichtsvomhaupt' }, T('nichts-vom-hauptprojekt')) : null,
    bekommst(w));
  const schritt = (fett, rest) => el('li', {}, el('b', {}, fett), rest ? [' ', rest] : null);
  const datei = zustand.pmseite.datei;
  const agent = womit === 'ordner';
  const eigene = womit === 'schritt' ? (a.suche.eigene || []).map((x) => x.name) : [];
  const anhaengen = womit === 'haengt' ? w.anhaengen : eigene.length ? T('haeng-eigene-an') : '';
  return el('main', { klasse: 'mitte ablaufseite uebergabe pmuebergabe', 'data-griff': datei ? 'chat-datei' : agent ? 'agenttext' : anhaengen ? 'chat-unterlagen' : 'chat-neu', 'data-geholt': art + '|' + (holt ? (d.RUNDE.filter((r) => r.art === 'plan').at(-1) || {}).ausgegeben_am : a.ausgegeben_am), 'data-wer': agent ? 'agent' : 'chat' }, kopf, fremdhinweis(tun),
    el('section', { klasse: 'karte geholtzeile', 'aria-label': datei ? T('datei-geholt') : T('prompt-kopiert') }, el('div', { klasse: 'reihe' }, el('span', { klasse: 'geholthaken' }, symbol('haken', 22)), el('h2', { klasse: 'luecke geholtwort', id: 'geholt', tabindex: '-1' }, datei ? T('datei-geholt') : T('prompt-kopiert')), knopf(datei ? T('noch-einmal-holen') : T('noch-einmal-kopieren'), () => tun.pmUebergabeVorne(true), '', { id: 'nochmal' }))),
    el('section', { klasse: 'jetztkasten', 'aria-labelledby': 'schritttitel' }, pmSchrittkopf(2, 'schritttitel', agent ? T('jetzt-agent-auf-pc') : beschildert(T('jetzt-ganz-neuer-chat')), agent), el('ol', { klasse: 'folge' }, datei ? schritt(T('haeng-die-datei-an')) : schritt(T('fueg-den-prompt-ein-kurz'), T('einfuegen-klammer')), anhaengen ? schritt(anhaengen, womit === 'haengt' ? w.dazu : eigene.join(', ')) : null, datei ? el('li', {}, el('b', {}, T('schreib-diesen-satz')), dateisatz(datei, !!anhaengen, tun)) : null, schritt(T('schick-alles-ab'), T('und-warte-bis-fertig'))), womit === 'haengt' ? null : el('p', { id: 'werpasst' }, agent ? T('nur-agent-kommt-an-ordner') : T('nimm-die-ki-mit-zugriff', kiName(a.suche)))),
    el('section', { klasse: 'karte danachkasten', 'aria-labelledby': 'danachtitel' }, pmSchrittkopf(3, 'danachtitel', T('danach-chat'), agent), pmAntwortfeld(zustand, tun, art, womit === 'haengt' ? {} : { ohneUnterlagen: true, alsDatei: () => tun.pmUebergabeVorne(true) })), zurueck);
}

// Ganz am Anfang der Vorgaben
export const laufkarte = (tun) => el('section', { klasse: 'karte stapel laufkarte', id: 'laeuftschon', 'data-wer': 'chat' }, el('div', { klasse: 'reihe eng' }, el('h2', { klasse: 'luecke' }, T('laeuft-schon-laenger')), el('span', { klasse: 'laufzeichen' }, symbol('sprechblase', 24))), el('p', {}, T('laeuft-schon-satz')), el('p', {}, el('b', {}, T('lohnt-sich-wenn')), ' ', T('was-fehlt-zeigt-sie')), el('div', { klasse: 'reihe' }, knopf(T('stand-von-der-ki-holen') + ' →', () => tun.zumStand(), 'weiter gross', { ...fuehrtZu('standholen'), id: 'standanfang' }), knopf(T('nein-ich-fange-neu-an'), () => tun.fangeNeuAn(), 'gross', { id: 'fangeneuan' })));
