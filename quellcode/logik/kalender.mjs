// Kalenderdatei (.ics) lesen: nur Thema, Datum, Uhrzeit, Ort und die Kennung. Reine Logik.
// Teilnehmer, Einladungstext, Links und Anhänge verlassen diese Datei nie: liesKalenderdatei gibt sie nicht zurück.
import { eintraegeVon, legeAb, setzeFeld, zusatzMit } from './eintraege.mjs';

import { heuteTag } from './heute.mjs';
import { zeitstempel } from './projekt.mjs';
import { neuerTermin, setzeTerminzeit } from './termine.mjs';

export const JE_SERIE = 20;
const TAGMS = 86400000;
// Windows nennt Zeitzonen anders. Die üblichen, der Rest steht meist mit eigenen Regeln in der Datei.
const WINDOWS = { 'W. Europe Standard Time': 'Europe/Berlin', 'Central Europe Standard Time': 'Europe/Budapest', 'Central European Standard Time': 'Europe/Warsaw', 'Romance Standard Time': 'Europe/Paris', 'GMT Standard Time': 'Europe/London', 'Greenwich Standard Time': 'Atlantic/Reykjavik', 'E. Europe Standard Time': 'Europe/Chisinau', 'FLE Standard Time': 'Europe/Kiev', 'GTB Standard Time': 'Europe/Bucharest', 'Turkey Standard Time': 'Europe/Istanbul', 'Russian Standard Time': 'Europe/Moscow', 'Eastern Standard Time': 'America/New_York', 'Central Standard Time': 'America/Chicago', 'Mountain Standard Time': 'America/Denver', 'Pacific Standard Time': 'America/Los_Angeles', 'China Standard Time': 'Asia/Shanghai', 'Tokyo Standard Time': 'Asia/Tokyo', 'India Standard Time': 'Asia/Kolkata', 'AUS Eastern Standard Time': 'Australia/Sydney' };

// ---------- Text ----------
// Umgebrochene Zeilen gehören zusammen. Das geschieht vor dem Umwandeln in Text, denn der Umbruch darf mitten in einem Umlaut liegen.
function inZeilen(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new TextEncoder().encode(String(bytes));
  const aus = new Uint8Array(b.length);
  let n = 0;
  for (let i = 0; i < b.length; i += 1) {
    const cr = b[i] === 13 && b[i + 1] === 10;
    if ((cr || b[i] === 10) && [32, 9].includes(b[i + (cr ? 2 : 1)])) { i += cr ? 2 : 1; continue; }
    aus[n++] = b[i];
  }
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(aus.subarray(0, n)); } catch { text = new TextDecoder('windows-1252').decode(aus.subarray(0, n)); }
  return text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
}
function eigenschaft(zeile) {
  // Ein Doppelpunkt in Anführungszeichen gehört zum Zusatz, nicht zum Wert.
  const m = /^([A-Za-z0-9-]+)((?:;[^=;:]+=(?:"[^"]*"|[^;:"]*)(?:,(?:"[^"]*"|[^;:"]*))*)*):([^]*)$/.exec(zeile);
  if (!m) return null;
  const zusatz = {};
  for (const x of m[2].matchAll(/;([^=;:]+)=("[^"]*"|[^;:"]*)/g)) zusatz[x[1].toUpperCase()] = x[2].replace(/^"|"$/g, '');
  return { name: m[1].toUpperCase(), zusatz, wert: m[3] };
}
const klartext = (x) => String(x || '').replace(/\\([\\;,nN])/g, (_, z) => (/n/i.test(z) ? ' ' : z)).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
// Ein Ort darf eine Adresse im Netz enthalten, zum Beispiel für eine Videokonferenz. Links werden nicht übernommen.
const ohneLinks = (x) => klartext(x).replace(/\b(?:https?|ftp|tel|sip|mailto|javascript|data):\S*/gi, '').replace(/\bwww\.\S+/gi, '').replace(/\s*[;,|(<-]*\s*$/, '').replace(/^\s*[;,|)>-]+\s*/, '').replace(/\s+/g, ' ').trim();

