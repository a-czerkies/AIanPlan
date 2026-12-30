// Woher bekommt die KI die Unterlagen? Drei Wege, die Angaben zur Suche, die Runden und die gemeinsame Fundliste.
// Was die KI gefunden hat, ist Text. Eine Adresse öffnet sich nur auf Klick und nach einer Rückfrage.
import { N, T } from '../logik/sprache.mjs';
import { beschildert, el, tunhinweis, knopf, symbol } from './bau.mjs';
import { datenschutzsatz, holeknoepfe, pmAntwortfeld, pmSchrittkopf } from './pmantwort.mjs';
import { eintragMit } from '../logik/eintraege.mjs';
import { KI_NAMEN, ORTE, suchRundenVon } from '../logik/quellen.mjs';
import { MAX_STICHWORTE, fehlendeQuellen, fehltFuerSuche, gemeinsameFunde, naechsteRunde, suchzeitraum, vorschlagWie, wegVonAbgleich } from '../logik/unterlagensuche.mjs';
import { tagWort } from '../logik/termine.mjs';
import { fremdhinweis, sprachwahl } from './uebergabe.mjs';
import { standmitgabe } from './teilstand.mjs';
import { unterlagenlinks } from './pmquelle.mjs';
import { sucheLesbar } from '../logik/lesbar.mjs';

// ---------- Die Wahl am Anfang ----------

const WEGE = [['haengt', 'weg-haengt', 'weg-haengt-satz'], ['ordner', 'weg-ordner', 'weg-ordner-satz'], ['sucht', 'weg-sucht', 'weg-sucht-satz']];
export const wegwahl = (weg, tun) => el('section', { klasse: 'stapel eng', id: 'wegwahl', 'aria-labelledby': 'wegtitel' }, el('h2', { id: 'wegtitel' }, T('woher-unterlagen')),
  el('div', { klasse: 'wegkarten' }, WEGE.map(([w, name, satz]) => el('button', { type: 'button', klasse: 'ortkarte', id: 'weg-' + w, 'data-wer': w === 'ordner' ? 'agent' : 'chat', 'aria-pressed': String(weg === w), beiClick: () => tun.setzeSuchweg(w) }, el('span', { klasse: 'ortinhalt' }, el('b', { klasse: 'ortname' }, T(name)), el('span', {}, T(satz)), weg === w ? el('b', { klasse: 'ortgewaehlt' }, symbol('haken', 18), T('ausgewaehlt-2')) : null)))));

// ---------- Die Angaben zur Suche ----------

