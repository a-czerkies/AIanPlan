// Der gemeinsame Ordner für den Austausch zwischen Hauptprojekt und Teilprojekten. Der Browser merkt ihn sich je Projekt, getrennt vom Arbeitsordner.
// Hier wird nie eine Datei überschrieben, verschoben oder gelöscht. Es kommen nur neue dazu.
import { beimFragen, kannOrdner, ziele } from './ordner.mjs';

const TAUSCHLAGER = 'cockpit-austauschordner';

// Zum Nachsehen entsteht kein leerer Speicher. Der Browser legt ihn erst an, wenn es etwas zu merken gibt.
async function gibtTauschlager() { try { return (await indexedDB.databases()).some((x) => x.name === TAUSCHLAGER); } catch { return true; } }
function tauschlager(art, tu) {
  return new Promise((gut, schlecht) => {
    const a = indexedDB.open(TAUSCHLAGER, 1);
    a.onupgradeneeded = () => a.result.createObjectStore('griffe');
    a.onerror = () => schlecht(a.error);
    a.onsuccess = () => {
      const db = a.result;
      const v = db.transaction('griffe', art);
      let r;
      try { r = tu(v.objectStore('griffe')); } catch (e) { db.close(); schlecht(e); return; }
      v.oncomplete = () => { db.close(); gut(r.result); };
      v.onerror = v.onabort = () => { db.close(); schlecht(v.error); };
    };
  });
}
export const merkeTauschordner = (id, griff) => tauschlager('readwrite', (s) => s.put(griff, id)).catch(() => null);
export const vergissTauschordner = async (id) => (await gibtTauschlager() ? tauschlager('readwrite', (s) => s.delete(id)).catch(() => null) : null);
export const gemerkterTauschordner = async (id) => (kannOrdner() && await gibtTauschlager() ? tauschlager('readonly', (s) => s.get(id)).catch(() => null) : null);

// null: abgebrochen. Andere Fehler gehen weiter, damit die App den Grund nennen kann.
export const waehleTauschordner = () => beimFragen.tu(() => window.showDirectoryPicker({ id: 'aianplan-austausch', mode: 'read' }).catch((e) => { if (e && e.name === 'AbortError') return null; throw e; }));

const rechtDa = async (ordner, mode) => !ordner.queryPermission || await ordner.queryPermission({ mode }) === 'granted';
export const darfTauschordner = (ordner, mode) => rechtDa(ordner, mode).catch(() => false);
// Nur nach einem Klick. Liefert, ob der Nutzer zugestimmt hat.
export const frageTauschrecht = (ordner, mode) => beimFragen.tu(() => ordner.requestPermission({ mode })).then((x) => x === 'granted', () => false);

// ---------- Lesen ----------

// Lädt man dieselbe Datei mehrmals, heißt sie „Name.stand (1).json“, in anderen Programmen „Name.stand.json (1).json“ oder „Name (1).stand.json“.
export const heisstWieAustausch = (name, endung) => new RegExp('\\.' + endung + '(?![a-z0-9])[^.]*(\\.json)?[^.]*\\.json$', 'i').test(name) || new RegExp('\\.' + endung + '\\.json$', 'i').test(name);
// Grenzen gegen Einfrieren: so viele Unterordner-Ebenen, so viele Einträge, so viele passende Dateien, so lange je Datei
export const TAUSCHGRENZEN = { ebenen: 3, eintraege: 20000, dateien: 1000, wartezeit: 15000 };
const mitZeit = (tu, ms) => { let uhr; return Promise.race([tu, new Promise((_, schlecht) => { uhr = setTimeout(() => schlecht(Object.assign(new Error('Zeit'), { name: 'NotReadableError' })), ms); })]).finally(() => clearTimeout(uhr)); };

// Geht durch den Ordner und seine Unterordner und reicht jede passende Datei an nimm({ name, bytes, ordner, pfad }) weiter, die jüngsten zuerst. Alles andere wird nicht geöffnet.
// groesse: größer wird nicht gelesen. melde(fertig, gesamt), gestoppt(): zum Anzeigen und Abbrechen
// Liefert { probleme: [{ name, art }], zuviel, gestoppt }. art: gross, fern (noch nicht auf dem Gerät) oder ordner. Ist der Ordner selbst nicht zu lesen, löst es einen Fehler aus.
export async function liesTauschordner(ordner, endung, groesse, nimm, { melde = () => {}, gestoppt = () => false, grenzen = TAUSCHGRENZEN } = {}) {
  const aus = { probleme: [], zuviel: false, gestoppt: false };
  const passend = [];
  const offen = [{ ordner, pfad: [] }];
  let gesehen = 0;
  while (offen.length && !aus.zuviel) {
    const hier = offen.shift();
    try {
      for await (const [name, h] of hier.ordner.entries()) {
        if (gestoppt()) return { ...aus, gestoppt: true };
        gesehen += 1;
        if (gesehen > grenzen.eintraege) { aus.zuviel = true; break; }
        if (gesehen % 200 === 0) melde(gesehen, 0);
        if (h.kind === 'directory') { if (hier.pfad.length < grenzen.ebenen && !name.startsWith('.')) offen.push({ ordner: h, pfad: [...hier.pfad, name] }); } else if (heisstWieAustausch(name, endung)) passend.push({ name, h, ordner: hier.ordner, pfad: hier.pfad });
      }
    } catch (e) {
      if (!hier.pfad.length) throw e;
      aus.probleme.push({ name: hier.pfad.join('/'), art: 'ordner' });
    }
  }
  const dateien = [];
  for (const x of passend) {
    if (gestoppt()) return { ...aus, gestoppt: true };
    try { dateien.push({ ...x, datei: await mitZeit(x.h.getFile(), grenzen.wartezeit) }); } catch { aus.probleme.push({ name: x.name, art: 'fern' }); }
  }
  dateien.sort((a, b) => b.datei.lastModified - a.datei.lastModified);
  if (dateien.length > grenzen.dateien) aus.zuviel = true;
  const nehmen = dateien.slice(0, grenzen.dateien);
  for (const [i, x] of nehmen.entries()) {
    if (gestoppt()) return { ...aus, gestoppt: true };
    melde(i + 1, nehmen.length);
    if (x.datei.size > groesse) { aus.probleme.push({ name: x.name, art: 'gross' }); continue; }
    // Eine leere Datei bleibt liegen, wenn ein Ablegen abbricht. Die App löscht sie nicht, und zu sagen gibt es über sie nichts.
    if (!x.datei.size) continue;
    let bytes;
    try { bytes = new Uint8Array(await mitZeit(x.datei.arrayBuffer(), grenzen.wartezeit)); } catch { aus.probleme.push({ name: x.name, art: 'fern' }); continue; }
    nimm({ name: x.name, bytes, ordner: x.ordner, pfad: x.pfad });
  }
  return aus;
}

// ---------- Ablegen ----------

// Ein Name, den dort noch nichts trägt: mit Tag und Uhrzeit, bei Bedarf mit einer Nummer
export async function legeInTauschordner(ordner, vorne, endung, bytes) {
  for (let n = 1; ; n += 1) {
    const ziel = { art: 'ordner', ordner, name: vorne + (n > 1 ? ' (' + n + ')' : '') + endung };
    if (await ziele.stand(ziel).catch((e) => { if (e.name === 'TypeMismatchError') return true; throw e; })) continue;
    await ziele.schreibe(ziel, bytes);
    return ziel.name;
  }
}
