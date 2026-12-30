// Liest den Etappenbericht der KI, deutsch und englisch. Reine Logik, am Projekt ändert sich hier nichts.
// Grundsatz wie überall: großzügig lesen, nichts still wegwerfen. Was sich nicht zuordnen lässt, steht in „unklar“, Vorschläge in „vorschlaege“.
import { SOLLZUSTAND, TESTABLAUF, glatt, istNurDu, ohneNurDu } from './austausch.mjs';
import { eintragMit, rundeGilt, zusatzMit } from './eintraege.mjs';
import { DEIN_TEST, TECHNIK, begonnen, etappenNummer, etappenVon, rundenVon } from './plan.mjs';
import { T } from './sprache.mjs';
import { ausgegebenIn } from './lesbar.mjs';

const BERICHTSKOPF = /COCKPIT-(?:ETAPPENBERICHT|STAGE-REPORT)/i;
const BERICHTSENDE = /^[\s#*_>`-]*(?:ENDE\s+DES\s+ETAPPENBERICHTS|END\s+OF\s+(?:THE\s+)?STAGE\s+REPORT)/i;
const BERICHTSMUSTER = /Was jetzt anders ist \| Geplant war: \.\.\.|What is different now \| Planned was: \.\.\./;
// Überschrift, Teil. Die Reihenfolge zählt.
const BERICHTSTEILE = [
  [/^(?:deine\s+|offene\s+)?(?:Frage|Fragen|Question|Questions)$/i, 'fragen'],
  [/^(?:Anders\s+gebaut|Built\s+differently)$/i, 'anders'],
  [/^(?:Selbst\s+entschieden|Decided\s+(?:by\s+)?myself)$/i, 'entschieden'],
  [/^(?:Aus\s+(?:deiner|der)\s+Rückgabe|From\s+(?:your|the)\s+feedback)$/i, 'rueckgabe'],
  [/^Tests?$/i, 'tests'],
  [/^(?:.*(?:Vorschl[aä]g|Ideen|Verbesserung).*|.*(?:Suggestion|Idea|Improvement).*)$/i, 'vorschlaege'],
];
const LEER = /^(?:(?:keine?|none|no)(?:\s+(?:Abweichungen|Änderungen|Fragen|Entscheidungen|Tests|deviations|changes|questions|decisions|tests))?|nichts|nothing|-|–)[.!]?$/i;
const ohneFett = (x) => x.replace(/\*\*|__/g, '');
const punktVorn = /^\s*(?:[-*•+]\s+|\d{1,2}[.)]\s+)/;
const felder = (x) => x.split('|').map((y) => y.trim());
const feldwert = (liste, muster) => { const i = liste.findIndex((x) => muster.test(x)); return i < 0 ? null : liste.splice(i, 1)[0].replace(muster, '').trim(); };
const GEPLANT = /^(?:Geplant(?:\s+war)?|Planned(?:\s+was)?|What\s+was\s+planned)\s*:\s*/i;
const GRUND = /^(?:Grund|Reason)\s*:\s*/i;
// Das Ergebnis steht vorn im Feld, danach höchstens ein Grund: „nicht bestanden (Daten weg)“. „Bestanden werden alle“ ist keins.
const ERGEBNISFELD = /^\W*(?:(?:Ergebnis|Result)\W+)?(nicht\s+bestanden|nicht\s+getestet|not\s+passed|not\s+tested|not\s+run|fehlgeschlagen|gescheitert|durchgefallen|failed|fail|bestanden|passed|pass)(?=\s*(?:$|[^\s\wäöüß]))\W*(.*)$/i;
const ergebnisAus = (x) => { const [, wort, grund] = x.match(ERGEBNISFELD); const w = wort.toLowerCase().replace(/\s+/g, ' '); return { wort: ['bestanden', 'passed', 'pass'].includes(w) ? 'bestanden' : ['nicht getestet', 'not tested', 'not run'].includes(w) ? 'nicht getestet' : 'nicht', grund: grund.replace(/^\s+|[\s)\]]+$/g, '') }; };
const FELDANFANG = /^(?:Empfehlung|Recommendation|Weg|Option|Grund|Reason|Geplant|Planned|What\s+was\s+planned|Etappe|Stage|Testablauf|Soll-Zustand|Steps|Expected)[\s\w]{0,8}:/i;