const schalter = (id, name, werte, jetzt, tu) => el('div', { klasse: 'wahlreihe', id, role: 'group', 'aria-label': name }, werte.map(([w, n]) => el('button', { type: 'button', klasse: 'knopf', id: id + '-' + w.toLowerCase(), 'aria-pressed': String(jetzt === w), beiClick: () => tu(w) }, n)));
const KIHINWEIS = { Copilot: 'ki-hinweis-copilot', Gemini: 'ki-hinweis-gemini', Claude: 'ki-hinweis-verbindung', ChatGPT: 'ki-hinweis-verbindung' };
const tagfeld = (id, name, wert, tu) => { const f = el('input', { type: 'date', id, min: '2000-01-01', max: '2999-12-31', beiChange: () => tu(f.value) }); f.value = wert || ''; return el('label', { klasse: 'reihe eng' }, el('b', {}, name), f); };
const LUECKENSATZ = { ki: 'fehlt-ki', ort: 'fehlt-ort', worte: 'fehlt-worte', zeitraum: 'fehlt-zeitraum' };
const ORTSNAMEN = { microsoft: 'ort-microsoft', google: 'ort-google', woanders: 'ort-woanders' };
export function suchangaben(p, zustand, tun, { art }) {
  const s = zustand.pmseite.such;
  const setz = (x) => tun.setzeSuche(x);
  const zeit = suchzeitraum(s);
  const wie = s.wie || (zeit && vorschlagWie(zeit));
  const fehlt = zustand.pmseite.suchfehlt ? fehltFuerSuche(s) : [];
  const luecke = (was) => (fehlt.includes(was) ? el('p', { klasse: 'rotwort', role: 'alert', id: 'fehlt-' + was }, T(LUECKENSATZ[was])) : null);
  const teil = (nr, id, titel, ...inhalt) => el('section', { klasse: 'karte stapel eng suchteil', id: 'suche-' + id, 'aria-labelledby': 'titel-' + id }, el('h2', { id: 'titel-' + id }, titel), ...inhalt);
  const worte = el('input', { type: 'text', id: 'suchworte', maxlength: String(MAX_STICHWORTE), disabled: s.ohne || null, 'aria-label': T('stichwoerter'), autocomplete: 'off', beiInput: () => { s.worte = worte.value; } });
  worte.value = s.worte;
  const runden = s.ort ? suchRundenVon(s.ort).length : 0;
  return [el('p', { klasse: 'hinweisfeld', id: 'suchhinweis' }, T('suche-am-besten')),
    teil(1, 'ki', T('welche-ki-nutzt-ihr'), schalter('suchki', T('welche-ki-nutzt-ihr'), [...KI_NAMEN.map((n) => [n, n]), ['andere', T('andere-ki')]], s.ki, (w) => setz({ ki: w })), luecke('ki'), s.ki && KIHINWEIS[s.ki] ? el('p', {}, T(KIHINWEIS[s.ki])) : null, el('p', { klasse: 'neben' }, T('ki-hinweis-kostenlos'))),
    teil(2, 'ort', T('wo-liegen-unterlagen'), schalter('suchort', T('wo-liegen-unterlagen'), [...ORTE.map((o) => [o, T(ORTSNAMEN[o])]), ['ordner', T('ort-ordner')]], s.ort, (w) => (w === 'ordner' ? tun.setzeSuchweg('ordner') : setz({ ort: w }))), luecke('ort'), s.ort === 'google' ? el('p', { klasse: 'neben', id: 'googlechat' }, T('google-chat-hinweis')) : null),
    teil(3, 'worte', T('stichwoerter'), worte, el('p', { klasse: 'neben' }, T('stichwoerter-beispiel')), el('label', { klasse: 'hakenzeile' }, el('input', { type: 'checkbox', id: 'ohneworte', checked: s.ohne || null, beiChange: (e) => setz({ ohne: e.target.checked }) }), el('span', {}, T('ohne-stichwoerter'))), luecke('worte')),
    teil(4, 'zeit', T('zeitraum-titel'), schalter('suchzeit', T('zeitraum-titel'), [['vier', T('letzte-vier-monate')], ['beginn', T('ab-projektbeginn')], ['eigen', T('eigener-zeitraum')]], s.zeitraum, (w) => setz({ zeitraum: w })), s.zeitraum === 'vier' ? el('p', { klasse: 'neben' }, T('was-steht-jetzt-an')) : null,
      s.zeitraum === 'beginn' || s.zeitraum === 'eigen' ? el('div', { klasse: 'reihe eng zeitfelder' }, tagfeld('suchvon', s.zeitraum === 'beginn' ? T('projektbeginn-wann') : T('von-wort'), s.von, (x) => setz({ von: x })), s.zeitraum === 'eigen' ? tagfeld('suchbis', T('bis'), s.bis, (x) => setz({ bis: x })) : null) : null, luecke('zeitraum'), el('p', { klasse: 'neben' }, T('zeitraum-satz'))),
    wie ? teil(5, 'wie', T('wie-suchen'), schalter('suchwie', T('wie-suchen'), [['zug', T('in-einem-zug')], ['schritt', T('schritt-fuer-schritt')]], wie, (w) => setz({ wie: w })), el('p', {}, wie === 'zug' ? T('zug-satz') : runden === 1 ? T('schritt-satz-1') : T('schritt-satz', runden || 'n')), el('p', { klasse: 'neben' }, T(vorschlagWie(zeit) === 'zug' ? 'vorschlag-zug' : 'vorschlag-schritt'))) : null,
    el('section', { klasse: 'karte holkarte', id: 'suchstart' }, art === 'stand' ? null : standmitgabe(p.daten), sprachwahl(zustand, tun), wie === 'schritt' ? el('div', { klasse: 'reihe' }, knopf(T('erste-suche-beginnen') + ' →', () => tun.beginneSuche(), 'weiter gross', { id: 'suchbeginn' })) : holeknoepfe((w) => tun.holeSuchzug(w), !!zeit && tun.suchzugLang()), datenschutzsatz())];
}

