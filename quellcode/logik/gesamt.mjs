// Gesamtausgabe: Wann ist sie frei, wer baut am besten, und wie passen Bilder auf wenige Tafeln? Reine Logik.
import { N, T, W } from './sprache.mjs';
import { versionenVon } from './paket.mjs';
import { anhaengeVon, hatInhalt, pflichtpunkte, vorgabenListe } from './projekt.mjs';
import { eintraegeVon } from './eintraege.mjs';
import { etappenKurz, etappenVon, etappeOhneInhalt, gewaehlteVariante } from './plan.mjs';
import { PRUEFEN, istUebersprungen, offenePunkte, wegVon } from './weg.mjs';

// Zeilen: { id, art, erfuellt, titel, zahl, ziel, punkt, ueberspringen }. titel ist auch eine Liste. art sagt der Anzeige, welcher Satz gilt.
export function freigabe(daten) {
  const ki = daten.PROJEKT[0].mit_ki !== false;
  const punkte = vorgabenListe(daten).map(({ eintrag }) => ({ id: eintrag.eintrag_id, titel: W(N(eintrag)), voll: hatInhalt(daten, eintrag.eintrag_id) }));
  const zeilen = [];
  // Mit KI braucht ein neues Projekt seine zwei Pflichtpunkte. Sonst genügen zwei beliebige Punkte mit Inhalt.
  const pflicht = ki ? pflichtpunkte(daten) : null;
  if (pflicht) for (const [i, x] of pflicht.entries()) zeilen.push({ id: 'pflicht-' + (i + 1), art: 'pflicht', erfuellt: !!x.eintrag && x.eintrag.ablage === 'aktiv' && hatInhalt(daten, x.eintrag.eintrag_id), titel: [W(x.eintrag ? N(x.eintrag) : x.titel)], punkt: x.eintrag ? x.eintrag.eintrag_id : null, nr: i });
  else {
    const zahl = Math.max(0, 2 - punkte.filter((p) => p.voll).length);
    const leer = punkte.filter((p) => !p.voll).slice(0, zahl);
    zeilen.push({ id: 'zwei', art: 'zwei', erfuellt: !zahl, zahl, titel: leer.map((p) => p.titel), punkt: leer[0] ? leer[0].id : null });
  }
  if (ki) {
    const offen = offenePunkte(daten).filter((p) => !zeilen.some((z) => z.punkt === p.id));
    const { schritte } = wegVon(daten);
    const fertig = (name) => schritte.find((s) => s.name === name).stand === 'fertig' || istUebersprungen(daten, name);
    zeilen.push({ id: 'punkte', art: 'punkte', erfuellt: !offen.length, zahl: offen.length, titel: offen.map((p) => W(p.titel)), punkt: offen[0] ? offen[0].id : null });
    zeilen.push({ id: 'pruefen', art: 'pruefen', erfuellt: fertig(PRUEFEN), ziel: 'pruefung', ueberspringen: PRUEFEN });
    zeilen.push({ id: 'planen', art: 'planen', erfuellt: fertig('Planen'), ziel: 'plan', ueberspringen: 'Planen' });
  }
  // Ohne Inhalt lässt sich eine Etappe nicht ausgeben, auch nicht bei einer späteren Ausgabe.
  const ohneInhalt = ki ? etappeOhneInhalt(daten) : null;
  if (ohneInhalt) zeilen.push({ id: 'inhalt', art: 'inhalt', erfuellt: false, titel: [etappenKurz(daten, ohneInhalt)], ziel: 'etappe', punkt: ohneInhalt.eintrag_id });
  const frueher = versionenVon(daten).length > 0;
  return { zeilen, frueher, frei: !ohneInhalt && (frueher || zeilen.every((z) => z.erfuellt)) };
}

const bilderZahl = (daten) => vorgabenListe(daten).reduce((n, { eintrag }) => n + anhaengeVon(daten, eintrag.eintrag_id).filter((a) => a.typ === 'bild').length, 0) + eintraegeVon(daten, 'ansicht').filter((e) => gewaehlteVariante(daten, e.eintrag_id)).length;

// Viele Etappen oder viele Bilder sind im KI-Chat mühsam. Gesperrt wird nichts.
export const empfiehltAgent = (daten) => etappenVon(daten).length > 5 || bilderZahl(daten) > 8;

// ---------- Bildtafeln ----------

export const TAFEL = { breite: 2000, hoehe: 2000, rand: 24, kopf: 44, hoechstens: 5, kleinste: 0.65 };

// Setzt Bilder in Reihen auf Tafeln. null, wenn sie bei dieser Verkleinerung nicht auf fünf Tafeln passen.
function setze(bilder, mass) {
  const { breite, hoehe, rand, kopf, hoechstens } = TAFEL;
  const tafeln = [];
  let t = null;
  const neu = () => { t = { felder: [], x: rand, y: rand, reihe: 0 }; tafeln.push(t); };
  for (const b of bilder) {
    const w = Math.round(b.breite * mass);
    const h = Math.round(b.hoehe * mass);
    if (!t) neu();
    if (t.x + w + rand > breite && t.x > rand) { t.y += t.reihe + rand; t.x = rand; t.reihe = 0; }
    if (t.y + kopf + h + rand > hoehe && t.felder.length) neu();
    t.felder.push({ name: b.name, x: t.x, y: t.y + kopf, breite: w, hoehe: h });
    t.x += w + rand;
    t.reihe = Math.max(t.reihe, kopf + h);
    if (tafeln.length > hoechstens) return null;
  }
  return tafeln.map((x) => ({ felder: x.felder, breite: Math.max(...x.felder.map((f) => f.x + f.breite)) + rand, hoehe: Math.max(...x.felder.map((f) => f.y + f.hoehe)) + rand }));
}

// bilder: [{ name, breite, hoehe }]. Liefert { tafeln, einzeln }. Was verkleinert nicht mehr lesbar wäre, bleibt einzeln.
export function tafelplan(bilder, kleinste = TAFEL.kleinste) {
  const { breite, hoehe, rand, kopf } = TAFEL;
  const passt = (b, mass) => b.breite * mass + 2 * rand <= breite && b.hoehe * mass + kopf + 2 * rand <= hoehe;
  let drauf = bilder.filter((b) => b.breite > 0 && b.hoehe > 0 && passt(b, kleinste));
  const einzeln = bilder.filter((b) => !drauf.includes(b)).map((b) => b.name);
  if (drauf.length < 2) return { tafeln: [], einzeln: bilder.map((b) => b.name) };
  while (drauf.length) {
    for (let mass = 1; mass >= kleinste - 0.001; mass -= 0.05) {
      if (!drauf.every((b) => passt(b, mass))) continue;
      const tafeln = setze(drauf, mass);
      if (tafeln) return { tafeln, einzeln };
    }
    // Zu viele für fünf lesbare Tafeln: Die größten bleiben einzeln.
    const groesstes = drauf.reduce((a, b) => (b.breite * b.hoehe > a.breite * a.hoehe ? b : a));
    drauf = drauf.filter((b) => b !== groesstes);
    einzeln.push(groesstes.name);
  }
  return { tafeln: [], einzeln };
}
