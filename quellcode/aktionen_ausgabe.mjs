// Die sieben Ausgaben an eine KI: für einen KI-Chat als Datei, für einen Agenten in seinen Arbeitsordner, sonst als ZIP.
import { T, dateiname, mitSprache, inSprache } from './logik/sprache.mjs';
import { ordnerFuer } from './logik/ordnernamen.mjs';
import { frage } from './anzeige/bau.mjs';
import { skizzeAlsPng } from './anzeige/skizze.mjs';
import { bildmasse, zeichneTafel } from './anzeige/tafel.mjs';
import { CHAT_DATEIEN, baueChatausgabe, chatAnleitung, chatDateien } from './logik/chatausgabe.mjs';
import { alsEineDatei } from './logik/einedatei.mjs';
import { alsDateiteil, exportNummer, merkeAusgabe, bauePruefordner, ordnernameFuer } from './logik/pruefung.mjs';
import { aenderungsstand, arbeitsordnerFuer, auftragsname, baueAenderungspaket, baueAuftrag, baueDokumentation, bauePaket, dokumentationsname, merkeVersion, naechsteVersion, paketnameFuer, planungsordnerFuer, planungsregeln, pruefeVersion, tagVon, verworfeneAenderungen, versionenVon } from './logik/paket.mjs';
import { istPm, zeitstempel } from './logik/projekt.mjs';
import { pmDokumentation } from './logik/pmausgabe.mjs';
import { entwurfFuerAgenten, etappenteil, fuerAgenten, ohneEntwurf, ordnerFuerRunde } from './logik/bauprompt.mjs';
import { dateiabdruck, dateigruppen, istBildname, ohneAusgabe, schonImChat, standabdruck } from './logik/mitgabe.mjs';
import { PRUEFEN, istUebersprungen, ueberspringe } from './logik/weg.mjs';
import { schreibeZip } from './logik/zip.mjs';
import { findeArbeitsordner, gibtEsNoch, holeArbeitsordner, istPlanungsordner, merkeArbeitsordner, spracheVomOrdner, vergissArbeitsordner } from './speichern/arbeitsordner.mjs';
import { setzeMomentstand } from './anzeige/moment.mjs';
import { alsZipDownload, ordnerIstLeer, ladeHerunter, schreibeInLeeren, schreibeOrdner, waehleAusgabeordner, waehleZip, zaehleInhalt } from './speichern/ordner.mjs';
import { baueFormulierung } from './logik/formulieren.mjs';
import { UMSTIEG, kannUmsteigen, mitAnwendungsordner, umstiegsschritt } from './logik/umstieg.mjs';
import { ordnername } from './logik/ordnernamen.mjs';
import { baueEtappenprompt, baueGruppenprompt, baueSammelpruefung, fuerDenChat, wartendeRunde } from './logik/rueckgabe.mjs';
import { gibGruppeAus, gibPlanrundeAus, gibRundeAus, gibSammelpruefungAus, mitgabeFuerGesamt, wartendePlanrunde, wartendeSammelrunde } from './logik/schleife.mjs';
import { etappeOhneInhalt, schnellFrage, schnellgruppe } from './logik/plan.mjs';

const ANTWORTDATEI = { pruefung: 'ANTWORT.md', plan: 'ANTWORT.md', test: 'ANTWORT.md', zweitpruefung: 'REVIEW.md' };
const PLANUNG = ['pruefung', 'entwurf', 'plan'];
// Was der gedrückte Knopf sagt, wenn es länger dauert
const MOMENTWORT = { ordner: () => T('ordner-wird-erstellt'), zip: () => T('zip-wird-erstellt'), chat: () => T('zip-wird-erstellt'), datei: () => T('datei-wird-erstellt'), text: () => T('prompt-wird-erstellt') };
const STARTDATEI = { pruefung: 'A_Auftrag.md', aenderungspaket: 'Aenderungsauftrag.md', plan: 'Planauftrag.md', entwurf: 'Entwurfsauftrag.md', test: 'Testauftrag.md', zweitpruefung: 'PRUEFAUFTRAG.md' };

