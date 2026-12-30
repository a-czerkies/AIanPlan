// Die Hilfe rechts neben der Arbeit: Diese Seite, Anleitungen, Handbuch, Abläufe. Abläufe und Datenmodell nehmen die ganze Breite. Alle Inhalte kommen aus HANDBUCH.md und KURZANLEITUNG.md.
import { T, W } from '../logik/sprache.mjs';
import { el, farbpunkt, knopf, symbol } from './bau.mjs';
import { hilfebild } from './hilfebilder.mjs';
import { appLiegtHier } from './wohin.mjs';
import { fundfeld, nachschlagen } from './info.mjs';
import { TEXT_HILFE } from './texte.mjs';
import { klemmzeilen, passendZuerst, sucheHilfe, zeilenteile } from '../logik/handbuch.mjs';

const TH = TEXT_HILFE;
const TABELLENFARBEN = ['orange', 'gelb', 'tun', 'gruen', 'lila', 'grau', 'rot', 'blau', 'an', 'ki', 'zu', 'tipp', 'mobil'];

const inZeile = (text, tun) => zeilenteile(text).map((t) => (t.art === 'fett' ? el('b', {}, t.text) : t.art === 'code' ? el('code', {}, t.text) : t.art === 'sprung' ? (tun ? el('button', { type: 'button', klasse: 'textsprung', beiClick: () => tun.hilfeZu(t.ziel, t.text) }, t.text) : t.text) : t.text));

function tabelle(b, nr, kapitelId, tun) {
  const farben = b.kopf[0] === 'Farbe' || b.kopf[0] === 'Colour';
  return el('div', { klasse: 'hilfetabelle', role: 'table' }, b.kopf.some(Boolean) ? el('div', { role: 'row', klasse: 'tabzeile tabkopf' }, b.kopf.map((x) => el('span', { role: 'columnheader' }, x))) : null,
    b.reihen.map((r, i) => el('div', { role: 'row', klasse: 'tabzeile sp' + r.length, id: kapitelId === 'k-klemmt' ? 'klemmt-' + nr + '-' + i : null, tabindex: kapitelId === 'k-klemmt' ? '-1' : null }, r.map((z, n) => el(n ? 'span' : 'b', { role: 'cell' }, farben && !n ? farbpunkt(TABELLENFARBEN[i]) : null, inZeile(z, tun))))));
}

// Der Lizenztext steht als Kommentar oben in der Seite. Er kommt von dort, damit es ihn nur einmal gibt.
const lizenztext = () => el('details', { klasse: 'dialoghilfe lizenztext' }, el('summary', {}, T('lizenz-zeigen')), [...document.childNodes].filter((x) => x.nodeType === 8).flatMap((x) => x.data.trim().split(/\n\n/)).map((x) => el('p', { lang: 'en' }, x)));
function block(b, i, k, tun) {
  if (b.art === 'h3') return el('h3', { id: b.id ? 'marke-' + b.id : null, tabindex: '-1' }, b.text);
  if (b.art === 'p') return el('p', { klasse: k.id === 'k-lizenz' ? 'lizenzsatz' : null, id: k.id === 'k-klemmt' ? 'klemmt-' + i : null, tabindex: k.id === 'k-klemmt' ? '-1' : null }, inZeile(b.text, tun));
  if (b.art === 'bild') return hilfebild(b.name);
  if (b.art === 'lizenz') return lizenztext();
  if (b.art === 'tabelle') return tabelle(b, i, k.id, tun);
  if (b.art === 'ul' || b.art === 'ol') return el(b.art, {}, b.punkte.map((p) => el('li', {}, inZeile(p.text, tun))));
  return null;
}

const karte = (titel, unten, tu, id) => el('button', { type: 'button', klasse: 'karte hilfekarte', id, beiClick: tu }, el('b', {}, titel), unten ? el('span', { klasse: 'klein' }, unten) : null);
const hilfekasten = (titel, ...teile) => el('section', { klasse: 'karte innen stapel' }, titel ? el('h2', {}, titel) : null, teile);

