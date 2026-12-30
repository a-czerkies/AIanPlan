// Sieht still nach, ob im gemeinsamen Ordner etwas Neues liegt. Hier wird nur gelesen, und nur mit der Erlaubnis, die es schon gibt.
import { heisstWieAustausch, TAUSCHGRENZEN } from './austauschordner.mjs';

// gesamt: So lange darf ein Durchgang höchstens dauern. lesen: so lange eine einzelne Datei
export const NACHSEHGRENZEN = { ...TAUSCHGRENZEN, gesamt: 15000, lesen: 5000 };

// Aus Name, Größe und Zeit wird eine Zahl. So bleibt von fremden Dateien nicht einmal der Name im Speicher.
export function austauschabdruck(...x) {
  let [a, b] = [0x811c9dc5, 0x1b873593];
  for (const c of x.join('\n')) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 0x01000193); b = Math.imul(b ^ n, 0x85ebca6b) ^ (b >>> 13); }
  return (a >>> 0) * 0x200000 + ((b >>> 0) & 0x1fffff);
}
const rechtzeitig = (tu, ms) => { let uhr; return Promise.race([tu, new Promise((_, schlecht) => { uhr = setTimeout(() => schlecht(Object.assign(new Error('Zeit'), { name: 'Zeit' })), Math.max(0, ms)); })]).finally(() => clearTimeout(uhr)); };

// gesehen: Abdruck → was pruefe(bytes) dazu geliefert hat, null für alles, was uns nichts angeht. Geöffnet wird nur, was dort fehlt.
// haengt: Abdrücke von Dateien, deren Lesen noch nicht zurückgekommen ist, zum Beispiel aus der Cloud
// Liefert { art, da }. art: fertig, gestoppt, weg (Ordner nicht zu erreichen) oder aufgegeben (zu voll oder zu langsam). da: [Abdruck, Wert]
export async function seheStillNach(ordner, endung, groesse, gesehen, pruefe, { gestoppt = () => false, haengt = new Set(), grenzen = NACHSEHGRENZEN } = {}) {
  const ende = Date.now() + grenzen.gesamt;
  const rest = () => ende - Date.now();
  const aus = (art, da = []) => ({ art, da });
  const passend = [];
  const offen = [{ ordner, pfad: [] }];
  let zahl = 0;
  // Bis hierher hat der Browser vielleicht gewartet. Der Ordner wird nur angefasst, wenn es noch passt.
  if (gestoppt()) return aus('gestoppt');
  while (offen.length) {
    const hier = offen.shift();
    try {
      const lauf = hier.ordner.entries();
      for (;;) {
        const { done, value } = await rechtzeitig(lauf.next(), rest());
        if (gestoppt()) return aus('gestoppt');
        if (done) break;
        const [name, h] = value;
        zahl += 1;
        if (zahl > grenzen.eintraege || rest() <= 0) return aus('aufgegeben');
        if (h.kind === 'directory') { if (hier.pfad.length < grenzen.ebenen && !name.startsWith('.')) offen.push({ ordner: h, pfad: [...hier.pfad, name] }); } else if (heisstWieAustausch(name, endung)) passend.push({ h, wo: [...hier.pfad, name].join('/') });
        if (passend.length > grenzen.dateien) return aus('aufgegeben');
      }
    } catch (e) {
      if (gestoppt()) return aus('gestoppt');
      if (e.name === 'Zeit') return aus('aufgegeben');
      if (!hier.pfad.length) return aus('weg');
    }
  }
  const dateien = [];
  for (const x of passend) {
    try { const datei = await rechtzeitig(x.h.getFile(), rest()); if (datei.size) dateien.push({ datei, abdruck: austauschabdruck(x.wo, datei.size, datei.lastModified) }); } catch (e) { if (e.name === 'Zeit') return aus('aufgegeben'); }
    if (gestoppt()) return aus('gestoppt');
  }
  const da = new Set(dateien.map((x) => x.abdruck));
  for (const k of [...gesehen.keys()]) if (!da.has(k)) gesehen.delete(k);
  let lesbar = true;
  for (const { datei, abdruck } of dateien.sort((a, b) => b.datei.lastModified - a.datei.lastModified)) {
    if (gesehen.has(abdruck) || !lesbar || haengt.has(abdruck)) continue;
    if (datei.size > groesse) { gesehen.set(abdruck, null); continue; }
    if (rest() <= 0) return aus('aufgegeben');
    haengt.add(abdruck);
    const lesen = datei.arrayBuffer().finally(() => haengt.delete(abdruck));
    lesen.catch(() => {});
    try {
      const bytes = new Uint8Array(await rechtzeitig(lesen, grenzen.lesen));
      if (gestoppt()) return aus('gestoppt');
      gesehen.set(abdruck, pruefe(bytes));
    } catch (e) { if (e.name === 'Zeit') lesbar = false; }
    if (gestoppt()) return aus('gestoppt');
  }
  return aus('fertig', [...gesehen].filter(([, w]) => w));
}
