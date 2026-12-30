// Zugriff auf Dateien und Ordner des Nutzers. Nur Edge und Chrome können direkt schreiben.
// Ein Ziel ist { art: 'ordner', ordner, name } oder { art: 'datei', datei, name }.
import { T } from '../logik/sprache.mjs';
import { ENDUNG, dateinameFuer, kennungIn } from '../logik/projektdatei.mjs';

export const kannOrdner = () => typeof window.showDirectoryPicker === 'function';
const RECHT = { mode: 'readwrite' };

async function griff(ziel, anlegen = false) {
  return ziel.art === 'ordner' ? ziel.ordner.getFileHandle(ziel.name, { create: anlegen }) : ziel.datei;
}

const standVon = (datei) => ({ geaendert: datei.lastModified, groesse: datei.size });

export const ziele = {
  // nurLesen: Zum Prüfen reicht es, die Datei zu lesen.
  async erlaubt(ziel, fragen, nurLesen = false) {
    const recht = nurLesen ? { mode: 'read' } : RECHT;
    const h = ziel.art === 'ordner' ? ziel.ordner : ziel.datei;
    if (!h.queryPermission) return true;
    if (await h.queryPermission(recht) === 'granted') return true;
    return fragen ? await beimFragen.tu(() => h.requestPermission(recht)) === 'granted' : false;
  },

  // null, wenn es die Datei nicht gibt
  async stand(ziel) {
    try {
      return standVon(await (await griff(ziel)).getFile());
    } catch (e) {
      if (e.name === 'NotFoundError') return null;
      throw e;
    }
  },

  // Der Browser schreibt zuerst in eine Zwischendatei. Erst close() ersetzt die alte Datei.
  async schreibe(ziel, bytes) {
    const h = await griff(ziel, true);
    const strom = await h.createWritable();
    try {
      await strom.write(bytes);
      await strom.close();
    } catch (e) {
      try { await strom.abort(); } catch { /* war schon beendet */ }
      throw e;
    }
    const datei = await h.getFile();
    if (datei.size !== bytes.length) throw new Error(T('die-datei-ist-nach-dem'));
    return standVon(datei);
  },

  async lies(ziel) {
    const datei = await (await griff(ziel)).getFile();
    return { bytes: new Uint8Array(await datei.arrayBuffer()), stand: standVon(datei) };
  },
};

// Solange der Browser den Nutzer fragt, zeigt die App keine Wartezeit an. start.mjs setzt das ein.
export const beimFragen = { tu: (x) => x() };

const abgebrochen = (e) => { if (e && e.name === 'AbortError') return null; throw e; };

export function waehleOrdner() {
  return beimFragen.tu(() => window.showDirectoryPicker({ id: 'projekt-cockpit', ...RECHT }).catch(abgebrochen));
}

// Lädt man dieselbe Datei mehrmals herunter, heißt sie „Name.plan (1).zip“, in Safari „Name.plan-2.zip“. Bis 0.15.0 stand dort „cockpit“.
const istProjektdatei = (name) => /\.(plan|cockpit)(?![a-z0-9])[^.]*\.zip$/i.test(name);

