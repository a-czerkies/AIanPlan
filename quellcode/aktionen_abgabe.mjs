// Aktionen zum Austausch zwischen Hauptprojekt und Teilprojekten: zuordnen, wieder öffnen, abgeben, holen, übernehmen.
import { N, T } from './logik/sprache.mjs';
import { eingabe, frage } from './anzeige/bau.mjs';
import { eintragMit } from './logik/eintraege.mjs';
import { abgabeAlsBytes, abgabedatei, abzugeben, abgabedateiname, abgabelage, bekannteTeile, entferneTeillink, gibAb, liesAbgabedatei, merkeVonHierGeholtes, oeffneFuerTeilprojekt, richteAbgabezeiten, schonAbgegeben, setzeTeilprojekt, teilwahl, uebernimmAbgabe, vergleicheAbgabe } from './logik/abgabe.mjs';
import { MAX_STAND, istFuerAndere } from './logik/teilstand.mjs';
import { artVon } from './logik/team.mjs';
import { ladeHerunter, waehleAnhaenge } from './speichern/ordner.mjs';
import { ordneEtappen } from './logik/schleife.mjs';
import { teilprojektVon, vomHauptprojekt } from './logik/zuordnung.mjs';

export function abgabeaktionen({ zustand, dienst, sicherung, tun, einmal, aendere, mitRueckweg, zeichne, zeichneMitFokus, zumTitel, hinweis }) {
  const daten = () => dienst.p.daten;
  const teilMit = (wert) => teilwahl(daten(), zustand.projekte).find((t) => 'teil:' + t.id === wert) || null;

  const ABGABEFEHLER = { gross: () => T('abgabe-zu-gross'), keine: () => T('keine-abgabe-datei'), stand: () => T('stand-statt-abgabe'), neuer: () => T('stand-aus-neuerer'), zukunft: () => T('datei-aus-der-zukunft'), kaputt: () => T('abgabe-kaputt'), haupt: (x) => T('abgabe-anderes-haupt', x.name), teil: (x) => T('abgabe-anderes-teil', x.name) };
  const lies = (p, bytes) => liesAbgabedatei(bytes, p.id, p.daten.PROJEKT[0].hauptprojekt_id);
  // Das Hauptprojekt aus der Liste, wenn es auf diesem Gerät liegt und offen ist
  const hauptHier = () => { const x = zustand.projekte.find((y) => y.id === daten().PROJEKT[0].hauptprojekt_id); return x && !x.gesperrt && artVon(x) === 'haupt' ? x.daten : null; };
  const waehleAbgabe = () => waehleAnhaenge('.json,application/json');

  // Zeigt, was sich ändern würde. Erst „Übernehmen“ ändert etwas.
  async function zeigeAbgabe(p, abgabe) {
    const liste = vergleicheAbgabe(p.daten, abgabe);
    if (!liste.length) {
      // Nichts Neues zu sehen. Das Teilprojekt merkt sich nur, dass es diese Fassung kennt.
      if (abgabelage(p.daten, abgabe) === 'neu') { merkeVonHierGeholtes(p.daten, hauptHier()); uebernimmAbgabe(p.daten, abgabe); aendere('geholt'); }
      return false;
    }
    const reiter = ['Aufgaben', 'Änderungen'].includes(zustand.reiter) ? zustand.reiter : 'Aufgaben';
    Object.assign(zustand, { seite: null, reiter, ablage: null, fragenOffen: false, geholt: { abgabe, wahl: new Map(), fehlt: '' }, stufe: { ...zustand.stufe, [reiter]: 'geholt' } });
    zeichne();
    zumTitel();
    return true;
  }
  const schonAlles = async (text, dann) => { if (await frage({ titel: text[0], text: text[1], knoepfe: [{ text: T('datei-auswaehlen'), wert: true }, { text: T('schliessen'), wert: null, klasse: 'blau' }] })) await dann(); };
  async function liesAbgaben(p, dateien) {
    const probleme = [];
    const gut = [];
    for (const f of dateien) {
      const x = f.size > MAX_STAND ? { fehler: 'gross' } : lies(p, new Uint8Array(await f.arrayBuffer()));
      if (x.fehler) probleme.push({ stelle: f.name, text: ABGABEFEHLER[x.fehler](x) }); else gut.push({ name: f.name, abgabe: x.abgabe });
    }
    if (dienst.p !== p) return;
    // In jeder Datei steht alles. Von mehreren zählt die jüngste.
    const neueste = gut.sort((a, b) => Date.parse(a.abgabe.erstellt_am) - Date.parse(b.abgabe.erstellt_am)).pop();
    if (neueste && abgabelage(p.daten, neueste.abgabe) === 'alt') probleme.push({ stelle: neueste.name, text: T('abgabe-aelter') });
    if (probleme.length) await frage({ titel: probleme.length === 1 ? T('abgabe-nicht-geholt') : T('abgaben-nicht-geholt', probleme.length), text: T('abgabe-nichts-geaendert'), punkte: probleme });
    if (dienst.p !== p || !neueste || abgabelage(p.daten, neueste.abgabe) === 'alt') return;
    if (!await zeigeAbgabe(p, neueste.abgabe)) { zeichneMitFokus('hauptholen'); hinweis(() => T('du-hast-schon-alles')); }
  }
  const holeDatei = async (p) => { const l = await waehleAbgabe(); if (l.length && dienst.p === p) await liesAbgaben(p, l); };
  // Aus dem gemeinsamen Ordner und, wenn es hier liegt, direkt vom Hauptprojekt. Es gilt die jüngere Abgabe. Was für andere bestimmt ist, bleibt unerwähnt.
  async function holeAbgabeAusOrdner() {
    const { p } = dienst;
    const { hauptprojekt_id: hauptId } = p.daten.PROJEKT[0];
    let beste = null;
    const nimm = (a) => { if (abgabelage(p.daten, a) === 'neu' && (!beste || Date.parse(a.erstellt_am) > Date.parse(beste.erstellt_am))) beste = a; };
    let h = null;
    try { h = await sicherung.lies(hauptId); } catch (e) { if (e.name !== 'Gesperrt') throw e; }
    const datei = h && artVon(h.satz) === 'haupt' ? abgabedatei(h.satz.daten, p.id) : null;
    if (datei) { const g = lies(p, abgabeAlsBytes(datei)); if (g.abgabe) nimm(g.abgabe); }
    if (dienst.p !== p) return;
    const kaputt = [];
    const r = await tun.durchsucheOrdner(p, 'abgabe', (y) => {
      const g = lies(p, y.bytes);
      if (g.abgabe) nimm(g.abgabe); else if (!['teil', 'haupt'].includes(g.fehler) && !istFuerAndere(y.bytes, 'teilprojekt', p.id) && !istFuerAndere(y.bytes, 'hauptprojekt', hauptId)) kaputt.push({ stelle: y.name, text: ABGABEFEHLER[g.fehler](g) });
    });
    if (dienst.p !== p) return;
    if (r.wahl === 'dateien') { await holeDatei(p); return; }
    if (!r.probleme) return;
    const probleme = [...r.probleme, ...kaputt];
    if (beste && vergleicheAbgabe(p.daten, beste).length) {
      if (probleme.length) await frage({ titel: probleme.length === 1 ? T('abgabe-nicht-geholt') : T('abgaben-nicht-geholt', probleme.length), text: T('abgabe-nichts-geaendert'), punkte: probleme });
      if (dienst.p === p) await zeigeAbgabe(p, beste);
      return;
    }
    if (beste) await zeigeAbgabe(p, beste);
    zeichneMitFokus('hauptholen');
    if (await frage({ titel: T('im-ordner-nichts-neues'), text: [], punkte: probleme, knoepfe: [{ text: T('datei-auswaehlen'), wert: true }, { text: T('schliessen'), wert: null, klasse: 'blau' }] }) && dienst.p === p) await holeDatei(p);
  }
  // Speichert die Datei für ein Teilprojekt.
  async function speichereFuer(id) {
    const { p } = dienst;
    const name = bekannteTeile(p.daten).get(id) || '';
    // Ohne Neues ist es dieselbe Datei noch einmal. Am Projekt ändert sich nichts.
    const nochmal = schonAbgegeben(p.daten).find((t) => t.id === id);
    // Ging die Uhr hier beim letzten Mal falsch, trägt die Datei jetzt das richtige Datum.
    const gerichtet = !!nochmal && richteAbgabezeiten(p.daten, id);
    const x = nochmal ? { datei: abgabedatei(p.daten, id) } : gibAb(p.daten, id);
    if (x.fehler) { await frage({ titel: T('abgabe-geht-nicht'), text: x.fehler === 'gross' ? T('abgabe-geht-nicht-gross', name) : x.fehler === 'viele' ? T('abgabe-geht-nicht-viele', name) : T('alles-ist-abgegeben') }); return; }
    const datei = abgabedateiname(name, x.datei.erstellt_am);
    if (!nochmal || gerichtet) aendere('abgabe:' + id);
    ladeHerunter(datei, abgabeAlsBytes(x.datei), 'application/json');
    zustand.abgegeben = { ...zustand.abgegeben, [id]: { datei, ordner: '' } };
    zeichneMitFokus('gibab-' + id);
    hinweis(() => T(nochmal ? 'noch-einmal-gespeichert' : 'abgegeben-hinweis', name) + (x.gekuerzt ? '. ' + T('abgabe-gekuerzt') : ''));
  }
  const istTeil = () => !!dienst.p && artVon(dienst.p.daten) === 'teil';

  return {
    holeAbgabeAusOrdner,
    offenesHaupt: hauptHier,
    // Wie viele Einträge beim Holen erscheinen würden: von diesem Gerät oder aus dem Ordner, was jünger ist
    neuVomHaupt: (ausOrdner) => {
      const h = hauptHier();
      const x = h ? abgabedatei(h, dienst.p.id) : null;
      const beste = [x ? lies(dienst.p, abgabeAlsBytes(x)).abgabe : null, ausOrdner].filter((a) => a && abgabelage(daten(), a) === 'neu').sort((a, b) => Date.parse(b.erstellt_am) - Date.parse(a.erstellt_am))[0];
      return beste ? vergleicheAbgabe(daten(), beste).length : 0;
    },
    holeVomHaupt: () => einmal(async () => {
      const { p } = dienst;
      if (!istTeil()) return;
      if (tun.ordnername() !== null && await tun.ordnerDa(p)) { await holeAbgabeAusOrdner(); return; }
      let x = null;
      try { x = await sicherung.lies(p.daten.PROJEKT[0].hauptprojekt_id); } catch (e) { if (e.name !== 'Gesperrt') throw e; }
      if (dienst.p !== p) return;
      if (!x || artVon(x.satz) !== 'haupt') { await holeDatei(p); return; }
      const datei = abgabedatei(x.satz.daten, p.id);
      if (!datei) { await schonAlles([T('haupt-nichts-abgegeben'), T('haupt-nichts-abgegeben-was')], () => holeDatei(p)); return; }
      // Derselbe Weg wie über eine Datei, damit dieselben Grenzen gelten
      const g = lies(p, abgabeAlsBytes(datei));
      if (g.fehler) { await frage({ titel: T('abgabe-nicht-geholt'), text: ABGABEFEHLER[g.fehler](g) }); return; }
      if (!await zeigeAbgabe(p, g.abgabe)) { zeichneMitFokus('hauptholen'); await schonAlles([T('du-hast-schon-alles'), T('nichts-neues-hier')], () => holeDatei(p)); }
    }),
    abgabeDateien: (dateien) => einmal(async () => { if (istTeil() && dateien.length) await liesAbgaben(dienst.p, [...dateien]); }),
    geholtWahl: (kennung, wert) => { zustand.geholt.wahl.set(kennung, wert); zeichneMitFokus('geholt-' + wert + '-' + kennung); },
    geholtWeg: () => { tun.verlasseAustausch(); hinweis(() => T('geholt-nicht-uebernommen')); },
    uebernimmGeholtes: () => {
      const { geholt } = zustand;
      if (geholt.teile) { tun.uebernimmStaende(); return; }
      const { p } = dienst;
      const offen = vergleicheAbgabe(p.daten, geholt.abgabe).find((x) => x.frage && !geholt.wahl.has(x.kennung));
      if (offen) { geholt.fehlt = offen.kennung; zustand.gruppen = { ...zustand.gruppen, 'geholt-haupt': true }; zeichne(); const k = document.getElementById('geholt-bleibt-' + offen.kennung); k.scrollIntoView({ block: 'center' }); k.focus({ preventScroll: true }); return; }
      const { zurueck } = mitRueckweg('geholt', () => uebernimmAbgabe(p.daten, geholt.abgabe, geholt.wahl));
      tun.verlasseAustausch();
      hinweis(() => T('geholt-uebernommen'), zurueck);
    },

    // ---------- Abgeben im Hauptprojekt ----------
    teilname: (id) => bekannteTeile(daten()).get(id) || '',
    teilIstHier: (id) => zustand.projekte.some((x) => x.id === id && !x.gesperrt),
    abgabeMitPasswort: (id) => { const x = zustand.projekte.find((y) => y.id === id); return !!(sicherung.geheimnis(dienst.p.id) || (x && (x.gesperrt || sicherung.geheimnis(id)))); },
    gibTeilAb: (id) => einmal(() => speichereFuer(id)),
    // Ein Klick im Kasten: für jedes Teilprojekt mit etwas Neuem eine Datei in den Ordner. Ohne Ordner geht es auf der Seite „Teilprojekte“ weiter.
    gibAlleAb: () => einmal(async () => {
      const liste = abzugeben(daten());
      if (liste.length && tun.ordnername()) { await tun.legeAlleAb(liste.map((t) => t.id)); return; }
      const schonDort = tun.aufTeilstaenden();
      if (!schonDort || !liste.length) tun.zuTeilstaenden();
      // Wer schon auf der Seite ist, sähe sonst nicht, dass der Klick angekommen ist.
      if (!liste.length) { if (schonDort) hinweis(() => T('nichts-abzugeben')); return; }
      zustand.gruppen = { ...zustand.gruppen, ...Object.fromEntries(liste.map((t) => ['teil-' + t.id, true])) };
      if (liste.length === 1) await speichereFuer(liste[0].id); else zeichne();
      const k = document.getElementById('gibab-' + liste[0].id);
      if (k) { k.scrollIntoView({ block: 'center' }); k.focus({ preventScroll: true }); }
    }),
    // wert: „teil:Kennung“ oder leer für dieses Projekt
    setzeMacher: (id, wert, feld) => {
      const teil = teilMit(wert);
      if (wert && !teil) { zeichneMitFokus(feld); return; }
      const { ergebnis, zurueck } = mitRueckweg('teilprojekt:' + id, () => { const neu = setzeTeilprojekt(daten(), id, teil); ordneEtappen(daten()); return neu; });
      zeichneMitFokus(feld);
      if (ergebnis) hinweis(() => (teil ? T('macht-jetzt-teilprojekt', N(eintragMit(daten(), id)), teil.name) : T('macht-jetzt-hier', N(eintragMit(daten(), id)))), zurueck);
    },
    oeffneFuerTeil: async (id) => {
      const { p } = dienst;
      const teil = teilprojektVon(p.daten, id);
      if (!teil) return;
      const grund = await eingabe({ titel: T('wieder-oeffnen-frage', N(eintragMit(p.daten, id))), feld: T('was-fehlt-noch'), knopfText: T('wieder-oeffnen-3'), nachsatz: T('was-fehlt-noch-was', teil.name) });
      if (grund === null || dienst.p !== p || !eintragMit(p.daten, id)) return;
      const { ergebnis, zurueck } = mitRueckweg('status:' + id, () => { const gut = oeffneFuerTeilprojekt(p.daten, id, grund); ordneEtappen(p.daten); return gut; });
      zeichneMitFokus();
      if (ergebnis) hinweis(() => T('zeichen', N(eintragMit(p.daten, id))) + T('ist-wieder-offen'), zurueck);
    },
    teillinkWeg: (id, nummer) => { if (entferneTeillink(daten(), id, nummer)) aendere('teillink:' + id); zeichneMitFokus('teillinkadresse'); },
    // Warum sich ein Eintrag vom Hauptprojekt hier nicht löschen lässt, sonst null
    sperrtLoeschen: (id) => { const d = dienst.p && dienst.p.daten; const g = d ? vomHauptprojekt(d, id) : null; return g ? T(g.art === 'aufgabe' ? 'aufgabe-kommt-vom-hauptprojekt' : 'aenderung-kommt-vom-hauptprojekt') : null; },
  };
}
