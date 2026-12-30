// Die Führung am Rand: groß, was jetzt zu tun ist. Sie liest den nächsten Schritt und die offene Seite, mehr nicht.
import { T } from '../logik/sprache.mjs';
import { el, knopf } from './bau.mjs';
import { eintragMit, reiterZu } from '../logik/eintraege.mjs';
import { istPm } from '../logik/projekt.mjs';
import { naechsterSchritt } from '../logik/weg.mjs';
import { faelligeTests } from '../logik/schleife.mjs';
import { griffkarte, griffnummer, punktkarte, schrittkarte } from '../logik/fuehrung.mjs';
import { istAmZiel, wartendeAntwort, wartetAmPunkt, wegschild } from './weg.mjs';
import { fuehrungsbild } from './fuehrungsbilder.mjs';

const zuSehen = (x) => !!x && x.getClientRects().length > 0;
const stelleIn = (raum, wahl) => [...raum.querySelectorAll(wahl)].find(zuSehen) || null;

const knopfname = (k) => k.textContent.replace(/[→←]/g, '').trim();

// Was dazwischenkommen kann. Der Text steht schon in der Meldung.
const STOERUNGEN = '#pmfehler, #nichtkopiert, #alteantwort, .passtnicht, #feldleer, #eigenerprompt, #codestattbericht, #spaeteantwort, #ohneaussage, #berichtefehlen, #istfehltkarte, #pfadfehlt, #codefehlt, #nochnoetig, .fehltkarte, .offenkarte[role="status"], #erstentwuerfe';
const zweiSaetze = (text) => (text.replace(/\s+/g, ' ').trim().match(/^(?:.+?[.!?:“](?=\s|$)\s*){1,2}/u) || [text])[0].trim();
function stoertext(x) {
  const kopf = x.querySelector('h2, b');
  const titel = (kopf || x).textContent.trim();
  const p = [...x.querySelectorAll('p')].map((y) => y.textContent.trim()).find((t) => t && t !== titel) || '';
  // Steht alles in einem Stück da, wird der erste Satz groß.
  const [erster, ...rest] = titel.match(/.+?[.!?](?=\s|$)\s*/g) || [titel];
  const text = (rest.join('') + ' ' + p).trim();
  // Hilft ein Knopf in der Meldung weiter, nennt der zweite Satz ihn.
  const k = [...x.querySelectorAll('.knopf.blau, .knopf.weiter')].find(zuSehen);
  return { name: 'stoerung', bild: null, titel: erster.trim(), satz: k ? ((text.match(/^.+?[.!?](?=\s|$)/) || [''])[0] + ' ' + T('fuehrung-druck-gleich', knopfname(k))).trim() : zweiSaetze(text) };
}

// Bei „Projektmanagement“ liegt der Schritt oft auf einer eigenen Seite. Steht sie gerade da?
function pmAmZiel(daten, n, zustand) {
  if (zustand.ablage) return false;
  const { reiter, teil, stufe, wahl } = zustand;
  const s = (reiter === 'Vorgaben' ? teil : stufe[reiter]) === 'pm' ? zustand.pmseite : null;
  const holt = (art) => !!s && s.wo === 'uebergabe' && s.art === art;
  // Auf der ersten Seite kann der Nutzer statt zu schreiben gleich seine Unterlagen holen lassen.
  if (n.ziel === 'punkt' && holt('stand')) return true;
  switch (n.ziel) {
    case 'standholen': return holt('stand');
    case 'abgleich': return holt('neues');
    case 'gefunden': return !!s && ['gefunden', 'neues'].includes(s.wo);
    case 'pmplan': return holt('plan') || (!!s && s.wo === 'plan');
    case 'plan': return reiter === 'Plan' && !stufe.Plan;
    case 'ergebnisse': return reiter === 'Termine' && stufe.Termine === 'ergebnisse' && wahl.Termine === n.id;
    case 'pmetappe': return reiter === 'Plan' && !stufe.Plan && wahl.Plan === n.id;
    case 'abschluss': return reiter === 'Vorgaben' && teil === 'abschluss';
    case 'eintrag': { const e = eintragMit(daten, n.id); return !!e && reiter === reiterZu(e.art) && !stufe[reiter] && wahl[reiter] === n.id; }
    default: return false;
  }
}