// ---------- Was die KI nicht durchsuchen konnte ----------

const SELBST_HOLEN = { plan: 'hol-plan', chat: 'hol-chat', seite: 'hol-seite', liste: 'hol-liste', '': 'hol-datei' };
// quellen: aus fehlendeQuellen. Gelb und nie eine Sperre.
export function quellenkarte(quellen, id) {
  if (!quellen.length) return null;
  const teil = (stand, kopf) => { const da = quellen.filter((q) => q.stand === stand); return da.length ? [el('p', {}, el('b', {}, kopf)), el('ul', { klasse: 'schmalliste' }, da.map((q) => el('li', {}, el('b', {}, q.name), ': ', T(SELBST_HOLEN[q.weg]))))] : null; };
  return el('section', { klasse: 'karte gelbkarte stapel eng quellenkarte tunrand', id }, teil('zu', T('hier-kein-zugriff')), teil('stumm', T('dazu-nichts-geschrieben')));
}
// Beim Weg in einem Zug stehen sie über den Funden.
export const quellenDerAntwort = (a) => (wegVonAbgleich(a) === 'zug' && a.suche.quellen ? quellenkarte(a.suche.quellen.flatMap((stand, runde) => fehlendeQuellen(a.suche.ort, runde, stand)), 'quellenkarte') : null);

// ---------- Eine Runde ----------

const rundenstand = (r) => (r.gelesen_am ? 'fertig' : r.uebersprungen ? 'uebersprungen' : r.geholt_am ? 'wartet' : 'offen');
const rundenleiste = (s, jetzt, tun) => el('nav', { klasse: 'rundenleiste', id: 'rundenleiste', 'aria-label': T('alle-suchen') }, suchRundenVon(s.ort).map(({ name }, i) => { const st = rundenstand(s.runden[i]); return el('button', { type: 'button', klasse: 'knopf', id: 'runde-' + (i + 1), 'aria-current': jetzt === i ? 'step' : null, 'data-stand': st, beiClick: () => tun.zurRunde(i) }, (st === 'fertig' ? '✓ ' : '') + (i + 1) + '. ' + name, st === 'uebersprungen' ? el('span', { klasse: 'klein' }, ' ' + T('uebersprungen-klein')) : null); }),
  knopf(T('gemeinsame-liste'), () => tun.zurFundliste(), '', { id: 'zurfundliste', 'aria-current': jetzt === -1 ? 'step' : null }));