// ---------- Zeit ----------
// Eine Uhrzeit ohne Zone steht als Zahl da, so als wäre sie Weltzeit: „wand“. Erst mit der Zone wird daraus ein Zeitpunkt.
const wand = (j, m, t, h = 0, min = 0, s = 0) => Date.UTC(j, m - 1, t, h, min, s);
const wandTag = (w) => new Date(w).toISOString().slice(0, 10);
const uhrVon = (w) => new Date(w).toISOString().slice(11, 16);
function zeitwert(roh, zusatz = {}) {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(String(roh || '').trim());
  if (!m) return null;
  const [j, mo, t] = [+m[1], +m[2], +m[3]];
  const w = wand(j, mo, t, +(m[4] || 0), +(m[5] || 0), Math.min(59, +(m[6] || 0)));
  if (j < 1601 || new Date(wand(j, mo, t)).getUTCDate() !== t || mo > 12 || +(m[4] || 0) > 23 || +(m[5] || 0) > 59) return null;
  return { wand: w, ganz: m[4] === undefined || zusatz.VALUE === 'DATE', utc: !!m[7], zone: zusatz.TZID || '' };
}
const uhren = new Map();
function versatzIn(zone, zeitpunkt) {
  if (!uhren.has(zone)) uhren.set(zone, new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  const x = Object.fromEntries(uhren.get(zone).formatToParts(new Date(zeitpunkt)).map((p) => [p.type, +p.value]));
  return wand(x.year, x.month, x.day, x.hour, x.minute, x.second) - Math.floor(zeitpunkt / 1000) * 1000;
}
const zuZeitpunkt = (w, versatz) => { const a = w - versatz(w); return w - versatz(a); };
const kennt = (zone) => { try { new Intl.DateTimeFormat('en-US', { timeZone: zone }); return true; } catch { return false; } };
const versatzwert = (x) => { const m = /^([+-])(\d\d)(\d\d)(\d\d)?$/.exec(String(x || '').trim()); return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) * 60000 : null; };

// Die Regeln einer Zeitzone aus der Datei selbst, VTIMEZONE
function zoneAusDatei(regeln) {
  const alle = regeln.map((r) => ({ beginn: zeitwert((r.DTSTART || {}).wert), nach: versatzwert((r.TZOFFSETTO || {}).wert), vor: versatzwert((r.TZOFFSETFROM || {}).wert), regel: r.RRULE ? regelAus(r.RRULE.wert) : null })).filter((r) => r.beginn && r.nach !== null);
  if (!alle.length) return null;
  const letzter = (r, w) => {
    if (!r.regel) return r.beginn.wand <= w ? r.beginn.wand : -Infinity;
    const jahr = new Date(w).getUTCFullYear();
    let gut = -Infinity;
    for (const j of [jahr - 1, jahr]) for (const x of tageImJahr(r.regel, j, r.beginn.wand)) { const z = x + (r.beginn.wand % TAGMS + TAGMS) % TAGMS; if (z <= w && z >= r.beginn.wand && (!r.regel.bis || z <= r.regel.bis + 2 * TAGMS)) gut = Math.max(gut, z); }
    return gut;
  };
  return (w) => { const x = alle.map((r) => [letzter(r, w), r]).sort((a, b) => b[0] - a[0])[0]; return x[0] === -Infinity ? alle.map((r) => r).sort((a, b) => a.beginn.wand - b.beginn.wand)[0].vor ?? x[1].nach : x[1].nach; };
}