// Jeder Eintrag eine Zeile. Tiefer eingerückte Punkte und Zeilen wie „Grund: …“ gehören zum Eintrag darüber, umgebrochene Zeilen zum Text davor.
function berichtszeilen(zeilen) {
  const aus = [];
  let tiefe = 0;
  for (const roh of zeilen) {
    if (!roh.trim()) continue;
    const vorn = roh.replace(/\t/g, '    ').search(/\S/);
    const punkt = punktVorn.test(roh);
    const text = ohneFett(roh.replace(punktVorn, '')).trim().replace(/^`(\[[^\]`]+\])`/, '$1');
    if (!text || LEER.test(text)) continue;
    const letzter = aus.at(-1);
    if (!letzter || (punkt && vorn <= tiefe + 1 && !FELDANFANG.test(text))) { aus.push({ text, unter: [] }); tiefe = vorn; continue; }
    const davor = letzter.unter.length ? letzter.unter.at(-1) : letzter.text;
    // Ein ganzer Satz ohne Striche ist zu Ende. Sonst ist die Zeile nur umgebrochen.
    if (punkt || FELDANFANG.test(text) || (!davor.includes('|') && !text.includes('|') && /[.!?]$/.test(davor))) letzter.unter.push(text);
    else if (letzter.unter.length) letzter.unter[letzter.unter.length - 1] += ' ' + text; else letzter.text += ' ' + text;
  }
  return aus;
}

// Steht der Bericht mehrmals im Text, gilt der letzte vollständige. Muster aus dem eigenen Prompt zählen nicht als Bericht.
function schneideBericht(roh, KOPF, ENDE, MUSTER) {
  const alle = String(roh).normalize('NFC').replace(/\r/g, '').split('\n');
  const anfaenge = alle.flatMap((z, i) => (KOPF.test(z) ? [i] : []));
  const stuecke = (anfaenge.length ? anfaenge : [-1]).map((kopf, n, l) => { const bis = l[n + 1] ?? alle.length; const schluss = alle.findIndex((z, i) => i > kopf && i < bis && ENDE.test(z)); return { kopf, schluss, zeilen: alle.slice(kopf + 1, schluss < 0 ? bis : schluss) }; });
  const echte = stuecke.filter((s) => !MUSTER.test(s.zeilen.join('\n')));
  const wahl = echte.length ? echte.filter((s) => s.schluss >= 0).pop() || echte.at(-1) : stuecke.at(-1);
  return { ...wahl, istMuster: !echte.length, mehrere: echte.filter((s) => s.schluss >= 0).length > 1 };
}

// Welche ausgegebene Sache ist gemeint? Widersprechen sich Nummer und Titel, gilt keine von beiden.
function zuordnen(ausgegeben, nummer, titel) {
  const alle = [...ausgegeben.values()];
  const mitTitel = (t) => { const l = glatt(t) ? alle.filter((x) => glatt(x.titel) === glatt(t)) : []; return l.length === 1 ? l[0] : null; };
  const zu = ausgegeben.get(nummer) || null;
  if (zu && glatt(zu.titel) === glatt(titel)) return zu;
  // „2 Spalten ergänzen“: Die Zahl gehört zum Titel.
  const ganz = mitTitel([nummer, titel].filter((x) => x !== null).join(' '));
  if (ganz) return ganz;
  return mitTitel(titel) ? null : zu;
}

function frageAusBericht({ text, unter }) {
  const [frage, ...rest] = felder(text);
  const f = { text: frage.replace(/^\[[^\]]*\]\s*/, ''), worum: '', empfehlung: null, wege: [], grund: '', nurNutzer: false };
  let letztes = null;
  const zeilen = [...rest, ...unter];
  for (const z of zeilen) {
    const m = z.match(/^(Empfehlung|Recommendation|Weg|Option|Grund|Reason)\s*\d*\s*:\s*(.*)$/i);
    const art = m && { e: 'empfehlung', w: 'weg', o: 'weg', g: 'grund' }[m[1][0].toLowerCase()] || (m && (/^rec/i.test(m[1]) ? 'empfehlung' : 'grund'));
    if (m) { letztes = art; if (art === 'weg') f.wege.push(m[2]); else f[art] = [f[art], m[2]].filter(Boolean).join(' '); continue; }
    if (letztes === 'weg') f.wege[f.wege.length - 1] += ' ' + z;
    else if (letztes) f[letztes] += ' ' + z;
    else f.worum = [f.worum, z].filter(Boolean).join(' ');
  }
  if (f.empfehlung && !f.wege.length && istNurDu(f.empfehlung)) { f.grund = [ohneNurDu(f.empfehlung), f.grund].filter(Boolean).join(' '); f.empfehlung = null; f.nurNutzer = true; }
  // Mehr als zwei weitere Wege zeigt die App nicht als Knopf. Verloren gehen sie nicht.
  if (f.wege.length > 2) f.grund = [f.grund, ...f.wege.splice(2)].filter(Boolean).join(' · ');
  return f;
}

function meldungAus({ text, unter }, mitPlan) {
  const [titel, ...teile] = [...felder(text), ...unter.flatMap(felder)].filter(Boolean);
  const geplant = mitPlan ? feldwert(teile, GEPLANT) ?? '' : '';
  const grund = feldwert(teile, GRUND);
  // Ohne Beschriftung gilt die Reihenfolge der Vorlage.
  const g = mitPlan && !geplant && teile.length > (grund === null ? 1 : 0) ? teile.shift() : geplant;
  return { text: titel, geplant: g, grund: [grund, ...teile].filter(Boolean).join(' ') };
}

function rueckgabeAus({ text, unter }) {
  const m = text.match(/^\[\s*([^\]]+?)\s*\]\s*:?\s*(?:(?:Nummer|Number|Nr\.?|No\.?|#)?\s*\(?(\d+)\)?\s*[.:)–-]?\s*)?(.*)$/i);
  if (!m) return null;
  const wort = m[1].toLowerCase().replace(/\s+/g, ' ');
  const ok = /^(erledigt|done|fertig|fixed|x|✓|✔)$/.test(wort) ? true : /^(nicht (geschafft|erledigt|möglich)|teilweise( (erledigt|geschafft))?|not (possible|done|fixed)|part(ly|ially)( (done|fixed))?)$/.test(wort) ? false : null;
  if (ok === null) return null;
  const [titel, ...rest] = felder(m[3]);
  return { ok, nummer: m[2] ? Number(m[2]) : null, titel, text: [...rest, ...unter].join(' ').replace(GRUND, '') };
}

function testAusBericht({ text, unter }) {
  const m = text.match(/^\[\s*([^\]]+?)\s*\]\s*:?\s*(.*)$/);
  const bereich = m && (/^(technik|technical|technisch)/i.test(m[1]) ? TECHNIK : /^(dein|your)\s+test/i.test(m[1]) ? DEIN_TEST : null);
  if (!bereich) return null;
  const [titel, ...teile] = [...felder(m[2]), ...unter.flatMap(felder)].filter(Boolean);
  if (!titel) return null;
  let [ergebnis, beleg, unsicher] = [null, '', false];
  // Nach der Vorlage steht das Ergebnis hinter Ablauf und Soll-Zustand. Auch dort kann „bestanden“ stehen.
  const kandidaten = teile.flatMap((x, n) => (ERGEBNISFELD.test(x) ? [n] : []));
  const i = kandidaten.includes(2) ? 2 : kandidaten[0] ?? -1;
  const widerspruch = i !== 2 && new Set(kandidaten.map((n) => ergebnisAus(teile[n]).wort)).size > 1;
  if (i >= 0) { const e = ergebnisAus(teile[i]); ergebnis = e.wort; beleg = [e.grund, ...teile.slice(i + 1)].filter(Boolean).join(' '); teile.length = i; }
  // Ein Ergebnis, das sich nicht lesen lässt, gilt nie als bestanden und wird genannt.
  else if (bereich === TECHNIK && teile.length > 2) { unsicher = true; beleg = teile.splice(2).join(' '); }
  if (widerspruch) { ergebnis = null; unsicher = true; }
  const ablauf = feldwert(teile, TESTABLAUF);
  const soll = feldwert(teile, SOLLZUSTAND);
  // Ein senkrechter Strich im Testablauf: Der letzte Teil ist der Soll-Zustand.
  if (ablauf === null && soll === null && teile.length > 2) teile.splice(0, teile.length - 1, teile.slice(0, -1).join(' | '));
  // Nur die KI meldet zu ihren eigenen Tests ein Ergebnis. Zu den Tests des Nutzers zählt keins.
  return { bereich, titel, vorgehen: ablauf ?? teile.shift() ?? null, erwartet: soll ?? (teile.join(' ') || null), ergebnis: bereich === TECHNIK ? ergebnis || 'nicht getestet' : null, beleg, ...(unsicher ? { unsicher } : {}) };
}

export function liesEtappenbericht(roh) {
  const { kopf, schluss, zeilen: alle, istMuster, mehrere } = schneideBericht(roh, BERICHTSKOPF, BERICHTSENDE, BERICHTSMUSTER);
  const erg = { format: kopf >= 0, ende: schluss >= 0, istMuster, mehrere, etappe: '', runde: null, version: '', stand: null, fragen: [], anders: [], entschieden: [], rueckgabe: [], tests: [], vorschlaege: [], unklar: [] };
  const zeilen = alle.filter((z) => !/^\s*(```|~~~)/.test(z));
  const teile = {};
  let teil = null;
  for (const z of zeilen) {
    const rein = z.replace(/^[\s#*_>]+|[\s*_:]+$/g, '');
    const istKopf = /^\s*#{1,6}\s/.test(z) || /^\s*\*\*[^*]+\*\*\s*:?\s*$/.test(z);
    const name = rein.replace(/^\d+\s*[.)]\s*/, '').replace(/\s*\([^)]*\)$/, '');
    // Ohne „##“ zählt nur eine Zeile, die genau so heißt wie ein Abschnitt.
    const t = istKopf ? BERICHTSTEILE.find(([r]) => r.test(name)) : /^\S/.test(z) && !punktVorn.test(z) && BERICHTSTEILE.slice(0, -1).find(([r]) => r.test(name));
    if (t) { teil = t[1]; teile[teil] = teile[teil] || []; continue; }
    if (istKopf && teil !== null) { teil = 'unklar'; (teile.unklar = teile.unklar || []).push(rein); continue; }
    if (teil) { teile[teil].push(z); continue; }
    const k = ohneFett(z).match(/^[\s#>-]*(Etappe|Stage|Runde|Round|Version|Stand|State|Status)\s*:\s*(.*?)\s*$/i);
    if (!k) { if (z.trim() && kopf >= 0) erg.unklar.push(z.trim()); continue; }
    const wert = k[2];
    if (/^(etappe|stage)$/i.test(k[1])) erg.etappe = wert;
    else if (/^(runde|round)$/i.test(k[1])) erg.runde = Number((wert.match(/\d+/) || [])[0]) || null;
    else if (/^version$/i.test(k[1])) erg.version = (wert.match(/\d+(?:\.\d+)+/) || [/\d/.test(wert) ? wert : ''])[0];
    else erg.stand = /^\W*(fertig|done|finished|complete)/i.test(wert) ? 'fertig' : /^\W*(angehalten|stopped|halted|paused)/i.test(wert) ? 'angehalten' : null;
  }
  const lies = (name) => berichtszeilen(teile[name] || []);
  const mitUnklar = (name, tu) => { for (const x of lies(name)) { const y = tu(x); if (y) erg[name].push(y); else erg.unklar.push([x.text, ...x.unter].join(' ')); } };
  mitUnklar('fragen', frageAusBericht);
  mitUnklar('anders', (x) => meldungAus(x, true));
  mitUnklar('entschieden', (x) => meldungAus(x, false));
  mitUnklar('rueckgabe', rueckgabeAus);
  mitUnklar('tests', testAusBericht);
  for (const t of erg.tests.filter((x) => x.unsicher)) erg.unklar.push(T('ergebnis-nicht-lesbar', t.titel, t.beleg));
  erg.vorschlaege = lies('vorschlaege').map((x) => [x.text, ...x.unter].join(' '));
  erg.unklar.push(...lies('unklar').map((x) => [x.text, ...x.unter].join(' ')));
  return erg;
}

const ohneEtappenwort = (x) => String(x).replace(/\s*\((?:Etappe|Stage)\s*\d+\)\s*$/i, '').replace(/^\s*(?:Etappe|Stage)\s+\d+\s*[:.–—-]?\s*/i, '').replace(/^\s*\d+(?:\s*[.):]|\s+[–—-])\s+/, '');
const gleicheEtappe = (a, b) => glatt(a) === glatt(b) || (!!glatt(ohneEtappenwort(a)) && glatt(ohneEtappenwort(a)) === glatt(ohneEtappenwort(b)));

