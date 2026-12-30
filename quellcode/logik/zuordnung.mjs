// Wer bestimmt was? Einträge, die ein Teilprojekt macht (im Hauptprojekt), und Einträge vom Hauptprojekt (im Teilprojekt).
// Alles ist aus den Daten abgeleitet. So gelten die Regeln auf jedem Weg, auch nach „Rückgängig“. Reine Logik ohne andere Teile der App.

const zusatzzeile = (daten, id) => (daten.AUFGABE || []).find((z) => z.eintrag_id === id) || (daten.AENDERUNG || []).find((z) => z.eintrag_id === id) || null;

// ---------- Im Hauptprojekt ----------

// Das Teilprojekt, das diesen Eintrag macht: { id, name }, sonst null
export function teilprojektVon(daten, id) {
  if ((daten.PROJEKT[0] || {}).projektart !== 'haupt') return null;
  const z = zusatzzeile(daten, id);
  return z && z.teilprojekt_id ? { id: z.teilprojekt_id, name: teilprojektname(daten, z.teilprojekt_id) || z.teilprojekt_name || '' } : null;
}
// Der Name aus dem letzten Stand, sonst der vom letzten Abgeben
export const teilprojektname = (daten, teilId) => ((daten.TEILSTAND || []).find((t) => t.teilprojekt_id === teilId) || {}).name || ((daten.ABGABE || []).filter((a) => a.teilprojekt_id === teilId).pop() || {}).teilprojekt_name || '';
export const abgabeZu = (daten, id, teilId) => (daten.ABGABE || []).find((a) => a.eintrag_id === id && a.teilprojekt_id === teilId) || null;
// Die Abgabe, die im Teilprojekt gerade gilt oder gelten soll. Zurückgezogenes zählt nicht.
export function geltendeAbgabe(daten, id) {
  const t = teilprojektVon(daten, id);
  const a = t && abgabeZu(daten, id, t.id);
  return a && !a.zurueckgezogen_am ? a : null;
}
// Geht ein Eintrag wieder auf, den das Teilprojekt erledigt hat, muss es das erfahren. Steht in setzeStatus, damit kein Weg es vergisst.
export function merkeWiederoeffnen(daten, id, jetzt) {
  const a = geltendeAbgabe(daten, id);
  if (a) Object.assign(a, { geoeffnet_am: jetzt, geoeffnet_grund: null, geoeffnet_fassung: null });
}

// Steht in einer Antwort der KI „Teilprojekt Essen und Trinken“, ist keine Person gemeint. Liefert { id, name } oder null.
export function teilMitName(daten, text) {
  const m = (daten.PROJEKT[0] || {}).projektart === 'haupt' && /^\s*(?:Teilprojekt|Sub-project)\s+(.+?)\s*$/i.exec(String(text ?? ''));
  if (!m) return null;
  const glatt = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/^[„“”"]|[„“”"]$/g, '').toLocaleLowerCase('de');
  const alle = [...(daten.TEILSTAND || []).map((t) => [t.teilprojekt_id, t.name]), ...[...(daten.AUFGABE || []), ...(daten.AENDERUNG || [])].filter((z) => z.teilprojekt_id).map((z) => [z.teilprojekt_id, teilprojektname(daten, z.teilprojekt_id) || z.teilprojekt_name])];
  const da = alle.find(([, name]) => glatt(name) === glatt(m[1]));
  return da ? { id: da[0], name: da[1] } : null;
}

// ---------- Im Teilprojekt ----------

export const geholtesZu = (daten, id) => (daten.GEHOLT || []).find((g) => g.eintrag_id === id) || null;
// Die Zeile, solange das Hauptprojekt über Text und Termin bestimmt, sonst null
export function vomHauptprojekt(daten, id) {
  const p = daten.PROJEKT[0] || {};
  const g = p.projektart === 'teil' ? geholtesZu(daten, id) : null;
  return g && !g.zurueckgezogen_am && !g.getrennt_am && g.hauptprojekt_id === p.hauptprojekt_id ? g : null;
}
const FEST = ['faellig_am', 'klasse', 'wo', 'ist', 'soll', 'schritte', 'bleibt_gleich'];
// partnerId: die verknüpfte andere Seite. Der Termin gilt immer für beide.
export const istFestesFeld = (daten, id, feld, partnerId = null) => FEST.includes(feld) && (!!vomHauptprojekt(daten, id) || (feld === 'faellig_am' && !!partnerId && !!vomHauptprojekt(daten, partnerId)));

// Vom Hauptprojekt zurückgezogen. Offenes daraus soll hier niemand mehr machen, wie nach dem Verwerfen.
export const istZurueckgezogen = (daten, id) => { const g = geholtesZu(daten, id); return !!g && !!g.zurueckgezogen_am && !g.getrennt_am; };

// Verlässt ein Teilprojekt sein Hauptprojekt, gehören die geholten Einträge ihm. Text und Links vom Hauptprojekt bleiben daran stehen.
export function trenneGeholtes(daten, jetzt) {
  for (const g of daten.GEHOLT || []) if (!g.getrennt_am) g.getrennt_am = jetzt;
  Object.assign(daten.PROJEKT[0], { abgabe_geholt_am: null, stand_abgegeben_am: null });
}
export const vieleVomHauptprojekt = (daten) => (daten.GEHOLT || []).filter((g) => g.eintrag_id && vomHauptprojekt(daten, g.eintrag_id)).length;