// ---------- Serien ----------
const WOCHENTAGE = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const KANN = new Set(['FREQ', 'INTERVAL', 'COUNT', 'UNTIL', 'BYDAY', 'BYMONTHDAY', 'BYMONTH', 'BYSETPOS', 'WKST']);
function regelAus(roh) {
  const r = Object.fromEntries(String(roh || '').trim().toUpperCase().split(';').filter(Boolean).map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; }));
  const zahlen = (x) => (x ? x.split(',').map(Number) : null);
  const tage = r.BYDAY ? r.BYDAY.split(',').map((x) => /^([+-]?\d{1,2})?(SU|MO|TU|WE|TH|FR|SA)$/.exec(x)) : null;
  const bis = r.UNTIL ? zeitwert(r.UNTIL) : null;
  const gut = Object.keys(r).every((k) => KANN.has(k)) && ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(r.FREQ) && (!tage || tage.every(Boolean)) && (!r.UNTIL || bis) && [r.INTERVAL, r.COUNT].every((x) => x === undefined || /^[1-9]\d{0,4}$/.test(x))
    && [zahlen(r.BYMONTHDAY), zahlen(r.BYMONTH), zahlen(r.BYSETPOS)].every((l) => !l || l.every((n) => Number.isInteger(n) && n !== 0)) && !(['DAILY', 'WEEKLY'].includes(r.FREQ) && ((tage && tage.some((x) => x[1])) || r.BYSETPOS || (r.FREQ === 'WEEKLY' && r.BYMONTHDAY))) && (!r.BYSETPOS || !!(r.BYDAY || r.BYMONTHDAY)) && !(r.FREQ === 'YEARLY' && r.BYDAY && !r.BYMONTH);
  return { gut, art: r.FREQ, alle: +(r.INTERVAL || 1), zahl: r.COUNT ? +r.COUNT : null, bis: bis ? bis.wand : null, bisUtc: !!(bis && bis.utc), bisGanz: !!(bis && bis.ganz), tage: tage && tage.every(Boolean) ? tage.map((x) => [x[1] ? +x[1] : 0, WOCHENTAGE.indexOf(x[2])]) : null, monatstage: zahlen(r.BYMONTHDAY), monate: zahlen(r.BYMONTH), platz: zahlen(r.BYSETPOS), wochenanfang: Math.max(0, r.WKST ? WOCHENTAGE.indexOf(r.WKST) : 1) };
}
function tageImMonat(regel, j, m, beginn) {
  const letzte = new Date(Date.UTC(j, m, 0)).getUTCDate();
  const alle = Array.from({ length: letzte }, (_, i) => wand(j, m, i + 1));
  let l = alle;
  if (regel.monatstage) l = l.filter((_, i) => regel.monatstage.some((n) => (n > 0 ? n === i + 1 : letzte + n === i)));
  if (regel.tage) l = l.filter((x) => { const t = new Date(x).getUTCDate(); return regel.tage.some(([n, w]) => new Date(x).getUTCDay() === w && (!n || (n > 0 ? Math.ceil(t / 7) === n : Math.ceil((letzte - t + 1) / 7) === -n))); });
  if (!regel.monatstage && !regel.tage) l = l.filter((x) => new Date(x).getUTCDate() === new Date(beginn).getUTCDate());
  return regel.platz ? l.filter((_, i) => regel.platz.some((n) => (n > 0 ? n === i + 1 : l.length + n === i))) : l;
}
const tageImJahr = (regel, j, beginn) => (regel.monate || [new Date(beginn).getUTCMonth() + 1]).flatMap((m) => tageImMonat(regel, j, m, beginn)).sort((a, b) => a - b);

// Alle Beginnzeiten der Serie in der Zeit ihrer Zone, der Reihe nach
function* serientage(regel, beginn) {
  const uhr = ((beginn % TAGMS) + TAGMS) % TAGMS;
  const tag = beginn - uhr;
  const d = new Date(tag);
  const [j, m] = [d.getUTCFullYear(), d.getUTCMonth()];
  const passt = (x) => (!regel.monate || regel.monate.includes(new Date(x).getUTCMonth() + 1)) && (!regel.monatstage || tageImMonat({ monatstage: regel.monatstage }, new Date(x).getUTCFullYear(), new Date(x).getUTCMonth() + 1, x).includes(x));
  for (let i = 0; i < 40000; i += 1) {
    const n = i * regel.alle;
    let l = [];
    if (regel.art === 'DAILY') { const x = tag + n * TAGMS; l = passt(x) && (!regel.tage || regel.tage.some(([, w]) => w === new Date(x).getUTCDay())) ? [x] : []; }
    if (regel.art === 'WEEKLY') { const woche = tag - ((d.getUTCDay() - regel.wochenanfang + 7) % 7) * TAGMS + n * 7 * TAGMS; l = (regel.tage || [[0, d.getUTCDay()]]).map(([, w]) => woche + ((w - regel.wochenanfang + 7) % 7) * TAGMS).filter(passt).sort((a, b) => a - b); }
    if (regel.art === 'MONTHLY') { const mo = new Date(Date.UTC(j, m + n, 1)); if (!regel.monate || regel.monate.includes(mo.getUTCMonth() + 1)) l = tageImMonat(regel, mo.getUTCFullYear(), mo.getUTCMonth() + 1, beginn); }
    if (regel.art === 'YEARLY') l = tageImJahr(regel, j + n, beginn);
    for (const x of l) if (x + uhr >= beginn) yield x + uhr;
    if (new Date(tag).getUTCFullYear() + (regel.art === 'YEARLY' ? n : 0) > 2200) return;
  }
}