// Der Platz in der Anleitung bleibt, auch wenn ohne KI Schritte entfallen. So stimmen die Häkchen weiter.
const schritteFuer = (a, h) => a.schritte.map((s, i) => ({ s, i })).filter(({ s }) => !(h.ohneKi && s.nurKi));
const anleitungszeile = (a, h, tun) => { const alle = schritteFuer(a, h); const n = alle.filter(({ i }) => h.haken(a.id).includes(i)).length;
  return el('div', { klasse: 'eintragszeile' }, el('div', { klasse: 'luecke' }, el('b', {}, a.titel), el('br'), TH.schritte(alle.length) + (n ? ', ' + TH.erledigt(n, alle.length) : '')), knopf(T('ansehen'), () => tun.hilfeZu(a.id), '', { id: 'hilfe-' + a.id, 'aria-label': T('ansehen') + ': ' + a.titel })); };

function dieseSeite(h, tun) {
  const { seite, hilfe } = h;
  const anl = seite.anleitungen.map((id) => hilfe.anleitungen.find((a) => a.id === id)).filter((a) => a && (!h.ohneKi || !a.ki));
  return [el('div', { klasse: 'gangneu' }, knopf(T(h.fuehrt ? 'fuehrung-aus' : 'fuehrung-an'), () => tun.fuehrungUm(), h.fuehrt ? '' : 'blau', { id: 'hilfefuehrung' }), h.fuehrt ? null : el('span', { klasse: 'neben' }, T('fuehrung-ja-was'))),
  hilfekasten(T('so-gehts', seite.titel), el('ol', { id: 'seitenhilfe' }, seite.saetze.map((x) => el('li', {}, x))),
    h.geschuetzt ? el('p', { klasse: 'klein', id: 'pruefungaus' }, T('die-rechtschreibpruefung'), el('button', { type: 'button', klasse: 'textsprung', beiClick: () => tun.hilfeZu('k-rechtschreibung') }, TH.mehr)) : null),
  anl.length ? hilfekasten(TH.passend, anl.map((a) => anleitungszeile(a, h, tun))) : null,
  seite.probleme.length ? hilfekasten(TH.klemmt, el('div', { klasse: 'reihe eng problemliste' }, seite.probleme.map((p) => knopf(p, () => tun.hilfeZu('k-klemmt', p))))) : null,
  el('div', { klasse: 'gangneu' }, knopf(TH.hinweise, tun.rundgangNeu, '', { id: 'hinweisewieder', 'aria-describedby': 'gangneuwas' }), el('span', { klasse: 'neben', id: 'gangneuwas' }, T('tutorial-neu-was')))];
}

function anleitung(a, h, tun) {
  const haken = h.haken(a.id);
  return [hilfekasten(null, el('p', {}, inZeile(a.brauchst, tun)),
    el('ol', { klasse: 'schritteliste' }, schritteFuer(a, h).map(({ s, i }, platz) => el('li', { klasse: haken.includes(i) ? 'fertig' : null }, el('label', { klasse: 'schritthaken' }, el('input', { type: 'checkbox', id: 'haken-' + a.id + '-' + i, checked: haken.includes(i), 'aria-label': TH.abhaken(platz + 1), beiChange: (x) => tun.hakeSchritt(a.id, i, x.target.checked) }), el('span', { klasse: 'kreiszahl', 'aria-hidden': 'true' }, haken.includes(i) ? symbol('haken', 16) : String(platz + 1))),
      el('div', {}, inZeile(s.text, tun), s.zeig ? [' ', el('button', { type: 'button', klasse: 'textsprung zeigwo', id: 'zeig-' + a.id + '-' + i, 'aria-label': TH.zeig + ': ' + s.text.replace(/\*\*/g, ''), beiClick: () => tun.zeigWo(s.zeig, s.text) }, TH.zeig)] : null, h.zeigFehlt && h.zeigFehlt.bei === a.id + s.zeig && s.zeig ? el('p', { klasse: 'zeigfehlt', role: 'status' }, h.zeigFehlt.text) : null)))),
    a.bilder.map(hilfebild), el('p', { klasse: 'geschafft' }, inZeile(a.geschafft, tun)), a.klemmt ? el('p', {}, inZeile(a.klemmt, tun)) : null)];
}