// Was die letzte Fundliste ergeben hat
function suchRundenergebnis(s, i, tun, kurz = false) {
  const r = s.runden[i];
  if (!r || !r.gelesen_am) return null;
  const n = r.funde.length;
  return el('section', { klasse: 'stapel eng', id: 'rundenergebnis' }, el('p', { klasse: 'entschiedenja', role: 'status' }, '✓ ' + T('suche-ist-da', i + 1, n === 1 ? T('ein-fund') : T('n-funde', n))), kurz ? null : quellenkarte(fehlendeQuellen(s.ort, i, r.quellen), 'quellen-' + (i + 1)),
    r.weitere && !kurz ? el('div', { klasse: 'gelbhinweis tunrand', id: 'esgibtmehr' }, symbol('info', 18), el('span', {}, T('es-gibt-noch-mehr'), ' ', knopf(T('noch-einmal-suchen'), () => tun.zurRunde(i, true), '', { id: 'nochmal-' + (i + 1), 'aria-label': T('noch-einmal-suchen') + ': ' + suchRundenVon(s.ort)[i].name }))) : null,
    r.zahl ? tunhinweis(T('funde-zahl-passt-nicht', ...r.zahl)) : null,
    r.nicht_erkannt.length ? el('details', { klasse: 'karte' }, el('summary', {}, r.nicht_erkannt.length === 1 ? T('eine-zeile-nicht-erkannt') : T('n-zeilen-nicht-erkannt', r.nicht_erkannt.length)), el('ul', { klasse: 'schmalliste' }, r.nicht_erkannt.map((z) => el('li', { klasse: 'fliess' }, z)))) : null);
}
function suchRundenseite(a, i, zustand, tun, kopf, zurueck) {
  const s = a.suche;
  const r = s.runden[i];
  const alle = suchRundenVon(s.ort);
  const vorne = zustand.pmseite.vorne || !r.geholt_am || !!r.gelesen_am && !zustand.pmseite.geholt;
  const erste = !s.runden.some((x, k) => k !== i && x.geholt_am);
  const datei = zustand.pmseite.datei;
  const kuerzer = r.gelesen_am || zustand.pmseite.kuerzer;
  const zuletzt = zustand.pmseite.zuletztGelesen;
  return el('main', { klasse: 'mitte ablaufseite uebergabe pmuebergabe', 'data-griff': vorne ? 'text' : datei ? 'chat-datei' : erste ? 'chat-neu' : 'chat-gleich', 'data-geholt': vorne ? null : 'suche' + i + '|' + r.geholt_am, 'data-wer': 'chat', id: 'suchrunde' }, kopf(T('suche-n-von-m', i + 1, alle.length, alle[i].name), T('sucht-in', [tagWort(s.von), tagWort(s.bis)].join(' – '))), fremdhinweis(tun), rundenleiste(s, i, tun),
    zuletzt !== undefined && zuletzt !== i ? suchRundenergebnis(s, zuletzt, tun) : null, r.gelesen_am && vorne ? suchRundenergebnis(s, i, tun) : null,
    vorne ? el('section', { klasse: 'karte holkarte', 'aria-labelledby': 'schritttitel' }, pmSchrittkopf(1, 'schritttitel', T('prompt-kopieren')), el('p', {}, T('suchprompt-darin')), el('ul', { klasse: 'schmalliste' }, alle[i].quellen.map((q) => el('li', {}, q.name))),
      kuerzer ? el('div', { klasse: 'reihe eng zeitfelder', id: 'rundenzeit' }, el('span', {}, T('zeitraum-kuerzer')), tagfeld('rundevon', T('von-wort'), r.von || s.von, (x) => tun.rundenzeit(i, 'von', x)), tagfeld('rundebis', T('bis'), r.bis || s.bis, (x) => tun.rundenzeit(i, 'bis', x))) : null,
      sprachwahl(zustand, tun), holeknoepfe((w) => tun.holeSuchprompt(i, w), false))
      : [el('section', { klasse: 'karte geholtzeile', 'aria-label': datei ? T('datei-geholt') : T('prompt-kopiert') }, el('div', { klasse: 'reihe' }, el('span', { klasse: 'geholthaken' }, symbol('haken', 22)), el('h2', { klasse: 'luecke geholtwort', id: 'geholt', tabindex: '-1' }, datei ? T('datei-geholt') : T('prompt-kopiert')), knopf(datei ? T('noch-einmal-holen') : T('noch-einmal-kopieren'), () => tun.pmUebergabeVorne(true), '', { id: 'nochmal' }))),
        el('section', { klasse: 'jetztkasten', 'aria-labelledby': 'schritttitel' }, pmSchrittkopf(2, 'schritttitel', beschildert(T(erste ? 'jetzt-ganz-neuer-chat' : 'jetzt-derselbe-chat'))), el('ol', { klasse: 'folge' }, el('li', {}, el('b', {}, datei ? T('haeng-die-datei-an') : T('fueg-den-prompt-ein-kurz')), datei ? null : [' ', T('einfuegen-klammer')]), el('li', {}, el('b', {}, T('schick-alles-ab')), ' ', T('und-warte-bis-fertig'))), el('p', { klasse: 'neben' }, T('alle-suchen-ein-chat'))),
        el('section', { klasse: 'karte danachkasten', 'aria-labelledby': 'danachtitel' }, pmSchrittkopf(3, 'danachtitel', T('danach-chat')), pmAntwortfeld(zustand, tun, a.art, { ohneUnterlagen: true, alsDatei: () => tun.holeSuchprompt(i, 'datei') }))],
    el('div', { klasse: 'reihe' }, zurueck, r.gelesen_am ? knopf(T(naechsteRunde(s) < 0 ? 'zur-gemeinsamen-liste' : 'zur-naechsten-suche') + ' →', () => tun.naechsteSuche(), 'gross', { id: 'naechstesuche' }) : knopf(T('suche-ueberspringen'), () => tun.ueberspringSuche(i), 'gross', { id: 'ueberspringen' })), neubeginn(tun));
}
const neubeginn = (tun) => el('p', { klasse: 'neben' }, knopf(T('angaben-aendern'), () => tun.sucheNeu(), 'verweis', { id: 'angabenaendern' }), ' ', T('angaben-aendern-satz'));