// ---------- Datei ----------
function bausteine(zeilen) {
  const [termine, zonen, stapel] = [[], new Map(), []];
  let kalender = false;
  for (const zeile of zeilen) {
    const x = eigenschaft(zeile);
    if (!x) continue;
    if (x.name === 'BEGIN') { const art = x.wert.trim().toUpperCase(); stapel.push({ art, felder: {}, ausnahmen: [], dazu: [], teile: [] }); if (art === 'VCALENDAR') kalender = true; continue; }
    const oben = stapel[stapel.length - 1];
    if (x.name === 'END') {
      const art = x.wert.trim().toUpperCase();
      if (!oben || !stapel.some((y) => y.art === art)) continue;
      while (stapel.length) {
        const y = stapel.pop();
        const drueber = stapel[stapel.length - 1];
        if (y.art === 'VEVENT') termine.push({ ...y, abgesagt: stapel.some((z) => z.art === 'VCALENDAR' && String((z.felder.METHOD || {}).wert).toUpperCase() === 'CANCEL') });
        else if (['STANDARD', 'DAYLIGHT'].includes(y.art) && drueber) drueber.teile.push(y.felder);
        else if (y.art === 'VTIMEZONE' && y.felder.TZID) zonen.set(y.felder.TZID.wert, y.teile);
        if (y.art === art) break;
      }
      continue;
    }
    if (!oben) continue;
    // Nur was gebraucht wird, kommt überhaupt in den Speicher.
    if (x.name === 'EXDATE') oben.ausnahmen.push(x);
    else if (x.name === 'RDATE') oben.dazu.push(x);
    else if (['UID', 'SUMMARY', 'DTSTART', 'LOCATION', 'STATUS', 'SEQUENCE', 'RRULE', 'EXRULE', 'RECURRENCE-ID', 'METHOD', 'TZID', 'TZOFFSETTO', 'TZOFFSETFROM'].includes(x.name)) { if (x.name === 'RRULE' && oben.felder.RRULE) oben.mehrRegeln = true; oben.felder[x.name] = x; }
  }
  // Eine abgeschnittene Datei: Ein Termin ohne Ende zählt nicht.
  return { kalender, termine, zonen, offen: stapel.filter((x) => x.art === 'VEVENT').length };
}