// Wohin „Zeig mir, wo“ führt, wenn auf der Seite kein orangefarbener Knopf steht
const ZEIGSTELLEN = { plan: '#planfrei, .offenstelle, #start-plan, #selbstanlegen, #neueetappe', pmplan: '#planuebernehmen, #holen', entwuerfe: '#start-entwurf, #bildwahl', durchgang: '.offenstelle', aenderungen: '#eintragsliste', abschluss: '#projektabschliessen', ergebnisse: 'main textarea, main input, main button', ausgabe: '#holen' };
function stelleZu(n, inhalt) {
  const wahl = { tests: '#testsstarten, ' + (n.karte === 'testdazu' ? '#testdazu-' + n.id + ', ' : '') + '#gruppe-tests-' + n.id, beheben: '#testauf-' + n.id + ', #einzelheiten', etappe: '#abnehmen:not([aria-disabled="true"]), input[id^="schritt-"]:not(:checked), #einzelheiten, #etappe-' + n.id, pmetappe: (n.zuende ? '#etappezu, ' : '') + '#gruppe-' + n.id, eintrag: '.detailkopf .umschalter, #gruppe-' + n.id + ', #karte-' + n.id + ', #zeile-' + n.id + ', #einzelheiten' }[n.ziel] || ZEIGSTELLEN[n.ziel];
  return wahl ? wahl.split(', ').map((w) => stelleIn(inhalt, w)).find(Boolean) || null : null;
}

