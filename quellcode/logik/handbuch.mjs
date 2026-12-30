// Liest HANDBUCH.md und KURZANLEITUNG.md für die Hilfe. Beide Dateien sind die einzige Quelle der Texte. Reine Logik.
import { T, sprache } from './sprache.mjs';

const WINK = /\s*(?:<!-{2}|\{\{)\s*(\w+)(?::\s*([\w-]+))?\s*(?:-->|\}\})/;
// Schritte, die ohne KI entfallen
const NUR_MIT_KI = /\s*(?:<!-{2}|\{\{)\s*nurki\s*(?:-->|\}\})/;
const ANKER = /^<a id="([\w-]+)"><\/a>$/;

// Fett, Code und Sprünge innerhalb einer Zeile
export function zeilenteile(text) {
  const teile = [];
  let rest = text;
  while (rest) {
    const m = rest.match(/\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(#([\w-]+)\)/);
    if (!m) { teile.push({ art: 'text', text: rest }); break; }
    if (m.index) teile.push({ art: 'text', text: rest.slice(0, m.index) });
    if (m[1] !== undefined) teile.push({ art: 'fett', text: m[1] });
    else if (m[2] !== undefined) teile.push({ art: 'code', text: m[2] });
    else teile.push({ art: 'sprung', text: m[3], ziel: m[4] });
    rest = rest.slice(m.index + m[0].length);
  }
  return teile;
}
export const ohneZeichen = (text) => zeilenteile(text).map((t) => t.text).join('');

const zellen = (zeile) => zeile.replace(/^\||\|$/g, '').split('|').map((z) => z.trim());

// Zerlegt Markdown in Kapitel mit Blöcken. Verstanden wird nur, was in den beiden Dateien vorkommt.
export function liesHandbuch(md) {
  const zeilen = md.replace(/\r/g, '').split('\n');
  const kapitel = [];
  let k = null;
  let marke = null;
  let ki = false;
  let typ = null;
  const neu = (id, titel) => { k = { id, titel, typ, bloecke: [] }; kapitel.push(k); typ = null; };
  for (let i = 0; i < zeilen.length; i++) {
    const z = zeilen[i];
    if (!z.trim()) continue;
    const anker = z.match(ANKER);
    if (anker) { [, marke] = anker; continue; }
    const wink = z.match(WINK);
    if (wink && !z.replace(WINK, '').trim()) { if (wink[1] === 'ki') ki = true; else if (wink[1] === 'pm' || wink[1] === 'bau') [, typ] = wink; else if (k) k.bloecke.push({ art: wink[1], name: wink[2] }); continue; }
    let m = z.match(/^# (.+)$/);
    if (m) { neu('k-kurz', m[1]); marke = null; continue; }
    m = z.match(/^## (?:\d+\. )?(.+)$/);
    if (m) { neu(marke || 'k-' + kapitel.length, m[1]); marke = null; ki = false; continue; }
    m = z.match(/^### (.+)$/);
    if (m) { k.bloecke.push({ art: 'h3', text: m[1], id: marke || null, ki, typ }); marke = null; ki = false; typ = null; continue; }
    if (z.startsWith('|')) {
      const kopf = zellen(z);
      const reihen = [];
      for (i += 2; i < zeilen.length && zeilen[i].startsWith('|'); i++) reihen.push(zellen(zeilen[i]));
      i -= 1;
      k.bloecke.push({ art: 'tabelle', kopf, reihen });
      continue;
    }
    const liste = z.match(/^(- |\d+\. )/);
    if (liste) {
      const art = liste[1] === '- ' ? 'ul' : 'ol';
      const punkte = [];
      for (; i < zeilen.length && /^(- |\d+\. )/.test(zeilen[i]); i++) {
        const zeile = zeilen[i].replace(NUR_MIT_KI, '');
        const w = zeile.match(WINK);
        punkte.push({ nurKi: zeile !== zeilen[i], text: zeile.replace(WINK, '').replace(/^(- |\d+\. )/, '').trim(), zeig: w && w[1] === 'zeig' ? w[2] : null });
      }
      i -= 1;
      k.bloecke.push({ art, punkte });
      continue;
    }
    k.bloecke.push({ art: 'p', text: z.trim() });
  }
  return kapitel;
}

// Das Kapitel „Anleitungen“ zerfällt in einzelne Anleitungen, der Rest sind Kapitel zum Lesen.
export function baueHilfe(handbuch, kurz) {
  const kapitel = liesHandbuch(handbuch);
  const vorwort = kapitel.shift();
  const alsKapitel = [...liesHandbuch(kurz), ...kapitel];
  const quelle = kapitel.find((x) => x.id === 'k-anleitungen');
  const anleitungen = [];
  for (const b of quelle.bloecke) {
    if (b.art === 'h3') { anleitungen.push({ id: b.id, titel: b.text, ki: b.ki, typ: b.typ, brauchst: '', schritte: [], bilder: [], geschafft: '', klemmt: '' }); continue; }
    const a = anleitungen.at(-1);
    if (!a) continue;
    if (b.art === 'ol') a.schritte = b.punkte;
    else if (b.art === 'bild') a.bilder.push(b.name);
    else if (b.art === 'p' && !a.brauchst) a.brauchst = b.text;
    else if (b.art === 'p' && !a.geschafft) a.geschafft = b.text;
    else if (b.art === 'p') a.klemmt = b.text;
  }
  return { vorwort, kapitel: alsKapitel, anleitungen };
}

// Was zum anderen Projekttyp gehört, rückt nach hinten, was genau zu diesem gehört, nach vorn. typ: pm, bau oder null ohne offenes Projekt
export const passendZuerst = (liste, typ) => { if (!typ) return liste; const platz = (x) => (x.typ === typ ? 0 : x.typ ? 2 : 1); return [...liste].sort((a, b) => platz(a) - platz(b)); };

// Wo eine Marke steht: { anleitung } oder { kapitel, marke }
export function findeMarke(hilfe, id) {
  if (hilfe.anleitungen.some((a) => a.id === id)) return { anleitung: id };
  const k = hilfe.kapitel.find((x) => x.id === id || x.bloecke.some((b) => b.id === id));
  return k ? { kapitel: k.id, marke: k.id === id ? null : id } : null;
}

const ohneSchluss = (text) => ohneZeichen(text).replace(/[.\s]+$/, '');
// In Meldungen steht an der Stelle von „…“ ein Name
const alsMuster = (text) => new RegExp('^' + ohneSchluss(text).split(/„…“|“…”/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(T('zeichen-4')));

// Alle Zeilen der Tabellen „Was du siehst“ mit ihrer Lösung, dazu die fett gestellten Fragen
export function klemmzeilen(hilfe) {
  const k = hilfe.kapitel.find((x) => x.id === 'k-klemmt');
  return k.bloecke.flatMap((b, i) => (b.art === 'tabelle' ? b.reihen.map(([was, tun], n) => ({ was: ohneSchluss(was), tun, id: 'klemmt-' + i + '-' + n })) : b.art === 'p' && b.text.startsWith('**') ? [{ was: b.text.match(/^\*\*(.+?)\*\*/)[1], tun: b.text.replace(/^\*\*.+?\*\*\s*/, ''), id: 'klemmt-' + i }] : []));
}

export const loesungFuer = (hilfe, meldung) => klemmzeilen(hilfe).find((z) => alsMuster(z.was).test(meldung)) || null;

// ---------- Suche ----------

export const einfach = (text) => text.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Übliche Wörter, die in der App anders heißen
const GEMEINT_EN = {
  where: ['where have my projects gone'], rename: ['name'], deutsch: ['german'],
  backup: ['back up', 'copy'], save: ['save', 'back up'], upload: ['give the ai', 'attach'], download: ['download'], export: ['package', 'download'], import: ['open a project file', 'open project file'],
  gone: ['where have my projects gone', 'missing', 'no longer'], disappeared: ['where have my projects gone', 'missing'], lost: ['lost', 'where have my projects gone'], remove: ['delete', 'bin'], trash: ['bin'], recover: ['undo', 'get back', 'bin'], restore: ['undo', 'get back', 'bin'],
  prompt: ['request'], bug: ['error', 'bug'], ticket: ['change'], todo: ['task'], milestone: ['stage'], step: ['step', 'stage'], roadmap: ['plan'], mockup: ['design'], screenshot: ['image'], move: ['another computer', 'move'], laptop: ['computer'], pc: ['computer'], encrypt: ['password', 'encrypt'], login: ['password'], chatgpt: ['ai chat'], claude: ['ai chat', 'agent'], gemini: ['ai chat'], codex: ['agent'],
  log: ['history'], team: ['main project', 'team'], collaboration: ['main project'], truncated: ['cut off', 'incomplete'], cut: ['cut off', 'incomplete'], long: ['incomplete', 'cut off'], forgot: ['forgotten', 'locked'], forgotten: ['forgotten', 'locked'], print: ['documentation'], update: ['new version'], offline: ['internet'], shortcut: ['key', 'ctrl'], keyboard: ['key', 'ctrl'], language: ['german or english', 'language'], german: ['german or english'], english: ['german or english'],
};
const FUELL_EN = new Set(['the', 'a', 'an', 'my', 'i', 'is', 'are', 'was', 'do', 'does', 'did', 'how', 'what', 'why', 'can', 'to', 'in', 'on', 'at', 'of', 'for', 'with', 'and', 'or', 'it', 'its', 'this', 'that', 'not', 'no', 'from', 'be', 'have', 'has', 'me', 'you', 'your', 'when', 'if', 'then', 'there', 'dont', 't', 's', 'says', 'should', 'will', 'cannot']);
export const GEMEINT = {
  backup: ['sichern', 'kopie'], sicherung: ['sichern', 'sicherung'], sicherheitskopie: ['kopie'], hochladen: ['kopie anhangen', 'dateien an', 'der ki geben'], upload: ['der ki geben', 'dateien an'], download: ['download'], herunterladen: ['herunterladen', 'download'],
  verschwunden: ['wo sind meine projekte', 'fehl', 'nicht mehr'], weg: ['wo sind meine projekte', 'nicht mehr', 'geloscht'], verloren: ['verloren', 'wo sind meine projekte'], loschen: ['wie losche ich', 'losch', 'papierkorb', 'archivieren'], wiederherstellen: ['ruckgangig', 'zuruckholen', 'papierkorb'], undo: ['ruckgangig'],
  export: ['ausgabe'], exportieren: ['ausgabe', 'herunterladen'], paket: ['gesamtausgabe'], prompt: ['auftrag'], bug: ['fehler'], ticket: ['anderung'], todo: ['aufgabe'], meilenstein: ['etappe'], schritt: ['schritt', 'etappe'], roadmap: ['plan'], mockup: ['entwurf', 'entwurfe'], screenshot: ['bild'], design: ['entwurf'],
  import: ['projektdatei offnen'], importieren: ['projektdatei offnen', 'ordner offnen'], umziehen: ['anderen rechner'], computer: ['anderen rechner', 'rechner', 'pc'], laptop: ['rechner'], usb: ['usb'], verschlusseln: ['passwort', 'verschlussel'], kennwort: ['passwort'], login: ['passwort'], chatgpt: ['ki-chat'], claude: ['ki-chat', 'agent'], gemini: ['ki-chat'], codex: ['agent'],
  historie: ['projektverlauf'], verlauf: ['projektverlauf'], history: ['projektverlauf'], entscheidung: ['entscheidung', 'projektverlauf'], team: ['hauptprojekt', 'team'], zusammenarbeit: ['hauptprojekt'], abgeschnitten: ['abgeschnitten', 'bricht ab', 'abbricht', 'unvollstandig'], lang: ['unvollstandig', 'abgeschnitten'], fehlen: ['erscheinen keine', 'fehl'], vergessen: ['bleibt das projekt verschlossen', 'vergessen'], ausdrucken: ['dokumentation'], mitnehmen: ['anderen rechner'], entfernen: ['losch'], unvollstandig: ['unvollstandig', 'abgeschnitten'], freigeben: ['freigeben', 'abnehmen'], update: ['neue version'], aktualisieren: ['neue version'],
  drucken: ['dokumentation'], offline: ['kein internet', 'ohne internet'], internet: ['internet'], sprache: ['deutsch oder englisch', 'sprache'], englisch: ['deutsch oder englisch'], language: ['deutsch oder englisch'], shortcut: ['taste', 'strg'], tastatur: ['taste', 'strg'],
};

const inhaltVon = (b) => (b.art === 'tabelle' ? b.reihen.flat().map(ohneZeichen).join(' ') : b.punkte ? b.punkte.map((p) => ohneZeichen(p.text)).join(' ') : b.text ? ohneZeichen(b.text) : '');

// Kleinste auffindbare Stücke: Abschnitte, Zeilen aus „Wenn etwas klemmt“, Wörter und Anleitungen
export function suchstuecke(hilfe) {
  const aus = hilfe.anleitungen.map((a) => ({ art: 'Anleitung', titel: a.titel, text: ohneZeichen([a.brauchst, ...a.schritte.map((s) => s.text), a.geschafft].join(' ')), ziel: a.id, ki: a.ki, typ: a.typ }));
  for (const k of hilfe.kapitel) {
    if (k.id === 'k-anleitungen') continue;
    if (k.id === 'k-klemmt') { aus.push(...klemmzeilen(hilfe).map((z) => ({ art: k.titel, titel: z.was, text: ohneZeichen(z.tun), ziel: k.id, zeile: z.id }))); continue; }
    let s = { art: k.titel, titel: k.titel, text: '', ziel: k.id, typ: k.typ };
    aus.push(s);
    for (const b of k.bloecke) {
      if (b.art === 'h3') { s = { art: k.titel, titel: ohneZeichen(b.text), text: '', ziel: b.id || k.id, ueber: b.text, typ: k.typ }; aus.push(s); } else s.text += ' ' + inhaltVon(b);
    }
  }
  return aus;
}

const wortstamm = (w) => (w.length > 5 ? w.replace(/(en|er|es|em|e|n|s|t)$/, '') : w);
// Diese Wörter stehen in fast jeder Anleitung in anderer Bedeutung, etwa „Drück“. Hier zählen nur die Umschreibungen.
const NUR_GEMEINT = new Set(['drucken', 'drucker', 'ausdrucken']);
const FUELL = new Set(['aber', 'obwohl', 'habe', 'hat', 'sagt', 'soll', 'wird', 'einem', 'einer', 'eines', 'anderen', 'andere', 'anderem', 'nun', 'dann', 'noch', 'tun', 'nach', 'aus', 'bei', 'mal', 'wenn', 'er', 'sie', 'geht', 'gehen', 'plotzlich', 'eingefugt', 'der', 'die', 'das', 'den', 'dem', 'ein', 'eine', 'einen', 'ich', 'mein', 'meine', 'meinen', 'ist', 'sind', 'und', 'oder', 'wie', 'was', 'warum', 'wo', 'kann', 'man', 'zu', 'in', 'im', 'auf', 'mit', 'es', 'hin', 'ins', 'mir', 'mich', 'nicht', 'kein', 'keine', 'von', 'fur', 'an', 'am']);

export function sucheHilfe(hilfe, frage, hoechstens = 12, projekttyp = null) {
  const [fuell, gemeint] = sprache() === 'en' ? [FUELL_EN, GEMEINT_EN] : [FUELL, GEMEINT];
  const alle = einfach(frage).split(/[^a-z0-9-]+/).filter(Boolean);
  const worte = alle.filter((w) => !fuell.has(w)).length ? alle.filter((w) => !fuell.has(w)) : alle;
  if (!worte.length) return { treffer: [], nah: [] };
  const stuecke = suchstuecke(hilfe).map((s) => ({ ...s, t: einfach(s.titel), x: einfach(s.text) }));
  const suchworte = worte.map((w) => ({ w: wortstamm(w), genau: NUR_GEMEINT.has(w), auch: gemeint[w] || gemeint[wortstamm(w)] || [] }));
  const ganz = einfach(frage).trim();
  const punkte = (s, { w, genau, auch }) => (!genau && s.t.includes(w) ? 9 : auch.length && s.t.includes(auch[0]) ? 9 : auch.some((a) => s.t.includes(a)) ? 6 : !genau && s.x.includes(w) ? 3 : auch.some((a) => s.x.includes(a)) ? 2 : 0);
  // Seltene Wörter sagen mehr als häufige
  const gewicht = suchworte.map((q) => Math.log(1 + stuecke.length / (1 + stuecke.filter((s) => punkte(s, q)).length)));
  const gesamt = gewicht.reduce((a, b) => a + b, 0);
  const bewertet = stuecke.map((s) => {
    const p = suchworte.map((q) => punkte(s, q));
    const deckung = p.reduce((a, x, n) => a + (x ? gewicht[n] : 0), 0) / gesamt;
    return { s, deckung, summe: p.reduce((a, x, n) => a + x * gewicht[n], 0) * deckung * (projekttyp && s.typ ? (s.typ === projekttyp ? 1.5 : 0.5) : 1) + (s.t.includes(ganz) ? 20 : 0) + (s.zeile ? 2 : 0) };
  }).filter((x) => x.deckung).sort((a, b) => b.summe - a.summe);
  const treffer = bewertet.filter((x) => x.deckung >= 0.45).slice(0, hoechstens).map((x) => x.s);
  if (treffer.length) return { treffer, nah: [] };
  // Kein Treffer: Kapitel, in denen wenigstens ein Wort oder ein ähnliches vorkommt
  const dreier = (w) => { const m = new Set(); for (let i = 0; i < w.length - 2; i++) m.add(w.slice(i, i + 3)); return m; };
  const nah = new Map();
  for (const x of bewertet) nah.set(x.s.ziel, x.s);
  if (nah.size < 3) for (const s of stuecke) { const m = dreier(s.t); if (worte.some((w) => [...dreier(w)].filter((p) => m.has(p)).length >= Math.max(2, (w.length - 2) / 2))) nah.set(s.ziel, s); }
  for (const id of ['k-klemmt', 'k-woerter', 'k-anfang']) if (nah.size < 3) { const k = hilfe.kapitel.find((q) => q.id === id); nah.set(id, { art: 'Handbuch', titel: k.titel, text: '', ziel: id }); }
  return { treffer: [], nah: [...nah.values()].slice(0, 4) };
}