// ---------- Die gemeinsame Liste ----------

function fundseite(p, a, zustand, tun, kopf, zurueck) {
  const s = a.suche;
  const funde = gemeinsameFunde(s).map((f, nr) => ({ ...f, nr }));
  const an = funde.filter((f) => f.an).length;
  const eigene = s.eigene || [];
  const feld = el('input', { type: 'text', id: 'eigenerfund', maxlength: '300', placeholder: T('eigene-zeile-beispiel'), 'aria-label': T('eigene-zeile'), autocomplete: 'off' });
  const trage = () => (feld.value.trim() ? tun.eigenerFund(feld.value) : feld.focus());
  feld.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); trage(); } });
  const zeile = (f) => { const id = 'fundan-' + f.nr; return el('li', { klasse: 'fundwahl' }, el('input', { type: 'checkbox', id, checked: f.an || null, beiChange: (e) => tun.hakeFund(f.nr, e.target.checked) }), el('label', { for: id }, el('b', {}, f.name), el('span', { klasse: 'klein' }, [f.art, f.datum ? tagWort(f.datum) : '', f.wo].filter(Boolean).join(' · '))), f.unsicher ? el('span', { klasse: 'schild gelbschild' }, T('unsicher-schild')) : null, f.link ? el('span', { klasse: 'fundlink' }, unterlagenlinks([{ link: f.link, name: f.name }], tun)) : null); };
  const gruppen = suchRundenVon(s.ort).map(({ name }, i) => ({ name, i, r: s.runden[i], da: funde.filter((f) => f.runde === i) }));
  const alleQuellen = gruppen.filter((g) => g.r.gelesen_am).flatMap((g) => fehlendeQuellen(s.ort, g.i, g.r.quellen));
  const offen = gruppen.filter((g) => !g.r.gelesen_am);
  const leer = !an && !eigene.length;
  return el('main', { klasse: 'mitte ablaufseite uebergabe pmuebergabe', 'data-griff': 'liste', 'data-wer': 'chat', id: 'fundseite' }, kopf(T('das-hat-ki-gesucht'), T('liste-durchsehen')), fremdhinweis(tun), rundenleiste(s, -1, tun),
    zustand.pmseite.zuletztGelesen === undefined ? null : suchRundenergebnis(s, zustand.pmseite.zuletztGelesen, tun, true),
    el('p', { role: 'status', id: 'fundzahl' }, el('b', {}, T('n-von-m-angehakt', an, funde.length))),
    gruppen.filter((g) => g.da.length).map((g) => el('section', { klasse: 'karte stapel eng', 'aria-labelledby': 'gruppe-' + g.i }, el('h2', { id: 'gruppe-' + g.i }, g.name), el('ul', { klasse: 'fundwahlen' }, g.da.map(zeile)))),
    offen.length ? el('section', { klasse: 'karte gelbkarte stapel eng', id: 'offenesuchen' }, el('p', {}, T('noch-nicht-gesucht')), el('div', { klasse: 'reihe eng' }, offen.map((g) => knopf(T('nachholen', g.name), () => tun.zurRunde(g.i), '', { id: 'nachholen-' + (g.i + 1) })))) : null,
    quellenkarte(alleQuellen, 'quellenkarte'), gruppen.filter((g) => g.r.weitere).map((g) => el('div', { klasse: 'gelbhinweis tunrand' }, symbol('info', 18), el('span', {}, el('b', {}, g.name + ': '), T('es-gibt-noch-mehr'), ' ', knopf(T('noch-einmal-suchen'), () => tun.zurRunde(g.i, true), '', { id: 'mehr-' + (g.i + 1), 'aria-label': T('noch-einmal-suchen') + ': ' + g.name })))),
    el('section', { klasse: 'karte stapel eng', id: 'eigenefunde' }, el('h2', {}, T('fehlt-etwas-selbst')), el('p', { klasse: 'neben' }, T('eigene-zeile-satz')), eigene.length ? el('ul', { klasse: 'schmalliste' }, eigene.map((x, i) => el('li', {}, x.name, ' ', knopf(T('entfernen-2'), () => tun.eigenerFundWeg(i), 'klein', { 'aria-label': T('entfernen-4', x.name) })))) : null, el('div', { klasse: 'reihe eng' }, feld, knopf(T('hinzufuegen'), trage, '', { id: 'eigenerfundja' }))),
    el('section', { klasse: 'karte holkarte', 'aria-labelledby': 'schritttitel', id: 'letzterprompt' }, pmSchrittkopf(1, 'schritttitel', T('letzter-prompt')), el('p', {}, T('letzter-prompt-satz')), a.art === 'stand' ? null : standmitgabe(p.daten), sprachwahl(zustand, tun), leer ? tunhinweis(T('nichts-angehakt')) : null, holeknoepfe((w) => tun.holeSuchende(w), tun.suchendeLang()), datenschutzsatz()),
    el('div', { klasse: 'reihe' }, zurueck), neubeginn(tun));
}

