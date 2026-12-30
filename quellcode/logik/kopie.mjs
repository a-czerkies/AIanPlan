// „Als neues Projekt kopieren“: Aus einem Projekt wird eine Vorlage. Reine Logik, das Original wird nur gelesen.
import { T } from './sprache.mjs';
import { eintraegeVon, glattName } from './eintraege.mjs';
import { ZUSATZ } from './datenmodell.mjs';
import { artVon } from './team.mjs';
import { istPm, neueKennung, neuesProjekt, zeitstempel } from './projekt.mjs';

export const kopiename = (daten) => T('kopie-von', String(daten.PROJEKT[0].name).trim());
export const nameVergeben = (name, namen) => !!String(name).trim() && namen.some((n) => glattName(n) === glattName(name));

// Liefert { daten, anhaenge, neu }. neu: alte Kennung → neue, für Einstellungen, die nur im Browser stehen.
export function kopieVon(alt, inhalte, name, jetzt = zeitstempel()) {
  const p = alt.PROJEKT[0];
  const daten = neuesProjekt({ name, farbe: p.farbe, mitKi: p.mit_ki !== false, typ: istPm(alt) ? 'projektmanagement' : 'anwendung', ich: { vorname: p.ich_vorname, nachname: p.ich_nachname, kuerzel: p.ich_kuerzel } }, jetzt);
  const q = daten.PROJEKT[0];
  Object.assign(q, { ki_einzeln: structuredClone(p.ki_einzeln || []), reiter_folge: structuredClone(p.reiter_folge || q.reiter_folge), letzte_vorgabe_nr: p.letzte_vorgabe_nr || null, projektart: artVon(alt) === 'haupt' ? 'haupt' : 'einzel', zielhinweis_zu_am: jetzt, mitbringen: structuredClone(p.mitbringen ?? null) });
  Object.assign(daten, { EINTRAG: [], VORGABE: [], BAUSTEIN: [] });
  const ich = (alt.PERSON || []).find((x) => x.bin_ich);
  if (ich) daten.PERSON = [{ ...structuredClone(ich), person_id: neueKennung(), projekt_id: q.projekt_id, fundstelle: null, angelegt_am: jetzt }];

  const neu = new Map();
  const anhaenge = new Map();
  const kennung = (id) => { if (!neu.has(id)) neu.set(id, neueKennung()); return neu.get(id); };
  const zeileZu = (e) => (alt[ZUSATZ[e.art]] || []).find((z) => z.eintrag_id === e.eintrag_id);
  // Verbundene Linien nennen ihr Rechteck mit einer Kennung. Auch die ist in der Kopie neu.
  const skizze = (inhalt) => {
    if (!inhalt || !Array.isArray(inhalt.formen)) return structuredClone(inhalt);
    const x = structuredClone(inhalt);
    for (const f of x.formen) { if (!f || typeof f !== 'object') continue; if (f.kennung) f.kennung = kennung(f.kennung); if (Array.isArray(f.enden)) f.enden = f.enden.map((k) => (k && k.an ? { ...k, an: kennung(k.an) } : k)); }
    return x;
  };
  // nur: Kennungen der Anhänge, die mitkommen. Ohne Angabe alle, nur Bilder zu Testergebnissen nie.
  const nimm = (e, zusatz, nur = null) => {
    const id = kennung(e.eintrag_id);
    daten.EINTRAG.push({ ...structuredClone(e), eintrag_id: id, projekt_id: q.projekt_id, status_id: null, fundstelle: null, ablage: 'aktiv', abgelegt_am: null, angelegt_am: jetzt, geaendert_am: jetzt });
    if (ZUSATZ[e.art]) daten[ZUSATZ[e.art]].push({ ...structuredClone(zeileZu(e)), eintrag_id: id, ...zusatz });
    for (const b of alt.BAUSTEIN.filter((x) => x.eintrag_id === e.eintrag_id)) daten.BAUSTEIN.push({ ...structuredClone(b), baustein_id: kennung(b.baustein_id), eintrag_id: id, inhalt: b.typ === 'skizze' ? skizze(b.inhalt) : structuredClone(b.inhalt) });
    for (const a of alt.ANHANG.filter((x) => x.eintrag_id === e.eintrag_id && !x.ergebnis_id && (!nur || nur.includes(x.anhang_id)))) {
      daten.ANHANG.push({ ...structuredClone(a), anhang_id: kennung(a.anhang_id), eintrag_id: id, baustein_id: a.baustein_id ? kennung(a.baustein_id) : null, ergebnis_id: null, angelegt_am: jetzt });
      if (inhalte.has(a.anhang_id)) anhaenge.set(kennung(a.anhang_id), inhalte.get(a.anhang_id));
    }
  };

  for (const e of eintraegeVon(alt, 'vorgabe')) nimm(e, { geprueft_am: null, geprueft_von: null, uebersprungen_am: null });
  for (const e of eintraegeVon(alt, 'ansicht')) {
    const v = alt.VARIANTE.find((x) => x.ansicht_id === e.eintrag_id && x.gewaehlt && !x.verworfen_am);
    if (!v) continue;
    nimm(e, {}, [v.anhang_id]);
    daten.VARIANTE.push({ ...structuredClone(v), variante_id: kennung(v.variante_id), ansicht_id: kennung(e.eintrag_id), anhang_id: v.anhang_id ? kennung(v.anhang_id) : null });
  }
  const etappen = eintraegeVon(alt, 'etappe');
  for (const e of etappen) nimm(e, { herkunft: zeileZu(e).herkunft === 'nutzer' ? 'nutzer' : null, schnellmodus: false, von_am: null, bis_am: null, geplant_am: null, gebaut_am: null, doku_am: null, abgenommen_am: null });
  const dabei = new Set(etappen.map((e) => e.eintrag_id));
  // Eigene Gruppen gibt es nur bei „Projektmanagement“. Dort kommt auch eine Prüfung mit, die keine Etappe hat, außer sie gehört nur zu einer Aufgabe oder Änderung.
  const pm = q.projekttyp === 'projektmanagement';
  const gruppen = new Set(pm ? (alt.PRUEFGRUPPE || []).map((g) => g.gruppe_id) : []);
  daten.PRUEFGRUPPE = (alt.PRUEFGRUPPE || []).filter((g) => gruppen.has(g.gruppe_id)).map((g) => ({ ...structuredClone(g), gruppe_id: kennung(g.gruppe_id), projekt_id: q.projekt_id }));
  const ohneEtappe = (z) => pm && (gruppen.has(z.gruppe_id) || !z.traeger_id || alt.TESTERGEBNIS.some((x) => x.test_id === z.eintrag_id && x.folge_id === z.traeger_id));
  for (const e of eintraegeVon(alt, 'test')) { const z = zeileZu(e); if (dabei.has(z.etappe_id) || ohneEtappe(z)) nimm(e, { etappe_id: dabei.has(z.etappe_id) ? kennung(z.etappe_id) : null, traeger_id: null, wartet_auf_ki: false, gruppe_id: gruppen.has(z.gruppe_id) ? kennung(z.gruppe_id) : null }); }
  return { daten, anhaenge, neu };
}