// Gehört der Bericht zu der Runde, auf die die App wartet? runde: Zeile aus RUNDE
// grund: '' oder leer, eigener prompt, unbrauchbar, andere etappe, schon eingespielt, andere runde, unvollständig. Bei einem Grund wird nichts übernommen.
export function deuteEtappenbericht(daten, roh, runde) {
  const text = String(roh);
  const aus = (grund, mehr = {}) => ({ grund, bericht: null, eintraege: 0, neueTests: [], nichtUebernommen: [], ohneMeldung: [], ...mehr });
  if (!text.trim()) return aus('leer');
  const b = liesEtappenbericht(text);
  // Der Prompt enthält das Muster des Berichts. Daran ist er zu erkennen.
  if (b.istMuster) return aus('eigener prompt');
  const inhalt = b.fragen.length + b.anders.length + b.entschieden.length + b.rueckgabe.length + b.tests.length;
  if (!b.format && !(b.etappe && (b.stand || inhalt))) return aus('unbrauchbar');
  const etappe = eintragMit(daten, runde.etappe_id);
  // Heißt die Etappe inzwischen anders, gilt auch der Name, unter dem die KI sie bekommen hat.
  const damals = (((runde.abdruck || {}).etappen || {})[runde.etappe_id] || {}).titel;
  // Schon übernommen, auch aus einer früheren Etappe. gemeint: die Runde, zu der er gehört
  const derselbe = daten.RUNDE.find((r) => r !== runde && r.art === 'etappe' && r.eingespielt_am && String(r.antwort_roh || '').trim() === text.trim());
  if (derselbe) return aus('schon eingespielt', { bericht: b, gemeint: derselbe });
  if (b.etappe && etappe && !gleicheEtappe(b.etappe, etappe.titel) && !(damals && gleicheEtappe(b.etappe, damals))) return aus('andere etappe', { bericht: b });
  // Heißen zwei Etappen gleich, entscheidet die Nummer davor.
  const nr = Number((String(b.etappe).match(/^\s*(?:(?:Etappe|Stage)\s+)?(\d+)\s*[:.)–—-]/i) || String(b.etappe).match(/\((?:Etappe|Stage)\s*(\d+)\)\s*$/i) || [])[1]) || 0;
  if (nr && etappe && nr !== etappenNummer(daten, etappe) && etappenVon(daten).filter((e) => gleicheEtappe(e.titel, etappe.titel)).length > 1) return aus('andere etappe', { bericht: b });
  const frueher = rundenVon(daten, runde.etappe_id).filter((r) => r !== runde && r.eingespielt_am);
  const schonDa = frueher.find((r) => r.nummer === b.runde);
  if (schonDa) return aus('schon eingespielt', { bericht: b, gemeint: schonDa });
  if (b.runde && b.runde !== runde.nummer) return aus('andere runde', { bericht: b });
  if ((!b.etappe && !b.runde) || !b.ende || !b.stand || (b.stand === 'angehalten' && !b.fragen.length)) return aus('unvollständig', { bericht: b });
  const ausgegeben = new Map(ausgegebenIn(runde).filter((x) => x.nr).map((x) => [x.nr, x]));
  const gemeldet = new Set();
  const rueckgabe = [];
  const nichtUebernommen = [...(b.mehrere ? [T('mehrere-berichte')] : []), ...b.unklar, ...b.vorschlaege];
  for (const x of b.rueckgabe) {
    const zu = zuordnen(ausgegeben, x.nummer, x.titel);
    if (!zu || gemeldet.has(zu.nr)) { nichtUebernommen.push([x.nummer, x.titel, x.text].filter(Boolean).join(' ')); continue; }
    gemeldet.add(zu.nr);
    rueckgabe.push({ ...x, nummer: zu.nr, zu });
  }
  // Neue Tests gibt es nur, wenn die Etappe zum ersten Mal fertig ist.
  const erstesMal = b.stand === 'fertig' && !frueher.some((r) => r.stand === 'fertig');
  // Zu „Verbesserungen“ und „Fehler beheben“ hat die App die Tests des Nutzers schon angelegt.
  const nurTechnik = !!etappe && ['verbesserungen', 'fehler'].includes(zusatzMit(daten, etappe.eintrag_id).herkunft);
  const doppelt = erstesMal && nurTechnik ? b.tests.filter((t) => t.bereich === DEIN_TEST) : [];
  if (doppelt.length) nichtUebernommen.push(T('dein-test-nicht-uebernommen', doppelt.map((t) => t.titel).join(', ')));
  const neueTests = erstesMal ? b.tests.filter((t) => !doppelt.includes(t)) : [];
  if (!erstesMal) nichtUebernommen.push(...b.tests.map((t) => t.titel));
  // Eine Frage gibt es nur, wenn die KI angehalten hat.
  const fragen = b.stand === 'angehalten' ? b.fragen : [];
  if (b.stand !== 'angehalten') nichtUebernommen.push(...b.fragen.map((f) => f.text));
  const ohneMeldung = [...ausgegeben.values()].filter((x) => x.antwort !== false && !gemeldet.has(x.nr));
  // Hat die KI angehalten, hat sie die Rückgabe noch nicht abgearbeitet. Sonst fehlt zu diesen Punkten die Aussage.
  const ohneAussage = b.stand === 'fertig' ? ohneMeldung : [];
  return { grund: '', ohneAussage, bericht: { ...b, fragen, rueckgabe }, eintraege: fragen.length + b.anders.length + b.entschieden.length + rueckgabe.length + (neueTests.length ? 1 : 0), neueTests, nichtUebernommen, ohneMeldung };
}

