// Hebt Daten aus älteren Projektdateien auf den heutigen Aufbau. Inhalte ändern sich dabei nie.
// Schritt n baut Format n in Format n + 1 um. Mehrmals angewendet ändert sich nichts mehr.
// Dauerhafte Regel: Kein Schritt wird je entfernt oder nachträglich geändert, außer um einen Fehler zu beheben.

// Aus derselben Vorlage entsteht immer dieselbe Kennung. Sonst sähen zwei Umbauten derselben Datei verschieden aus.
export function festeKennung(vorlage) {
  const teil = (start) => { let h = start; for (const z of vorlage) { h ^= z.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; h = (h ^ (h >>> 13)) >>> 0; } return h.toString(16).padStart(8, '0'); };
  const h = teil(2166136261) + teil(3735928559) + teil(305419896) + teil(2596069104);
  return [h.slice(0, 8), h.slice(8, 12), '8' + h.slice(13, 16), 'a' + h.slice(17, 20), h.slice(20)].join('-');
}

const ergaenze = (zeilen, felder) => { for (const z of zeilen || []) for (const f of felder) if (z[f] === undefined) z[f] = null; };

export const UMBAUTEN = {
  // Format 2 kennt Haupt- und Teilprojekte. Was es vorher gab, war immer ein Einzelprojekt.
  1: (daten) => { const q = daten.PROJEKT[0]; if (q && (q.projektart === undefined || q.projektart === null)) q.projektart = 'einzel'; },
  // Format 3: „Betrifft“ ist eine Liste, dazu Priorität, Fälligkeit und Grund, Tests an Änderungen und Aufgaben, Status „Verworfen“ bei Änderungen.
  2: (daten) => {
    for (const z of daten.AENDERUNG || []) if (!Array.isArray(z.betrifft)) z.betrifft = z.betrifft === undefined || z.betrifft === null || z.betrifft === '' ? [] : [z.betrifft];
    ergaenze(daten.AENDERUNG, ['prioritaet', 'faellig_am', 'grund']);
    ergaenze(daten.AUFGABE, ['prioritaet']);
    ergaenze(daten.TEST, ['traeger_id']);
    const status = (daten.STATUS || []).filter((s) => s.art === 'aenderung');
    // Fehlen alle, legt die App sie beim ersten Eintrag selbst an.
    if (!status.length) return;
    const da = status.find((s) => String(s.name).trim().toLocaleLowerCase('de') === 'verworfen');
    if (da) { da.name = 'Verworfen'; da.ist_abschluss = true; return; }
    const { projekt_id } = status[0];
    daten.STATUS.push({ status_id: festeKennung(projekt_id + '/aenderung/Verworfen'), projekt_id, art: 'aenderung', name: 'Verworfen', rang: Math.max(...status.map((s) => s.rang || 0)) + 1, ist_abschluss: true });
  },
  // Format 4: Überspringen, Empfehlungen, Fragen auch aus dem Plan, Projektverlauf. „Entscheidungen“ ist kein Reiter mehr.
  3: (daten) => {
    const p = daten.PROJEKT[0];
    if (!p || p.uebersprungene_schritte !== undefined) return;
    p.uebersprungene_schritte = [];
    p.abgenommen_am = p.abgenommen_am ?? null;
    if (Array.isArray(p.reiter_folge)) p.reiter_folge = p.reiter_folge.filter((r) => r !== 'Entscheidungen');
    ergaenze(daten.VORGABE, ['uebersprungen_am']);
    ergaenze(daten.PRUEFERGEBNIS, ['abgelehnt_am', 'verschoben_am']);
    ergaenze(daten.ENTSCHEIDUNG, ['verschoben_am']);
    for (const f of daten.RUECKFRAGE || []) if (f.herkunft === undefined) f.herkunft = 'prüfung';
    ergaenze(daten.RUECKFRAGE, ['empfehlung', 'empfehlung_grund', 'nur_nutzer', 'antwort', 'antwort_art', 'verschoben_am']);
    // Der Verlauf enthält nur, was mit Datum gespeichert ist. Alte Entscheidungen zeigt die App aus ihrer eigenen Tabelle.
    const titel = new Map((daten.EINTRAG || []).map((e) => [e.eintrag_id, e]));
    const zeilen = [];
    const neu = (zeit, art, name, mehr = {}) => { if (zeit) zeilen.push({ verlauf_id: festeKennung(p.projekt_id + '/verlauf/' + zeit + '/' + art + '/' + name + '/' + (mehr.eintrag_id || '')), projekt_id: p.projekt_id, eintrag_id: null, rueckfrage_id: null, zeit, art, titel: name, text: null, grund: null, von: 'du', ...mehr }); };
    for (const v of daten.VERSION || []) neu(v.ausgegeben_am, 'Ausgegeben', 'Paket ' + v.nummer + ' ausgegeben', { text: v.art === 'komplett' ? 'Komplett' : v.art || null });
    neu(p.plan_frei_am, 'Entschieden', 'Plan freigegeben');
    for (const e of daten.ETAPPE || []) if (titel.has(e.eintrag_id)) neu(e.abgenommen_am, 'Entschieden', 'Etappe „' + titel.get(e.eintrag_id).titel + '“ abgenommen', { eintrag_id: e.eintrag_id });
    for (const b of daten.BEZIEHUNG || []) if (b.typ === 'umgewandelt in' && titel.has(b.von_id) && titel.get(b.von_id).art === 'idee') neu(b.angelegt_am, 'Geändert', 'Idee „' + titel.get(b.von_id).titel + '“ übernommen', { eintrag_id: b.von_id });
    for (const e of daten.EINTRAG || []) if (e.art === 'vorgabe' && e.ablage === 'archiv') neu(e.abgelegt_am, 'Geändert', 'Punkt „' + e.titel + '“ archiviert', { eintrag_id: e.eintrag_id });
    for (const e of daten.PRUEFERGEBNIS || []) {
      // Ob ein Vorschlag galt, ist nur eindeutig, wenn die Wahl gespeichert ist.
      const wahl = e.vorschlag && e.auswahl && Array.isArray(e.auswahl.wahl) ? e.auswahl.wahl.filter(Boolean) : [];
      if (wahl.length && titel.has(e.vorgabe_id)) neu(e.eingetragen_am, 'Entschieden', 'Vorschlag zu „' + titel.get(e.vorgabe_id).titel + '“ ' + (wahl.includes('neu') ? 'genommen' : 'abgelehnt'), { eintrag_id: e.vorgabe_id });
    }
    // Zweimal dieselbe Zeile gibt es nur, wenn auch alles darin gleich ist.
    daten.VERLAUF = [...new Map(zeilen.map((z) => [z.verlauf_id, z])).values()].sort((a, b) => (a.zeit < b.zeit ? -1 : a.zeit > b.zeit ? 1 : 0));
  },
  // Format 5: Änderungen gehören zu einer Etappe, Projekte lassen sich teilen, und ein Test kennt die Änderung, die aus ihm entstanden ist.
  4: (daten) => {
    const p = daten.PROJEKT[0];
    if (!p || p.geteilt !== undefined) return;
    p.geteilt = false;
    ergaenze(daten.AENDERUNG, ['etappe_id', 'etappe_seit']);
    const rang = new Map((daten.EINTRAG || []).filter((e) => e.art === 'aenderung').map((e) => [e.eintrag_id, e.ablage === 'papierkorb' ? 0 : 1]));
    // Die jüngste Meldung, deren Änderung es noch gibt. Liegt nur eine im Papierkorb, bleibt der Test mit ihr verbunden, bis sie zurückgeholt oder gelöscht wird.
    // Bei gleicher Zeit zählt die spätere Zeile. Ältere bleiben als Verlauf stehen.
    for (const t of daten.TEST || []) {
      if (t.traeger_id) continue;
      const b = (daten.BEZIEHUNG || []).filter((x) => x.typ === 'gemeldet als' && x.von_id === t.eintrag_id && rang.has(x.nach_id)).reduce((beste, x) => { if (!beste) return x; const um = rang.get(x.nach_id) - rang.get(beste.nach_id); return um > 0 || (!um && (x.angelegt_am || '') >= (beste.angelegt_am || '')) ? x : beste; }, null);
      if (b) t.traeger_id = b.nach_id;
    }
  },
  // Format 6: Runden mit der KI, Entwürfe werden bestätigt, gesammelte Änderungen, „Wer?“ an Aufgaben.
  5: (daten) => {
    const p = daten.PROJEKT[0];
    if (!p || p.entwuerfe_am !== undefined) return;
    const eintraege = new Map((daten.EINTRAG || []).map((e) => [e.eintrag_id, e]));
    const abschluss = new Set((daten.STATUS || []).filter((s) => s.ist_abschluss).map((s) => s.status_id));
    const etappen = (daten.ETAPPE || []).filter((z) => (eintraege.get(z.eintrag_id) || {}).ablage === 'aktiv').sort((a, b) => (eintraege.get(a.eintrag_id).rang || 0) - (eintraege.get(b.eintrag_id).rang || 0));
    const laufend = p.plan_frei_am ? etappen.find((z) => !z.abgenommen_am) : null;
    // Offene Änderungen an einer schon abgenommenen Etappe: Fehler gehen zur laufenden, alles andere wird gesammelt. Auch abgelegte, sie lassen sich zurückholen.
    for (const z of daten.AENDERUNG || []) {
      z.betrifft_etappe_id = z.etappe_id ?? null;
      const e = eintraege.get(z.eintrag_id);
      const etappe = (daten.ETAPPE || []).find((x) => x.eintrag_id === z.etappe_id);
      if (!etappe || !etappe.abgenommen_am || !e || abschluss.has(e.status_id)) continue;
      const ziel = z.klasse === 'fehler' && laufend ? laufend.eintrag_id : null;
      z.etappe_id = ziel;
      z.etappe_seit = ziel ? z.etappe_seit ?? null : null;
    }
    ergaenze(daten.AENDERUNG, ['herkunft', 'ki_einschaetzung', 'heute_am', 'heute_rang']);
    ergaenze(daten.AUFGABE, ['wer']);
    ergaenze(daten.RUECKFRAGE, ['wege']);
    ergaenze(daten.ETAPPE, ['herkunft']);
    for (const t of daten.TEST || []) if (t.wartet_auf_ki === undefined) t.wartet_auf_ki = false;
    // Ist zu einer Seite ein Bild gewählt, gilt es als ihr Entwurf. Die übrigen sind verworfen und lassen sich zurückholen.
    ergaenze(daten.VARIANTE, ['herkunft', 'verworfen_am']);
    const gewaehlt = new Set((daten.VARIANTE || []).filter((v) => v.gewaehlt).map((v) => v.ansicht_id));
    const wann = p.geaendert_am || p.angelegt_am || '2026-12-26T00:00:00.000Z';
    for (const v of daten.VARIANTE || []) if (!v.gewaehlt && gewaehlt.has(v.ansicht_id)) v.verworfen_am = wann;
    const seiten = (daten.EINTRAG || []).filter((e) => e.art === 'ansicht' && e.ablage === 'aktiv');
    // Auch eine archivierte Etappe oder ein ohne Etappen als gebaut bestätigtes Projekt zählt als gebaut.
    const gebaut = (daten.ETAPPE || []).filter((z) => (eintraege.get(z.eintrag_id) || { ablage: 'papierkorb' }).ablage !== 'papierkorb').map((z) => z.gebaut_am || z.abgenommen_am).filter(Boolean).sort()[0] || p.abgenommen_am || ((p.uebersprungene_schritte || []).includes('Bauen') ? wann : null);
    p.entwuerfe_am = p.plan_frei_am || gebaut || (seiten.length && seiten.every((e) => gewaehlt.has(e.eintrag_id)) ? wann : null);
    daten.RUNDE = daten.RUNDE || [];
  },
  // Format 7: Schnellmodus. Was es vorher gab, wird Etappe für Etappe gebaut, und seine Anwendung bleibt, wo sie ist.
  6: (daten) => {
    const p = daten.PROJEKT[0];
    if (p && !p.bauweise) p.bauweise = 'etappen';
    ergaenze(daten.PROJEKT, ['schnell_bestaetigt', 'anwendung_gezeigt_am']);
    for (const z of daten.ETAPPE || []) if (typeof z.schnellmodus !== 'boolean') z.schnellmodus = false;
    ergaenze(daten.RUNDE, ['gruppe_id', 'nicht_dabei']);
    for (const z of daten.RUNDE || []) if (typeof z.ordnung !== 'boolean') z.ordnung = false;
  },
  // Format 8: nummerierte Ordner für den Agenten, Bilder an Testergebnissen. Ist schon etwas zum Bauen ausgegeben oder gebaut, bleiben die alten Ordner.
  7: (daten) => {
    const p = daten.PROJEKT[0];
    ergaenze(daten.PROJEKT, ['chat_liefert', 'zielhinweis_zu_am', 'zuletzt_abgenommen_am']);
    ergaenze(daten.ANHANG, ['ergebnis_id']);
    if (!p || typeof p.ordner_nummeriert === 'boolean') return;
    const begonnen = (daten.VERSION || []).length > 0 || (daten.RUNDE || []).length > 0 || (daten.ETAPPE || []).some((z) => z.gebaut_am || z.abgenommen_am) || !!p.abgenommen_am || (p.uebersprungene_schritte || []).includes('Bauen');
    p.ordner_nummeriert = !begonnen;
    // Den Hinweis bei „Ziel“ gibt es nur in neuen Projekten.
    p.zielhinweis_zu_am = p.geaendert_am || p.angelegt_am || '2026-12-27T00:00:00Z';
    p.zuletzt_abgenommen_am = p.abgenommen_am || (daten.VERLAUF || []).filter((x) => x.titel === 'Das Ganze abgenommen').map((x) => x.zeit || '').sort().pop() || null;
  },
  // Format 9: Projektmanagement als zweiter Projekttyp, selbst eingetragene Entscheidungen und gemerkte Berichte. Was es vorher gab, ist „Anwendung bauen“.
  8: (daten) => {
    for (const p of daten.PROJEKT || []) if (!p.projekttyp) p.projekttyp = 'anwendung';
    ergaenze(daten.PROJEKT, ['ich_vorname', 'ich_nachname', 'ich_kuerzel']);
    ergaenze(daten.EINTRAG, ['fundstelle']);
    ergaenze(daten.AUFGABE, ['person_id', 'etappe_id']);
    ergaenze(daten.ETAPPE, ['von_am', 'bis_am']);
    ergaenze(daten.VERLAUF, ['wer', 'termin_id', 'fundstelle']);
    for (const z of daten.VERLAUF || []) if (typeof z.selbst !== 'boolean') z.selbst = false;
    for (const t of ['PERSON', 'TERMIN', 'BERICHT', 'ABGLEICH', 'VORSCHLAG']) daten[t] = daten[t] || [];
  },
  // Format 10: Abdruck des Hauptprojekts, Suche mit der eigenen KI, Stände der Teilprojekte. Alles beginnt leer.
  9: (daten) => {
    ergaenze(daten.PROJEKT, ['hauptprojekt_abdruck']);
    ergaenze(daten.ABGLEICH, ['suche']);
    daten.TEILSTAND = daten.TEILSTAND || [];
  },
  // Format 11: Was aus einem nicht bestandenen Versuch wurde, und eigene Gruppen bei „Projektmanagement“.
  // folge_id nur, wenn es eindeutig ist: genau eine Meldung nach diesem Versuch und vor dem nächsten. Sonst bleibt das Feld leer.
  10: (daten) => {
    daten.PRUEFGRUPPE = daten.PRUEFGRUPPE || [];
    ergaenze(daten.TEST, ['gruppe_id']);
    const neu = (daten.TESTERGEBNIS || []).filter((x) => x.folge_id === undefined);
    ergaenze(daten.TESTERGEBNIS, ['folge_id']);
    const da = new Set((daten.EINTRAG || []).filter((e) => e.art === 'aenderung' || e.art === 'aufgabe').map((e) => e.eintrag_id));
    const zeit = (x) => Date.parse(x || '');
    for (const x of neu) {
      if (x.ergebnis !== 'nicht') continue;
      const versuche = daten.TESTERGEBNIS.filter((y) => y.test_id === x.test_id && y.ergebnis);
      const naechster = versuche[versuche.indexOf(x) + 1];
      const passt = (daten.BEZIEHUNG || []).filter((b) => b.typ === 'gemeldet als' && b.von_id === x.test_id && zeit(b.angelegt_am) > zeit(x.getestet_am) && (!naechster || zeit(b.angelegt_am) < zeit(naechster.getestet_am)));
      if (passt.length === 1 && da.has(passt[0].nach_id)) x.folge_id = passt[0].nach_id;
    }
  },
  // Format 12: Was die gebaute Anwendung mitbringt. Bei älteren Projekten bleibt es leer, sonst baut eine KI fertige Seiten um.
  11: (daten) => ergaenze(daten.PROJEKT, ['mitbringen']),
  // Format 13: Austausch zwischen Hauptprojekt und Teilprojekten. Alles beginnt leer.
  12: (daten) => {
    ergaenze(daten.PROJEKT, ['abgabe_geholt_am', 'stand_abgegeben_am']);
    ergaenze(daten.AUFGABE, ['teilprojekt_id', 'teilprojekt_name', 'teil_text', 'teil_links']);
    ergaenze(daten.AENDERUNG, ['teilprojekt_id', 'teilprojekt_name', 'teil_links']);
    for (const t of ['ABGABE', 'GEHOLT']) daten[t] = daten[t] || [];
  },
  // Format 14: Das Teilprojekt merkt sich, was es gemeldet hat und warum etwas wieder offen ist. Beides beginnt leer, bis zum nächsten Abgeben gilt das alte Verhalten.
  13: (daten) => ergaenze(daten.GEHOLT, ['geoeffnet_am', 'geoeffnet_grund', 'gemeldet', 'gemeldet_am', 'gemeldet_seit']),
};

export function baueUm(daten, von = 1) {
  for (let n = von; UMBAUTEN[n]; n++) UMBAUTEN[n](daten);
  return daten;
}
