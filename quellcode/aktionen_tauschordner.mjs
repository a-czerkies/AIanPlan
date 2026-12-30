// Aktionen zum gemeinsamen Ordner für den Austausch: festlegen, vergessen, darin suchen und neue Dateien hineinlegen.
import { T } from './logik/sprache.mjs';
import { el, frage, knopf } from './anzeige/bau.mjs';
import { ithinweis } from './anzeige/abgabe.mjs';
import { beimNutzerIst } from './anzeige/moment.mjs';
import { abgabeAlsBytes, abgabedatei, abgabedateiname, bekannteTeile, bereiteAbgabeVor, richteAbgabezeiten, schonAbgegeben } from './logik/abgabe.mjs';
import { MAX_STAND, baueStanddatei, liesStanddatei, merkeStandAbgabe, standAlsBytes, standdateiname } from './logik/teilstand.mjs';
import { artVon } from './logik/team.mjs';
import { darfTauschordner, frageTauschrecht, gemerkterTauschordner, legeInTauschordner, liesTauschordner, merkeTauschordner, TAUSCHGRENZEN, vergissTauschordner, waehleTauschordner } from './speichern/austauschordner.mjs';
import { kannOrdner } from './speichern/ordner.mjs';

export function tauschordneraktionen({ zustand, dienst, sicherung, tun, aendere, einmal, zeichneMitFokus, hinweis }) {
  // Bei einem Projekt mit Passwort merkt sich nur dieses Fenster den Ordner.
  const griffe = new Map();
  const geschuetzt = (id) => !!sicherung.geheimnis(id);
  const griffZu = async (id) => griffe.get(id) || (geschuetzt(id) ? null : await gemerkterTauschordner(id)) || null;
  const zweistellig = (n) => String(n).padStart(2, '0');
  const uhrzeitWort = (d) => zweistellig(d.getHours()) + '-' + zweistellig(d.getMinutes());

  // Lädt den Namen einmal je geöffnetem Projekt und zeichnet dann neu.
  async function ladeName(p) {
    zustand.tauschordner = { id: p.id, name: '' };
    const g = await griffZu(p.id);
    if (dienst.p !== p || !g || !zustand.tauschordner || zustand.tauschordner.name) return;
    griffe.set(p.id, g);
    zustand.tauschordner = { id: p.id, name: g.name };
    if (document.querySelector('.austausch') || document.getElementById('standabgeben')) zeichneMitFokus((document.activeElement || {}).id);
  }
  function setze(p, griff) {
    griffe.set(p.id, griff);
    if (geschuetzt(p.id)) vergissTauschordner(p.id); else merkeTauschordner(p.id, griff);
    Object.assign(zustand, { tauschordner: { id: p.id, name: griff.name }, tauschorte: null });
    tun.nachsehenBald();
  }
  const nichtErlaubt = () => frage({ titel: T('ordner-nicht-zugelassen'), text: [T('ordner-nicht-zugelassen-was'), ithinweis()] });
  // Liefert den gewählten Ordner oder null.
  async function waehle(p) {
    let g;
    try { g = await waehleTauschordner(); } catch { await nichtErlaubt(); return null; }
    if (!g || dienst.p !== p) return null;
    setze(p, g);
    zeichneMitFokus('ordneraendern');
    return g;
  }
  // Der Ordner geht nicht: neu festlegen oder Dateien wählen
  const gehtNicht = (titel, text, dateien) => frage({ titel, text, knoepfe: [{ text: T('ordner-neu-festlegen'), wert: 'neu', klasse: 'blau' }, dateien ? { text: T('dateien-auswaehlen'), wert: 'dateien' } : null, { text: T('schliessen'), wert: null }].filter(Boolean) });
  const verschwunden = (name, dateien) => gehtNicht(T('ordner-nicht-erreichbar', name), T('ordner-nicht-erreichbar-was'), dateien);

  // Fragt der Browser gleich nach der Freigabe, steht vorher da, warum. Liefert den Ordner oder { wahl }.
  async function oeffne(p, mode, dateien) {
    for (;;) {
      const g = await griffZu(p.id);
      if (!g) return { wahl: null };
      if (await darfTauschordner(g, mode)) return { griff: g };
      if (!await frage({ titel: T('browser-fragt-gleich'), text: T(mode === 'read' ? 'darum-lesen' : 'darum-schreiben', g.name), knoepfe: [{ text: T('weiter'), wert: true, klasse: 'blau' }, { text: T('abbrechen'), wert: null }] }) || dienst.p !== p) return { wahl: null };
      if (await frageTauschrecht(g, mode)) { tun.nachsehenBald(); return { griff: g }; }
      if (dienst.p !== p) return { wahl: null };
      const wahl = await gehtNicht(T('freigabe-abgelehnt'), [T('freigabe-abgelehnt-was', g.name), ithinweis()], dateien);
      if (wahl !== 'neu') return { wahl };
      if (!await waehle(p)) return { wahl: null };
    }
  }

  // Bei vielen Dateien steht da, wie weit es ist, mit „Abbrechen“.
  async function mitSuchfenster(tu) {
    let stopp = false;
    let fenster = null;
    const zeile = el('p', { role: 'status', id: 'suchstand' }, T('einen-moment'));
    const zeige = () => { fenster = el('dialog', { 'aria-labelledby': 'suchtitel', id: 'ordnersuche' }, el('h2', { id: 'suchtitel' }, T('ordner-wird-durchsucht')), zeile, el('div', { klasse: 'reihe' }, knopf(T('abbrechen'), () => { stopp = true; fenster.close(); }, 'hoch'))); fenster.addEventListener('cancel', () => { stopp = true; }); document.body.append(fenster); fenster.showModal(); };
    const uhr = setTimeout(zeige, 600);
    try { return await beimNutzerIst(() => tu({ gestoppt: () => stopp, melde: (fertig, gesamt) => { zeile.textContent = gesamt ? T('n-von-n-dateien', fertig, gesamt) : T('n-eintraege-gesehen', fertig); } })); } finally { clearTimeout(uhr); if (fenster) { fenster.close(); fenster.remove(); } }
  }
  const PROBLEM = { gross: () => T('stand-zu-gross'), fern: () => T('datei-noch-fern'), ordner: () => T('unterordner-nicht-lesbar') };
  // endung: stand oder abgabe. Liefert { probleme } oder { wahl: 'dateien' | null }.
  async function durchsuche(p, endung, nimm, dateien = true) {
    for (;;) {
      const o = await oeffne(p, 'read', dateien);
      if (!o.griff) return o;
      try {
        const x = await mitSuchfenster((mehr) => liesTauschordner(o.griff, endung, MAX_STAND, nimm, mehr));
        if (x.gestoppt || dienst.p !== p) return { wahl: null };
        const probleme = x.probleme.map((y) => ({ stelle: y.name, text: PROBLEM[y.art]() }));
        if (x.zuviel) probleme.push({ stelle: o.griff.name, text: T('ordner-sehr-voll', TAUSCHGRENZEN.dateien) });
        return { probleme };
      } catch {
        if (dienst.p !== p) return { wahl: null };
        const wahl = await verschwunden(o.griff.name, dateien);
        if (wahl !== 'neu') return { wahl };
        if (!await waehle(p)) return { wahl: null };
      }
    }
  }

  // ---------- Ablegen ----------

  // Wo im Ordner schon ein Stand eines Teilprojekts liegt: Kennung → { ordner, pfad, zeit }
  function merkeOrt(orte, teil, x) { const zeit = Date.parse(teil.erstellt_am); const da = orte.get(teil.teilprojekt_id); if (!da || zeit > da.zeit) orte.set(teil.teilprojekt_id, { ordner: x.ordner, pfad: x.pfad, zeit }); }
  const pfadwort = (pfad) => [zustand.tauschordner.name, ...pfad].join(' / ');
  // Öffnet den Ordner zum Schreiben. Liefert ihn oder null.
  async function zumSchreiben(p) { const o = await oeffne(p, 'readwrite', false); return o.griff || null; }

  // Legt je Teilprojekt eine Datei ab. Als abgegeben gilt nur, was wirklich angekommen ist.
  async function legeAbgabenAb(ids, ausKasten = false) {
    const { p } = dienst;
    const griff = await zumSchreiben(p);
    if (!griff || dienst.p !== p) return;
    if (!zustand.tauschorte) {
      const orte = new Map();
      const x = await durchsuche(p, 'stand', (y) => { const g = liesStanddatei(y.bytes, p.id); if (g.teil) merkeOrt(orte, g.teil, y); }, false);
      if (!x.probleme || dienst.p !== p) return;
      zustand.tauschorte = orte;
    }
    const namen = bekannteTeile(p.daten);
    const fehler = [];
    let gut = 0;
    let gekuerzt = false;
    for (const id of ids) {
      const name = namen.get(id) || '';
      const jetzt = new Date();
      const nochmal = schonAbgegeben(p.daten).some((t) => t.id === id);
      if (nochmal && richteAbgabezeiten(p.daten, id)) aendere('abgabe:' + id);
      const x = nochmal ? { datei: abgabedatei(p.daten, id), festhalten: null } : bereiteAbgabeVor(p.daten, id);
      if (x.fehler) { fehler.push({ stelle: name, text: x.fehler === 'gross' ? T('abgabe-geht-nicht-gross', name) : x.fehler === 'viele' ? T('abgabe-geht-nicht-viele', name) : T('alles-ist-abgegeben') }); continue; }
      const ort = zustand.tauschorte.get(id) || { ordner: griff, pfad: [] };
      try {
        const datei = await legeInTauschordner(ort.ordner, abgabedateiname(name, jetzt).replace(/\.abgabe\.json$/, '') + ' ' + uhrzeitWort(jetzt), '.abgabe.json', abgabeAlsBytes(x.datei));
        if (dienst.p !== p) return;
        if (x.festhalten) { x.festhalten(p.daten); aendere('abgabe:' + id); }
        zustand.abgegeben = { ...zustand.abgegeben, [id]: { datei, ordner: pfadwort(ort.pfad) } };
        gut += 1;
        gekuerzt = gekuerzt || !!x.gekuerzt;
      } catch (e) { if (dienst.p !== p) return; fehler.push({ stelle: name, text: T('nicht-angekommen', e.message) }); }
    }
    // Vielleicht gibt es einen Unterordner nicht mehr. Beim nächsten Mal sieht die App neu nach.
    if (fehler.length) zustand.tauschorte = null;
    zeichneMitFokus(ausKasten ? 'anteileabgeben' : 'gibab-' + ids[0]);
    if (fehler.length) await frage({ titel: T('nicht-alles-angekommen'), text: T('bleibt-nicht-abgegeben'), punkte: fehler });
    else hinweis(() => (gut === 1 && !ausKasten ? T('abgegeben-hinweis', namen.get(ids[0]) || '') : T('abgegeben-kurz')) + (gekuerzt ? '. ' + T('abgabe-gekuerzt') : ''), null, true);
  }

  return {
    // Ohne Ordnerzugriff null, sonst der Name oder ''
    ordnername: () => { const { p } = dienst; if (!kannOrdner() || !p) return null; const z = zustand.tauschordner; if (z && z.id === p.id) return z.name; ladeName(p); return ''; },
    ordnerFestlegen: (aendern = false) => einmal(async () => {
      const { p } = dienst;
      const haupt = artVon(p.daten) === 'haupt';
      if (!aendern && (!await frage({ titel: T('gemeinsamen-ordner-festlegen'), text: [T(haupt ? 'ordner-wer-liest' : 'ordner-teil-was'), ithinweis()], knoepfe: [{ text: T('umstieg-ordner-waehlen'), wert: true, klasse: 'blau' }, { text: T('abbrechen'), wert: null }] }) || dienst.p !== p)) return;
      if (!await waehle(p)) return;
      await (haupt ? tun.holeAusOrdner() : tun.holeAbgabeAusOrdner());
    }),
    ordnerVergessen: () => einmal(async () => {
      const { p } = dienst;
      griffe.delete(p.id);
      await vergissTauschordner(p.id);
      if (dienst.p !== p) return;
      Object.assign(zustand, { tauschordner: { id: p.id, name: '' }, tauschorte: null });
      tun.nachsehenBald();
      zeichneMitFokus('ordnerfestlegen');
      hinweis(() => T('ordner-ist-vergessen'));
    }),
    // Beim Setzen eines Passworts vergisst ihn der Browser, beim Sperren auch dieses Fenster.
    vergissTausch: async (id, auchJetzt = false) => { if (auchJetzt) griffe.delete(id); await vergissTauschordner(id); },
    durchsucheOrdner: durchsuche,
    tauschgriff: (p) => griffZu(p.id),
    oeffneTauschordner: oeffne,
    ordnerIstWeg: async (p, name) => { if (await verschwunden(name, false) === 'neu') await waehle(p); },
    ordnerDa: async (p) => !!await griffZu(p.id),
    merkeOrt,
    wohinInOrdner: (id) => { const o = zustand.tauschorte && zustand.tauschorte.get(id); return !zustand.tauschorte ? T('kommt-in-ordner-oder', pfadwort([])) : T('kommt-in-ordner', pfadwort(o ? o.pfad : [])); },
    legeInOrdner: (id) => einmal(() => legeAbgabenAb([id])),
    legeAlleAb: (ids) => legeAbgabenAb(ids, true),
    standInOrdner: () => einmal(async () => {
      const { p } = dienst;
      const griff = await zumSchreiben(p);
      if (!griff || dienst.p !== p) return;
      const jetzt = new Date();
      const { datei } = baueStanddatei(p.daten, jetzt);
      try {
        await legeInTauschordner(griff, standdateiname(p.daten, jetzt).replace(/\.stand\.json$/, '') + ' ' + uhrzeitWort(jetzt), '.stand.json', standAlsBytes(datei));
        if (dienst.p !== p) return;
        if (merkeStandAbgabe(p.daten, datei)) aendere('teilstand');
        // Fertig: von selbst zurück in den Reiter, aus dem man kam
        tun.verlasseAustausch();
        hinweis(() => T('abgegeben-kurz'), null, true);
      } catch (e) {
        if (dienst.p !== p) return;
        await frage({ titel: T('stand-nicht-angekommen'), text: [T('nicht-angekommen', e.message), T('hauptprojekt-weiss-nichts')] });
      }
    }),
  };
}