// ---------- Schnellmodus: mehrere Berichte in einer Antwort ----------

const ALLESENDE = /^[\s#*_>`-]*(?:ENDE\s+ALLER\s+BERICHTE|END\s+OF\s+ALL\s+REPORTS)/i;
// Schneidet die Antwort in ihre Berichte. Fehlt nur dem letzten seine Schlusszeile, gilt „ENDE ALLER BERICHTE“ auch für ihn.
export function schneideAlleBerichte(roh) {
  const zeilen = String(roh).normalize('NFC').replace(/\r/g, '').split('\n');
  const schluss = zeilen.findLastIndex((z) => ALLESENDE.test(z));
  const koepfe = zeilen.flatMap((z, i) => (BERICHTSKOPF.test(z) ? [i] : []));
  const texte = koepfe.map((kopf, n) => {
    const teil = zeilen.slice(kopf, koepfe[n + 1] ?? zeilen.length);
    const ende = teil.findIndex((z) => BERICHTSENDE.test(z));
    const alles = teil.findIndex((z) => ALLESENDE.test(z));
    return (ende >= 0 ? teil.slice(0, ende + 1) : alles >= 0 ? [...teil.slice(0, alles), 'ENDE DES ETAPPENBERICHTS'] : teil).join('\n').trim();
  });
  return { texte, ende: schluss >= 0 && schluss > (koepfe.at(-1) ?? -1) };
}

// Ordnet jeden Bericht über den Namen der Etappe seiner Runde zu. runden: die wartenden Runden, die zusammen hinausgingen
// Liefert { grund, teile: [{ runde, text, q }], fehlt: [Runden ohne Bericht], ende, angehalten, vollstaendig, nichtUebernommen, ohneMeldung, neueTests, eintraege }
export function deuteAlleBerichte(daten, roh, runden) {
  const aus = (grund, mehr = {}) => ({ grund, teile: [], fehlt: runden, ende: false, angehalten: null, vollstaendig: false, nichtUebernommen: [], ohneMeldung: [], neueTests: [], eintraege: 0, ...mehr });
  if (!String(roh).trim()) return aus('leer');
  const { texte: alle, ende } = schneideAlleBerichte(roh);
  if (!alle.length) return aus('unbrauchbar');
  const texte = alle.filter((t) => !BERICHTSMUSTER.test(t));
  if (!texte.length) return aus('eigener prompt');
  const gut = new Map();
  const schlecht = [];
  for (const text of texte) {
    const b = liesEtappenbericht(text);
    const versuche = runden.map((runde) => ({ runde, text, q: deuteEtappenbericht(daten, text, runde) }));
    // Ohne Namen lässt sich ein Bericht nur zuordnen, wenn eine einzige Runde wartet.
    const treffer = b.etappe || runden.length === 1 ? versuche.find((x) => !x.q.grund) : null;
    if (treffer) gut.set(treffer.runde.runde_id, treffer);
    else schlecht.push(versuche.find((x) => x.q.grund === 'schon eingespielt') || versuche.find((x) => x.q.grund === 'andere runde') || versuche.find((x) => x.q.grund === 'unvollständig') || versuche[0]);
  }
  if (!gut.size) return aus((['schon eingespielt', 'andere runde', 'unvollständig', 'andere etappe'].map((g) => schlecht.find((x) => x.q.grund === g)).find(Boolean) || schlecht[0]).q.grund, { gemeint: (schlecht.find((x) => x.q.gemeint) || { q: {} }).q.gemeint, bericht: schlecht[0].q.bericht, ende });
  const teile = runden.filter((r) => gut.has(r.runde_id)).map((r) => gut.get(r.runde_id));
  const fehlt = runden.filter((r) => !gut.has(r.runde_id));
  // Hat die KI angehalten, bekommen die Etappen danach keinen Bericht.
  const halt = teile.findIndex((x) => x.q.bericht.stand === 'angehalten');
  const angehalten = halt < 0 ? null : teile[halt].runde;
  const nachHalt = !!angehalten && fehlt.every((r) => runden.indexOf(r) > runden.indexOf(angehalten));
  // Was schon übernommen ist, darf noch einmal dabeistehen. Alles andere, was zu keiner Runde passt, wird genannt.
  const fremd = schlecht.filter((x) => !['schon eingespielt', 'unvollständig'].includes(x.q.grund) && x.q.bericht && x.q.bericht.etappe).map((x) => T('bericht-passt-nicht-dazu', x.q.bericht.etappe));
  return { grund: '', teile, fehlt, ende, angehalten, vollstaendig: ende && (!fehlt.length || nachHalt), nichtUebernommen: [...fremd, ...teile.flatMap((x) => x.q.nichtUebernommen)], ohneMeldung: teile.flatMap((x) => x.q.ohneMeldung), ohneAussage: teile.flatMap((x) => x.q.ohneAussage), neueTests: teile.flatMap((x) => x.q.neueTests), eintraege: teile.reduce((n, x) => n + x.q.eintraege - (x.q.neueTests.length ? 1 : 0), 0) };
}

// Die Antwort der KI kommt erst, nachdem die Etappe schon abgenommen ist. Liefert { runde, bericht } oder null.
export function spaeterBericht(daten, roh) {
  for (const runde of daten.RUNDE.filter((r) => r.art === 'etappe' && !r.eingespielt_am && rundeGilt(daten, r) && zusatzMit(daten, r.etappe_id).abgenommen_am)) {
    const q = deuteEtappenbericht(daten, roh, runde);
    if (!q.grund) return { runde, bericht: q.bericht };
  }
  return null;
}

// ---------- Prüfung der gesammelten Änderungen ----------

const PRUEFKOPF = /COCKPIT-(?:AENDERUNGSPRUEFUNG|ÄNDERUNGSPRÜFUNG|CHANGE-CHECK)/i;
const PRUEFMUSTER = /^\s*-\s*\[(?:passt|fits)\]\s+(?:Nummer Titel|Number Title)\s*\|/m;
const PRUEFENDE = /^[\s#*_>`-]*(?:ENDE\s+DER\s+(?:ÄNDERUNGSPRÜFUNG|AENDERUNGSPRUEFUNG)|END\s+OF\s+(?:THE\s+)?CHANGE\s+CHECK)/i;
export function liesAenderungspruefung(roh) {
  const { kopf, schluss, zeilen: alle, istMuster, mehrere } = schneideBericht(roh, PRUEFKOPF, PRUEFENDE, PRUEFMUSTER);
  const erg = { format: kopf >= 0, ende: schluss >= 0, istMuster, mehrere, runde: null, zeilen: [], unklar: [] };
  const rest = [];
  for (const z of alle) {
    if (/^\s*(```|~~~)/.test(z)) continue;
    const r = ohneFett(z).match(/^[\s#>-]*(?:Runde|Round)\s*:\s*\D*(\d+)/i);
    if (r && erg.runde === null) erg.runde = Number(r[1]); else rest.push(z);
  }
  for (const { text, unter } of berichtszeilen(rest)) {
    const m = text.match(/^\[\s*(passt|vorsicht|fits|caution)\s*\]\s*:?\s*(?:(?:Nummer|Number|Nr\.?|No\.?|#)?\s*\(?(\d+)\)?\s*[.:)–-]?\s*)?(.*)$/i);
    if (!m) { erg.unklar.push([text, ...unter].join(' ')); continue; }
    const [titel, ...teile] = [...felder(m[3]), ...unter.flatMap(felder)];
    const etappe = feldwert(teile, /^(?:Etappe|Stage)\s*:\s*/i);
    erg.zeilen.push({ passt: /^(passt|fits)$/i.test(m[1]), nummer: m[2] ? Number(m[2]) : null, titel, einschaetzung: teile.filter(Boolean).join(' '), etappe: etappe || '' });
  }
  return erg;
}

// Wie beim Etappenbericht: Passt die Antwort nicht zur wartenden Runde, wird nichts übernommen.
export function deuteAenderungspruefung(daten, roh, runde) {
  const text = String(roh);
  const aus = (grund, mehr = {}) => ({ grund, zeilen: [], nichtUebernommen: [], ohneMeldung: [], ...mehr });
  if (!text.trim()) return aus('leer');
  const b = liesAenderungspruefung(text);
  if (b.istMuster) return aus('eigener prompt');
  if (!b.format && !b.zeilen.length) return aus('unbrauchbar');
  const frueher = daten.RUNDE.filter((r) => r.art === 'sammelprüfung' && r !== runde && r.eingespielt_am);
  const schonDa = frueher.find((r) => String(r.antwort_roh || '').trim() === text.trim()) || frueher.find((r) => r.nummer === b.runde);
  if (schonDa) return aus('schon eingespielt', { gemeint: schonDa });
  if (b.runde && b.runde !== runde.nummer) return aus('andere runde', { gemeint: b.runde });
  if (!b.ende || !b.zeilen.length) return aus('unvollständig');
  const ausgegeben = new Map(ausgegebenIn(runde).filter((x) => x.nr).map((x) => [x.nr, x]));
  const zeilen = [];
  const nichtUebernommen = [...(b.mehrere ? [T('mehrere-berichte')] : []), ...b.unklar];
  for (const z of b.zeilen) {
    const zu = zuordnen(ausgegeben, z.nummer, z.titel);
    if (!zu || zeilen.some((x) => x.nummer === zu.nr)) { nichtUebernommen.push([z.nummer, z.titel, z.einschaetzung].filter(Boolean).join(' ')); continue; }
    const etappe = z.etappe ? daten.EINTRAG.find((e) => e.art === 'etappe' && e.ablage === 'aktiv' && gleicheEtappe(z.etappe, e.titel) && !begonnen(daten, e.eintrag_id)) || null : null;
    zeilen.push({ ...z, nummer: zu.nr, zu, etappeId: etappe ? etappe.eintrag_id : null });
  }
  return aus('', { zeilen, nichtUebernommen, ohneMeldung: [...ausgegeben.values()].filter((x) => !zeilen.some((z) => z.nummer === x.nr)) });
}
