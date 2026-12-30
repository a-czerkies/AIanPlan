// Aktionen zu den Ständen der Teilprojekte: abgeben, einlesen, von diesem Rechner übernehmen, entfernen.
import { T } from './logik/sprache.mjs';
import { frage } from './anzeige/bau.mjs';
import { standVom } from './anzeige/teilstand.mjs';
import { MAX_STAND, baueStanddatei, standVonHier, entferneStand, hatNeuerenStand, istFuerAndere, liesStanddatei, nimmStand, standAlsBytes, standdateiname, standlage, standzeilen, merkeStandAbgabe } from './logik/teilstand.mjs';
import { bekannteTeile, eintraegeFuer, uebernimmMeldungen } from './logik/abgabe.mjs';
import { artVon } from './logik/team.mjs';
import { ladeHerunter, waehleAnhaenge } from './speichern/ordner.mjs';

export function teilstandaktionen({ zustand, dienst, sicherung, tun, aendere, mitRueckweg, einmal, zeichne, zeichneMitFokus, zumTitel, hinweis }) {
  const FEHLER = { gross: () => T('stand-zu-gross'), keine: () => T('keine-stand-datei'), kaputt: () => T('stand-kaputt'), neuer: () => T('stand-aus-neuerer'), zukunft: () => T('datei-aus-der-zukunft'), abgabe: () => T('abgabe-statt-stand') };
  // Die Seite steht in dem Reiter, aus dem man kam. vonFern: über das Projektmenü, die Startseite oder die Hilfe
  function zeige(seite, { geholt = null, vonFern = false } = {}) {
    const reiter = !vonFern && ['Aufgaben', 'Änderungen', 'Plan'].includes(zustand.reiter) ? zustand.reiter : 'Aufgaben';
    Object.assign(zustand, { seite: null, reiter, ablage: null, stufe: { ...zustand.stufe, [reiter]: seite }, fragenOffen: false, namensfeld: false, standGespeichert: null, geholt, abgegeben: null });
    zeichne();
    zumTitel();
  }
  const istDa = (seite) => zustand.stufe[zustand.reiter] === seite && !zustand.ablage;

  // Ein Teilprojekt auf diesem Gerät, durch dieselben Grenzen wie eine Datei. null: gesperrt, weg oder nicht mehr verknüpft
  async function liesHier(p, id) {
    let x;
    try { x = await sicherung.lies(id); } catch (e) { if (e.name !== 'Gesperrt') throw e; }
    if (!x || artVon(x.satz) !== 'teil' || x.satz.daten.PROJEKT[0].hauptprojekt_id !== p.id) return null;
    return liesStanddatei(standAlsBytes(standVonHier(x.satz.daten, Date.now())), p.id);
  }
  const hatNeues = (z) => !!z.hier && !z.hier.gesperrt && (!z.teil || hatNeuerenStand(z.hier.daten, z.teil));

  const holeDateien = async (p) => { const l = await waehleAnhaenge('.json,application/json'); if (l.length && dienst.p === p) await zeigeStaende(p, [], l); };
  // Zeigt, was die Stände bringen. Erst „Übernehmen“ ändert etwas. teile: schon gelesene von diesem Gerät. da: was auf der Seite schon steht, mit hier: Kennungen der Stände von diesem Gerät
  async function zeigeStaende(p, teile, dateien, da = { teile: [], hier: [] }) {
    const probleme = [];
    const gelesen = [...da.teile, ...teile];
    const vonHier = new Set(da.teile.filter((x) => da.hier.includes(x.teilprojekt_id)).concat(teile));
    for (const f of dateien) {
      const x = f.size > MAX_STAND ? { fehler: 'gross' } : liesStanddatei(new Uint8Array(await f.arrayBuffer()), p.id);
      if (x.fehler) probleme.push({ stelle: f.name, text: x.fehler === 'fremd' ? T('stand-gehoert-woanders', x.name) : FEHLER[x.fehler]() });
      else if (standlage(p.daten, x.teil) === 'derselbe') probleme.push({ stelle: f.name, text: T('stand-schon-da') });
      else if (da.teile.some((y) => y.teilprojekt_id === x.teil.teilprojekt_id && Date.parse(y.erstellt_am) >= Date.parse(x.teil.erstellt_am))) probleme.push({ stelle: f.name, text: T('stand-auf-seite-neuer') });
      else gelesen.push(x.teil);
    }
    if (dienst.p !== p) return;
    await zeigeGelesene(p, gelesen, probleme, vonHier, da);
  }
  // von: Kennungen, deren Stand die App schon geprüft hat. fehlt: Namen, von denen es nichts gibt
  async function zeigeGelesene(p, gelesen, probleme, vonHier, da) {
    // Von zwei Ständen desselben Teilprojekts gilt der jüngere.
    const jung = new Map();
    for (const x of gelesen.sort((a, b) => Date.parse(a.erstellt_am) - Date.parse(b.erstellt_am))) jung.set(x.teilprojekt_id, x);
    if (probleme.length) await frage({ titel: probleme.length === 1 ? T('stand-nicht-eingelesen') : T('staende-nicht-eingelesen', probleme.length), text: T('stand-nichts-geaendert'), punkte: probleme });
    const gut = [];
    for (const x of jung.values()) {
      if (dienst.p !== p) return;
      if (!da.teile.includes(x) && standlage(p.daten, x) === 'aelter') {
        const da = p.daten.TEILSTAND.find((z) => z.teilprojekt_id === x.teilprojekt_id);
        if (!await frage({ titel: T('stand-ist-aelter', x.name), text: T('stand-ist-aelter-was', standVom(x), standVom(da)), knoepfe: [{ text: T('stand-trotzdem'), wert: true }, { text: T('abbrechen'), wert: null, klasse: 'blau' }] })) continue;
      }
      gut.push(x);
    }
    if (dienst.p !== p || !gut.length) return;
    gut.sort((a, b) => String(a.name).localeCompare(String(b.name), 'de'));
    zeige('teilgeholt', { geholt: { von: da.von ?? (istDa('teilstaende') ? 'teilstaende' : ''), teile: gut, hier: gut.filter((x) => vonHier.has(x)).map((x) => x.teilprojekt_id), fehlt: (da.fehlt || []).filter((x) => !gut.some((y) => y.teilprojekt_id === x.id)) } });
  }

  // Ein Klick nimmt zusammen, was auf diesem Gerät und was im gemeinsamen Ordner liegt. Je Teilprojekt gilt der jüngste Stand. Ältere, schon geholte und fremde Dateien sind dort normal.
  async function holeAusOrdner() {
    const { p } = dienst;
    const zeilen = standzeilen(p.daten, zustand.projekte);
    const teile = [];
    for (const z of zeilen) { const g = z.hier && !z.hier.gesperrt ? await liesHier(p, z.id) : null; if (g && g.teil && hatNeues(z)) teile.push(g.teil); }
    if (dienst.p !== p) return;
    const orte = new Map();
    const neue = [];
    const kaputt = [];
    const r = await tun.durchsucheOrdner(p, 'stand', (y) => {
      const x = liesStanddatei(y.bytes, p.id);
      if (x.teil) { tun.merkeOrt(orte, x.teil, y); if (['neu', 'ersetzt'].includes(standlage(p.daten, x.teil))) neue.push(x.teil); } else if (x.fehler !== 'fremd' && !istFuerAndere(y.bytes, 'hauptprojekt', p.id)) kaputt.push({ stelle: y.name, text: FEHLER[x.fehler]() });
    });
    if (dienst.p !== p) return;
    if (r.wahl === 'dateien') { await holeDateien(p); return; }
    if (!r.probleme) return;
    zustand.tauschorte = orte;
    const bekannt = [...zeilen.map((z) => ({ id: z.id, name: z.name, hier: !!z.hier })), ...[...bekannteTeile(p.daten)].filter(([id]) => !zeilen.some((z) => z.id === id) && eintraegeFuer(p.daten, id).length).map(([id, name]) => ({ id, name, hier: false }))];
    const fehlt = bekannt.filter((x) => !x.hier && !orte.has(x.id)).map(({ id, name }) => ({ id, name }));
    const probleme = [...r.probleme, ...kaputt];
    if (teile.length || neue.length) { await zeigeGelesene(p, [...teile, ...neue], probleme, new Set(teile), { teile: [], hier: [], fehlt }); return; }
    if (await frage({ titel: T('im-ordner-nichts-neues'), text: fehlt.map((x) => T('keine-datei-im-ordner', x.name)), punkte: probleme, knoepfe: [{ text: T('datei-auswaehlen'), wert: true }, { text: T('schliessen'), wert: null, klasse: 'blau' }] }) && dienst.p === p) await holeDateien(p);
  }

  // Ein Klick holt alles: von diesem Gerät direkt, für die übrigen die Dateiauswahl
  async function holeStaende() {
    const { p } = dienst;
    if (tun.ordnername() !== null && await tun.ordnerDa(p)) { await holeAusOrdner(); return; }
    const zeilen = standzeilen(p.daten, zustand.projekte);
    const teile = [];
    const fehlt = [];
    for (const z of zeilen) {
      const g = z.hier && !z.hier.gesperrt ? await liesHier(p, z.id) : null;
      if (!g || g.fehler) fehlt.push(z); else if (hatNeues(z)) teile.push(g.teil);
    }
    if (dienst.p !== p) return;
    let dateien = fehlt.length || !zeilen.length ? await waehleAnhaenge('.json,application/json') : [];
    if (dienst.p !== p) return;
    if (!teile.length && !dateien.length) {
      if (fehlt.length || !zeilen.length) return;
      if (!await frage({ titel: T('du-hast-schon-alles'), text: T('nichts-neues-hier'), knoepfe: [{ text: T('datei-auswaehlen'), wert: true }, { text: T('schliessen'), wert: null, klasse: 'blau' }] })) return;
      dateien = await waehleAnhaenge('.json,application/json');
      if (!dateien.length || dienst.p !== p) return;
    }
    await zeigeStaende(p, teile, dateien);
  }
  const istHaupt = () => !!dienst.p && artVon(dienst.p.daten) === 'haupt';

  return {
    holeAusOrdner,
    zumStandAbgeben: (vonFern = false) => zeige('standabgeben', { vonFern }),
    zuTeilstaenden: (vonFern = false) => zeige('teilstaende', { vonFern }),
    aufTeilstaenden: () => istDa('teilstaende'),
    // Zurück dorthin, wo „Holen“ gedrückt wurde: auf die Seite „Teilprojekte“ oder in den Reiter
    verlasseAustausch: () => { const von = (zustand.geholt || {}).von; if (von) { zeige(von); return; } Object.assign(zustand, { geholt: null, standGespeichert: null, stufe: { ...zustand.stufe, [zustand.reiter]: null } }); zeichne(); zumTitel(); },
    // Ein Passwort am Teilprojekt oder an seinem Hauptprojekt, soweit dieser Rechner es weiß
    standMitPasswort: () => { const { p } = dienst; const h = p.daten.PROJEKT[0].hauptprojekt_id; const x = zustand.projekte.find((y) => y.id === h); return !!(sicherung.geheimnis(p.id) || (x && (x.gesperrt || sicherung.geheimnis(h)))); },
    standSpeichern: () => {
      const { p } = dienst;
      const jetzt = new Date();
      const name = standdateiname(p.daten, jetzt);
      const { datei } = baueStanddatei(p.daten, jetzt);
      ladeHerunter(name, standAlsBytes(datei), 'application/json');
      if (merkeStandAbgabe(p.daten, datei)) aendere('teilstand');
      zustand.standGespeichert = { datei: name };
      zeichneMitFokus('standspeichern');
    },
    standEinlesen: () => einmal(async () => { if (istHaupt()) await holeStaende(); }),
    standDateien: (dateien) => einmal(async () => { if (istHaupt() && dateien.length) await zeigeStaende(dienst.p, [], [...dateien]); }),
    weitereStaende: () => einmal(async () => { const { p } = dienst; const { geholt } = zustand; const l = await waehleAnhaenge('.json,application/json'); if (l.length && dienst.p === p && zustand.geholt === geholt) await zeigeStaende(p, [], l, geholt); }),
    standVonHier: (id) => einmal(async () => {
      const { p } = dienst;
      const g = await liesHier(p, id);
      if (dienst.p !== p) return;
      if (!g || g.fehler) { await frage({ titel: T('stand-nicht-eingelesen'), text: !g ? T('stand-hier-gesperrt') : FEHLER[g.fehler] ? FEHLER[g.fehler]() : T('stand-gehoert-woanders', g.name) }); return; }
      await zeigeStaende(p, [g.teil], []);
    }),
    // Wie viele Teilprojekte einen neueren Stand haben, auf diesem Gerät oder im Ordner. Jedes zählt einmal.
    neuVonTeilen: (ausOrdner) => { const { daten } = dienst.p; return new Set([...standzeilen(daten, zustand.projekte).filter(hatNeues).map((z) => z.id), ...ausOrdner.filter((x) => ['neu', 'ersetzt'].includes(standlage(daten, x))).map((x) => x.teilprojekt_id)]).size; },
    uebernimmStaende: () => {
      const { p } = dienst;
      const { teile } = zustand.geholt;
      const { zurueck } = mitRueckweg('teilstand', () => { for (const x of teile) { uebernimmMeldungen(p.daten, x, undefined, standlage(p.daten, x) === 'aelter'); nimmStand(p.daten, x); } });
      tun.verlasseAustausch();
      hinweis(() => T('stand-eingelesen', teile.map((x) => x.name).join(', ')), zurueck);
    },
    standAufklappen: (id) => { zustand.standAuf = zustand.standAuf === id ? null : id; zeichneMitFokus('standauf-' + id); },
    standEntfernen: (id) => einmal(async () => {
      const { p } = dienst;
      const z = p.daten.TEILSTAND.find((y) => y.teilprojekt_id === id);
      if (!z || !await frage({ titel: T('stand-entfernen-frage', z.name), text: T('stand-entfernen-was'), knoepfe: [{ text: T('stand-entfernen'), wert: true, klasse: 'rot' }, { text: T('abbrechen'), wert: null }] }) || dienst.p !== p) return;
      if (!entferneStand(p.daten, id)) return;
      zustand.standAuf = null;
      aendere('teilstand');
      zeichneMitFokus('standeinlesen');
      hinweis(() => T('stand-entfernt', z.name));
    }),
  };
}