// Alles, was die Karte braucht. punkt: der Punkt, an dem gerade geschrieben wird. geholt(kennung): hat der Nutzer „Eingefügt, weiter“ gedrückt?
export function fuehrungslage(daten, zustand, inhalt, { punkt = null, geholt = () => false, gespeichert = '', ungespeichert = '' } = {}) {
  const n = naechsterSchritt(daten, wartendeAntwort(zustand, daten));
  const lage = (karte, mehr = {}) => ({ n, karte, griff: griffnummer(karte.name), schild: wegschild(daten, zustand), stelle: null, art: 'zeig', kennung: '', ...mehr });
  // Ist sonst nichts zu tun, kommt zuerst das Speichern. Sonst schließt jemand das Fenster und verliert etwas.
  const warnt = gespeichert || (n.ruhig || n.fertig ? ungespeichert : '');
  const speichern = warnt ? stelleIn(document, '#jetztSpeichern') : null;
  const [sichern, sichernSatz] = speichern && !gespeichert ? [T('fuehrung-sichern'), T('fuehrung-sichern-satz', knopfname(speichern))] : [];
  if (sichern) return lage({ name: 'stoerung', bild: null, titel: sichern, satz: sichernSatz }, { stelle: speichern, stoert: true, sichern: true });
  if (warnt) { const [erster, ...rest] = warnt.match(/.+?[.!?](?=\s|$)\s*/g) || [warnt]; return lage({ name: 'stoerung', bild: null, titel: erster.trim(), satz: speichern ? ((rest[0] || '').trim() + ' ' + T('fuehrung-druck-gleich', knopfname(speichern))).trim() : zweiSaetze(rest.join('')) }, { stelle: speichern || stelleIn(document, '.warnleiste'), stoert: true, sichern: true }); }
  const amZiel = !!punkt || istAmZiel(daten, zustand) || wartetAmPunkt(zustand, n) || (istPm(daten) && pmAmZiel(daten, n, zustand));
  if (!amZiel) return lage(schrittkarte(daten, n), { art: 'weiter' });
  const x = stelleIn(inhalt, STOERUNGEN);
  if (x) return lage(stoertext(x), { stelle: x, stoert: true });
  const orange = stelleIn(inhalt, '.knopf.weiter:not([aria-disabled="true"], .gesperrt)');
  const rahmen = stelleIn(inhalt, '[data-griff]');
  if (rahmen) {
    const { griff, wer } = rahmen.dataset;
    const nr = griffnummer(griff);
    const fremd = nr === 1 && stelleIn(inhalt, '#fremdhinweis');
    if (fremd) return lage(griffkarte('fremd'), { stelle: fremd, griff: 1 });
    if (nr === 1) return lage(griffkarte(griff), { stelle: griff === 'suche' ? stelleIn(inhalt, '.suchteil') : griff === 'pfad' ? stelleIn(inhalt, '#ordnerpfad') : orange || stelleIn(rahmen, '#holen') });
    const danach = stelleIn(rahmen, '.danachkasten') || rahmen;
    const text = stelleIn(danach, 'textarea');
    const voll = !!text && !!text.value.trim();
    if (!voll && !geholt(rahmen.dataset.geholt)) return lage(griffkarte(griff), { art: 'eingefuegt', kennung: rahmen.dataset.geholt, stelle: danach });
    if (voll) return lage(griffkarte('antwortda'), { stelle: stelleIn(danach, '.knopf.weiter, .knopf.blau:not(#antwortdatei)') || text, nenne: true });
    const agent = wer === 'agent';
    return lage(griffkarte(stelleIn(danach, '.bildfeld') ? 'antwortbilder' : agent && !text ? 'antwortdatei' : 'antwort'), { stelle: agent && !text ? stelleIn(danach, '#antwortdatei, .knopf.blau') || danach : text || danach });
  }
  const seite = [['#laeuftschon', 'laeuftschon'], ['#codefeld', 'code'], ['#istgeoeffnet', 'oeffnen'], ['#neuebilder', 'bildnamen'], ['#istan', 'istfeld'], ['#testgut', 'einzeltest']].map(([wo, name]) => [stelleIn(inhalt, wo), name]).find(([y]) => y);
  if (seite) return lage(griffkarte(seite[1]), { stelle: seite[1] === 'einzeltest' ? stelleIn(inhalt, '#testschritt') : seite[1] === 'istfeld' ? stelleIn(inhalt, '#testschritt textarea') || seite[0] : seite[0], nenne: seite[1] === 'bildnamen', wortVon: stelleIn(inhalt, '#bilderspeichern') });
  if (punkt || n.ziel === 'punkt') { const feld = stelleIn(inhalt, '#haupttext'); return lage(punktkarte(daten, punkt || n.id), { stelle: feld && !feld.value.trim() ? feld : orange || feld, nenne: true, wortVon: orange || stelleIn(inhalt, '#punktweiter') }); }
  // Ohne den Durchgang der KI stehen die Tests in einer Liste.
  const test = n.ziel === 'tests' && faelligeTests(daten, n.id)[0];
  if (test) { const auf = stelleIn(inhalt, '#gut-' + test.eintrag_id); const zeile = stelleIn(inhalt, auf ? '#karte-' + test.eintrag_id : '#testauf-' + test.eintrag_id); if (zeile) return lage(griffkarte(auf ? 'einzeltest' : 'testliste'), { stelle: zeile }); }
  // Nach einem Termin geht „Fertig“ erst, wenn etwas festgehalten ist.
  const dazu = n.ziel === 'ergebnisse' && !stelleIn(inhalt, '.ergebniszeile') && stelleIn(inhalt, '#ergebnisdazu');
  if (dazu) return lage(griffkarte('ergebnis', [knopfname(dazu)]), { stelle: stelleIn(inhalt, '#ergebnis-titel') || dazu });
  // Was die KI in den Unterlagen gefunden hat: immer das oberste, das noch offen ist
  const fund = ['gefunden', 'abgleich'].includes(n.ziel) && stelleIn(inhalt, '.unklarkarte, [id^="stimmt-"], [id^="dasselbeja-"], [id^="fundja-"]');
  if (fund) return lage(griffkarte(fund.matches('.unklarkarte') ? 'unklar' : { stimmt: 'widerspruch', dasselbeja: 'dasselbe', fundja: 'fund' }[fund.id.split('-')[0]], [knopfname(fund)]), { stelle: fund.closest('[id^="fund-"], .angabenpaar, .eintragszeile') || fund });
  // Ein offener Vorschlag geht vor. Erst danach führt „Weiter“ zum nächsten.
  const wahl = (n.ziel === 'durchgang' || n.fragen) && stelleIn(inhalt, '.offenstelle:not(.entschieden)');
  if (wahl) return lage(griffkarte('vorschlag'), { stelle: wahl });
  const waehle = n.ziel === 'schleife' && stelleIn(inhalt, '[id^="wahl-"]');
  if (waehle) return lage(griffkarte('entscheidung'), { stelle: waehle.parentElement });
  const stelle = orange || stelleZu(n, inhalt);
  return lage(schrittkarte(daten, n), stelle ? { stelle, nenne: true } : { art: 'weiter' });
}

// Der Name des Knopfs auf der Seite, damit man ihn wiederfindet. Mehr als zwei Sätze stehen nie da.
const ERST_TUN = ['punkt', 'bildnamen', 'bilder', 'ganzestesten', 'freigeben', 'planda', 'gefunden', 'antwortda'];
const satzzahl = (text) => (text.match(/[.!?](?=\s|$|“)/g) || []).length;
function mitKnopfnamen(l) {
  const k = l.wortVon || l.stelle;
  const name = l.nenne && k && k.matches('button') ? knopfname(k) : '';
  return !name || satzzahl(l.karte.satz) > 1 || l.karte.satz.includes('„') || l.karte.satz.includes('“') ? l.karte.satz : (l.karte.satz + ' ' + T(ERST_TUN.includes(l.karte.name) ? 'fuehrung-druck' : 'fuehrung-druck-gleich', name)).trim();
}

