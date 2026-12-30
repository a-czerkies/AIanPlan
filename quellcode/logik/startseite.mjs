// Was sich der Browser zur Startseite merkt: die Reihenfolge der drei kleinen Kacheln und die Favoriten. In keiner Projektdatei steht etwas davon.
import { ordneProjekte } from './team.mjs';

export const KACHELFOLGE = ['datei', 'ordner', 'neu'];
export const FAVORITEN_ZUERST = 5;

const liesGemerktes = (text) => { try { return JSON.parse(text); } catch { return null; } };

// Unlesbar oder unvollständig heißt: Es gilt die Vorgabe.
export function leseKachelfolge(text) {
  const x = liesGemerktes(text);
  return Array.isArray(x) && x.length === KACHELFOLGE.length && KACHELFOLGE.every((k) => x.includes(k)) ? x : [...KACHELFOLGE];
}
export function verschobeneKacheln(folge, name, nachbar, dahinter) {
  if (name === nachbar || !folge.includes(name) || !folge.includes(nachbar)) return folge;
  const ohne = folge.filter((k) => k !== name);
  ohne.splice(ohne.indexOf(nachbar) + (dahinter ? 1 : 0), 0, name);
  return ohne;
}

// ---------- Favoriten: je Projekt nur Kennung und Name ----------

export function leseFavoriten(text) {
  const x = liesGemerktes(text);
  const gut = (Array.isArray(x) ? x : []).filter((f) => f && typeof f.id === 'string' && f.id && typeof f.name === 'string');
  return gut.filter((f, i) => gut.findIndex((g) => g.id === f.id) === i).map(({ id, name }) => ({ id, name }));
}
export const mitFavorit = (l, id, name) => (l.some((f) => f.id === id) ? l.filter((f) => f.id !== id) : [...l, { id, name }]);

// Was nicht mehr im Browser liegt, geht aus der Liste und wird einmal genannt. Die übrigen bekommen ihren heutigen Namen.
export function pruefeFavoriten(l, projekte) {
  const da = new Map(projekte.map((x) => [x.id, x.daten.PROJEKT[0].name]));
  return { liste: l.filter((f) => da.has(f.id)).map((f) => ({ id: f.id, name: da.get(f.id) })), weg: l.filter((f) => !da.has(f.id)).map((f) => f.name) };
}

// Reihenfolge wie in der Projektliste. Eingerückt steht ein Teilprojekt nur unter seinem Hauptprojekt.
export function favoritenzeilen(l, projekte) {
  const ids = new Set(l.map((f) => f.id));
  return ordneProjekte(projekte).filter((z) => z.x && ids.has(z.x.id)).map((z) => ({ x: z.x, stufe: z.stufe && ids.has(z.x.daten.PROJEKT[0].hauptprojekt_id) ? 1 : 0 }));
}
