// Logik zum Einlesen und Vergleichen.
// liesAntwort(text, titel)  liest eine COCKPIT-ANTWORT und ordnet sie den Vorgaben zu
// vergleiche(alt, neu)      liefert Abschnitte mit markierten Unterschieden
// werte(ergebnis, titel, texte)  bewertet das Ergebnis je Vorgabe
// Das Einlesen wurde am 23.12.2026 neu gegliedert: erst Blöcke bilden, dann die Teile je Block.
// Grundsatz: Was sich nicht sicher zuordnen lässt, wird zum unklaren Block und nie still verworfen oder woanders angehängt.
import { beideNamen, T, W } from './sprache.mjs';
export const glatt = (x) => (x || '').toLowerCase().replace(/[^a-z0-9äöüß]+/g, ' ').trim();
// Gleicher Text bis auf Leerzeichen und Zeilenwechsel. Zeichen wie < > - % zählen als Unterschied.
export const gleicherText = (a, b) => String(a).replace(/\s+/g, ' ').trim() === String(b).replace(/\s+/g, ' ').trim();

const STATUSWORT = /^\W*(geändert|unverändert|leer|vorgeschlagen)\W*$/i;
const STATUSWORT_EN = /^\W*(geändert|unverändert|leer|vorgeschlagen|changed|unchanged|empty|suggested)\W*$/i;
const istStatuswort = (x, englisch) => (englisch ? STATUSWORT_EN : STATUSWORT).test(x);
// Englische Antworten haben dieselben Teile mit anderen Namen. Nach dem Lesen heißen sie wie im Deutschen.
const AUF_DEUTSCH = { changed: 'geändert', unchanged: 'unverändert', empty: 'leer', suggested: 'vorgeschlagen', 'new text': 'fassung', changes: 'änderungen', questions: 'fragen', attachments: 'anhänge', contradictions: 'widersprüche', points: 'punkte', recommendation: 'empfehlung', reason: 'grund', content: 'inhalt', 'done when': 'fertig wenn', objections: 'einwände', stages: 'etappen' };
const aufDeutsch = (x) => AUF_DEUTSCH[x] || x;
// Nur in einer Antwort mit englischen Zeichen zählen auch englische Überschriften. In einer deutschen bleiben sie Text.
// Trägt sie deutsche Zeichen, genügt keine einzelne Zeile, es muss eine passende Überschrift sein.
const DEUTSCHE_ZEICHEN = /COCKPIT-(ANTWORT|TESTBERICHT)|ENDE DE[RS] (ANTWORT|PLANS|BERICHTS)/i;
const EN_ZEILE = /^[\s#*_>-]*(New text|Done,? when|Stage(\s+\d+)?\s*[:.–-])/im;
const EN_KOPF = /^\s*(#{1,6}\s*|\*\*)((New|Updated|Revised) text|Done,? when)\b|^\s*#{1,6}\s*Stage\s+\d+/im;
const hatKopf = (text, wort) => new RegExp('^\\s*(#{1,6}\\s*|\\*\\*)' + wort + '\\W*$', 'im').test(text);
const istEnglisch = (text) => /COCKPIT-(ANSWER|TEST-REPORT)|END OF (THE )?(ANSWER|PLAN|REPORT)/i.test(text) || (DEUTSCHE_ZEICHEN.test(text) ? EN_KOPF : EN_ZEILE).test(text)
  || (hatKopf(text, 'Changes') && hatKopf(text, 'Questions') && !hatKopf(text, 'Änderungen') && !hatKopf(text, 'Fragen'))
  // Ein abgeschnittener Plan nur mit Einwänden oder Fragen trägt sonst kein englisches Zeichen.
  || (/COCKPIT-PLAN/i.test(text) && ['Objections', 'Questions', 'Stages'].some((w) => hatKopf(text, w)) && !['Einwände', 'Fragen', 'Etappen'].some((w) => hatKopf(text, w)));
const gleicherTitel = (x, titel) => beideNamen(titel).some((t) => glatt(t) === glatt(x));
const TRENNLINIE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const nurZeichen = (zeile) => zeile.replace(/^[\s#*_>]+|[\s*_:]+$/g, '');
const ebene = (zeile) => (zeile.match(/^\s*(#{1,6})(?=[\s\d])/) || ['', ''])[1].length;
const istFett = (zeile) => /^\s*(\*\*|__).+(\*\*|__)\s*:?\s*$/.test(zeile);

// „03 Titel“, „3. Titel“ oder „Punkt 03: Titel“
const nummerUndTitel = (rein) => rein.match(/^(?:(?:Punkt|Vorgabe|Nr\.?|Point|Requirement|No\.?)\s+)?(\d{1,2})\s*[.):–-]?\s+(.+)$/i);

// Zerlegt eine Zeile wie „### Status“, „**Fassung:** Text“ oder „Fragen: keine“.
function teilzeile(zeile, englisch = false) {
  const m = zeile.replace(/^[\s#>]+/, '').match(/^(?:\*\*|__)?\s*(Status|(?:(?:vollständige|neue|geprüfte)\s+)*Fassung|Änderungen|(?:offene\s+)?(?:Rück)?fragen|Anhänge|Widersprüche|Punkte)\s*(:?)\s*(?:\*\*|__)?\s*(:?)\s*(.*)$/i);
  if (!m) return englisch ? englischeTeilzeile(zeile) : null;
  const rest = m[4].replace(/^(\*\*|__)\s*/, '').trim();
  if (rest && !m[2] && !m[3] && !(/^status$/i.test(m[1]) && istStatuswort(rest, englisch))) return null;
  const name = m[1].toLowerCase();
  return { teil: name.endsWith('fassung') ? 'fassung' : name.endsWith('fragen') ? 'fragen' : name, rest };
}

function englischeTeilzeile(zeile) {
  const m = zeile.replace(/^[\s#>]+/, '').match(/^(?:\*\*|__)?\s*((?:(?:full|complete|new|revised|updated)\s+)+text|Changes|(?:open\s+)?Questions|Attachments|Contradictions|Points)\s*(:?)\s*(?:\*\*|__)?\s*(:?)\s*(.*)$/i);
  if (!m) return null;
  const rest = m[4].replace(/^(\*\*|__)\s*/, '').trim();
  if (rest && !m[2] && !m[3]) return null;
  return { teil: /text$/i.test(m[1]) ? 'fassung' : aufDeutsch(m[1].toLowerCase().replace(/^(open\s+)+/, '')), rest };
}

function ohneRand(text) {
  const z = text.split('\n');
  const leer = (x) => !x.trim() || TRENNLINIE.test(x);
  while (z.length && leer(z[0])) z.shift();
  while (z.length && leer(z[z.length - 1])) z.pop();
  return z.join('\n').trim();
}

// „Es wurden keine Widersprüche festgestellt.“ meldet, dass nichts da ist. Nennt der Satz einen Punkt mit Nummer, schränkt er ein oder fragt er, ist es etwas Echtes.
// Eine reine Anzahl, „in den 12 Punkten“, nennt keinen bestimmten.
const REINE_ANZAHL = /\b\d+\s+(?:geprüften\s+)?(?:Punkten?|Vorgaben|points|requirements)(?!\s*\d)(?![a-zäöüß])/gi;
export const meldetNichts = (x) => /^\W*(?:(?:es (?:gibt|wurden?|bestehen|liegen)|ich habe|there (?:are|were|is)|i (?:have|found))\s+)?(?:keine?|none|no)(?![a-zäöüß])/i.test(x) && !/\d|\?|(?<![a-zäöüß])(?:aber|jedoch|sondern|but|however)(?![a-zäöüß])/i.test(x.replace(REINE_ANZAHL, ''));
const NICHTS_EN = /^(?:none|(?:there are |i have )?no(?: further| open| more| other)*(?: objections| questions| contradictions| changes| attachments))(?: at (?:this time|the moment|present))?[.!]?$/i;
// Namen der Felder eines Tests, heutige und frühere, auch fett geschrieben
export const TESTABLAUF = /^\**\s*(?:Testablauf|So|Vorgehen|Test steps|Steps|How)\s*\**\s*:\s*\**\s*/i;
export const SOLLZUSTAND = /^\**\s*(?:Soll-Zustand|Soll|Erwartet|Erwartung|Expected state|Expected result|Expected)\s*\**\s*:\s*\**\s*/i;
// Manche KI schreibt Testablauf und Soll-Zustand in eigene Zeilen unter den Test. Sie gehören zu ihm und sind keine Tests.
const fuegeZusammen = (zeilen) => zeilen.reduce((l, x) => {
  const art = [TESTABLAUF, SOLLZUSTAND].find((r) => r.test(x));
  if (art && l.length && !l.at(-1).split('|').some((y) => art.test(y.trim()))) l[l.length - 1] += ' | ' + x; else l.push(x);
  return l;
}, []);

function liste(text) {
  const aus = [];
  for (const zeile of (text || '').split('\n')) {
    if (!zeile.trim() || TRENNLINIE.test(zeile)) continue;
    const punkt = /^\s*([-*•]\s|\d{1,2}[.)]\s)/.test(zeile);
    if (!punkt && /^\s{2,}\S/.test(zeile) && aus.length) { aus[aus.length - 1] += ' ' + zeile.trim(); continue; }
    aus.push(zeile.replace(/^\s*(?:[-*•]\s+|\d{1,2}[.)]\s+)/, '').trim());
  }
  return aus.filter((x) => x && !/^(keine|none|-)\.?$/i.test(x) && !NICHTS_EN.test(x));
}

function frageAus(text) {
  const m = text.match(/^(?:\*\*|__)?\s*\[(wichtig|später|important|later)\]\s*:?\s*(?:\*\*|__)?\s*:?\s*(.*)$/i);
  return { text: m ? m[2] : text, wichtig: !!m && /wichtig|important/i.test(m[1]) };
}

// Fragen, dazu je Frage die Zeilen „Empfehlung:“, „Weg:“ und „Grund:“. Ohne sie, also im alten Format, bleibt alles leer.
// Gilt nur ohne „Weg:“. Mit einem Weg ist „Nur du“ eine echte Empfehlung, zum Beispiel auf „Wer darf löschen?“.
export const istNurDu = (x) => /^\W*(nur\s+du|only\s+you)\W*$/i.test(x) || /^\W*(nur\s+du|only\s+you)\s*[,.;:–(-]/i.test(x);
export const ohneNurDu = (x) => x.replace(/^\W*(nur\s+du|only\s+you)\W*/i, '');
function fragenAus(text, englisch) {
  const aus = [];
  let feld = '';
  const frei = [];
  const abschliessen = () => { if (frei.length) aus.push(...liste(frei.splice(0).join('\n')).map(frageAus)); };
  const FELD = /^\s*(?:[-*•]\s+)?(?:\*\*|__)?(Empfehlung|Grund|Weg|Recommendation|Reason|Option)(?:\*\*|__)?\s*(?:\d+\s*)?:\s*(?:\*\*|__)?\s*(.*)$/i;
  const feldIn = (z) => { const m = z.match(FELD); return m && (englisch || /^[EGW]/i.test(m[1])) ? m : null; };
  const alle = (text || '').split('\n');
  for (const [nr, zeile] of alle.entries()) {
    const m = feldIn(zeile);
    if (m) abschliessen();
    const f = aus.at(-1);
    if (m && f && /^(weg|option)$/i.test(m[1])) { feld = 'weg'; (f.wege = f.wege || []).push(m[2].trim()); continue; }
    if (m && f) { feld = aufDeutsch(m[1].toLowerCase()); f[feld] = [f[feld], m[2].trim()].filter(Boolean).join(' '); continue; }
    // Ohne Einzug gehört die Zeile nur dazu, wenn sie nicht selbst eine Frage ist.
    const naechste = alle.slice(nr + 1).find((z) => z.trim()) || '';
    const weiter = /^\s{2,}\S/.test(zeile) || (/^\S/.test(zeile) && !/^(\[|#)|\?\W*$/.test(zeile) && !(feldIn(naechste) && /Empfehlung|Recommendation/i.test(naechste)));
    if (feld && f && weiter && !/^\s*([-*•]\s|\d{1,2}[.)]\s)/.test(zeile)) { if (feld === 'weg') f.wege.push(f.wege.pop() + ' ' + zeile.trim()); else f[feld] += ' ' + zeile.trim(); continue; }
    feld = '';
    frei.push(zeile);
  }
  abschliessen();
  for (const f of aus) if (f.empfehlung && !(f.wege || []).length && istNurDu(f.empfehlung)) { const mehr = ohneNurDu(f.empfehlung); if (mehr && !f.grund) f.grund = mehr; f.nurNutzer = true; delete f.empfehlung; }
  // Höchstens zwei weitere Antworten werden Knöpfe. Was darüber hinausgeht, bleibt beim Grund stehen.
  for (const f of aus) if (f.wege && f.wege.length > 2) f.grund = [f.grund, ...f.wege.splice(2)].filter(Boolean).join(' · ');
  return aus.filter((f) => f.text);
}

// Sucht die Teile in einem Block. „Status“ und „Fassung“ gelten beim ersten Mal, „Änderungen“ und „Fragen“ beim letzten.
// So bleibt eine gleichnamige Zwischenüberschrift in einer Fassung Text.
function teileAus(block, stil, letzter, englisch) {
  const erlaubt = (zeile) => (stil === 'raute' ? ebene(zeile) > 0 : stil === 'fett' ? ebene(zeile) > 0 || /^\s*(\*\*|__)/.test(zeile) : true);
  const kandidaten = new Map();
  block.zeilen.forEach((zeile, i) => {
    const t = teilzeile(zeile, englisch);
    if (!t) return;
    const statuszeile = t.teil === 'status' && istStatuswort(t.rest, englisch);
    if (!erlaubt(zeile) && !(statuszeile && !kandidaten.has('fassung'))) return;
    if (['anhänge', 'widersprüche', 'punkte'].includes(t.teil) && !letzter) return;
    if (['status', 'fassung'].includes(t.teil) && kandidaten.has(t.teil)) return;
    kandidaten.set(t.teil, { i, ...t });
  });
  const start = new Map([...kandidaten.values()].map((x) => [x.i, x]));
  const teile = {};
  let teil = '';
  block.zeilen.forEach((zeile, i) => {
    const s = start.get(i);
    if (s) { teil = s.teil; teile[teil] = s.rest ? s.rest + '\n' : ''; return; }
    if (!teil && !teile.status && istStatuswort(zeile, englisch)) { teile.status = zeile; return; }
    teile[teil] = (teile[teil] || '') + zeile + '\n';
  });
  // Text vor dem ersten Teil: ohne eigene Fassung ist er die Fassung, sonst gehört er zur Begründung.
  const davor = ohneRand(teile[''] || '');
  delete teile[''];
  if (davor) {
    if (block.schluss) teile.davor = davor;
    else if (teile.fassung === undefined) teile.fassung = davor;
    else teile['änderungen'] = davor + '\n' + (teile['änderungen'] || '');
  }
  return teile;
}

// frueher: je Punkt seine früheren Namen, falls er inzwischen umbenannt ist
export function liesAntwort(roh, titel, frueher = []) {
  const zeilen = roh.replace(/\r/g, '').split('\n');
  const strich = roh.replace(/[\u2010-\u2015\u2212]/g, '-');
  const englisch = istEnglisch(strich);
  const erg = { format: /COCKPIT-(ANTWORT|ANSWER)/i.test(strich), ende: false, weiter: false, nummer: (strich.match(/^\W*Export\W+([\w-]+)/im) || [])[1] || '', punkte: {}, fremd: [], widerspruch: '', widersprueche: [], allgemein: [] };
  const erkannt = (zeile) => { const m = nummerUndTitel(nurZeichen(zeile)); return m && titel[+m[1] - 1] && [titel[+m[1] - 1], ...(frueher[+m[1] - 1] || [])].some((x) => gleicherTitel(m[2], x)) ? +m[1] - 1 : -1; };
  const erste = zeilen.find((z) => ebene(z) && erkannt(z) >= 0) || zeilen.find((z) => ebene(z) && nummerUndTitel(nurZeichen(z)));
  const punktebene = erste ? ebene(erste) : 0;
  const punkteMitRaute = !!erste;
  const punkteFett = !punkteMitRaute && zeilen.some((z) => istFett(z) && nummerUndTitel(nurZeichen(z)));
  const stil = zeilen.some((z) => ebene(z) && ['status', 'fassung'].includes((teilzeile(z, englisch) || {}).teil)) ? 'raute' : zeilen.some((z) => /^\s*(\*\*|__)/.test(z) && ['status', 'fassung'].includes((teilzeile(z, englisch) || {}).teil)) ? 'fett' : 'schlicht';

  // Was ist diese Zeile? { k } ein erkannter Punkt, { unklar }, { schluss } oder nichts davon
  function deuteKopf(zeile) {
    const e = ebene(zeile);
    const fett = istFett(zeile);
    if (punkteMitRaute && !e) return null;
    const rein = nurZeichen(zeile);
    if (!rein) return null;
    const oben = e > 0 && e <= Math.max(2, punktebene);
    if ((e || fett) && (englisch ? /^(Abschluss|Closing)$/i : /^Abschluss$/i).test(rein)) return { schluss: true };
    if (oben) {
      const t = teilzeile(zeile, englisch);
      if (t && ['widersprüche', 'anhänge', 'punkte'].includes(t.teil)) return { schluss: true, mit: true };
      if (t && punktebene !== 1) return null;
    }
    const k = erkannt(zeile);
    if (k >= 0) return { k, rein };
    const m = nummerUndTitel(rein);
    if (!m && oben) { const j = titel.findIndex((x) => (englisch ? gleicherTitel(rein, x) : glatt(rein) === glatt(x))) >= 0 ? titel.findIndex((x) => (englisch ? gleicherTitel(rein, x) : glatt(rein) === glatt(x))) : frueher.findIndex((n) => (n || []).some((x) => glatt(rein) === glatt(x))); if (j >= 0) return { k: j, rein }; }
    if (oben && !(e > punktebene && punktebene && teilzeile(zeile, englisch))) return { unklar: true, rein };
    if (m && (titel.some((x) => gleicherTitel(m[2], x)) || (punkteFett && fett))) return { unklar: true, rein };
    return null;
  }

  const bloecke = [];
  let ziel = null;
  let nach = -1;
  const neu = (mehr) => { ziel = { kopf: '', zeilen: [], nach, ...mehr }; bloecke.push(ziel); };
  const punktDanach = (i) => zeilen.slice(i + 1).some((z) => { const d = deuteKopf(z); return d && (d.k >= 0 || d.schluss); });
  for (let i = 0; i < zeilen.length; i++) {
    const zeile = zeilen[i];
    if (/^\s*(```|~~~)/.test(zeile)) continue;
    const g = glatt(zeile);
    if ((g === 'ende der antwort' || /^end of (the )?answer$/.test(g)) && !punktDanach(i)) { erg.ende = true; break; }
    if (g === 'fortsetzung folgt' || (englisch && g === 'to be continued')) { erg.weiter = true; neu({ fortsetzung: true }); continue; }
    if (/^cockpit (antwort|answer)( \d+)?$/.test(g) && (!ziel || ebene(zeile) || ziel.fortsetzung)) continue;
    if ((!ziel || ziel.fortsetzung) && /^\W*Export\W+[\w\u2010-\u2015-]+\W*$/i.test(zeile)) continue;
    const kopf = deuteKopf(zeile);
    if (kopf) {
      if (kopf.k >= 0) { nach = kopf.k; neu({ k: kopf.k, kopf: kopf.rein }); }
      else if (kopf.schluss) { neu({ schluss: true, kopf: T('abschluss') }); if (kopf.mit) ziel.zeilen.push(zeile); }
      else neu({ kopf: kopf.rein });
      continue;
    }
    if (ziel) ziel.zeilen.push(zeile);
  }

  const letzterPunkt = bloecke.reduce((z, b, i) => (b.k >= 0 ? i : z), -1);
  bloecke.forEach((b, i) => {
    if (b.fortsetzung && !b.zeilen.some((z) => z.trim())) return;
    b.teile = teileAus(b, stil, b.schluss || i === letzterPunkt, englisch);
    b.fassung = ohneRand((b.teile.fassung || '').split('\n').filter((x) => !(englisch ? /^\s*[-*]?\s*\**(Anhang|Anhänge|Attachments?)\**:\**\s*\d{2}_\S+\s*$/i : /^\s*[-*]?\s*\**(Anhang|Anhänge)\**:\**\s*\d{2}_\S+\s*$/i).test(x)).join('\n'));
    b.status = aufDeutsch(glatt(b.teile.status));
    b.fragen = fragenAus(b.teile.fragen, englisch);
    if (b.schluss || i === letzterPunkt) {
      if (b.schluss) erg.allgemein.push(...b.fragen);
      erg.schluss = erg.schluss || { teile: {} };
      for (const t of ['davor', 'anhänge', 'widersprüche']) if (b.teile[t]) erg.schluss.teile[t] = (erg.schluss.teile[t] || '') + b.teile[t];
    }
    if (b.schluss) return;
    if (b.k >= 0 && !erg.punkte[b.k]) erg.punkte[b.k] = b;
    else erg.fremd.push(b);
  });
  if (erg.schluss && !Object.keys(erg.schluss.teile).length) delete erg.schluss;
  if (erg.schluss) {
    // Wie bei den Fragen dürfen „Empfehlung:“, „Weg:“ und „Grund:“ darunterstehen.
    erg.widersprueche = fragenAus(erg.schluss.teile['widersprüche'], englisch);
    const w = erg.widersprueche.map((x) => x.text);
    erg.widerspruch = w.join('\n');
    for (const x of w) { const m = x.match(/^(?:Punkte?|Points?)\s+(\d{1,2})/i); const b = m && erg.punkte[+m[1] - 1]; if (b) b.fragen.unshift({ text: x, wichtig: true, widerspruch: true }); }
  }
  return erg;
}
const saetze = (x) => { const s = x.trim().split(/(\s*\n\s*|(?<=[^\s.]{2}[.!?])\s+(?=[A-ZÄÖÜ„]))/), a = []; for (let i = 0; i < s.length; i += 2) if (s[i]) a.push({ text: s[i], nach: s[i + 1] || '' }); return a; };
const worte = (x) => x.match(/\s*[^\s.,;:!?]+|\s*[.,;:!?]/g) || [];
function lcs(a, b, gleich) { const t = Array.from({ length: a.length + 1 }, () => new Float64Array(b.length + 1)); for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) { const g = gleich(a[i], b[j]); t[i][j] = Math.max(t[i + 1][j], t[i][j + 1], g ? t[i + 1][j + 1] + g : 0); } const w = []; let i = 0, j = 0; while (i < a.length || j < b.length) { const g = i < a.length && j < b.length ? gleich(a[i], b[j]) : 0; if (g && Math.abs(t[i][j] - t[i + 1][j + 1] - g) < 1e-9) w.push([i++, j++]); else if (j >= b.length || (i < a.length && t[i + 1][j] >= t[i][j + 1])) w.push([i++, -1]); else w.push([-1, j++]); } return w; }
export function vergleiche(alt, neu) {
const A = saetze(alt), B = saetze(neu);
const aehnlich = (x, y) => { const p = worte(x.text).map((q) => q.trim()), q = worte(y.text).map((z) => z.trim()), g = p.filter((z) => q.includes(z)).length * 2 / (p.length + q.length); return g > 0.45 ? g : 0; };
const reihe = (r, art) => r.reduce((z, x) => { const l = z[z.length - 1]; if (l && l.art === x.art) l.text += x.text; else z.push({ ...x }); return z; }, []);
const paare = lcs(A, B, aehnlich), gruppen = [];
for (const [i, j] of paare) { const l = gruppen[gruppen.length - 1], einzeln = i < 0 || j < 0; if (einzeln && l && l.einzeln) { if (i >= 0) l.a.push(A[i]); else l.b.push(B[j]); } else gruppen.push({ einzeln, a: i >= 0 ? [A[i]] : [], b: j >= 0 ? [B[j]] : [] }); }
const fuege = (x) => x.length ? { text: x.map((y, k) => y.text + (k < x.length - 1 ? y.nach || ' ' : '')).join(''), nach: x[x.length - 1].nach } : null;
return gruppen.map((g) => {
const a = fuege(g.a), b = fuege(g.b), wa = a ? worte(a.text) : [], wb = b ? worte(b.text) : [], l = [], r = [];
for (const [p, q] of g.einzeln ? wa.map((x, k) => [k, -1]).concat(wb.map((x, k) => [-1, k])) : lcs(wa, wb, (x, y) => x.trim() === y.trim() ? 1 : 0)) { if (p >= 0 && q >= 0) { l.push({ text: wa[p], art: '' }); r.push({ text: wb[q], art: '' }); } else if (p >= 0) l.push({ text: wa[p], art: 'weg' }); else r.push({ text: wb[q], art: 'dazu' }); }
return { alt: reihe(l), neu: reihe(r), altNach: a ? a.nach : '', neuNach: b ? b.nach : '' };
});
}
// gefuellt: Punkte mit Inhalt, auch wenn er nur aus Skizze, Bild oder Anhang besteht.
// uebersprungen: Nur zu diesen leeren Punkten durfte die KI etwas vorschlagen.
export function werte(erg, titel, texte, gefuellt = texte.map((t) => !!t.trim()), uebersprungen = []) {
const mitF = (x, b) => x + (b.fragen.length ? ', ' + b.fragen.length + (b.fragen.length === 1 ? T('frage-3') : T('fragen-3')) : '');
return titel.map((name, k) => { const b = erg.punkte[k], leer = !gefuellt[k];
if (!b) return { k, art: 'fehlt', text: T('fehlt-in-der-antwort') };
if (leer && uebersprungen[k] && b.fassung) return { k, art: 'neu', vorgeschlagen: true, text: mitF(T('vorschlag-zum'), b), fassung: b.fassung, fragen: b.fragen };
if (leer) return { k, art: 'leer', text: b.fassung ? T('war-leer-die-ki-hat-ihn') : mitF(T('noch-leer'), b), fragen: b.fragen };
if (!b.fassung) return b.status === 'unverändert' ? { k, art: 'gleich', text: mitF(T('keine-aenderung-2'), b), fragen: b.fragen } : { k, art: 'fehlt', ohneText: !!b.status || !b.fragen.length, text: T('kein-neuer-text-gefunden') };
if (gleicherText(b.fassung, texte[k])) return { k, art: 'gleich', text: mitF(T('keine-aenderung-2'), b), fragen: b.fragen };
return { k, art: 'neu', text: b.status === 'unverändert' ? T('als-unveraendert-gemeldet') : mitF(W('Vorschlag'), b), fassung: b.fassung, fragen: b.fragen }; });
}

// ---------- Plan ----------

const PLANTEIL = 'Inhalt|Fertig,? wenn|Tests|Einw(?:ä|ae)nde|Fragen|Etappen';
const PLANTEIL_EN = '|Content|Done,? when|Objections|Questions|Stages';
const SCHLUSSTEILE = ['einwände', 'fragen', 'etappen'];
// Zeichen vor einem Listenpunkt und Fettung am Anfang weg: „- **[Technik]** Titel“, „1. [Technik] Titel“
const punktText = (zeile) => zeile.replace(/^\s*(?:[-•+]\s*|\*(?!\*)\s*|\d+[.)]\s+)/, '').replace(/^(\*\*|__)(.+?)\1/, '$2').trim();
const KEINE = /^(?:(?:es gibt |ich habe )?keine?(?: weiteren| offenen)?(?: einwände| einwaende| fragen)?|none)[.!]?$/i;

// Neu gegliedert am 23.12.2026: Leicht abweichende Schreibweisen gehen durch, alles andere steht in „unklar“.
export function liesPlan(roh) {
  const text = String(roh).normalize('NFC').replace(/\r/g, '');
  const englisch = istEnglisch(text);
  const planteil = '(' + PLANTEIL + (englisch ? PLANTEIL_EN : '') + ')';
  const erg = { format: /COCKPIT-PLAN/i.test(text), ende: /ENDE DES PLANS|END OF (?:THE )?PLAN/i.test(text), etappen: [], einwand: [], unklar: [] };
  const schluss = () => { erg.schluss = erg.schluss || { schluss: true, teile: {} }; return erg.schluss; };
  const ohneWort = !/^\s*(#+|\*\*)[\s*_]*(Etappe|Stage)(?![a-zäöüß])/im.test(text);
  let ziel = null;
  let teil = '';
  const beginne = (name, rest) => { teil = name; ziel.teile[teil] = (ziel.teile[teil] || '') + (rest ? rest + '\n' : ''); };
  // „## 4. Abschluss“ ist der Schlussteil, wenn darunter Einwände, Fragen oder die Zahl der Etappen stehen. Sonst heißt eine Etappe so.
  const vorSchlussteil = (zeile) => new RegExp('^\\s*#+[\\s*_]*(Einw|Fragen|Etappen' + (englisch ? '|Objections|Questions|Stages' : '') + ')', 'im').test(text.slice(text.indexOf(zeile) + zeile.length).split(/^##\s/m)[0]);
  for (const zeile of text.split('\n')) {
    if (/^\s*(?:```|~~~)/.test(zeile) || TRENNLINIE.test(zeile) || /COCKPIT-PLAN|ENDE DES PLANS|END OF (?:THE )?PLAN/i.test(zeile)) continue;
    const wort = zeile.replace(/^[\s#*_]+|[\s*_]+$/g, '');
    const rein = englisch ? wort.replace(/^Stage(?=[\s:.–—-])/i, 'Etappe') : wort;
    const raute = (zeile.match(/^\s*(#{1,6})\s/) || ['', ''])[1].length;
    const kopf = raute > 0 || /^\s*\*\*/.test(zeile);
    const m = kopf && (rein.match(/^Etappe(?:\s+\d+)?\s*[:.–—-]\s*(.+)$/i) || (raute && (rein.match(/^Etappe\s+\d+\s+(.+)$/i) || rein.match(/^Etappe\s+(\D.*)$/i) || rein.match(/^(Etappe\s+\d+)$/i))));
    // So stehen die Etappen seit 0.16.0 in PLAN.md: „## 1. Anfang“. Das gilt nur, wenn keine Überschrift das Wort Etappe trägt.
    const n = !m && ohneWort && raute === 2 && rein.match(/^\d+\s*[.)]\s+(.+)$/);
    if (n && !new RegExp('^(' + PLANTEIL + PLANTEIL_EN + ')(?![a-zäöüß])', 'i').test(n[1]) && !(/^(Abschluss|Closing)\s*:?$/i.test(n[1]) && vorSchlussteil(zeile))) { ziel = { name: n[1], teile: {} }; teil = 'inhalt'; erg.etappen.push(ziel); continue; }
    if (m) { ziel = { name: (m[1] === rein ? wort : m[1]).replace(/^[*_\s]+/, ''), teile: {} }; teil = 'inhalt'; erg.etappen.push(ziel); continue; }
    if (kopf && (englisch ? /^(Abschluss|Closing)\s*:?$/i : /^Abschluss\s*:?$/i).test(rein)) { ziel = schluss(); teil = ''; continue; }
    const u = kopf ? rein.match(new RegExp('^' + planteil + '[*_\\s]*(?::[*_\\s]*(.*))?$', 'i')) : zeile.match(new RegExp('^\\s*' + planteil + '\\s*:\\s*$', 'i'));
    if (u) {
      const name = aufDeutsch(u[1].toLowerCase().replace(',', '').replace('ae', 'ä'));
      if (SCHLUSSTEILE.includes(name)) ziel = schluss();
      if (ziel && ziel.teile) { beginne(name, u[2]); continue; }
    }
    // Eine unbekannte große Überschrift gehört nicht zur Etappe davor.
    if (ziel && raute && raute <= 2) { ziel = {}; erg.unklar.push(wort); continue; }
    if (!ziel || !zeile.trim()) { if (ziel && ziel.teile && teil) ziel.teile[teil] += '\n'; continue; }
    if (ziel.teile && teil) ziel.teile[teil] = (ziel.teile[teil] || '') + zeile + '\n';
    else if (ziel.schluss) erg.unklar.push(wort);
  }
  const liste = (q) => (q || '').split('\n').map(punktText).filter((y) => y && !KEINE.test(y) && !NICHTS_EN.test(y) && !meldetNichts(y));
  for (const e of erg.etappen) { e.inhalt = (e.teile.inhalt || '').trim(); e.fertig = (e.teile['fertig wenn'] || '').trim(); e.tests = fuegeZusammen(liste(e.teile.tests)); }
  const offene = (q) => liste(q).reduce((l, y) => {
    const w = y.match(englisch ? /^(Weg|Lösungsweg|Option|Empfehlung|Recommendation)\s*(?:\d+\s*)?:\s*(.+)$/i : /^(Weg|Lösungsweg|Empfehlung)\s*(?:\d+\s*)?:\s*(.+)$/i);
    const e = l[l.length - 1];
    const g = y.match(englisch ? /^(?:Grund|Reason)\s*:\s*(.+)$/i : /^Grund\s*:\s*(.+)$/i);
    if (g && e) { e.tippgrund = [e.tippgrund, g[1]].filter(Boolean).join(' '); return l; }
    if (w && e) { if (/^[ER]/i.test(w[1]) && e.tipp < 0) e.tipp = e.wege.length; e.wege.push(w[2]); return l; }
    const m = y.match(/^\[(wichtig|später|important|later)\]\s*(.*)$/i);
    const [titel, ...rest] = (m ? m[2] : y).split('|').map((z) => z.trim());
    l.push({ titel, grund: rest.join(' '), wichtig: !!m && /wichtig|important/i.test(m[1]), wege: [], tipp: -1 });
    return l;
  }, []);
  if (erg.schluss) {
    erg.einwand = offene(erg.schluss.teile['einwände']).map((x) => ({ ...x, einwand: true })).concat(offene(erg.schluss.teile.fragen));
    erg.zahl = parseInt(erg.schluss.teile.etappen, 10);
  }
  return erg;
}