export function ausgabeaktionen({ zustand, dienst, tun, zeichne, zeichneMitFokus, einmal, mitRueckweg, hinweis, frischeListe, holeOrdner, kopiere, hauptWarnung, geschuetzt, team }) {
  const daten = () => dienst.p.daten;
  // Was an die KI geht, entsteht in der gewählten Sprache. Alles für den Nutzer bleibt in der Sprache der Oberfläche.
  const alsAusgabe = (tu) => mitSprache(tun.ausgabesprache(), tu);
  const baue = (tu) => inSprache(tun.ausgabesprache(), tu);
  const u = () => zustand.uebergabe;
  // Bei Passwortschutz merkt sich der Browser keinen Ordner, nur bis zum Schließen.
  const griffe = new Map();
  const merkeGriff = (id, griff) => { griffe.set(id, griff); if (!geschuetzt()) merkeArbeitsordner(id, griff); };

  const gemerkterGriff = async (id) => { const g = griffe.get(id); if (!g) return holeArbeitsordner(id); if (await gibtEsNoch(g)) return g; griffe.delete(id); return null; };
  // Das Projekt ging schon an einen Agenten, aber der Browser weiß nicht mehr, in welchen Ordner.
  // Beim ersten Ordner für einen Agenten zeigt die App vorher, wie man einen eigenen anlegt.
  const agentenwahl = (d, darin) => { const schon = !!(u().agent || u().planung || warBeimAgenten(d)); return { agent: { darin, erst: !schon }, schonDa: schon }; };
  const warBeimAgenten = (d) => d.VERLAUF.some((x) => x.art === 'Ausgegeben' && /^Gesamtausgabe .*für einen Agenten/.test(x.titel));
  const fragNachOrdner = (name) => frage({ titel: T('hast-du-den-arbeitsordner'), text: [T('dieses-projekt-ging-schon'), T('gibt-es-ihn-noch-bekommst', name, alsAusgabe(() => ordnerFuer(daten(), 'anhaenge')))], knoepfe: [{ text: T('ja-nur-dazulegen'), wert: 'da', klasse: 'blau' }, { text: T('nein-neu-anlegen'), wert: 'neu' }, { text: T('abbrechen'), wert: null }] });

  // „Speichern unter“ für die ZIP-Datei dieser Ausgabe. Das Fenster kommt vor dem Bauen, sonst lässt der Browser es nicht zu.
  // false heißt: Der Nutzer hat abgebrochen. Am Ende jeder Ausgabe räumt mitZip auf, damit keine leere Datei zurückbleibt.
  let offenesZip = null;
  const waehleZiel = async (name) => { offenesZip = await waehleZip(name, dienst.p.id); return !!offenesZip; };
  async function schreibeZipDatei(name, dateien) {
    const ziel = offenesZip || alsZipDownload(name);
    await ziel.schreibe(schreibeZip(dateien));
    return { name: ziel.name, gespeichert: ziel.gespeichert, get wo() { return T(ziel.gespeichert ? 'zip-ist-gespeichert' : 'liegt-jetzt-in-deinem', ziel.name); } };
  }
  const mitZip = (tu, wort) => einmal(async () => { try { return await tu(); } finally { const z = offenesZip; offenesZip = null; if (z) await z.raeumeAuf(); } }, wort);

  // Wohin eine Ausgabe geht. null heißt: Der Nutzer hat abgebrochen.
  // wie: datei, zip oder ordner. unter: Name unter „eingang“. erst: Diese Ausgabe darf den Arbeitsordner anlegen. neu: einen weiteren anlegen
  // planung: bis zum Plan. Solange noch kein Agent baut, liegt alles im Planungsordner.
  async function ausgabeziel(wie, unter, { erst = false, neu = false, planung = false } = {}) {
    const p = dienst.p;
    if (planung && wie !== 'datei' && (u().ort === 'pc' || (!u().ort && wie === 'ordner')) && !u().agent && !warBeimAgenten(p.daten)) return planungsziel(wie, unter);
    const agent = wie === 'zip' && (erst || u().ort === 'pc');
    const name = alsAusgabe(() => arbeitsordnerFuer(p.daten));
    const namen = ['de', 'en'].map((s) => mitSprache(s, () => arbeitsordnerFuer(p.daten)));
    if (wie === 'ordner') {
      const da = neu ? null : await gemerkterGriff(p.id);
      if (da) return { wie, eingang: da, arbeitsordner: da.name, unter, ordnersprache: await spracheVomOrdner(da) };
      const ordner = await holeOrdner(waehleAusgabeordner, undefined, erst || u().ort === 'pc' ? agentenwahl(p.daten, name) : {});
      if (!ordner) return null;
      if (ordner === 'download') return ausgabeziel('zip', unter, { erst, neu });
      const gefunden = neu ? null : await findeArbeitsordner(ordner, namen, p.id);
      if (gefunden) { merkeGriff(p.id, gefunden); return { wie, eingang: gefunden, arbeitsordner: gefunden.name, unter, ordnersprache: await spracheVomOrdner(gefunden) }; }
      return erst ? { wie, ordner, anlegen: name } : { wie, ordner };
    }
    if (agent && !neu && u().agent) return { wie, arbeitsordner: u().agent, unter };
    if (agent && !neu && warBeimAgenten(p.daten)) {
      const wahl = await fragNachOrdner(name);
      if (!wahl) return null;
      if (wahl === 'da') return { wie, arbeitsordner: name, unter, unbekannt: true };
      return erst ? { wie, anlegen: naechsterName(name) } : { wie, einzeln: true };
    }
    return agent && erst ? { wie, anlegen: neu && u().agent ? naechsterName(u().agent) : name } : { wie, einzeln: agent };
  }
  // Vor dem Bauen bleibt ein Agent in einem Ordner. Jede Runde kommt in einen eigenen Unterordner von „eingang“.
  async function planungsziel(wie, unter) {
    const p = dienst.p;
    const schluessel = p.id + '#planung';
    const name = alsAusgabe(() => planungsordnerFuer(p.daten));
    if (wie === 'zip') return u().planung ? { wie, arbeitsordner: u().planung, unter, planung: true } : { wie, planungNeu: name, unter };
    const da = await gemerkterGriff(schluessel);
    if (da) return { wie, eingang: da, arbeitsordner: da.name, unter, planung: true };
    const ordner = await holeOrdner(waehleAusgabeordner, undefined, agentenwahl(p.daten, name));
    if (!ordner) return null;
    if (ordner === 'download') return planungsziel('zip', unter);
    const gefunden = await findeArbeitsordner(ordner, ['de', 'en'].map((s) => mitSprache(s, () => planungsordnerFuer(p.daten))), p.id, istPlanungsordner);
    if (gefunden) { merkeGriff(schluessel, gefunden); return { wie, eingang: gefunden, arbeitsordner: gefunden.name, unter, planung: true }; }
    return { wie, ordner, planungNeu: name, unter };
  }
  const naechsterName = (n) => { const m = n.match(/^(.*?)(?:_(\d+))?$/); return m[2] ? m[1] + '_' + (Number(m[2]) + 1) : n + '_2'; };
  // Beim ZIP sieht das Cockpit den Ordner nicht. Es merkt sich, welche Namen schon vergeben sind.
  const freierName = (n) => { const alle = u().eingang || []; let x = n; for (let i = 2; alle.includes(x); i++) x = n + '_' + i; return x; };

  // Schreibt eine fertige Ausgabe. start: die Datei, mit der die KI beginnt. antwort: Name der Antwortdatei, wenn die KI im Ordner arbeitet
  async function schreibeAusgabe(ziel, name, dateien, start, antwort) {
    const { wie } = ziel;
    // Im Planungsordner wird nie gebaut, dort heißt er immer „eingang“.
    const eingang = alsAusgabe(() => (ziel.planung || ziel.planungNeu ? dateiname('eingang') : ordnerFuer(daten(), 'anhaenge')));
    const imOrdner = wie === 'ordner' || ziel.arbeitsordner || ziel.anlegen || ziel.einzeln || ziel.planungNeu;
    if (antwort && imOrdner) { const s = dateien.find((d) => d.name === alsAusgabe(() => dateiname(start))); s.daten = new TextEncoder().encode(alsAusgabe(() => fuerAgenten(new TextDecoder().decode(s.daten), dateiname(antwort)))); }
    if (start === STARTDATEI.entwurf && imOrdner) { const s = dateien.find((d) => d.name === alsAusgabe(() => dateiname(start))); s.daten = new TextEncoder().encode(alsAusgabe(() => entwurfFuerAgenten(new TextDecoder().decode(s.daten)))); }
    if (ziel.planungNeu) {
      const alle = [{ name: 'AGENTS.md', daten: new TextEncoder().encode(alsAusgabe(() => planungsregeln(daten()))) }, ...dateien.map((d) => ({ ...d, name: eingang + '/' + ziel.unter + '/' + d.name }))];
      const mehr = { unter: eingang + '/' + ziel.unter, start, planung: true, neuAngelegt: true };
      if (wie === 'zip') {
        const da = await schreibeZipDatei(name + '.zip', alle.map((d) => ({ ...d, name: ziel.planungNeu + '/' + d.name })));
        return { get wo() { return da.wo; }, dateien: [da.name], gespeichert: da.gespeichert, ordner: ziel.planungNeu, zip: true, ...mehr };
      }
      const o = await schreibeOrdner(ziel.ordner, ziel.planungNeu, alle, setzeMomentstand);
      merkeGriff(dienst.p.id + '#planung', await ziel.ordner.getDirectoryHandle(o));
      return { get wo() { return T('der-ordner-liegt-in', o, ziel.ordner.name); }, ordner: o, ...mehr };
    }
    if (wie === 'ordner') {
      if (ziel.eingang) {
        const o = await schreibeOrdner(await ziel.eingang.getDirectoryHandle(eingang, { create: true }), ziel.unter, dateien, setzeMomentstand);
        return { get wo() { return T('die-ausgabe-liegt-im', ziel.arbeitsordner, eingang + '/' + o); }, ordner: ziel.arbeitsordner, unter: eingang + '/' + o, start, ordnersprache: ziel.ordnersprache, planung: !!ziel.planung };
      }
      const o = await schreibeOrdner(ziel.ordner, ziel.anlegen || name, dateien, setzeMomentstand);
      if (ziel.anlegen) merkeGriff(dienst.p.id, await ziel.ordner.getDirectoryHandle(o));
      return { get wo() { return T('der-ordner-liegt-in', o, ziel.ordner.name); }, ordner: o, start, angelegt: !!ziel.anlegen };
    }
    if (wie === 'zip') {
      // Kennt das Cockpit den Ordner nicht, macht die Uhrzeit den Namen eindeutig.
      if (ziel.arbeitsordner) ziel.unter = freierName(ziel.unter + (ziel.unbekannt ? '_' + zeitstempel().replace(/\D/g, '').slice(0, 14) : ''));
      const vorn = ziel.arbeitsordner ? ziel.arbeitsordner + '/' + eingang + '/' + ziel.unter + '/' : ziel.anlegen ? ziel.anlegen + '/' : '';
      const da = await schreibeZipDatei(name + '.zip', dateien.map((d) => ({ ...d, name: vorn + d.name })));
      const o = ziel.arbeitsordner || ziel.anlegen || '';
      return { get wo() { return da.wo; }, dateien: [da.name], gespeichert: da.gespeichert, ordner: o || (ziel.einzeln ? name : ''), unter: ziel.arbeitsordner ? eingang + '/' + ziel.unter : '', start, zip: true, angelegt: !!ziel.anlegen, planung: !!ziel.planung };
    }
    const { text, einzeln } = alsAusgabe(() => alsEineDatei(dateien, daten().PROJEKT[0].name, dateiname(start), name));
    return auftragszip({ text, einzeln, name });
  }

  // Auf einen Klick lädt die App nie mehr als eine Datei. Mehrere kommen zusammen in eine ZIP-Datei, denn der Browser hält einen zweiten Download an.
  async function ladeEine(dateien, name) {
    if (dateien.length > 1) { const z = await schreibeZipDatei(name + '.zip', dateien); return { get wo() { return z.wo; }, dateien: [z.name], gespeichert: z.gespeichert, zip: true }; }
    const da = dateien[0].name;
    ladeHerunter(da, dateien[0].daten, da.endsWith('.md') ? 'text/markdown' : undefined);
    return { get wo() { return T('liegt-jetzt-in-deinem', da); }, dateien: [da], zip: false };
  }
  // Für den KI-Chat: Heißt der Auftrag in der ZIP-Datei AUFTRAG.md, passt der kurze Satz dazu.
  const auftragsdateien = (q) => [{ name: q.einzeln.length ? alsAusgabe(() => dateiname('AUFTRAG.md')) : q.name + '.md', daten: new TextEncoder().encode(q.text) }, ...q.einzeln];
  const auftragszip = async (q, neuerChat = false) => ({ ...await ladeEine(auftragsdateien(q), q.name), chatzip: q.einzeln.length > 0, neuerChat, abdrucke: abdrucke(q.einzeln) });

  const trotzFehlt = async (fehlt) => !fehlt.length || !!await frage({ titel: T('nicht-alle-anhaenge-sind'), text: T('der-inhalt-dieser-dateien'), punkte: fehlt.map((x) => ({ stelle: x, text: T('inhalt-fehlt') })), knoepfe: [{ text: T('trotzdem-ausgeben'), wert: true }, { text: T('abbrechen'), wert: null }] });

  // Anhänge, die nicht mehr in die ZIP-Datei für den Chat passen. Sie sind da, der Nutzer kann sie selbst mitgeben.
  const ohneDiese = async (namen) => !namen.length || !!await frage({ titel: T('nicht-alles-passt-hinein'), text: T('zehn-dateien-satz'), punkte: namen.map((x) => ({ stelle: x, text: T('ist-im-projekt') })), knoepfe: [{ text: T('trotzdem-ausgeben'), wert: true }, { text: T('abbrechen'), wert: null }] });

  // Räumt auf und liefert eine Abschrift. Es zählt der Stand von jetzt, auch wenn beim Schreiben der Dateien weitergetippt wird.
  async function abschrift(p, liste) {
    await dienst.raeumeAuf();
    if (dienst.p !== p) return null;
    if (liste) await frischeListe();
    if (dienst.p !== p) return null;
    return { stand: structuredClone(p.daten), anhaenge: new Map(p.anhaenge), wann: zeitstempel() };
  }

  // ---------- Der Text für den KI-Chat ----------
  // Er entsteht, sobald die Seite erscheint, und wird bei jeder Änderung erneuert. So kopiert der Klick sofort, denn später erlaubt es der Browser nicht mehr.
  const bereit = new Map();
  const zuletztGeholt = new Map();
  let aenderungen = 0;
  const artVonSchluessel = (schluessel) => schluessel.split(':')[0];
  // Die Prompts nach der Gesamtausgabe gehen auch beim Agenten als Text hinaus.
  // Im Schnellmodus steht der Schlüssel der ersten Etappe für alle.
  const imSchnellmodus = (d, etappeId) => schnellgruppe(d).some((e) => e.eintrag_id === etappeId);
  const istRunde = (schluessel) => ['etappe', 'sammel'].includes(artVonSchluessel(schluessel));
  const wartendZu = (d, schluessel) => (artVonSchluessel(schluessel) === 'sammel' ? wartendeSammelrunde(d) : wartendeRunde(d, schluessel.split(':')[1]));
  const rundenordner = (schluessel) => { const [art, id, runde] = schluessel.split(':'); return art === 'sammel' ? T('ordner-sammel', id) : imSchnellmodus(daten(), id) ? T('ordner-alle', runde) : ordnerFuerRunde(daten(), id, runde); };
  // ---------- Bilder und Dateien für den Agenten ----------
  // Sie kommen vor dem Prompt in einer eigenen ZIP-Datei in seinen Arbeitsordner. Der Prompt nennt ihren Namen und den Weg darin.
  function bilderzip(d, schluessel, dateien, nummer = '') {
    const [art, id, runde] = schluessel.split(':');
    const name = art === 'sammel' ? T('bilder-zip-sammel', id) : art === 'aenderungspaket' ? T('bilder-zip-paket', nummer) : imSchnellmodus(d, id) ? T('bilder-zip-alle', runde) : T('bilder-zip-runde', etappenteil(d, id), runde);
    return (dateien.every((x) => istBildname(x.name)) ? name : name.replace(/^[^_]+/, T('dateien-zip-vorn'))) + '.zip';
  }
  const zipabdruck = (ordner, dateien) => dateiabdruck(new TextEncoder().encode(JSON.stringify([ordner, dateien.map((x) => [x.name, dateiabdruck(x.daten)])])));
  // Liegt genau das, was zum Prompt gehört, schon in einer gespeicherten ZIP-Datei?
  const zipDa = (schluessel, q) => { const z = standVon(schluessel).vorab; return !!z && !!z.zip && z.abdruck === zipabdruck(q.ordner, q.einzeln); };
  const zipnameFuer = (schluessel) => (standVon(schluessel).vorab || {}).zip || '';
  const versionsnummer = () => zustand.version || naechsteVersion(daten());
  const standVon = (schluessel) => u().arten[schluessel] || { nr: 1 };
  const imChat = (schluessel, alles) => { const c = u().chat; return !c || alles || !PLANUNG.includes(artVonSchluessel(schluessel)) ? { hat: new Map(), gezeichnet: [] } : { hat: schonImChat(c.hat, standVon(schluessel).nr > 1 ? standVon(schluessel).runde : ''), gezeichnet: c.gezeichnet || [] }; };
  const kennung = (schluessel) => { const c = imChat(schluessel); const s = standVon(schluessel); return JSON.stringify([dienst.p.id, aenderungen, new Date().toDateString(), tun.ausgabesprache(), [...zustand.abgewaehlt], zustand.seitenwahl === 'ich' ? zustand.seiten : '', zustand.version || naechsteVersion(daten()), [...c.hat], c.gezeichnet, s.runde || '', istRunde(schluessel) || ['paket', 'aenderungspaket'].includes(artVonSchluessel(schluessel)) ? u().ort : '', JSON.stringify(s.vorab || '')]); };

  // Hat sich seit dem Holen nichts geändert, gibt es denselben Inhalt mit derselben Nummer, auch nach dem Neuladen.
  const jetztAbdruck = () => standabdruck(daten(), tun.ausgabesprache(), new Date().toDateString(), [...zustand.abgewaehlt].sort(), zustand.seitenwahl === 'ich' ? zustand.seiten : '');
  const unveraendert = (schluessel) => { const s = standVon(schluessel); return s.nr > 1 && !!s.abdruck && s.abdruck === jetztAbdruck(); };

  // alles: für einen neuen Chat, mit allen Bildern. einzeln: Bilder der Gesamtausgabe nicht zu Tafeln zusammenfassen
  // pruefe: nur zum Vergleich, ob sich seit dem Holen etwas geändert hat. Dann zählt allein, was im Projekt steht.
  async function baueText(schluessel, { alles = false, einzeln = false, pruefe = false } = {}) {
    const p = dienst.p;
    const [art, etappe] = schluessel.split(':');
    const zeichen = kennung(schluessel);
    const inAusgabe = pruefe ? standVon(schluessel).sprache || tun.ausgabesprache() : tun.ausgabesprache();
    const alsAusgabe = (tu) => mitSprache(inAusgabe, tu);
    const baue = (tu) => inSprache(inAusgabe, tu);
    const stand = structuredClone(p.daten);
    const anhaenge = new Map(p.anhaenge);
    const wann = zeitstempel();
    const haupt = art === 'pruefung' ? null : await team.liesHaupt(stand);
    const { hat, gezeichnet } = imChat(schluessel, alles);
    const vorhin = standVon(schluessel);
    // Ein Änderungspaket ohne Neues ist immer das letzte noch einmal, auch am nächsten Tag.
    const wieder = pruefe ? !vorhin.version || ohneAusgabe(stand, vorhin.version, vorhin.vorher) : (unveraendert(schluessel) || (art === 'aenderungspaket' && vorhin.nr > 1 && aenderungsstand(stand).leer)) && (!['paket', 'aenderungspaket'].includes(art) || (!zustand.version && !!vorhin.version && ohneAusgabe(stand, vorhin.version, vorhin.vorher)));
    const nummer = wieder && vorhin.version ? vorhin.version : versionsnummer();
    if (art === 'formulieren') { const x = await baue(() => baueFormulierung(stand, anhaenge, skizzeAlsPng, etappe)); return { ...x, schluessel, kennung: zeichen, stand, wann, haupt: null, nummer: '' }; }
    if (istRunde(schluessel)) return baueRunde(schluessel, { stand, anhaenge, wann, zeichen, haupt, wieder, alsAusgabe, baue, pruefe });
    if (art === 'paket') {
      const mitgabe = mitgabeFuerGesamt(stand);
      const q = await baue(() => baueChatausgabe(stand, anhaenge, nummer, { macheBild: skizzeAlsPng, masse: bildmasse, macheTafel: zeichneTafel }, { haupt, einzeln, hoechstens: einzeln || u().ort === 'pc' ? Infinity : CHAT_DATEIEN - 2, mitgabe: mitgabe && mitgabe.art !== 'plan' ? mitgabe : null }));
      return { schluessel, kennung: zeichen, name: q.name, text: q.text, einzeln: q.dateien, fehlt: q.fehlt, ohnePlatz: q.ohnePlatz, stand, wann, haupt, nummer, wieder, mitgabe };
    }
    const ab = new Set(pruefe ? [] : zustand.abgewaehlt);
    // Wer denselben Stand noch einmal holt, bekommt dieselbe Nummer.
    const s = standVon(schluessel);
    const offene = art === 'pruefung' && wieder && stand.PRUEFUNG.find((x) => x.export_nr === s.export && !x.eingespielt_am);
    const nr = offene || (pruefe && s.export) ? s.export : exportNummer(stand);
    const fuerAgent = art === 'aenderungspaket' && (pruefe ? !!s.agent : u().ort === 'pc');
    const letzte = versionenVon(stand)[0];
    const q = await baue(async () => {
      if (art === 'pruefung') return { name: ordnernameFuer(stand, nr), ...await bauePruefordner(stand, anhaenge, ab, nr, skizzeAlsPng) };
      if (art === 'aenderungspaket') return { name: paketnameFuer(stand, nummer, 'Änderungspaket'), ...await baueAenderungspaket(stand, anhaenge, nummer, skizzeAlsPng, new Date(), haupt, fuerAgent) };
      return baueAuftrag(stand, anhaenge, art, skizzeAlsPng, { etappe, version: letzte ? letzte.nummer : nummer, haupt, seiten: zustand.seitenwahl === 'ich' && !pruefe ? zustand.seiten : '', gezeichnet });
    });
    const { text, einzeln: dazu } = alsAusgabe(() => alsEineDatei(q.dateien, stand.PROJEKT[0].name, dateiname(STARTDATEI[art]), fuerAgent ? '' : q.name, hat));
    if (fuerAgent && dazu.length) return { schluessel, kennung: zeichen, name: q.name, ...alsAusgabe(() => paketFuerAgenten(stand, q.name, text, dazu, (!pruefe && zipnameFuer(schluessel)) || bilderzip(stand, schluessel, dazu, nummer))), agent: true, fehlt: q.fehlt, enthalten: q.enthalten || [], stand, wann, haupt, nummer, ab, export: nr, wieder };
    return { schluessel, kennung: zeichen, name: q.name, text, einzeln: dazu, fehlt: q.fehlt, enthalten: q.enthalten || [], stand, wann, haupt, nummer, ab, export: nr, wieder, schonAusgegeben: !!offene };
  }
  // Das Änderungspaket als Prompt für den Agenten. Jede Datei bekommt den Weg, unter dem sie nach dem Entpacken liegt.
  function paketFuerAgenten(stand, name, text, dateien, zip) {
    const ordner = ordnerFuer(stand, 'anhaenge') + '/' + name;
    const mitWeg = dateien.reduce((t, d) => [d.pfad, d.name].reduce((x, n) => x.replaceAll('`' + n + '`', () => '`' + ordner + '/' + d.name + '`'), t), text);
    return { text: mitWeg.trimEnd() + '\n\n' + T('teil-dateien-im-ordner', ordner, zip) + '\n', einzeln: dateien, ordner };
  }
  // Der Prompt für eine Etappe, eine Rückgabe oder die Prüfung der gesammelten Änderungen
  async function baueRunde(schluessel, { stand, anhaenge, wann, zeichen, haupt, wieder, alsAusgabe, baue, pruefe }) {
    const [art, id] = schluessel.split(':');
    const agent = pruefe ? !!standVon(schluessel).agent : u().ort === 'pc';
    const ordner = agent ? alsAusgabe(() => ordnerFuer(stand, 'anhaenge') + '/' + rundenordner(schluessel)) : '';
    const p = await baue(() => { const unter = agent ? { ordner, zip: (dateien) => (!pruefe && zipnameFuer(schluessel)) || bilderzip(stand, schluessel, dateien) } : null; return art === 'sammel' ? baueSammelpruefung(stand, anhaenge, skizzeAlsPng, agent, unter) : imSchnellmodus(stand, id) ? baueGruppenprompt(stand, anhaenge, skizzeAlsPng, agent, unter) : baueEtappenprompt(stand, anhaenge, skizzeAlsPng, id, agent, unter); });
    // Unverändert geht genau derselbe Wortlaut noch einmal hinaus, auch nach dem Neuladen.
    const alt = wieder && !pruefe ? wartendZu(stand, schluessel) : null;
    // Der Agent muss die ZIP-Datei unter dem Namen finden, unter dem sie gespeichert ist.
    const wortlaut = alt && alt.prompt && (!agent || !p.dateien.length || alt.prompt.includes('`' + (zipnameFuer(schluessel) || alsAusgabe(() => bilderzip(stand, schluessel, p.dateien))) + '`')) ? alt.prompt : p.text;
    const name = alsAusgabe(() => rundenordner(schluessel));
    const { text, einzeln } = agent ? { text: wortlaut, einzeln: p.dateien } : fuerDenChat(wortlaut, p.dateien, name);
    return { schluessel, kennung: zeichen, name, text, einzeln, fehlt: p.fehlt, stand, wann, haupt, nummer: '', wieder: !!alt, agent, ordner, runde: { ...p, text: wortlaut } };
  }
  // Hält in den Projektdaten fest, welche Runde damit beginnt.
  function merkeRundeZu(q) {
    const d = dienst.p.daten;
    const [art, id] = q.schluessel.split(':');
    if (q.runde) return q.wieder ? null : mitRueckweg('runde', () => (art === 'sammel' ? gibSammelpruefungAus(d, q.runde, q.wann) : q.runde.teile ? gibGruppeAus(d, q.runde, q.wann) : gibRundeAus(d, id, q.runde, q.wann)));
    const m = q.mitgabe;
    if (!m || (q.wieder && (m.art === 'plan' ? wartendePlanrunde(d) : m.art === 'gruppe' ? m.teile.every((t) => wartendeRunde(d, t.etappeId)) : wartendeRunde(d, m.etappeId)))) return null;
    return mitRueckweg('runde', () => (m.art === 'plan' ? gibPlanrundeAus(d, '', q.wann) : m.art === 'gruppe' ? gibGruppeAus(d, { teile: m.teile, text: '' }, q.wann) : gibRundeAus(d, m.etappeId, m, q.wann)));
  }
  const nochFrisch = (schluessel) => { const q = bereit.get(schluessel); return q && q.kennung === kennung(schluessel) ? q : null; };

  let baut = null;
  let nochmal = false;
  // Ruft die Anzeige nach jedem Zeichnen auf. schluessel steht an der offenen Übergabe.
  async function bereiteVor() {
    const seite = document.querySelector('[data-bereite]');
    if (!seite || !dienst.p) { bereit.clear(); return; }
    const schluessel = seite.dataset.bereite;
    if (nochFrisch(schluessel)) return;
    if (baut) { nochmal = true; return; }
    const p = dienst.p;
    baut = baueText(schluessel);
    try {
      const q = await baut;
      if (dienst.p === p) { bereit.clear(); bereit.set(schluessel, q); zustand.mitgabe = { schluessel, namen: q.einzeln.map((d) => d.name), zip: q.agent && q.einzeln.length ? zipabdruck(q.ordner, q.einzeln) : '', gruppen: dateigruppen(q.stand, q.einzeln), text: q.runde || q.agent ? q.text : '' }; tun.frischeMitgabe(); }
    } catch { /* der Klick baut den Text dann selbst und nennt den Fehler */ }
    baut = null;
    if (nochmal) { nochmal = false; bereiteVor(); }
  }
  // ---------- Steckt in der geholten Ausgabe noch der heutige Stand? ----------
  // Verglichen wird der ganze Inhalt, ohne das Datum von heute. Der Vergleichswert entsteht gleich nach dem Holen.
  async function inhaltVon(schluessel) {
    const q = await baueText(schluessel, { alles: true, einzeln: true, pruefe: true });
    const heute = new Date();
    const ohneDatum = ['de', 'en'].map((s) => mitSprache(s, () => tagVon(heute))).reduce((t, x) => t.replaceAll(x, '#'), q.text).replace(new RegExp(tagVonNamen(heute) + '(-\\d+)?', 'g'), '#');
    return dateiabdruck(new TextEncoder().encode(JSON.stringify([ohneDatum, q.einzeln.map((d) => dateiabdruck(d.daten))])));
  }
  const tagVonNamen = (d) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  async function merkeInhalt(schluessel) {
    const p = dienst.p;
    const { wann } = standVon(schluessel);
    const inhalt = await inhaltVon(schluessel).catch(() => '');
    if (dienst.p === p && inhalt && standVon(schluessel).wann === wann) { u().arten[schluessel].inhalt = inhalt; tun.uebergabeSichern(); }
  }
  let geprueft = '';
  async function pruefeInhalt() {
    const seite = document.querySelector('[data-pruefe]');
    const p = dienst.p;
    if (!seite || !p) return;
    const schluessel = seite.dataset.pruefe;
    const { inhalt, wann } = standVon(schluessel);
    const zeichen = [p.id, schluessel, wann, aenderungen].join('|');
    if (!inhalt || zeichen === geprueft) return;
    geprueft = zeichen;
    const jetzt = await inhaltVon(schluessel).catch(() => '');
    if (dienst.p !== p || !jetzt || zeichen !== geprueft) return;
    zustand.veraltet = { schluessel, wann, ja: jetzt !== inhalt };
    tun.frischeVeraltet();
  }
  let wecker = 0;
  const bereiteBald = () => { clearTimeout(wecker); wecker = setTimeout(() => { bereiteVor(); pruefeInhalt(); }, 200); };
  // Jede geholte Ausgabe bekommt sofort ihren Vergleichswert.
  const geholt = (schluessel, ...mehr) => { tun.uebergabeGeholt(schluessel, ...mehr); merkeInhalt(schluessel); };

  // Trägt ein, was ausgegeben ist, und zeigt den nächsten Schritt.
  function merkeGeholt(q, aus) {
    const p = dienst.p;
    const art = artVonSchluessel(q.schluessel);
    if (art === 'pruefung') { if (!q.schonAusgegeben) mitRueckweg('pruefung', () => { ueberspringe(p.daten, PRUEFEN, false); return merkeAusgabe(p.daten, q.ab, q.export, q.wann, q.stand); }); q.schonAusgegeben = true; }
    const paket = art === 'paket' || art === 'aenderungspaket';
    const vorher = {};
    if (paket && !q.wieder) {
      const war = new Map(p.daten.AENDERUNG.map((z) => [z.eintrag_id, z.version_id]));
      if (pruefeVersion(p.daten, q.nummer).fehler) return;
      mitRueckweg('version', () => merkeVersion(p.daten, q.nummer, q.wann, art === 'paket' ? 'komplett' : 'Änderungspaket', q.enthalten || [], verworfeneAenderungen(q.stand).map((x) => x.eintrag.eintrag_id), q.agent ? 'einen Agenten' : 'einen KI-Chat'));
      for (const z of p.daten.AENDERUNG) if (war.get(z.eintrag_id) && war.get(z.eintrag_id) !== z.version_id) vorher[z.eintrag_id] = war.get(z.eintrag_id);
    }
    if (paket) zustand.version = '';
    merkeRundeZu(q);
    const alt = standVon(q.schluessel);
    aus = { ...aus, abdruck: jetztAbdruck(), version: paket ? q.nummer : '', vorher: q.wieder ? alt.vorher || {} : vorher };
    geholt(q.schluessel, { export: q.export || '', agent: !!q.agent, ...aus }, q.wann, art === 'paket');
    zuletztGeholt.set(q.schluessel, { ...q, danach: kennung(q.schluessel) });
  }
  // „Noch einmal“ gibt genau dasselbe, solange sich nichts geändert hat.
  // Dafür genügt der Text im Speicher, sonst entsteht er neu mit derselben Nummer.
  const dasselbe = (schluessel) => { const alt = zuletztGeholt.get(schluessel); const s = standVon(schluessel); return s.nr > 1 && alt && alt.wann === s.wann && alt.danach === kennung(schluessel) ? { ...alt, wieder: true } : null; };
  // Wer noch einmal holt, war vielleicht wieder bei Schritt 1. Danach steht er wieder bei „Jetzt“.
  const zurueckZuJetzt = (schluessel) => { if (zustand.uebergabeOffen) tun.uebergabeZeige(schluessel, 2); };
  const abdrucke = (dateien) => dateien.map((d) => [dateiabdruck(d.daten), d.name]);

  // Eine Etappe ohne Inhalt lässt sich nicht bauen. Das gilt auf jedem Weg nach draußen.
  const leereEtappe = (schluessel) => (['etappe', 'paket'].includes(artVonSchluessel(schluessel)) && daten().PROJEKT[0].mit_ki !== false ? etappeOhneInhalt(daten()) : null);
  async function kopierePrompt(schluessel) {
    const p = dienst.p;
    if (leereEtappe(schluessel)) return tun.ergaenzeEtappe(leereEtappe(schluessel).eintrag_id);
    if (artVonSchluessel(schluessel) === 'sammel' && !tun.ordneVorSammeln()) return null;
    const wieder = standVon(schluessel).kopiert || standVon(schluessel).chatzip ? dasselbe(schluessel) : null;
    let q = wieder || nochFrisch(schluessel);
    if (!q) q = await baueText(schluessel);
    if (dienst.p !== p) return;
    // Ohne die gespeicherte ZIP-Datei sieht der Agent die Bilder nicht. Dann ist zuerst Schritt 1 dran.
    const bilderDa = q.agent && q.einzeln.length > 0 && zipDa(schluessel, q);
    if (q.agent && q.einzeln.length && !bilderDa) { tun.uebergabeZeige(schluessel, 1); return hinweis(() => T('bilder-fehlen-agent')); }
    // Kein Warten vor dem Kopieren, solange nichts zu fragen ist.
    if ((!wieder && !bilderDa && q.fehlt.length && !await trotzFehlt(q.fehlt)) || dienst.p !== p) return;
    // Gehören Bilder oder Dateien dazu, gibt es im KI-Chat statt des Prompts eine ZIP-Datei mit allem.
    if (!q.agent && q.einzeln.length && !(artVonSchluessel(schluessel) === 'paket' && u().ort === 'pc')) {
      if (!await waehleZiel(q.name + '.zip') || dienst.p !== p) return;
      const aus = await auftragszip(q);
      if (dienst.p !== p) return;
      if (wieder) zurueckZuJetzt(schluessel); else merkeGeholt(q, aus);
      return hinweis(() => aus.wo + (wieder ? '' : hauptWarnung(q.stand, q.haupt)));
    }
    const gut = await kopiere(q.text, { still: true });
    if (dienst.p !== p) return;
    if (!gut) { zustand.nichtKopiert = { schluessel, q, projekt: p.id }; if (standVon(schluessel).nr > 1) zustand.uebergabeOffen = { schluessel, nr: 1 }; return tun.zeigeNichtKopiert(); }
    if (wieder) { zurueckZuJetzt(schluessel); return hinweis(() => T('prompt-kopiert')); }
    merkeGeholt(q, { kopiert: true, dazu: q.einzeln.map((d) => d.name) });
    const warnung = hauptWarnung(q.stand, q.haupt);
    if (warnung) hinweis(() => T('prompt-kopiert') + warnung);
  }

  // Der Browser hat das Kopieren verweigert, und der Nutzer hat den Text von Hand kopiert.
  function vonHandKopiert() {
    const { q, projekt } = zustand.nichtKopiert || {};
    zustand.nichtKopiert = null;
    if (q && projekt === dienst.p.id) merkeGeholt(q, { kopiert: true, dazu: q.einzeln.map((d) => d.name) });
  }

  // Nur die Bilder und Dateien, die zum Prompt gehören. Beim Agenten kommen sie vor dem Prompt, im KI-Chat gehören sie zum kopierten Text.
  async function holeDazu(schluessel) {
    const p = dienst.p;
    const alt = zuletztGeholt.get(schluessel);
    if (leereEtappe(schluessel)) return tun.ergaenzeEtappe(leereEtappe(schluessel).eintrag_id);
    if (artVonSchluessel(schluessel) === 'sammel' && !tun.ordneVorSammeln()) return null;
    const q = nochFrisch(schluessel) || (alt && !alt.agent && alt.wann === standVon(schluessel).wann ? alt : await baueText(schluessel));
    if (dienst.p !== p) return null;
    if (!q.agent) {
      if (q.einzeln.length > 1 && (!await waehleZiel(q.name + '.zip') || dienst.p !== p)) return null;
      const aus = await ladeEine(q.einzeln, q.name);
      if (dienst.p !== p) return null;
      tun.dazuGeholt(schluessel, aus.dateien, abdrucke(q.einzeln), aus.gespeichert);
      return hinweis(() => aus.wo);
    }
    if (!q.einzeln.length || !await trotzFehlt(q.fehlt) || dienst.p !== p) return null;
    if (!await waehleZiel(alsAusgabe(() => bilderzip(p.daten, schluessel, q.einzeln, q.nummer))) || dienst.p !== p) return null;
    const da = await schreibeZipDatei('', q.einzeln.map((d) => ({ name: q.ordner + '/' + d.name, daten: d.daten })));
    if (dienst.p !== p) return null;
    tun.zipGespeichert(schluessel, { zip: da.name, gespeichert: da.gespeichert, abdruck: zipabdruck(q.ordner, q.einzeln) });
    return hinweis(() => da.wo);
  }

  // Der Text und alles, was dazugehört, als Dateien
  async function gibText(schluessel, mehr = {}) {
    const p = dienst.p;
    if (leereEtappe(schluessel)) return tun.ergaenzeEtappe(leereEtappe(schluessel).eintrag_id);
    if (artVonSchluessel(schluessel) === 'sammel' && !tun.ordneVorSammeln()) return null;
    const wieder = !mehr.alles && !mehr.einzeln ? dasselbe(schluessel) : null;
    await dienst.raeumeAuf();
    if (dienst.p !== p) return;
    if (artVonSchluessel(schluessel) !== 'pruefung') await frischeListe();
    const q = wieder || await baueText(schluessel, mehr);
    if (dienst.p !== p || (!wieder && !await trotzFehlt(q.fehlt)) || dienst.p !== p) return;
    if (q.einzeln.length && !await waehleZiel(q.name + '.zip')) return;
    if (dienst.p !== p) return;
    const aus = await auftragszip(q, !!mehr.alles);
    if (dienst.p !== p) return;
    if (wieder && !standVon(schluessel).kopiert) { zurueckZuJetzt(schluessel); return hinweis(() => aus.wo); }
    merkeGeholt(q, aus);
    hinweis(() => aus.wo + hauptWarnung(q.stand, q.haupt));
  }

  // Die Gesamtausgabe für den KI-Chat: eine ZIP-Datei mit AUFTRAG.md, den Bildern und einer Anleitung für den Nutzer
  async function gibChatzip({ alles = false } = {}) {
    const p = dienst.p;
    const wieder = alles ? null : dasselbe('paket');
    const vorhin = standVon('paket');
    const nummer = wieder ? wieder.nummer : unveraendert('paket') && !zustand.version && vorhin.version ? vorhin.version : versionsnummer();
    // Erst ab der zweiten Fassung steht die Nummer im Namen. So verwechselt niemand zwei ZIP-Dateien im selben Ordner.
    const teil = alsDateiteil(p.daten.PROJEKT[0].name) + (versionenVon(p.daten).some((v) => v.nummer !== nummer) ? '_' + nummer : '');
    const zip = alsAusgabe(() => T('gesamtausgabe-zip', teil));
    if (!await waehleZiel(zip) || dienst.p !== p) return;
    await dienst.raeumeAuf();
    if (dienst.p !== p) return;
    await frischeListe();
    const q = wieder || await baueText('paket', { alles });
    if (dienst.p !== p || (!wieder && !(await trotzFehlt(q.fehlt) && await ohneDiese(q.ohnePlatz))) || dienst.p !== p) return;
    const d = q.stand;
    const satz = (k) => alsAusgabe(() => T(k));
    const fassung = istUebersprungen(d, 'Bauen') || d.ETAPPE.some((z) => z.gebaut_am || z.abgenommen_am);
    const etappe = q.mitgabe && q.mitgabe.art !== 'plan';
    const weiter = chatAnleitung({ zip: offenesZip ? offenesZip.name : zip, satz: satz('lies-auftrag-md'), fassung, entwuerfeZuerst: etappe && ohneEntwurf(d) ? satz('passt-so-bau-jetzt') : '', schnell: !!q.mitgabe && q.mitgabe.art === 'gruppe' });
    const da = await schreibeZipDatei(zip, chatDateien({ text: q.text, dateien: q.einzeln }, weiter, alsAusgabe(() => ['AUFTRAG.md', 'SO_GEHT_ES_WEITER.txt'].map(dateiname))));
    if (dienst.p !== p) return;
    if (wieder && standVon('paket').chatzip) { zurueckZuJetzt('paket'); return hinweis(() => da.wo); }
    merkeGeholt(q, { dateien: [da.name], gespeichert: da.gespeichert, zip: true, chatzip: true, neuerChat: alles, abdrucke: abdrucke(q.einzeln) });
    hinweis(() => da.wo + hauptWarnung(q.stand, q.haupt));
  }

  async function gibAus(wie) {
    if (wie === 'datei') return gibText('pruefung');
    const p = dienst.p;
    const nr = exportNummer(p.daten);
    const name = alsAusgabe(() => ordnernameFuer(p.daten, nr));
    const ziel = await ausgabeziel(wie, name, { planung: true });
    if (!ziel || dienst.p !== p) return;
    if (ziel.wie === 'zip' && (!await waehleZiel(name + '.zip') || dienst.p !== p)) return;
    const ab = new Set(zustand.abgewaehlt);
    const a = await abschrift(p);
    if (!a) return;
    const { dateien, fehlt } = await baue(() => bauePruefordner(a.stand, a.anhaenge, ab, nr, skizzeAlsPng));
    if (!await trotzFehlt(fehlt)) return;
    const aus = await schreibeAusgabe(ziel, name, dateien, STARTDATEI.pruefung, ANTWORTDATEI.pruefung);
    if (dienst.p !== p) return;
    mitRueckweg('pruefung', () => { ueberspringe(p.daten, PRUEFEN, false); return merkeAusgabe(p.daten, ab, nr, a.wann, a.stand); });
    geholt('pruefung', aus, a.wann);
    hinweis(() => aus.wo);
  }

  // was: entwurf, plan, test oder zweitpruefung. Am Projekt ändert sich nichts, es ist nur eine Ausgabe.
  async function gibAuftrag(was, wie) {
    const p = dienst.p;
    const etappe = zustand.wahl.Tests;
    const schluessel = was === 'test' ? 'test:' + etappe : was;
    if (wie === 'datei') return gibText(schluessel);
    // Zuerst nach dem Ordner fragen: Der Browser erlaubt das nur kurz nach dem Klick.
    const ziel = await ausgabeziel(wie, was, { planung: PLANUNG.includes(was) });
    if (!ziel || dienst.p !== p) return;
    if (ziel.wie === 'zip' && (!await waehleZiel(alsAusgabe(() => auftragsname(p.daten, was)) + '.zip') || dienst.p !== p)) return;
    const a = await abschrift(p, true);
    if (!a) return;
    const haupt = await team.liesHaupt(a.stand);
    const letzte = versionenVon(a.stand)[0];
    const { name, dateien, fehlt } = await baue(() => baueAuftrag(a.stand, a.anhaenge, was, skizzeAlsPng, { etappe, version: letzte ? letzte.nummer : naechsteVersion(a.stand), haupt, seiten: zustand.seitenwahl === 'ich' ? zustand.seiten : '', imArbeitsordner: !!ziel.arbeitsordner && !ziel.planung }));
    if (dienst.p !== p || !await trotzFehlt(fehlt)) return;
    if (ziel.arbeitsordner || ziel.planungNeu) ziel.unter = name;
    const aus = await schreibeAusgabe(ziel, name, dateien, STARTDATEI[was], ANTWORTDATEI[was]);
    if (dienst.p !== p) return;
    geholt(schluessel, aus, a.wann);
    hinweis(() => aus.wo + (was === 'plan' || was === 'zweitpruefung' ? hauptWarnung(p.daten, haupt) : ''));
  }

  // typ: komplett oder Änderungspaket. wie: datei, zip, ordner, dazu chat und text für die Gesamtausgabe im KI-Chat
  async function gibPaket(wie, nummer, typ, { einzeln = false, neu = false, alles = false } = {}) {
    const p = dienst.p;
    const teil = typ === 'Änderungspaket';
    // Steht im Feld nur der Vorschlag der App, gilt bei unverändertem Inhalt weiter die Nummer von vorhin.
    if (!teil && leereEtappe('paket')) return tun.ergaenzeEtappe(leereEtappe('paket').eintrag_id);
    // Zuerst entscheidet der Nutzer, ob so viele Etappen wirklich im Schnellmodus gebaut werden.
    if (!teil && schnellFrage(p.daten)) return tun.zurBauweise();
    const imChat2 = ['text', 'chat'].includes(wie) || (teil && wie === 'datei');
    zustand.version = imChat2 && nummer === naechsteVersion(p.daten) ? '' : nummer;
    if (wie === 'text') return kopierePrompt(teil ? 'aenderungspaket' : 'paket');
    if (wie === 'chat') return einzeln ? gibText('paket', { einzeln, alles }) : gibChatzip({ alles });
    if (teil && wie === 'datei') return gibText('aenderungspaket');
    const name = alsAusgabe(() => paketnameFuer(p.daten, nummer, typ));
    const ziel = await ausgabeziel(wie, teil ? name : nummer, { erst: !teil, neu: neu || (!teil && !!u().neuStart) });
    if (!ziel || dienst.p !== p) return;
    if (ziel.wie === 'zip' && (!await waehleZiel(name + '.zip') || dienst.p !== p)) return;
    const a = await abschrift(p, true);
    if (!a) return;
    const haupt = await team.liesHaupt(a.stand);
    const mitgabe = teil ? null : mitgabeFuerGesamt(a.stand);
    const agent = !teil && (ziel.anlegen ? 'agent' : ziel.arbeitsordner ? 'nachtrag' : '');
    const q = await baue(() => (teil ? baueAenderungspaket(a.stand, a.anhaenge, nummer, skizzeAlsPng, new Date(), haupt, !!(ziel.arbeitsordner || ziel.anlegen || ziel.einzeln) || wie === 'ordner') : bauePaket(a.stand, a.anhaenge, nummer, skizzeAlsPng, new Date(), haupt, agent, mitgabe && mitgabe.art !== 'plan' ? mitgabe : null)));
    if (dienst.p !== p || !await trotzFehlt(q.fehlt)) return;
    const aus = await schreibeAusgabe(ziel, name, q.dateien, teil ? 'Aenderungsauftrag.md' : 'START_PROMPT.txt');
    if (dienst.p !== p || pruefeVersion(p.daten, nummer).fehler) return;
    const fuer = aus.ordner ? 'einen Agenten' : 'einen KI-Chat';
    mitRueckweg('version', () => merkeVersion(p.daten, nummer, a.wann, typ, q.enthalten, verworfeneAenderungen(a.stand).map((x) => x.eintrag.eintrag_id), fuer));
    zustand.version = '';
    merkeRundeZu({ schluessel: 'paket', mitgabe, wann: a.wann });
    geholt(teil ? 'aenderungspaket' : 'paket', aus, a.wann, !teil);
    hinweis(() => aus.wo + hauptWarnung(a.stand, haupt));
  }

  // „Dein Chat ist voll oder weg?“: alles für einen neuen, samt Bildern. Beim Bauen ist das eine neue Gesamtausgabe.
  async function gibNeuenChat(schluessel) {
    if (PLANUNG.includes(artVonSchluessel(schluessel))) return gibText(schluessel, { alles: true });
    const p = dienst.p;
    const art = artVonSchluessel(schluessel);
    if (leereEtappe('paket')) return tun.ergaenzeEtappe(leereEtappe('paket').eintrag_id);
    const vorher = standVon('paket').wann;
    await gibPaket('chat', naechsteVersion(daten()), 'komplett', { alles: true });
    // Die Seite der Gesamtausgabe sagt, was mit den Dateien zu tun ist. Ein Testauftrag kommt danach noch einmal.
    if (art === 'paket' || dienst.p !== p || standVon('paket').wann === vorher) return;
    // Die offene Rückgabe steckt schon in der neuen Gesamtausgabe. Eine Prüfung der gesammelten Änderungen kommt danach noch einmal.
    if (istRunde(schluessel)) { tun.uebergabeVonVorn(schluessel); if (art === 'sammel') u().arten[schluessel] = { nr: 1, dateien: [], ordner: '', wann: '' }; tun.uebergabeSichern(); }
    tun.zurAusgabe();
    if (!['aenderungspaket', 'etappe'].includes(art)) hinweis(() => T('neuer-chat-auftrag-danach'));
  }

  // ---------- Vom KI-Chat zum Agenten ----------
  let umstiegsgriff = null;
  async function waehleUmstiegsordner() {
    const p = dienst.p;
    const ordner = await holeOrdner(waehleAusgabeordner);
    if (!ordner || dienst.p !== p) return;
    if (ordner === 'download') return tun.umstiegOhneZugriff();
    // Liegt schon etwas darin, entsteht ein neuer Ordner daneben. Überschrieben wird nie etwas.
    const leer = await ordnerIstLeer(ordner);
    umstiegsgriff = ordner;
    zustand.umstieg = { ordner: leer ? ordner.name : tun.arbeitsordnername(), nichtLeer: leer ? '' : ordner.name, zip: false, inhalt: null };
    zeigeUmstieg();
  }
  const zeigeUmstieg = () => { zeichne(); const f = document.getElementById('schritttitel'); if (f) f.focus(); };
  async function gibUmstieg() {
    const p = dienst.p;
    const w = zustand.umstieg;
    if (!w || umstiegsschritt(zustand) !== 2) return;
    const name = alsAusgabe(() => arbeitsordnerFuer(p.daten));
    if (w.zip && (!await waehleZiel(name + '.zip') || dienst.p !== p)) return;
    const a = await abschrift(p, true);
    if (!a) return;
    a.stand.PROJEKT[0].ordner_nummeriert = true;
    const nummer = naechsteVersion(a.stand);
    const haupt = await team.liesHaupt(a.stand);
    const q = await baue(() => bauePaket(a.stand, a.anhaenge, nummer, skizzeAlsPng, new Date(), haupt, 'weiter'));
    if (dienst.p !== p || !await trotzFehlt(q.fehlt) || dienst.p !== p) return;
    const dateien = alsAusgabe(() => mitAnwendungsordner(q.dateien));
    let aus;
    if (w.zip) { const da = await schreibeZipDatei(name + '.zip', dateien); aus = { ordner: w.ordner, zip: true, dateien: [da.name], gespeichert: da.gespeichert }; } else {
      const griff = umstiegsgriff;
      // Zwischen Auswahl und Schreiben kann etwas dazugekommen sein.
      const leer = !w.nichtLeer && await ordnerIstLeer(griff);
      if (leer) await schreibeInLeeren(griff, dateien, setzeMomentstand);
      const o = leer ? griff.name : await schreibeOrdner(griff, name, dateien, setzeMomentstand);
      merkeGriff(p.id, leer ? griff : await griff.getDirectoryHandle(o));
      aus = { ordner: o };
    }
    if (dienst.p !== p) return;
    mitRueckweg('version', () => { p.daten.PROJEKT[0].ordner_nummeriert = true; return merkeVersion(p.daten, nummer, a.wann, 'komplett', [], verworfeneAenderungen(a.stand).map((x) => x.eintrag.eintrag_id), 'einen Agenten'); });
    // Die Ausgabe für den Chat gilt nicht mehr. Wartet darauf noch eine Antwort, bleibt ihr Feld.
    if (!p.daten.RUNDE.some((r) => !r.eingespielt_am && !r.prompt)) delete u().arten.paket;
    zustand.version = '';
    zustand.umstieg = { ...w, inhalt: w.zip ? null : { dateien: 0, ordner: 0 } };
    tun.uebergabeGeholt(UMSTIEG, { ...aus, angelegt: true }, a.wann, true);
    u().neuStart = false;
    tun.uebergabeSichern();
    const warnung = hauptWarnung(a.stand, haupt);
    if (warnung) hinweis(() => T('umstieg-paket-liegt') + warnung);
  }
  // Sieht nach, ob im Ordner der Anwendung etwas liegt. null: Der Browser lässt die App nicht hineinsehen.
  async function siehNach() {
    const p = dienst.p;
    const s = p && u().arten[UMSTIEG];
    if (!s || s.zip || zustand.teil !== 'umstieg' || umstiegsschritt(zustand) !== 3) return;
    const griff = await gemerkterGriff(p.id).catch(() => null);
    const inhalt = griff ? await griff.getDirectoryHandle(mitSprache(s.sprache || 'de', () => ordnername('anwendung', true))).then((o) => zaehleInhalt(o)).catch(() => ({ dateien: 0, ordner: 0 })) : null;
    if (dienst.p !== p || zustand.teil !== 'umstieg' || umstiegsschritt(zustand) !== 3) return;
    if (JSON.stringify((zustand.umstieg || {}).inhalt || null) === JSON.stringify(inhalt)) return;
    zustand.umstieg = { ...zustand.umstieg, inhalt };
    zeichneMitFokus('umstiegfassung');
  }
  // Der Nutzer kopiert im Explorer und kommt zurück.
  addEventListener('focus', () => { if (dienst.p && zustand.teil === 'umstieg') siehNach(); });

  // Ohne KI: nur lesen, keine Version und kein Auftrag
  async function gibDokumentation(wie, nummer = '') {
    const p = dienst.p;
    const ordner = wie === 'ordner' ? await holeOrdner(waehleAusgabeordner) : null;
    if ((wie === 'ordner' && !ordner) || dienst.p !== p) return;
    const inZip = !ordner || ordner === 'download';
    if (inZip && (!await waehleZiel(alsAusgabe(() => dokumentationsname(p.daten, new Date(), nummer)) + '.zip') || dienst.p !== p)) return;
    const a = await abschrift(p, true);
    if (!a) return;
    const { name, dateien: grund, fehlt } = await (async (haupt) => baue(() => baueDokumentation(a.stand, a.anhaenge, skizzeAlsPng, new Date(), haupt, nummer)))(await team.liesHaupt(a.stand));
    // Bei „Projektmanagement“ kommen Termine, Personen, alle Aufgaben, Quellen und gemerkte Berichte dazu.
    const extra = istPm(a.stand) ? (await baue(() => pmDokumentation(a.stand, a.anhaenge))).dateien : [];
    const dateien = [...grund.filter((x) => !extra.some((y) => y.name === x.name)), ...extra];
    if (dienst.p !== p || !await trotzFehlt(fehlt)) return;
    const aus = await schreibeAusgabe(inZip ? { wie: 'zip' } : { wie, ordner }, name, dateien, '');
    hinweis(() => aus.wo);
  }

  return {
    kannUmsteigen: () => kannUmsteigen(daten(), u()),
    umstiegOrdner: () => einmal(waehleUmstiegsordner),
    umstiegOhneZugriff: () => { umstiegsgriff = null; zustand.umstieg = { ordner: tun.arbeitsordnername(), nichtLeer: '', zip: true, inhalt: null }; zeigeUmstieg(); },
    umstiegVonVorn: () => { umstiegsgriff = null; zustand.umstieg = null; zeigeUmstieg(); },
    umstiegNachsehen: siehNach,
    umstiegFertig: () => { zustand.umstieg = null; umstiegsgriff = null; tun.uebergabeVonVorn(UMSTIEG); tun.zurSchleife(); hinweis(() => T('umstieg-geschafft')); },
    gibUmstieg: () => mitZip(gibUmstieg, zustand.umstieg && zustand.umstieg.zip ? MOMENTWORT.zip : MOMENTWORT.ordner),
    // Nach dem Verschlüsseln oder Löschen steht der Name des Ordners nicht mehr im Browser.
    vergissOrdner: async (id, auchJetzt = false) => { for (const k of [id, id + '#planung']) { if (auchJetzt) griffe.delete(k); await vergissArbeitsordner(k); } await tun.vergissTausch(id, auchJetzt); },
    bereiteBald,
    // Nach jeder Änderung am Projekt gilt der vorbereitete Text nicht mehr.
    textVeraltet: () => { aenderungen += 1; zustand.nichtKopiert = null; bereiteBald(); },
    kopierePrompt: (schluessel) => mitZip(() => kopierePrompt(schluessel), u().ort !== 'pc' && zustand.mitgabe && zustand.mitgabe.schluessel === schluessel && zustand.mitgabe.namen.length ? MOMENTWORT.zip : MOMENTWORT.text),
    vonHandKopiert,
    gibFormulierung: (schluessel) => mitZip(() => gibText(schluessel)),
    // Der gewählte Ordner gehört zu dem Projekt, das gerade offen ist.
    vergissUmstiegsordner: () => { umstiegsgriff = null; zustand.umstieg = null; },
    // Fertige Texte im Speicher. Fehlen sie, baut die App sie neu.
    vergissAusgabe: () => { bereit.clear(); zuletztGeholt.clear(); },
    holeDazu: (schluessel) => mitZip(() => holeDazu(schluessel), MOMENTWORT.zip),
    neuerChat: (schluessel) => mitZip(() => gibNeuenChat(schluessel), MOMENTWORT.chat),
    gibRunde: (schluessel) => mitZip(() => gibText(schluessel), MOMENTWORT.datei),
    gibAus: (wie) => mitZip(() => gibAus(wie), MOMENTWORT[wie]),
    gibAuftrag: (was, wie) => mitZip(() => gibAuftrag(was, wie), MOMENTWORT[wie]),
    gibPaket: (wie, nummer, typ = 'komplett') => mitZip(() => gibPaket(wie, nummer, typ), MOMENTWORT[wie]),
    gibGesamt: (wie, nummer, mehr) => mitZip(() => gibPaket(wie, nummer, 'komplett', mehr || {}), mehr && mehr.einzeln ? MOMENTWORT.datei : MOMENTWORT[wie]),
    gibDokumentation: (wie, nummer) => mitZip(() => gibDokumentation(wie, nummer), MOMENTWORT[wie]),
  };
}
