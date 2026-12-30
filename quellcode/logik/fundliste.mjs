// Liest COCKPIT-FUNDLISTE, die Antwort auf eine Suche nach Unterlagen. Reine Logik. Alles daraus ist Text, eine Adresse prüft erst adresse.mjs.
import { antwortzeilen, datumAus, linkAus } from './pmformat.mjs';
import { quelleHeisst, suchRundenVon } from './quellen.mjs';

const FUNDKOPF = /^[\s>#*]*COCKPIT-(FUNDLISTE|FINDINGS)\b/im;
const FUNDENDE = /^[\s>#*]*(ENDE DER FUNDLISTE|END OF THE FINDINGS)\W*$/im;
const SUCHPROMPT = /(^|\n)#+ (Auftrag: Unterlagen zu einem Projekt suchen|Task: Search for documents about a project)/;
export const istSuchprompt = (roh) => SUCHPROMPT.test(String(roh || ''));
export const istFundliste = (roh) => FUNDKOPF.test(String(roh || ''));

const TEILE = [['quellen', /^(quellen|sources)$/], ['funde', /^(funde|fundliste|finds|findings)$/], ['abschluss', /^(abschluss|summary)$/]];
const STAENDE = [['zu', /kein(en)? zugriff|no access/i], ['leer', /nichts gefunden|nothing found|nicht gefunden|not found/i], ['da', /gefunden|found/i]];
// „Planner: kein Zugriff“. Liefert { name, stand } mit da, leer oder zu, sonst null.
export function quellenzeileAus(zeile) {
  const m = /^[\s>*•–-]*(.+)[:|]\s*[*_`]*\s*(kein(?:en)? Zugriff|nichts gefunden|nicht gefunden|gefunden|no access|nothing found|not found|found)\b/i.exec(String(zeile || ''));
  return m ? { name: m[1].replace(/[*_`]/g, '').trim(), stand: STAENDE.find(([, r]) => r.test(m[2]))[0] } : null;
}
const ohneSterne = (x) => String(x ?? '').replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim().slice(0, 300);
const UNSICHER = /^[(\s]*(unsicher|unsure|uncertain)[)\s.]*$/i;
const NACH_ADRESSE = /^(?:\[[^\]]*\]\(.+\)|<[^>]+>|[a-z][a-z\d+.-]*:\S+|www\.\S+)$/i;
function fundAus(zeile) {
  const teile = zeile.replace(/^\|/, '').replace(/\|\s*$/, '').replace(/\\\|/g, '/').split('|').map((x) => x.trim());
  if (/^\**F\s?\d+\**[.:)]?$/i.test(teile[0])) teile.shift(); else teile[0] = teile[0].replace(/^\**F\s?\d+\**[.:)]?\s+/i, '');
  const f = { art: '', name: '', datum: null, wo: '', link: '', unsicher: false };
  const rest = [];
  teile.forEach((x, i) => {
    if (!x || /^(kein(e[rn]?)? link|no link|-|–)$/i.test(x)) return;
    if (UNSICHER.test(x)) { f.unsicher = true; return; }
    const y = x.replace(/^link\s*:\s*/i, '');
    // „mailto:“ und „javascript:“ sind hier auch Adressen. „Re:Zelt“ ganz vorn ist ein Betreff.
    if (i >= 2 && !f.link && NACH_ADRESSE.test(y)) { f.link = linkAus(y); return; }
    if (i >= 1 && !f.datum && x.length < 24 && datumAus(x)) { f.datum = datumAus(x); return; }
    if (i >= 1 && /^(kein datum|no date)$/i.test(x)) return;
    rest.push(ohneSterne(x));
  });
  if (!f.unsicher && rest.length && /\s\(?(unsicher|unsure)\)?$/i.test(rest.at(-1))) { f.unsicher = true; rest.push(rest.pop().replace(/[\s,]*\(?(unsicher|unsure)\)?$/i, '')); }
  if (rest.length === 1) [f.name] = rest; else [f.art, f.name] = rest;
  f.wo = rest.slice(2).join(', ');
  return f.name ? f : null;
}

// ort und runde: wonach gesucht wurde. Eine Quelle, zu der nichts dasteht, fehlt in quellen.
export function liesFundliste(roh, ort, runde) {
  const { zeilen } = antwortzeilen(roh);
  const e = { kopf: istFundliste(roh), ende: FUNDENDE.test(String(roh)), suche: '', quellen: {}, funde: [], weitere: false, zahl: null, nichtErkannt: [] };
  let teil = '';
  for (const z of zeilen) {
    const t = z.trim();
    if (!t || FUNDKOPF.test(t) || FUNDENDE.test(t) || /^(```|~~~)/.test(t)) continue;
    const nr = /^[\s>*-]*(?:Suche|Search)\**\s*:\s*\**\s*([\w-]+)/i.exec(t);
    if (nr && !teil) { e.suche = nr[1]; continue; }
    const k = /^#{1,6}\s*(.+?)\s*#*$/.exec(t) || /^\*\*([^*]+)\*\*:?$/.exec(t);
    if (k) { const wort = k[1].replace(/[*:_]/g, '').trim().toLowerCase(); teil = (TEILE.find(([, r]) => r.test(wort)) || [''])[0]; if (!teil) e.nichtErkannt.push(t); continue; }
    if (teil === 'quellen') {
      const q = quellenzeileAus(t); const i = q ? quelleHeisst(ort, runde, q.name) : -1;
      if (i < 0) e.nichtErkannt.push(t); else e.quellen[i] = q.stand;
    } else if (teil === 'funde') {
      if (/^[\s*•–-]*(keine?|none|no finds)\b[^|]*$/i.test(t)) continue;
      const f = t.includes('|') || /^[-*•]/.test(t) ? fundAus(t.replace(/^[-*•–]\s+/, '')) : null;
      if (f) e.funde.push(f); else e.nichtErkannt.push(t);
    } else if (teil === 'abschluss') {
      const m = /^[\s*-]*(Funde|Finds|Findings)\**\s*:\s*\**\s*(\d+)/i.exec(t);
      if (m) e.zahl = +m[2]; else if (/^[\s*-]*(Weitere|More)\**\s*:/i.test(t)) e.weitere = /:\s*\**\s*(ja|yes)/i.test(t); else e.nichtErkannt.push(t);
    }
  }
  e.erkannt = !!(Object.keys(e.quellen).length || e.funde.length);
  return e;
}

// Ergebnis: { fehler } mit leer, eigen, schonstand, keinefunde, offen oder suchnummer, dazu gelesen
export function pruefeFundliste(roh, a, runde) {
  if (!String(roh || '').trim()) return { fehler: 'leer' };
  if (istSuchprompt(roh)) return { fehler: 'eigen' };
  if (!istFundliste(roh) && antwortzeilen(roh).kopf) return { fehler: 'schonstand' };
  const gelesen = liesFundliste(roh, a.suche.ort, runde);
  if (!gelesen.erkannt) return { fehler: 'keinefunde', gelesen };
  const m = /^(.+)-S(\d+)$/i.exec(gelesen.suche);
  if (m && !([a.nummer, a.suche.fremd].includes(m[1]) && +m[2] === runde + 1)) return { fehler: 'suchnummer', gelesen, nummer: m[1] };
  return { ...(gelesen.ende ? {} : { fehler: 'offen' }), gelesen };
}
export const quellenDerRunde = (ort, runde) => suchRundenVon(ort)[runde].quellen;