const anleitungsliste = (h, tun) => { const alle = passendZuerst(h.hilfe.anleitungen.filter((a) => !h.ohneKi || !a.ki || h.ort.alleKi), h.typ); return [hilfekasten(null, h.ohneKi && !h.ort.alleKi ? el('p', { klasse: 'klein' }, TH.ohneKi + ' ', el('button', { type: 'button', klasse: 'textsprung', beiClick: () => tun.hilfeOrt({ alleKi: true }) }, TH.mitKiZeigen)) : null, alle.map((a) => anleitungszeile(a, h, tun)))]; };

function suchergebnis(h, tun) {
  const { treffer, nah } = sucheHilfe(h.hilfe, h.ort.suche, 12, h.typ);
  const zeile = (s) => karte(s.titel, s.art, () => tun.hilfeZu(s.ziel, s.zeile ? s.titel : s.ueber || null, h.ort.suche));
  return treffer.length ? [el('p', { klasse: 'klein', role: 'status' }, TH.treffer(treffer.length)), treffer.map(zeile)] : [el('p', { role: 'status' }, TH.keinTreffer(h.ort.suche.trim())), nah.map(zeile)];
}

function suchzeile(h, tun) {
  const f = el('input', { type: 'search', id: 'hilfesuche', placeholder: TH.suchen, 'aria-label': TH.suchen, autocomplete: 'off', value: h.ort.suche, beiInput: () => tun.hilfeSuche(f.value) });
  return f;
}
// Die Anleitungen haben einen eigenen Bereich, deshalb stehen sie hier nicht noch einmal als Kapitel.
const zumLesen = (hilfe) => hilfe.kapitel.filter((k) => k.id !== 'k-anleitungen');
export const handbuchliste = (h, tun) => (h.ort.suche.trim() ? suchergebnis(h, tun) : [
  hilfekasten(T('kapitel'), el('div', { klasse: 'reihe eng' }, passendZuerst(zumLesen(h.hilfe), h.typ).map((k) => knopf(k.titel, () => tun.hilfeZu(k.id), '', { id: 'hilfe-' + k.id })))),
  hilfekasten(TH.nachschlagen, el('div', { klasse: 'reihe eng' }, [...TH.nachschlagewerke.slice(0, 3).map((n) => [W(n), () => tun.hilfeOrt(n === 'Ablaufschema' ? { bereich: 'ablaeufe', suche: '' } : { nach: n }), n]), [T('tastenkuerzel'), () => { tun.hilfeWeg(); tun.zeigeSeite('tasten'); }, 'Tastenkürzel'], [TH.farben, () => tun.hilfeZu('k-farben'), 'Farben'], ...TH.nachschlagewerke.slice(3).map((n) => [W(n), () => tun.hilfeOrt({ nach: n }), n])].map(([n, tu, id]) => knopf(n, tu, '', { id: 'nach-' + id })))),
  hilfekasten(TH.pruefen, el('p', {}, T('app-sieht-nach')), el('div', {}, knopf(TH.pruefen, tun.dateiPruefen, '', { id: 'dateipruefen' }))), fundfeld(h.ort.funde)]).flat(2).filter(Boolean);

function kapitelseite(k, h, tun) {
  const alle = zumLesen(h.hilfe);
  const i = alle.indexOf(k);
  // Unter „Wohin mit der App und den Projekten?“ steht am Schluss, wo sie jetzt liegt.
  const ab = k.bloecke.findIndex((b) => b.id === 'k-ablegen');
  const danach = k.bloecke.findIndex((b, n) => n > ab && b.art === 'h3');
  const ende = ab < 0 ? -1 : danach < 0 ? k.bloecke.length : danach;
  const nachbar = (n, wort) => (alle[n] ? knopf(wort === '←' ? '← ' + alle[n].titel : alle[n].titel + ' →', () => tun.hilfeZu(alle[n].id), 'rahmen', { id: wort === '←' ? 'kapitelvor' : 'kapitelnach' }) : null);
  return [hilfekasten(null, k.bloecke.map((b, n) => [n === ende ? appLiegtHier() : null, block(b, n, k, tun)]), ende === k.bloecke.length ? appLiegtHier() : null), el('nav', { klasse: 'kapitelwechsel', 'aria-label': TH.alleKapitel }, nachbar(i - 1, '←'), nachbar(i + 1, '→'))];
}