// Was der eine Knopf tut. orange ist er nur, wenn der Schritt auf einer anderen Seite liegt.
export function fuehrungsknopf(l, zustand) {
  if (l.art === 'eingefuegt') return { art: 'eingefuegt', text: T('fuehrung-eingefuegt'), orange: false };
  if (l.art === 'zeig') return { art: 'zeig', text: T('fuehrung-zeig'), orange: false };
  if (l.n.fertig) return zustand.reiter === 'Änderungen' && !zustand.ablage ? null : { art: 'weiter', text: T('zu-den-aenderungen') + ' →', orange: false };
  if (l.karte.name === 'pmgeschafft') return null;
  if (l.n.ruhig) return { art: 'weiter', text: T(l.n.ziel === 'eintrag' ? 'fuehrung-termin' : 'fuehrung-etappe') + ' →', orange: false };
  return { art: 'weiter', text: l.n.knopf + ' →', orange: true };
}

// Was zu sehen ist, als einfache Werte. Gleich heißt: nichts neu zeichnen.
export function fuehrungsbildschirm(l, zustand) {
  const { karte, n } = l;
  return { name: karte.name, schild: l.schild, titel: karte.titel, satz: mitKnopfnamen(l), bild: karte.bild, tag: n.tag || '', griff: l.griff, knopf: fuehrungsknopf(l, zustand), stoert: !!l.stoert, ueberspringen: n.ueberspringen || null, hinweise: n.hinweise.map((h) => [h.text, h.knopf]) };
}

export function ansichtFuehrung(b, l, tun, { streifen = false, auf = false } = {}) {
  const titel = el(streifen ? 'h2' : 'h1', { id: 'fuehrungstitel', tabindex: '-1', klasse: 'fuehrungstitel' }, b.titel);
  const k = b.knopf && knopf(b.knopf.text, () => tun.fuehrungstat(), (b.knopf.orange ? 'weiter ' : '') + 'hoch gross', { id: 'fuehrungsknopf', 'data-art': b.knopf.art });
  const dazu = [b.ueberspringen ? el('p', { klasse: 'klein' }, knopf(T('diesen-schritt-ueberspringen'), () => tun.ueberspringe(b.ueberspringen), 'verweis', { id: 'schrittweg-fuehrung' })) : null,
    l.n.hinweise.map((h) => el('p', { klasse: 'klein naechsterhinweis' }, h.text + ' ', knopf(h.knopf, () => tun.geheZiel(h.ziel, h.id), 'verweis')))];
  const balken = b.griff ? el('div', { klasse: 'fuehrungsbalken', role: 'img', 'aria-label': T('fuehrung-griff', b.griff) }, [1, 2, 3].map((i) => el('span', { 'data-stand': i < b.griff ? 'fertig' : i === b.griff ? 'jetzt' : 'offen' }))) : null;
  const bild = b.bild ? el('div', { klasse: 'fuehrungsrahmen' }, fuehrungsbild(b.bild, b.tag)) : null;
  const satz = b.satz ? el('p', { klasse: 'fuehrungssatz' }, b.satz) : null;
  const fuss = el('div', { klasse: 'fuehrungsfuss' }, knopf(T('fuehrung-klemmt'), () => tun.fuehrungKlemmt(), '', { id: 'fuehrungklemmt' }), knopf(T('fuehrung-aus'), () => tun.fuehrungUm(), '', { id: 'fuehrungaus' }));
  const schild = b.schild ? el('span', { klasse: 'fuehrungsschild' }, b.schild) : null;
  const rahmen = { id: 'fuehrung', 'data-karte': b.name, 'data-griffnr': b.griff || null };
  if (!streifen) return el('div', { klasse: 'fuehrung' + (b.stoert ? ' stoert' : ''), ...rahmen }, schild, titel, balken, bild, satz, k, dazu, fuss);
  return el('section', { klasse: 'fuehrung streifen' + (b.stoert ? ' stoert' : ''), 'aria-label': T('fuehrung-titel'), ...rahmen }, el('div', { klasse: 'streifenkopf' }, el('div', { klasse: 'luecke' }, schild, titel, balken), k),
    el('details', { klasse: 'klapptnicht', id: 'fuehrungmehr', open: auf, beiToggle: (e) => tun.fuehrungKlappt(e.target.open) }, el('summary', { klasse: 'knopf' }, T('fuehrung-mehr')), bild, satz, dazu, fuss));
}