// Gibt { fehler } oder { termine, unlesbar }. ort: Zeitzone dieses Rechners, für Tests wählbar
export function liesKalenderdatei(bytes, { jetzt = new Date(), ort = Intl.DateTimeFormat().resolvedOptions().timeZone } = {}) {
  const { kalender, termine, zonen, offen } = bausteine(inZeilen(bytes));
  if (!kalender) return { fehler: 'keinkalender' };
  let unlesbar = offen;
  const heute = heuteTag(jetzt);
  const versaetze = new Map();
  const versatzZu = (zone) => {
    if (!versaetze.has(zone)) {
      const kurz = zone.replace(/^\/[^/]+\/[^/]+\//, '');
      const name = [zone, kurz, WINDOWS[zone]].find((x) => x && !/^[+-]?\d/.test(x) && kennt(x));
      versaetze.set(zone, name ? (w) => versatzIn(name, w) : zonen.has(zone) ? (() => { const z = zoneAusDatei(zonen.get(zone)); return z && Object.assign((w) => z(w), { wand: true }); })() : null);
    }
    return versaetze.get(zone);
  };
  // Aus der Zeit der Zone wird Datum und Uhrzeit dieses Rechners. Ganze Tage bleiben, wie sie sind.
  const hier = (w, zeit) => {
    if (zeit.ganz) return { datum: wandTag(w), uhrzeit: null, pruefen: false, punkt: w };
    if (!zeit.utc && !zeit.zone) return { datum: wandTag(w), uhrzeit: uhrVon(w), pruefen: false, punkt: w };
    const versatz = zeit.utc ? () => 0 : versatzZu(zeit.zone);
    if (!versatz) return { datum: wandTag(w), uhrzeit: uhrVon(w), pruefen: true, punkt: w };
    // Regeln aus der Datei gelten für die Zeit an der Wand, die der Zeitzonenliste für den Zeitpunkt.
    const punkt = versatz.wand ? w - versatz(w) : zuZeitpunkt(w, versatz);
    const da = punkt + versatzIn(ort, punkt);
    return { datum: wandTag(da), uhrzeit: uhrVon(da), pruefen: false, punkt };
  };
  const werte = (x) => x.wert.split(',').map((y) => zeitwert(y.split('/')[0], x.zusatz)).filter(Boolean);
  const alle = [];
  for (const t of termine) {
    const f = t.felder;
    const zeit = f.DTSTART ? zeitwert(f.DTSTART.wert, f.DTSTART.zusatz) : null;
    if (!zeit) { unlesbar += 1; continue; }
    alle.push({ t, zeit, uid: klartext((f.UID || {}).wert) || null, folge: parseInt((f.SEQUENCE || {}).wert, 10) || 0, titel: klartext((f.SUMMARY || {}).wert), ort: ohneLinks((f.LOCATION || {}).wert) || null, abgesagt: t.abgesagt || /^\s*CANCELLED\s*$/i.test((f.STATUS || {}).wert || ''), einzeln: f['RECURRENCE-ID'] ? zeitwert(f['RECURRENCE-ID'].wert, f['RECURRENCE-ID'].zusatz) : null, abJetzt: f['RECURRENCE-ID'] && f['RECURRENCE-ID'].zusatz.RANGE });
  }
  // Steht derselbe Termin mehrmals da, gilt die neueste Fassung.
  const neueste = new Map();
  alle.forEach((x, i) => { const k = x.uid ? x.uid + '#' + (x.einzeln ? hier(x.einzeln.wand, x.einzeln).punkt : '') : 'ohne' + i; const da = neueste.get(k); if (!da || x.folge >= da.folge) neueste.set(k, x); });
  const gelesen = [...neueste.values()];
  const einzelne = new Map();
  for (const x of gelesen.filter((y) => y.einzeln && y.uid)) { if (!einzelne.has(x.uid)) einzelne.set(x.uid, []); einzelne.get(x.uid).push(x); }
  const aus = [];
  const fuegeAn = (x, w, zeit, mehr = {}) => { const h = hier(w, zeit); aus.push({ titel: x.titel, datum: h.datum, uhrzeit: h.uhrzeit, ort: x.ort, pruefen: h.pruefen, abgesagt: x.abgesagt, serie: false, mehr: false, reihe: x.uid || x.titel, kennung: x.uid, ...mehr }); };
  const kennungVon = (uid, w, zeit) => { const h = hier(w, zeit); return uid + '#' + (zeit.ganz ? wandTag(w) : new Date(h.punkt).toISOString().slice(0, 16)); };
  const [j, m, tg] = heute.split('-').map(Number);
  const ende = wandTag(wand(j + 1, m, tg));
  for (const x of gelesen.filter((y) => !y.einzeln)) {
    const { t, zeit } = x;
    const regel = t.felder.RRULE ? regelAus(t.felder.RRULE.wert) : null;
    if (!regel && !t.dazu.length) { fuegeAn(x, zeit.wand, zeit); continue; }
    const teile = (x.uid && einzelne.get(x.uid)) || [];
    const dazu = t.dazu.flatMap(werte);
    // Was sich nicht sicher auswerten lässt, steht als ein Termin da, mit einem Satz dazu.
    if ((regel && !regel.gut) || t.felder.EXRULE || t.mehrRegeln || teile.some((y) => y.abJetzt) || dazu.some((y) => y.ganz !== zeit.ganz || y.utc !== zeit.utc || y.zone !== zeit.zone)) { fuegeAn(x, zeit.wand, zeit, { serie: true, mehr: true }); continue; }
    const weg = t.ausnahmen.flatMap(werte);
    const punkte = new Set(weg.filter((y) => !y.ganz || zeit.ganz).map((y) => (zeit.ganz ? wandTag(y.wand) : String(hier(y.wand, y).punkt))));
    const wegtage = new Set(weg.filter((y) => y.ganz && !zeit.ganz).map((y) => wandTag(y.wand)));
    const anders = new Map(teile.map((y) => [zeit.ganz || y.einzeln.ganz ? wandTag(y.einzeln.wand) : String(hier(y.einzeln.wand, y.einzeln).punkt), y]));
    const bis = regel && regel.bis !== null ? (w) => (regel.bisGanz ? wandTag(w) <= wandTag(regel.bis) : zeit.ganz ? w <= regel.bis : regel.bisUtc ? hier(w, zeit).punkt <= regel.bis : w <= regel.bis) : () => true;
    const kommt = [];
    let gezaehlt = 0;
    const nimm = (w) => {
      const h = hier(w, zeit);
      if (h.datum < heute || kommt.length >= JE_SERIE) return;
      const k = zeit.ganz ? wandTag(w) : String(h.punkt);
      if (punkte.has(k) || wegtage.has(wandTag(w)) || anders.has(k) || anders.has(wandTag(w))) return;
      kommt.push(w);
    };
    if (regel) for (const w of serientage(regel, zeit.wand)) { gezaehlt += 1; if ((regel.zahl && gezaehlt > regel.zahl) || !bis(w) || wandTag(w) > ende) break; nimm(w); if (kommt.length >= JE_SERIE) break; } else nimm(zeit.wand);
    dazu.forEach((y) => { if (wandTag(y.wand) <= ende) nimm(y.wand); });
    kommt.sort((a, b) => a - b).forEach((w) => fuegeAn(x, w, zeit, { serie: true, kennung: x.uid ? kennungVon(x.uid, w, zeit) : null }));
    const letzter = kommt.length >= JE_SERIE ? hier(kommt[kommt.length - 1], zeit).datum : ende;
    for (const y of teile) { const h = hier(y.zeit.wand, y.zeit); if (h.datum >= heute && h.datum <= letzter) fuegeAn({ ...y, titel: y.titel || x.titel, abgesagt: y.abgesagt || x.abgesagt }, y.zeit.wand, y.zeit, { serie: true, kennung: kennungVon(y.uid, y.einzeln.wand, y.einzeln) }); }
    einzelne.delete(x.uid);
  }
  // Einzelne Termine einer Serie, deren Serie nicht in der Datei steht
  for (const l of einzelne.values()) for (const y of l) fuegeAn(y, y.zeit.wand, y.zeit, { serie: true, kennung: kennungVon(y.uid, y.einzeln.wand, y.einzeln) });
  if (!aus.length && !unlesbar) return { fehler: 'leer' };
  if (!aus.length) return { fehler: 'beschaedigt' };
  return { termine: aus, unlesbar };
}

// ---------- Vergleich mit dem Projekt ----------
const gleichesWort = (a, b) => String(a || '').trim().toLocaleLowerCase('de') === String(b || '').trim().toLocaleLowerCase('de');
// stand: geaendert, abgesagt, neu, da oder weg. „weg“ ist abgesagt und stand nie im Projekt. Es wird nur gezeigt. Vorausgewählt ist nur „geaendert“.
export function vergleicheKalender(daten, termine, heute = heuteTag()) {
  const da = [...eintraegeVon(daten, 'termin'), ...eintraegeVon(daten, 'termin', 'archiv')].map((e) => ({ e, z: zusatzMit(daten, e.eintrag_id) }));
  const belegt = new Set();
  const liste = [];
  const gesehen = new Set();
  for (const t of termine) {
    const doppelt = [t.kennung, t.titel, t.datum, t.uhrzeit].join('|');
    if (gesehen.has(doppelt)) continue;
    gesehen.add(doppelt);
    const frei = (x) => !belegt.has(x.e.eintrag_id);
    const x = (t.kennung && da.find((y) => frei(y) && y.z.kalender_id === t.kennung)) || da.find((y) => frei(y) && !y.z.kalender_id && gleichesWort(y.e.titel, t.titel) && y.z.datum === t.datum && (y.z.uhrzeit || null) === t.uhrzeit) || null;
    if (!x) { liste.push({ ...t, stand: t.abgesagt ? 'weg' : 'neu', id: null, bisher: null }); continue; }
    belegt.add(x.e.eintrag_id);
    const archiv = x.e.ablage === 'archiv';
    const anders = [x.z.datum !== t.datum ? 'datum' : '', (x.z.uhrzeit || null) !== t.uhrzeit ? 'uhrzeit' : '', t.ort && !gleichesWort(x.z.ort, t.ort) ? 'ort' : ''].filter(Boolean);
    liste.push({ ...t, titel: t.titel || x.e.titel, stand: archiv ? 'da' : t.abgesagt ? 'abgesagt' : anders.length ? 'geaendert' : 'da', archiv, anders, id: x.e.eintrag_id, bisher: { datum: x.z.datum || null, uhrzeit: x.z.uhrzeit || null, ort: x.z.ort || null } });
  }
  const platz = { geaendert: 0, abgesagt: 1, neu: 2, da: 3, weg: 4 };
  const zeit = (t) => t.datum + ' ' + (t.uhrzeit || '');
  // Was noch kommt, steht vor dem, was vorbei ist.
  return liste.sort((a, b) => platz[a.stand] - platz[b.stand] || (a.datum < heute) - (b.datum < heute) || (zeit(a) < zeit(b) ? -1 : zeit(a) > zeit(b) ? 1 : 0)).map((t, i) => ({ ...t, nr: i }));
}
// Die drei Gruppen auf der Seite. Eine Serie ist eine Zeile, auch wenn von ihr nur ein Termin kommt.
export function kalendergruppen(liste) {
  const abgesagt = liste.filter((t) => ['abgesagt', 'weg'].includes(t.stand));
  const rest = liste.filter((t) => !abgesagt.includes(t));
  const serien = [];
  for (const t of rest.filter((x) => x.serie)) { const da = serien.find((s) => s.reihe === t.reihe); if (da) da.termine.push(t); else serien.push({ reihe: t.reihe, titel: t.titel, termine: [t] }); }
  for (const s of serien) s.termine.sort((a, b) => (a.datum + (a.uhrzeit || '') < b.datum + (b.uhrzeit || '') ? -1 : 1));
  return { serien, einzeln: rest.filter((t) => !t.serie), abgesagt };
}
export const waehlbar = (t) => !['da', 'weg'].includes(t.stand);
// Übernimmt nur, was angekreuzt ist. Gibt zurück, wie viele neu, geändert und abgesagt sind.
export function uebernimmKalender(daten, liste, gewaehlt, ohneThema = 'Termin', jetzt = zeitstempel()) {
  const n = { neu: 0, geaendert: 0, abgesagt: 0 };
  for (const t of liste) {
    if (t.stand === 'da') { if (t.kennung && gewaehlt.size && !t.archiv && !zusatzMit(daten, t.id).kalender_id) setzeFeld(daten, t.id, 'kalender_id', t.kennung, jetzt); continue; }
    if (!gewaehlt.has(t.nr) || t.stand === 'weg') continue;
    n[t.stand] += 1;
    if (t.stand === 'neu') { neuerTermin(daten, t.titel || ohneThema, { datum: t.datum, uhrzeit: t.uhrzeit, ort: t.ort, kalender_id: t.kennung, uhrzeit_pruefen: t.pruefen }, jetzt); continue; }
    if (t.stand === 'abgesagt') { legeAb(daten, t.id, 'archiv', jetzt); continue; }
    for (const f of ['datum', 'uhrzeit']) if (t.anders.includes(f)) setzeTerminzeit(daten, t.id, f, t[f], new Date(jetzt));
    if (t.anders.includes('ort')) setzeFeld(daten, t.id, 'ort', t.ort, jetzt);
    setzeFeld(daten, t.id, 'uhrzeit_pruefen', !!t.pruefen, jetzt);
    if (t.kennung) setzeFeld(daten, t.id, 'kalender_id', t.kennung, jetzt);
  }
  return n;
}