const zurAnleitungsliste = (tun) => [T('zurueck-zu-den-anleitungen'), () => tun.hilfeOrt({ anleitung: null })];
const zumHandbuch = (tun) => [T('zurueck-zum-handbuch'), () => tun.hilfeOrt({ kapitel: null, nach: null })];

// Was die Seite gerade zeigt: Titel, Satz darunter, wohin es zurückgeht, Inhalt
function hilfeseite(h, tun) {
  const { ort, hilfe, seite } = h;
  if (ort.bereich === 'seite') return { satz: h.neben ? null : T('du-warst-gerade-bei', seite.titel), teile: dieseSeite(h, tun) };
  if (ort.bereich === 'ablaeufe') return nachschlagen('Ablaufschema', h, tun);
  if (ort.bereich === 'anleitungen') { const a = hilfe.anleitungen.find((x) => x.id === ort.anleitung); return a ? { titel: a.titel, zurueck: zurAnleitungsliste(tun), teile: anleitung(a, h, tun) } : { satz: T('anleitungen-schritt-fuer-schritt'), teile: anleitungsliste(h, tun) }; }
  if (ort.nach) return { breit: ort.nach === 'Datenmodell', ...nachschlagen(ort.nach, h, tun), zurueck: zumHandbuch(tun) };
  const k = hilfe.kapitel.find((x) => x.id === ort.kapitel);
  if (k && k.id === 'k-anleitungen') return { satz: T('anleitungen-schritt-fuer-schritt'), teile: anleitungsliste(h, tun) };
  return k ? { titel: k.titel, zurueck: zumHandbuch(tun), teile: kapitelseite(k, h, tun) } : { satz: T('zum-nachlesen'), teile: [el('div', { id: 'hilfeliste', klasse: 'stapel hilfestapel' }, handbuchliste(h, tun))] };
}

// Ein Kapitel zum Aufklappen. Der Text dazu steht nur im Handbuch.
function aufklappkapitel(hilfe, kapitel, id, bild) {
  const k = hilfe.kapitel.find((x) => x.id === kapitel);
  return k ? el('details', { klasse: 'dialoghilfe', id }, el('summary', {}, symbol(bild, 20), k.titel), k.bloecke.map((b, i) => block(b, i, k, null))) : null;
}
// Der Datenschutz steht in jedem Bereich der Hilfe ganz oben.
const datenschutz = (hilfe) => aufklappkapitel(hilfe, 'k-datenschutz', 'datenschutz', 'schloss');

// Die Lizenz steht in jedem Bereich der Hilfe ganz unten, darunter die Hinweise zur Haftung. Beides kommt aus dem Handbuch.
function lizenz(hilfe, tun) {
  const k = hilfe.kapitel.find((x) => x.id === 'k-lizenz');
  return k ? el('section', { klasse: 'karte innen stapel eng', id: 'lizenz' }, el('h2', {}, k.titel), k.bloecke.map((b, i) => block(b, i, k, tun)), aufklappkapitel(hilfe, 'k-hinweise', 'hinweise', 'info')) : null;
}

// Diese Teile wären am Rand unlesbar.
export const istBreit = (ort) => ort.bereich === 'ablaeufe' || (ort.bereich === 'handbuch' && ort.nach === 'Datenmodell');