export async function projektdateienIn(ordner) {
  const liste = [];
  for await (const [name, h] of ordner.entries()) {
    if (h.kind === 'file' && istProjektdatei(name)) liste.push({ art: 'ordner', ordner, name });
  }
  return liste.sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

// Alle Dateien im Ordner, die zu diesem Projekt gehören. Liefert { ziele, formate, unklar }, formate: je Ziel seine format_nr, unklar: Namen geschützter Dateien, die sich nicht zuordnen lassen.
export async function dateienVon(ordner, projektId, geheimnisZu) {
  const da = { ziele: [], formate: [], unklar: [] };
  for (const ziel of await projektdateienIn(ordner)) {
    const k = await ziele.lies(ziel).then(({ bytes }) => kennungIn(bytes, geheimnisZu), () => null);
    if (k && k.unklar) da.unklar.push(ziel.name);
    else if (k && k.id === projektId) { da.ziele.push(ziel); da.formate.push(k.format); }
  }
  return da;
}

// Liegt das Projekt schon im Ordner, ist seine Datei das Ziel, gleich wie sie heißt. Sonst ein Name, den noch keine Datei trägt.
// Liefert { ziel, format, unklar }. format fehlt bei einer neuen Datei. unklar: Dateien, die so heißen wie dieses Projekt, sich aber nicht zuordnen lassen. Fremde geschützte Projekte im selben Ordner sind normal und zählen nicht.
export async function zielImOrdner(ordner, projektname, projektId, geheimnisZu) {
  const basis = dateinameFuer(projektname).slice(0, -ENDUNG.length);
  const { ziele: da, formate, unklar: alle } = await dateienVon(ordner, projektId, geheimnisZu);
  const unklar = alle.filter((n) => n.startsWith(basis + '.') || n.startsWith(basis + ' '));
  if (da.length) { const n = Math.max(0, da.findIndex((z) => z.name.startsWith(basis + '.'))); return { ziel: da[n], format: formate[n], unklar }; }
  for (let n = 1; ; n++) {
    const ziel = { art: 'ordner', ordner, name: basis + (n > 1 ? ' (' + n + ')' : '') + ENDUNG };
    if (!await ziele.stand(ziel)) return { ziel, format: undefined, unklar };
  }
}

function waehleMitFeld(mehrere, endung) {
  return new Promise((gut) => {
    const f = document.createElement('input');
    f.type = 'file';
    f.multiple = mehrere;
    if (endung) f.accept = endung;
    f.className = 'dateifeld';
    f.addEventListener('change', () => { gut([...f.files]); f.remove(); });
    f.addEventListener('cancel', () => { gut([]); f.remove(); });
    document.body.append(f);
    f.click();
  });
}

// Liefert eine Liste von { name, bytes, ziel, stand }. Ohne Dateizugriff bleiben ziel und stand leer.
export async function waehleProjektdateien() {
  if (typeof window.showOpenFilePicker === 'function') {
    const griffe = await beimFragen.tu(() => window.showOpenFilePicker({ id: 'projekt-cockpit', multiple: true, types: [{ description: T('projektdatei-vom-cockpit'), accept: { 'application/zip': ['.zip'] } }] }).catch(abgebrochen));
    return (griffe || []).map((h) => ({ art: 'datei', datei: h, name: h.name }));
  }
  return (await waehleMitFeld(true, '.zip')).map((datei) => ({ art: 'einmalig', datei, name: datei.name }));
}

export const waehleAnhaenge = (nur = '') => waehleMitFeld(true, nur);
export const waehleBild = async () => (await waehleMitFeld(false, 'image/*'))[0] || null;
export const waehleTextdatei = async () => (await waehleMitFeld(false, '.md,.txt,text/plain'))[0] || null;

export function waehleAusgabeordner() {
  return beimFragen.tu(() => window.showDirectoryPicker({ id: 'projekt-cockpit-aus', ...RECHT }).catch(abgebrochen));
}

// Legt einen neuen Unterordner an und schreibt die Dateien hinein. Bestehende Ordner werden nie benutzt.
// melde(fertig, gesamt) sagt nach jeder Datei, wie weit es ist.
export async function schreibeOrdner(ordner, name, dateien, melde = () => {}) {
  let frei = name;
  for (let n = 2; ; n++) {
    try { await ordner.getDirectoryHandle(frei); } catch (e) { if (e.name === 'NotFoundError') break; if (e.name !== 'TypeMismatchError') throw e; }
    frei = name + '_' + n;
  }
  const unter = await ordner.getDirectoryHandle(frei, { create: true });
  try {
    await schreibeAlle(unter, dateien, melde);
  } catch (e) {
    // Nur der eben selbst angelegte, halbfertige Ordner wird wieder entfernt.
    const weg = await ordner.removeEntry(frei, { recursive: true }).then(() => true, () => false);
    throw new Error(e.message + (weg ? T('der-angefangene-ordner', frei) : T('der-ordner-ist', frei)));
  }
  return frei;
}

// Was in einem Ordner liegt, auch in seinen Unterordnern. Was Windows und Mac selbst ablegen, zählt nicht.
const VOM_SYSTEM = ['desktop.ini', 'thumbs.db', '.ds_store'];
export async function zaehleInhalt(ordner, hoechstens = 5000) {
  const aus = { dateien: 0, ordner: 0 };
  const offen = [ordner];
  while (offen.length && aus.dateien < hoechstens) for await (const [name, h] of offen.pop().entries()) {
    if (h.kind === 'directory') { aus.ordner += 1; offen.push(h); } else if (!VOM_SYSTEM.includes(name.toLowerCase())) aus.dateien += 1;
  }
  return aus;
}
export const ordnerIstLeer = async (ordner) => { const x = await zaehleInhalt(ordner, 1); return !x.dateien && !x.ordner; };
// Schreibt in einen leeren Ordner des Nutzers. Schlägt etwas fehl, verschwindet nur, was hier eben entstanden ist.
export async function schreibeInLeeren(ordner, dateien, melde = () => {}) {
  try { await schreibeAlle(ordner, dateien, melde); } catch (e) {
    for (const n of new Set(dateien.map((d) => d.name.split('/')[0]))) await ordner.removeEntry(n, { recursive: true }).catch(() => null);
    throw e;
  }
}

// So viele Dateien gleichzeitig
const GLEICHZEITIG = 6;
// Erst die Ordner, dann mehrere Dateien gleichzeitig. Schlägt eine fehl, beginnt keine neue mehr, und erst wenn alle begonnenen zu Ende sind, kommt der Fehler.
async function schreibeAlle(unter, dateien, melde = () => {}) {
  const ordner = new Map([['', unter]]);
  for (const d of dateien) {
    const teile = d.name.split('/').slice(0, -1);
    for (let i = 1; i <= teile.length; i++) { const weg = teile.slice(0, i).join('/'); if (!ordner.has(weg)) ordner.set(weg, await ordner.get(teile.slice(0, i - 1).join('/')).getDirectoryHandle(teile[i - 1], { create: true })); }
  }
  let naechste = 0;
  let fertig = 0;
  let fehler = null;
  melde(0, dateien.length);
  const arbeite = async () => {
    while (!fehler && naechste < dateien.length) {
      const d = dateien[naechste++];
      // Ein Name mit „/“ am Ende ist ein leerer Ordner. Er ist schon angelegt.
      if (d.name.endsWith('/')) { melde(fertig += 1, dateien.length); continue; }
      try { await ziele.schreibe({ art: 'ordner', ordner: ordner.get(d.name.split('/').slice(0, -1).join('/')), name: d.name.split('/').pop() }, d.daten); melde(fertig += 1, dateien.length); } catch (e) { fehler = fehler || e; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(GLEICHZEITIG, dateien.length) }, arbeite));
  if (fehler) throw fehler;
}

// „Speichern unter“ für eine ZIP-Datei. Das Fenster muss sofort nach dem Klick aufgehen, gebaut wird die Datei erst danach.
// Liefert null, wenn der Nutzer abbricht, sonst { name, gespeichert, schreibe, raeumeAuf }. gespeichert: Der Nutzer hat den Ort gewählt, sonst ist es der Ordner „Downloads“.
export const kannSpeichern = () => typeof window.showSaveFilePicker === 'function';
export const alsZipDownload = (name) => ({ name, gespeichert: false, schreibe: async (bytes) => ladeHerunter(name, bytes, 'application/zip'), raeumeAuf: async () => {} });
// Je Projekt eine eigene Kennung: Der Browser merkt sich dazu den zuletzt gewählten Ordner. Er erlaubt 32 Zeichen.
export const zipKennung = (projektId) => String(projektId || '').replace(/[^A-Za-z0-9_-]/g, '').replace(/-/g, '').slice(0, 32) || 'projekt-cockpit-zip';
export async function waehleZip(name, projektId) {
  if (!kannSpeichern()) return alsZipDownload(name);
  let datei;
  try {
    datei = await beimFragen.tu(() => window.showSaveFilePicker({ id: zipKennung(projektId), suggestedName: name, types: [{ description: 'ZIP', accept: { 'application/zip': ['.zip'] } }] }));
  } catch (e) {
    if (e.name === 'AbortError') return null;
    // Lässt der Browser das Fenster nicht zu, bleibt der gewohnte Download.
    if (e.name === 'SecurityError' || e.name === 'NotAllowedError') return alsZipDownload(name);
    throw e;
  }
  let fertig = false;
  return {
    name: datei.name, gespeichert: true,
    async schreibe(bytes) { await ziele.schreibe({ art: 'datei', datei }, bytes); fertig = true; },
    // Der Browser legt die Datei schon beim Auswählen leer an. Kam nichts hinein, verschwindet sie wieder.
    async raeumeAuf() { if (fertig) return; try { if ((await datei.getFile()).size === 0 && datei.remove) await datei.remove(); } catch { /* dann ist sie schon weg */ } },
  };
}

export function ladeHerunter(name, bytes, medientyp = 'application/octet-stream') {
  const url = URL.createObjectURL(new Blob([bytes], { type: medientyp }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
