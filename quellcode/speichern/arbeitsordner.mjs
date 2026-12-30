// Der Arbeitsordner eines Agenten: Der Browser merkt sich je Projekt, wo er liegt. Hier wird nie eine vorhandene Datei überschrieben.
import { beimFragen } from './ordner.mjs';

const LAGER = 'cockpit-arbeitsordner';

function lager(art, tu) {
  return new Promise((gut, schlecht) => {
    const a = indexedDB.open(LAGER, 1);
    a.onupgradeneeded = () => a.result.createObjectStore('griffe');
    a.onerror = () => schlecht(a.error);
    a.onsuccess = () => {
      const db = a.result;
      const v = db.transaction('griffe', art);
      const r = tu(v.objectStore('griffe'));
      v.oncomplete = () => { db.close(); gut(r.result); };
      v.onerror = v.onabort = () => { db.close(); schlecht(v.error); };
    };
  });
}

// Merkt sich der Browser nichts, fragt das Cockpit beim nächsten Mal wieder nach dem Ordner.
export const merkeArbeitsordner = (id, griff) => lager('readwrite', (s) => s.put(griff, id)).catch(() => null);
export const vergissArbeitsordner = (id) => lager('readwrite', (s) => s.delete(id)).catch(() => null);
const gemerkter = (id) => lager('readonly', (s) => s.get(id)).catch(() => null);

// Der Ordner kann inzwischen verschoben oder gelöscht sein.
export const gibtEsNoch = async (ordner) => !!ordner && await agentsIn(ordner) !== null;

const agentsIn = async (ordner) => { try { return await (await (await ordner.getFileHandle('AGENTS.md')).getFile()).text(); } catch { return null; } };

// Bis 0.15.0 hieß die App „Projekt-Cockpit“. Ordner aus dieser Zeit bleiben erkannt, in beiden Sprachen und mit jedem Apostroph.
export const KENNUNGSZEILE = /(?:Kennung i[mn]|ID in) (?:Projekt-Cockpit|AIan['’`´]s Plan|AIanPlan): ([\w-]+)/;

// Ein Arbeitsordner hat eine AGENTS.md mit dem Abschnitt vom Cockpit und der Kennung dieses Projekts. Der Name genügt nicht, zwei Projekte dürfen gleich heißen.
export async function istArbeitsordner(ordner, projektId) {
  const text = await agentsIn(ordner);
  return !!text && /^## (Arbeitsordner|Working folder)\s*$/m.test(text) && KENNUNGSZEILE.exec(text)?.[1] === projektId;
}

// Der Ordner bis zum Plan. Gebaut wird darin nie, deshalb trägt er eine andere Überschrift.
export async function istPlanungsordner(ordner, projektId) {
  const text = await agentsIn(ordner);
  return !!text && /^## (Planungsordner|Planning folder)\s*$/m.test(text) && KENNUNGSZEILE.exec(text)?.[1] === projektId;
}

// In welcher Sprache die Dateien darin angelegt sind
export const spracheVomOrdner = async (ordner) => (/^## (?:Working|Planning) folder\s*$/m.test(await agentsIn(ordner) || '') ? 'en' : 'de');

// Liefert den gemerkten Ordner, wenn es ihn noch gibt und der Browser ihn freigibt, sonst null.
export async function holeArbeitsordner(id) {
  const ordner = await gemerkter(id);
  if (!ordner) return null;
  try {
    const recht = { mode: 'readwrite' };
    if (ordner.queryPermission && await ordner.queryPermission(recht) !== 'granted' && await beimFragen.tu(() => ordner.requestPermission(recht)) !== 'granted') return null;
    return await agentsIn(ordner) === null ? null : ordner;
  } catch { return null; }
}

// Wählt der Nutzer wieder den Ordner darüber, liegt der Arbeitsordner darin. Bei gleichen Projektnamen trägt er eine Nummer.
export async function findeArbeitsordner(ordner, namen, projektId, passt = istArbeitsordner) {
  if (await passt(ordner, projektId)) return ordner;
  for (const name of namen.flatMap((n) => [n, ...[2, 3, 4, 5, 6, 7, 8, 9].map((i) => n + '_' + i)])) { try { const darin = await ordner.getDirectoryHandle(name); if (await passt(darin, projektId)) return darin; } catch { /* den Ordner gibt es nicht */ } }
  return null;
}