// a: die laufende Suche. Liefert die Seite der Runde oder die gemeinsame Liste.
export function ansichtSuche(p, a, zustand, tun, titel) {
  const seite = zustand.pmseite;
  if (!sucheLesbar(a.suche)) return el('main', { klasse: 'mitte ablaufseite', id: 'suchekaputt' }, el('div', { klasse: 'seitenkopf' }, el('p', { klasse: 'klein listenort' }, titel), el('h1', { id: 'listentitel', tabindex: '-1' }, T('suche-nicht-lesbar'))), el('section', { klasse: 'karte stapel' }, el('p', {}, T('suche-nicht-lesbar-was')), el('div', { klasse: 'reihe' }, knopf(T('suche-neu-anfangen') + ' →', () => tun.sucheVerwerfen(), 'weiter gross', { id: 'sucheverwerfen' }), knopf('← ' + T('zurueck'), () => tun.pmZurueck(), 'gross', { id: 'pmzurueck' }))));
  const naechste = naechsteRunde(a.suche);
  const termin = eintragMit(p.daten, a.termin_id);
  const kopf = (ueber, satz) => el('div', { klasse: 'seitenkopf' }, el('p', { klasse: 'klein listenort' }, titel + (termin ? ': ' + N(termin) : '')), el('h1', { id: 'listentitel', tabindex: '-1' }, ueber), satz ? el('p', { klasse: 'neben' }, satz) : null);
  const zurueck = knopf('← ' + T('zurueck'), () => (seite.liste && a.ausgegeben_am ? tun.pmUebergabeVorne(false) : tun.pmZurueck()), 'gross', { id: 'pmzurueck' });
  const runde = seite.runde ?? naechste;
  return seite.liste || runde < 0 || a.ausgegeben_am && seite.runde === undefined ? fundseite(p, a, zustand, tun, kopf, zurueck) : suchRundenseite(a, runde, zustand, tun, kopf, zurueck);
}
