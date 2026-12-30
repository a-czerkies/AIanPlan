// Liest die Antworten der KI bei „Projektmanagement“: COCKPIT-PROJEKTSTAND, COCKPIT-ABGLEICH und die Teile daraus. Reine Logik, ohne Wirkung auf die Daten.
// Nachsichtig: Codeblock drumherum, Text davor, fehlende Abschnitte und leicht andere Schreibweise stören nicht. Was unklar bleibt, steht in nichtErkannt.
import { istTagwert } from './termine.mjs';

const pmGlatt = (x) => String(x ?? '').toLocaleLowerCase('de').replace(/[*_`#]/g, '').replace(/[.:,;!?“”„"()]/g, ' ').replace(/\s+/g, ' ').trim();
const ohneZier = (x) => String(x ?? '').replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim();

const ABSCHNITTE = { unterlagen: ['unterlagen', 'quellen', 'documents', 'sources'], person: ['personen', 'beteiligte personen', 'people', 'persons'], widerspruch: ['widersprüche', 'widerspruch', 'contradictions', 'conflicts'], punkte: ['punkte', 'vorgaben', 'points'], etappe: ['etappen', 'stages', 'phases'], termin: ['termine', 'dates', 'appointments', 'meetings'], aufgabe: ['aufgaben', 'tasks'], entscheidung: ['entscheidungen', 'decisions'], frage: ['offene fragen', 'fragen', 'open questions', 'questions'],
  geaendert: ['geändert', 'änderungen an einträgen', 'changed'], neu: ['neu', 'neues', 'new'], aenderung: ['änderungen', 'changes'], test: ['tests', 'prüfungen', 'checks'], idee: ['ideen', 'ideas'], abschluss: ['abschluss', 'summary', 'zusammenfassung'] };
const abschnittZu = (x) => { const w = pmGlatt(x).replace(/^\d+\s+/, ''); return (Object.entries(ABSCHNITTE).find(([, l]) => l.includes(w)) || [''])[0]; };

const PM_FELDER = { quelle: ['quelle', 'quellen', 'source', 'sources'], genannt: ['genannt', 'auch genannt', 'called', 'also called'], stelle: ['stelle', 'place in document', 'passage'], vielleicht: ['vielleicht', 'maybe', 'perhaps'], wer: ['wer', 'who', 'zuständig', 'owner'], bis: ['bis', 'fällig', 'frist', 'due', 'to', 'until'], von: ['von', 'from', 'by'], am: ['am', 'on'], datum: ['datum', 'date', 'tag'], uhrzeit: ['uhrzeit', 'time', 'zeit'], ort: ['ort', 'place', 'location'], etappe: ['etappe', 'stage', 'phase'], status: ['status', 'stand'], prueft: ['prüft', 'checks'], bisher: ['bisher', 'before', 'previously', 'alt'], jetzt: ['jetzt', 'neu', 'now', 'new'], angabe: ['angabe', 'statement', 'antwort'], inhalt: ['inhalt', 'content'], fertig_wenn: ['fertig wenn', 'fertig', 'finished when', 'done when'], grund: ['grund', 'reason', 'warum', 'why'], titel: ['titel', 'title', 'thema'], antwort: ['antwort', 'answer'], satz: ['satz', 'sentence', 'originalsatz', 'original sentence'], link: ['link', 'adresse', 'url'] };
const feldZu = (x) => { const w = pmGlatt(x); return (Object.entries(PM_FELDER).find(([, l]) => l.includes(w)) || [''])[0]; };
export const feldAus = feldZu;

const NIEMAND = /^(niemand( genannt)?|keiner|nobody( named)?|no one|none|unbekannt|unknown|-|–)$/i;
const UNKLAR = /^(unklar|unclear|unsicher)\b/i;
const KEIN_DATUM = /^(kein(e)? (datum|angabe)|no date|offen|unbekannt|none|-|–|)$/i;
const SIEHE = /^(?:siehe|see)\s+(W\s*\d+)/i;
const MONATSNAMEN = [['januar', 'jan', 'january', 'jänner'], ['februar', 'feb', 'february'], ['märz', 'mrz', 'march', 'mar', 'maerz'], ['april', 'apr'], ['mai', 'may'], ['juni', 'jun', 'june'], ['juli', 'jul', 'july'], ['august', 'aug'], ['september', 'sep', 'sept'], ['oktober', 'okt', 'october', 'oct'], ['november', 'nov'], ['dezember', 'dez', 'december', 'dec']];
const zweiStellen = (n) => String(n).padStart(2, '0');
const alsTag = (j, m, t) => { const jahr = String(j).length === 2 ? '20' + j : String(j); const x = jahr + '-' + zweiStellen(m) + '-' + zweiStellen(t); return istTagwert(x) ? x : null; };
// Das erste Datum in einem Text. Fehlt das Jahr, gilt das, das heute am nächsten liegt.
export function datumAus(text, heute = new Date()) {
  const s = String(text || '');
  let m = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(s);
  if (m) return alsTag(m[1], m[2], m[3]);
  m = /\b(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})\b/.exec(s);
  if (m) return alsTag(m[3], m[2], m[1]);
  const namen = MONATSNAMEN.flat().sort((a, b) => b.length - a.length).join('|');
  const nah = (monat, tag, jahr) => { if (jahr) return alsTag(jahr, monat, tag); const wahl = [-1, 0, 1].map((n) => alsTag(heute.getFullYear() + n, monat, tag)).filter(Boolean); return wahl.sort((a, b) => Math.abs(Date.parse(a) - heute) - Math.abs(Date.parse(b) - heute))[0] || null; };
  const nr = (w) => MONATSNAMEN.findIndex((l) => l.includes(w.toLowerCase())) + 1;
  m = new RegExp('(?:^|\\D)(\\d{1,2})\\.?\\s*(?:of\\s+)?(' + namen + ')\\b\\.?,?\\s*(\\d{4})?', 'i').exec(s);
  if (m) return nah(nr(m[2]), m[1], m[3]);
  m = new RegExp('\\b(' + namen + ')\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b,?\\s*(\\d{4})?', 'i').exec(s);
  if (m) return nah(nr(m[1]), m[2], m[3]);
  m = /(?:^|\D)(\d{1,2})\.(\d{1,2})\.(?!\d)/.exec(s);
  return m ? nah(+m[2], m[1]) : null;
}
export function uhrzeitAus(text) {
  // „13.03.2027“ ist keine Uhrzeit. Mit Punkt gilt sie nur vor „Uhr“.
  const s = String(text || '').replace(/\b\d{1,2}\.\d{1,2}\.(\d{2,4})?/g, ' ');
  let m = /\b([01]?\d|2[0-3]):([0-5]\d)\s*(am|pm)?\b/i.exec(s) || /\b([01]?\d|2[0-3])\.([0-5]\d)()\s*uhr\b/i.exec(s) || /\b([01]?\d|2[0-3])()\s*(?:uhr|(am|pm))\b/i.exec(s);
  if (!m) return null;
  let h = +m[1];
  if (/pm/i.test(m[3] || '') && h < 12) h += 12;
  if (/am/i.test(m[3] || '') && h === 12) h = 0;
  return zweiStellen(h) + ':' + (m[2] || '00');
}
const kennungen = (x) => String(x || '').match(/\bU\s?\d+\b/gi)?.map((u) => u.replace(/\s/g, '').toUpperCase()) || [];
const wortliste = (x) => String(x || '').split(/[,;]/).map(ohneZier).filter((y) => y && !/^(keine|none|-)$/i.test(y));

// Der Satz aus der Unterlage, wörtlich, nur ohne die Anführungszeichen ringsum. Länger als 600 Zeichen wird er nie.
export const belegsatz = (x) => { const s = String(x ?? '').replace(/\s+/g, ' ').trim().replace(/^(?:„([^„“”]*)[“”]|“([^“”]*)”|"([^"]*)"|»([^«»]*)«)$/, (_, a, b, c, d) => a ?? b ?? c ?? d).trim(); return s.length > 600 ? s.slice(0, 599) + '…' : s; };
// „<https://…>“ und „[Name](https://…)“ sind beides nur eine Adresse. Ob sie erlaubt ist, prüft adresse.mjs beim Anzeigen.
export const linkAus = (x) => { const s = String(x ?? '').trim().replace(/^`|`$/g, ''); const m = /^\[[^\]]*\]\(\s*<?([^\s>]+)>?\s*\)$/.exec(s) || /^<([^>]+)>$/.exec(s); return (m ? m[1] : s).trim().slice(0, 2000); };

// „a | b: c“ in Titel, Felder und Übriges. Ein maskierter Strich gehört zum Text.
function zerlege(zeile) {
  const teile = zeile.replace(/^\|/, '').replace(/\|\s*$/, '').replace(/\\\|/g, '\u0001').split('|').map((x) => x.replace(/\u0001/g, '|').trim());
  const x = { titel: ohneZier(teile[0]), felder: {}, rest: [] };
  for (const t of teile.slice(1)) {
    if (!t) continue;
    const m = /^\**\s*([^:|]{2,24}?)\s*\**\s*:\s*\**\s*(.*)$/s.exec(t);
    const f = m && feldZu(m[1]);
    // Satz und Adresse bleiben, wie sie dastehen
    if (f && x.felder[f] === undefined) x.felder[f] = f === 'satz' ? belegsatz(m[2]) : f === 'link' ? linkAus(m[2]) : ohneZier(m[2]); else x.rest.push(ohneZier(t));
  }
  return x;
}

const PM_KOPF = /^[\s>#*]*COCKPIT-(PROJEKTSTAND|PROJECT-STATE|ABGLEICH|COMPARISON|STEUERPLAN|MANAGEMENT-PLAN)\b/im;
const ENDE = /^[\s>#*]*(ENDE DE[SR] (PROJEKTSTANDS?|ABGLEICHS?|PLANS?)|END OF THE (PROJECT STATE|COMPARISON|PLAN))\W*$/i;
const FOLGT = /^[\s>#*]*(FORTSETZUNG FOLGT|TO BE CONTINUED)\W*$/i;
const ART = { PROJEKTSTAND: 'stand', 'PROJECT-STATE': 'stand', ABGLEICH: 'neues', COMPARISON: 'neues', STEUERPLAN: 'plan', 'MANAGEMENT-PLAN': 'plan' };
// Der eigene Prompt statt der Antwort: Er beginnt mit dem Auftrag und enthält die Vorlage.
const EIGENER = /(^|\n)#+ (Auftrag|Task): (Stand des Projekts zusammentragen|Gather the current state|Neue Unterlagen mit dem Projekt|Compare new documents|Plan für ein Projekt|Suggest a plan for a project)/;
export const istEigenerPrompt = (roh) => EIGENER.test(String(roh || ''));

// Teilt in Zeilen und nimmt alles aus Codeblöcken zusammen. Eine Fortsetzung steht pmGlatt dahinter.
export function antwortzeilen(roh) {
  const alle = String(roh || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').split('\n');
  // Steht die Antwort in Codeblöcken, ist loser Text dazwischen nur Gerede der KI, zum Beispiel „Hier der Rest:“. Was nach einem Eintrag aussieht, bleibt.
  const zaun = (z) => /^\s*(```|~~~)/.test(z);
  let drin = false;
  const imBlock = alle.map((z) => { if (zaun(z)) { drin = !drin; return false; } return drin; });
  const nurBloecke = !drin && alle.some((z, i) => imBlock[i] && PM_KOPF.test(z));
  const zeilen = alle.filter((z, i) => !zaun(z) && (!nurBloecke || imBlock[i] || /^\s*([-*•#]|\d+[.)])/.test(z) || z.includes('|')));
  const von = zeilen.findIndex((z) => PM_KOPF.test(z));
  const art = von < 0 ? '' : ART[PM_KOPF.exec(zeilen[von])[1].toUpperCase()];
  const bis = zeilen.findLastIndex((z) => ENDE.test(z));
  const koerper = zeilen.slice(von < 0 ? 0 : von + 1, bis < 0 ? undefined : bis);
  const folgt = koerper.findLastIndex((z) => FOLGT.test(z));
  return { art, zeilen: koerper.filter((z) => !FOLGT.test(z) && !PM_KOPF.test(z)), kopf: von >= 0, ende: bis >= 0, folgt: bis < 0 && folgt >= 0 };
}
const EXPORT = /^[\s>*-]*Export(?:nummer| number)?\**\s*:\s*\**\s*([\w-]+)/i;

const leeresErgebnis = () => ({ art: '', export: '', quellen: [], unterlagen: [], punkte: [], vorschlaege: [], nichtErkannt: [], ende: false, folgt: false, zahlen: {}, abweichungen: [], unveraendert: null, erkannt: false });

// Datum mit Vermerk: { tag, errechnet, siehe, text }
export function datumsfeldAus(x, heute = new Date()) {
  const text = ohneZier(x);
  const s = SIEHE.exec(text);
  if (s) return { tag: null, siehe: s[1].replace(/\s/g, '').toUpperCase() };
  if (KEIN_DATUM.test(text)) return { tag: null };
  const tag = datumAus(text, heute);
  return { tag, ...(/errechnet|calculated/i.test(text) ? { errechnet: true } : {}), ...(tag ? {} : { text }) };
}
// Wer: { name } oder { unklar }, { niemand }, { siehe }
export function werAus(x) {
  const text = ohneZier(x);
  const s = SIEHE.exec(text);
  return s ? { siehe: s[1].replace(/\s/g, '').toUpperCase() } : !text || NIEMAND.test(text) ? { niemand: true } : UNKLAR.test(text) ? { unklar: true } : { name: text };
}

export function liesPm(roh, heute = new Date()) {
  const e = leeresErgebnis();
  const { art, zeilen, kopf, ende, folgt } = antwortzeilen(roh);
  Object.assign(e, { art, ende, folgt, kopf });
  let [abschnitt, unter, punkt, letzter] = ['', '', null, null];
  const neu = (artName, titel, inhalt, felder, rest = []) => {
    const v = { art: artName, titel, inhalt, quellen: kennungen(felder.quelle) };
    if (felder.quelle && !v.quellen.length) inhalt.quelltext = felder.quelle;
    if (felder.vielleicht && artName !== 'person') inhalt.vielleicht = (/\b[A-Z]\d+\b/.exec(felder.vielleicht) || [''])[0];
    if (felder.satz) inhalt.satz = felder.satz;
    if (rest.length) inhalt.weiteres = rest;
    e.vorschlaege.push(v);
    letzter = v;
    return v;
  };
  const eintrag = (artName, zeile) => {
    const { titel, felder: f, rest } = zerlege(zeile);
    if (!titel && artName !== 'widerspruch') return false;
    const mit = (feld, schluessel, wert) => (wert === undefined ? {} : { [schluessel]: wert });
    const zeit = (feld, name, inhalt) => { if (f[feld] === undefined) return; const d = datumsfeldAus(f[feld], heute); inhalt[name] = d.tag; if (d.siehe) inhalt.siehe = { ...inhalt.siehe, [name]: d.siehe }; if (d.errechnet) inhalt.errechnet = true; if (d.text) inhalt.datumstext = d.text; };
    if (artName === 'unterlagen') {
      // Hat die KI selbst gesucht, steht unter „Quellen“, wo sie nachgesehen hat.
      const q = zeile.includes('|') ? null : /^(.+):\s*(kein(?:en)? Zugriff|nichts gefunden|gefunden|no access|nothing found|found)\W*$/i.exec(titel);
      if (q) { e.quellen.push({ name: q[1].trim(), stand: /zugriff|access/i.test(q[2]) ? 'zu' : /nichts|nothing/i.test(q[2]) ? 'leer' : 'da' }); return true; }
      const m = /^(U\s?\d+)\b[:.)]?\s*(.*)$/i.exec(titel);
      if (!m) return false;
      const { link, satz, ...andere } = f;
      const adresse = link || rest.find((x) => /^https?:\/\/\S+$/i.test(x)) || '';
      const teile = [m[2], ...rest.filter((x) => x !== adresse), ...Object.values(andere)].filter(Boolean);
      const datum = teile.find((x) => datumAus(x, heute) && x.length < 24);
      const lesbar = !teile.some((x) => /nicht lesbar|not readable|unlesbar|unreadable/i.test(x));
      e.unterlagen.push({ kennung: m[1].replace(/\s/g, '').toUpperCase(), name: teile.find((x) => x !== datum && !/^(gelesen|read|nicht lesbar|not readable|unlesbar|unreadable)$/i.test(x) && !/^(kein datum|no date)$/i.test(x)) || '', datum: datum ? datumAus(datum, heute) : null, gelesen: lesbar, ...(adresse ? { link: adresse } : {}) });
      return true;
    }
    if (artName === 'person') {
      const ich = rest.some((x) => /^(ich|me)$/i.test(x));
      const unklar = UNKLAR.test(titel);
      const wort = wortliste(f.genannt);
      neu('person', unklar ? wort[0] || titel : titel, { genannt: wort, ...(ich ? { ich } : {}), ...(unklar ? { unklar, stelle: f.stelle || f.ort || '', vielleicht: UNKLAR.test(f.vielleicht || '') ? '' : f.vielleicht || '' } : {}) }, f, rest.filter((x) => !/^(ich|me)$/i.test(x)));
      return true;
    }
    if (artName === 'widerspruch') {
      const m = /^(W\s?\d+)\b[:.)]?\s*(.*)$/i.exec(titel);
      const k = /^([VETANCPIF]\d+)$/.exec(titel);
      if (k) { const feld = feldZu(rest[0] || '') || pmGlatt(rest[0]); neu('widerspruch', '', { ziel: k[1], feld, feldname: rest[0] || '', bisher: f.bisher ?? null, angaben: [] }, f, rest.slice(1)); return true; }
      const frage = m && m[2] ? m[2] : rest[0] || (m || /^(neu|new)$/i.test(titel) ? '' : titel);
      if (!frage) return false;
      neu('widerspruch', frage, { ...(m ? { kennung: m[1].replace(/\s/g, '').toUpperCase() } : {}), angaben: [] }, f);
      return true;
    }
    if (artName === 'geaendert') {
      const k = /^([VETANCPIF]\s?\d+)\b/.exec(titel);
      if (!k) return false;
      const name = rest[0] || ohneZier(titel.slice(k[0].length)).replace(/^[:.)–-]\s*/, '');
      // „Datum: 15.01.2027“ ohne „bisher“ und „jetzt“: Dann ist das die neue Angabe.
      const frei = Object.entries(f).find(([n]) => !['quelle', 'bisher', 'jetzt', 'satz', 'link'].includes(n));
      const feld = feldZu(name) || (frei ? frei[0] : pmGlatt(name));
      const jetzt = f.jetzt ?? (frei ? frei[1] : undefined);
      if (!feld || jetzt === undefined) return false;
      neu('geaendert', '', { ziel: k[1].replace(/\s/g, ''), feld, feldname: name || (frei ? frei[0] : ''), bisher: f.bisher ?? null, jetzt }, f, rest.slice(1));
      return true;
    }
    if (artName === 'etappe') { const i = {}; zeit('von', 'von', i); zeit('bis', 'bis', i); neu('etappe', titel.replace(/^(Etappe|Stage)\s*\d*\s*:\s*/i, ''), { ...i, ...mit(0, 'inhalt', f.inhalt), ...mit(0, 'fertig_wenn', f.fertig_wenn) }, f, rest); return true; }
    if (artName === 'termin') { const i = {}; zeit(f.datum === undefined ? 'am' : 'datum', 'datum', i); const s = SIEHE.exec(f.uhrzeit || ''); neu('termin', titel, { ...i, ...(s ? { siehe: { ...i.siehe, uhrzeit: s[1].toUpperCase() } } : {}), uhrzeit: uhrzeitAus(f.uhrzeit) || uhrzeitAus(f.datum) , ort: f.ort || null, ...mit(0, 'etappe', f.etappe) }, f, rest); return true; }
    if (artName === 'aufgabe') { const i = {}; zeit('bis', 'bis', i); const w = werAus(f.wer); if (w.siehe) i.siehe = { ...i.siehe, wer: w.siehe }; neu('aufgabe', titel, { ...i, wer: w.name || null, ...(w.unklar ? { unklar: true } : {}), ...mit(0, 'etappe', f.etappe), erledigt: /^(erledigt|done|fertig|completed|abgeschlossen)/i.test(f.status || '') }, f, rest); return true; }
    if (artName === 'entscheidung') { const i = {}; zeit('am', 'am', i); neu('entscheidung', titel, { von: f.von && !NIEMAND.test(f.von) ? f.von : f.wer || null, ...i, ...mit(0, 'grund', f.grund) }, f, rest); return true; }
    if (artName === 'frage') { neu('frage', titel, { warum: f.grund || rest[0] || null }, f, rest.slice(1)); return true; }
    if (['aenderung', 'test', 'idee'].includes(artName)) { neu(artName, titel, { ...mit(0, 'etappe', f.etappe), ...mit(0, 'prueft', f.prueft) }, f, rest); return true; }
    return false;
  };
  const unterzeile = (text) => {
    if (!letzter) return false;
    const m = /^\**\s*([^:|]{2,24}?)\s*\**\s*:\s*\**\s*(.*)$/s.exec(text.split('|')[0]);
    const f = m ? feldZu(m[1]) : '';
    if (f === 'satz') { const wo = letzter.art === 'widerspruch' ? letzter.inhalt.angaben.at(-1) : letzter.inhalt; if (!wo) return false; wo.satz ??= belegsatz(text.slice(text.indexOf(':') + 1)); return true; }
    if (letzter.art === 'widerspruch') {
      const { titel, felder } = zerlege(text);
      const wort = f === 'angabe' ? ohneZier(m[2]) : f && f !== 'quelle' ? '' : titel;
      if (!wort) return false;
      const quellen = kennungen(felder.quelle);
      letzter.inhalt.angaben.push({ text: wort, quellen, ...(felder.satz ? { satz: felder.satz } : {}) });
      letzter.quellen = [...new Set([...letzter.quellen, ...quellen])];
      return true;
    }
    if (f === 'quelle') { letzter.quellen = [...new Set([...letzter.quellen, ...kennungen(m[2])])]; return true; }
    if (!f || (letzter.art !== 'etappe' && !['etappe', 'ort', 'grund'].includes(f))) return false;
    if (['von', 'bis'].includes(f)) { letzter.inhalt[f] = datumsfeldAus(m[2], heute).tag; return true; }
    letzter.inhalt[f] = ohneZier(text.slice(text.indexOf(':') + 1));
    return true;
  };
  const schliessePunkt = () => { if (punkt && punkt.zeilen.join('').trim()) { const text = punkt.zeilen.join('\n').replace(/\n{3,}/g, '\n\n').trim(); e.vorschlaege.push({ art: 'vorgabe', titel: punkt.titel, inhalt: { text }, quellen: punkt.quellen }); } punkt = null; };

  for (const roheZeile of zeilen) {
    const z = roheZeile.trimEnd();
    const x = EXPORT.exec(z);
    if (x && !abschnitt) { e.export = x[1]; continue; }
    if (!z.trim()) { if (punkt) punkt.zeilen.push(''); continue; }
    if (x && x[1] === e.export) continue;
    const k = /^\s{0,3}(#{1,6})\s*(.+?)\s*#*$/.exec(z) || (/^\s{0,3}\*\*([^*]+)\*\*:?$/.test(z) && abschnittZu(z) ? ['', '##', z] : null);
    if (k) {
      const a = abschnittZu(k[2]);
      const tief = k[1].length > 2;
      // Unter „Punkte“ ist jede Überschrift dritter Ebene ein Punkt, auch „Kosten“ oder „Risiken“.
      if (abschnitt === 'punkte' && tief) { schliessePunkt(); punkt = { titel: ohneZier(k[2]).replace(/^\d+\.\s*/, ''), zeilen: [], quellen: [] }; continue; }
      schliessePunkt();
      letzter = null;
      if (a === 'neu') { abschnitt = 'neu'; unter = ''; continue; }
      if (a && abschnitt === 'neu' && tief) { unter = a; continue; }
      if (a) { abschnitt = a; unter = ''; continue; }
      if (abschnitt) e.nichtErkannt.push(z.trim());
      continue;
    }
    if (!abschnitt) { if (kopf) e.nichtErkannt.push(z.trim()); continue; }
    if (abschnitt === 'punkte') {
      if (!punkt) { e.nichtErkannt.push(z.trim()); continue; }
      const q = /^[\s*-]*(?:Quellen?|Sources?)\**\s*:\s*(.*)$/i.exec(z);
      if (q) punkt.quellen.push(...kennungen(q[1])); else punkt.zeilen.push(z);
      continue;
    }
    if (abschnitt === 'abschluss') {
      const m = /^[\s*-]*([^:]+?)\**\s*:\s*\**\s*(\d+)/.exec(z);
      if (!m) { e.nichtErkannt.push(z.trim()); continue; }
      const wort = pmGlatt(m[1]);
      if (/^(unverändert|unchanged)/.test(wort)) e.unveraendert = +m[2]; else e.zahlen[abschnittZu(wort) || wort] = +m[2];
      continue;
    }
    const art1 = abschnitt === 'neu' ? unter : abschnitt;
    const m = /^(\s*)(?:[-*•–]|\d+[.)])\s+(.*)$/.exec(z);
    const eingerueckt = m ? m[1].length >= 2 : /^\s{2,}/.test(z);
    const inhalt = m ? m[2] : z.trim();
    // Auch ohne Einrückung gehört „Angabe:“ oder „Inhalt:“ zum Eintrag darüber.
    const gehoertDazu = eingerueckt || /^\**(Angabe|Statement|Inhalt|Content|Fertig, wenn|Finished when)\b/i.test(inhalt);
    if (gehoertDazu && letzter && unterzeile(inhalt)) continue;
    if (/^(keine?|none|no)\b.{0,40}$/i.test(inhalt) && !inhalt.includes('|')) continue;
    if (!art1 || (!m && !z.includes('|')) || !eintrag(art1, inhalt)) e.nichtErkannt.push(z.trim());
  }
  schliessePunkt();
  e.vorschlaege = e.vorschlaege.filter((v) => { if (v.art !== 'widerspruch' || v.inhalt.angaben.length) return true; e.nichtErkannt.push(v.titel || v.inhalt.ziel); return false; });
  if (!e.art && e.unterlagen.length + e.vorschlaege.length > 1) e.art = e.vorschlaege.some((v) => v.art === 'geaendert') ? 'neues' : 'stand';
  e.erkannt = !!(e.unterlagen.length || e.vorschlaege.length || (e.art === 'neues' && e.unveraendert !== null));
  // Die KI zählt selbst mit. Stimmt es nicht, fehlt vielleicht etwas.
  const wieviele = (a) => (a === 'person' ? e.vorschlaege.filter((v) => v.art === a && !v.inhalt.unklar).length : a === 'neu' ? e.vorschlaege.filter((v) => !['geaendert', 'widerspruch', 'person'].includes(v.art)).length : e.vorschlaege.filter((v) => v.art === a).length);
  for (const [a, soll] of Object.entries(e.zahlen)) { if (!(a === 'neu' || Object.hasOwn(ABSCHNITTE, a))) continue; const ist = wieviele(a); const mitUnklar = a === 'person' ? e.vorschlaege.filter((v) => v.art === a).length : a === 'neu' ? ist + wieviele('person') : ist; if (soll !== ist && soll !== mitUnklar) e.abweichungen.push({ art: a, soll, ist }); }
  return e;
}
// „Protokoll der Vorstandssitzung, 04.11.2026“ zu den Kennungen
export function quelleZu(unterlagen, quellen) {
  return quellen.map((k) => { const u = unterlagen.find((x) => x.kennung === k); return u ? [u.name || u.kennung, u.datum ? u.datum.split('-').reverse().join('.') : ''].filter(Boolean).join(', ') : ''; }).filter(Boolean).join('; ');
}