// h: { hilfe, ort, seite, haken(id), ohneKi, geschuetzt, zeigFehlt, neben, passt }. neben: ob sie gerade rechts steht. passt: ob das Fenster dafür reicht
export function ansichtHilfe(h, tun) {
  const { ort } = h;
  const q = hilfeseite(h, tun);
  const zurueck = ort.von ? ['← ' + TH.zurueckTreffer(ort.von), () => tun.hilfeOrt({ bereich: 'handbuch', anleitung: null, kapitel: null, nach: null, suche: ort.von }), 'zutreffern'] : q.zurueck && [...q.zurueck, 'hilfezurueck'];
  const schliessen = knopf(T('schliessen-kreuz'), tun.hilfeAus, h.neben ? '' : 'gross', { id: 'hilfezu', 'aria-label': TH.schliessen });
  const zurueckknopf = zurueck && knopf(zurueck[0], zurueck[1], h.neben ? '' : 'gross', { id: zurueck[2] });
  const titel = el('h1', { id: 'hilfetitel', tabindex: '-1' }, q.titel || TH.titel);
  const satz = q.satz ? el('p', { klasse: 'neben', id: 'hilfesatz' }, q.satz) : null;
  // Aus der vollen Breite geht es zurück an den Rand, wenn dort Platz ist.
  const anRand = ort.bereich === 'ablaeufe' && h.passt && (h.ablaufda || !h.vomAblauf) ? knopf('← ' + (h.vomAblauf ? T('zurueck-zum-ablauf') : TH.zurueckHilfe), tun.hilfeAnRand, 'gross', { id: 'hilfeanrand' }) : null;
  return el('div', { klasse: 'ablaufseite hilfeseite' + (q.breit ? ' breiteseite' : '') }, h.fuehrt && h.ablaufda ? knopf('← ' + T('fuehrung-zurueck'), tun.hilfeAus, '', { id: 'zurfuehrung' }) : null,
    h.neben ? el('div', { klasse: 'seitenkopf' }, el('div', { klasse: 'hilfekopf' }, zurueckknopf || titel, schliessen), zurueckknopf ? titel : null, satz)
      : el('div', { klasse: 'seitenkopf' }, titel, satz, el('div', { klasse: 'reihe' }, zurueckknopf || [anRand, schliessen])),
    zurueck ? null : datenschutz(h.hilfe),
    zurueck ? null : el('div', { klasse: 'reihe hilfewahl' }, el('div', { klasse: 'umschalter werkzeugleiste', role: 'group', 'aria-label': T('bereich') }, TH.bereiche.map(([w, n]) => el('button', { type: 'button', id: 'hilfe-' + w, 'aria-pressed': String(ort.bereich === w), beiClick: () => tun.hilfeOrt({ bereich: w, anleitung: null, kapitel: null, nach: null, suche: '' }) }, n))), suchzeile(h, tun)),
    q.teile.flat(5).filter((x) => x !== null && x !== undefined && x !== false), zurueck ? null : lizenz(h.hilfe, tun));
}

// Lösung zu einer Meldung, direkt im Dialog aufklappbar. Dahinter ist alles andere gesperrt, deshalb kein Sprung.
export const dialoghilfe = (zeile) => (zeile ? el('details', { klasse: 'dialoghilfe' }, el('summary', {}, symbol('info', 20), TH.wasTun), el('p', {}, inZeile(zeile.tun, null))) : null);
export const kapitelImDialog = (k, wort) => el('details', { klasse: 'dialoghilfe' }, el('summary', {}, symbol('info', 20), wort || TH.mehr), k.bloecke.map((b, i) => block(b, i, { id: 'dialog' }, null)));

// Das Info-Zeichen, das eine Stelle der Hilfe öffnet
export const hilfezeichen = (ziel, name, tun, zeile = null) => el('button', { type: 'button', klasse: 'infozeichen', id: 'hilfezeichen-' + ziel, 'aria-label': TH.titel + ': ' + name, title: TH.titel + ': ' + name, beiClick: () => tun.hilfeZu(ziel, zeile) }, symbol('info', 22));
export const hilfelink = (ziel, wort, tun, zeile = null) => el('button', { type: 'button', klasse: 'textsprung hilfelink', beiClick: () => tun.hilfeZu(ziel, zeile) }, wort || TH.dazu);
export const zeilenId = (hilfe, text) => { const z = klemmzeilen(hilfe).find((x) => x.was === text.replace(/[.\s]+$/, '')); return z ? z.id : null; };
