// Was in jedem Prompt an die KI gleich ist: Baustand, Auftrag, Antwortformat und der Hinweis JETZT DU. Reine Logik.
import { N, T, dateiname, sprache } from './sprache.mjs';
import { eintraegeVon, eintragMit, frageGilt, istAbgeschlossen, statusName, zusatzMit } from './eintraege.mjs';
import { teilprojektVon } from './zuordnung.mjs';
import { beimTeilprojekt, etappenName, etappenNummer, etappenStand, etappenVon, entwurfslage, gewaehlteVariante, istEingeschoben, istFrei, naechsteEtappe, rundenVon, schnellEtappen } from './plan.mjs';
import { alsAnwendungsname } from './pruefung.mjs';
import { ordnerFuer } from './ordnernamen.mjs';
import { giltMitbringen } from './mitbringen.mjs';
import { mitbringauftrag, mitbringentwurf, mitbringplan, mitbringtests } from './mitbringtext.mjs';
import { fuerSchnellmodus } from './schnelltexte.mjs';
import { vorlage } from './vorlagen_paket.mjs';

const setzeEin = (text, werte) => text.replace(/\{\{(\w+)\}\}/g, (ganz, x) => (Object.hasOwn(werte, x) ? werte[x] : ganz));
const inEinerZeile = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();

// Wartet noch eine Runde auf ihre Antwort, gilt ihre Nummer weiter. Sonst kommt die nächste.
export function rundeFuer(daten, etappeId) {
  const letzte = rundenVon(daten, etappeId).pop();
  return !letzte ? 1 : letzte.eingespielt_am ? letzte.nummer + 1 : letzte.nummer;
}

// Die wievielte gemeinsame Runde ist es? Wartet noch eine, gilt ihre Nummer weiter.
export const gruppenrundeFuer = (daten) => new Set(daten.RUNDE.filter((r) => r.gruppe_id && r.eingespielt_am).map((r) => r.gruppe_id)).size + 1;

// Was die KI als Nächstes tun soll: einen Plan schreiben, eine Etappe bauen oder nichts. gruppe: Etappen, die sie im Schnellmodus zusammen baut
export function naechsterAuftrag(daten) {
  if (!etappenVon(daten).length || !istFrei(daten)) return { art: 'plan', etappe: null, runde: null };
  const etappe = naechsteEtappe(daten);
  const gruppe = schnellEtappen(daten);
  if (gruppe.length) return { art: 'etappe', etappe: gruppe[0], runde: rundeFuer(daten, gruppe[0].eintrag_id), gruppe };
  return etappe ? { art: 'etappe', etappe, runde: rundeFuer(daten, etappe.eintrag_id) } : { art: 'fertig', etappe: null, runde: null };
}

// ---------- Schnellmodus ----------

const istGebaut = (daten, e) => !!zusatzMit(daten, e.eintrag_id).gebaut_am;
const hatAntwort = (daten, e) => rundenVon(daten, e.eintrag_id).some((r) => r.eingespielt_am);
// Hat die KI zu keiner dieser Etappen geantwortet?
export const ersteGruppenrunde = (daten, gruppe) => gruppe.length > 0 && !gruppe.some((e) => istGebaut(daten, e) || hatAntwort(daten, e));
const namenAus = (daten, liste) => liste.map((e) => (sprache() === 'en' ? '“' : '„') + inEinerZeile(etappenName(daten, e)) + (sprache() === 'en' ? '”' : '“')).join(', ');
// Wie viele Etappen die KI zusammen baut, 0 = Etappe für Etappe
export const schnellzahl = (daten) => (istFrei(daten) ? schnellEtappen(daten).length : 0);
// Der Abschnitt „Schnellmodus“ für eine Gesamtausgabe
export function schnellabschnitt(daten, agent) {
  const gruppe = schnellEtappen(daten);
  if (!gruppe.length) return '';
  const da = gruppe.filter((e) => istGebaut(daten, e));
  if (da.length === gruppe.length) return T('schnell-alle-gebaut', gruppe.length);
  const helfer = agent ? T(gruppe.length > 3 ? 'schnell-helfer-immer' : 'schnell-helfer-manchmal') : '';
  const text = setzeEin(vorlage(agent ? 'VORLAGE_SCHNELL_AGENT' : 'VORLAGE_SCHNELL_CHAT'), { Anzahl: String(gruppe.length), Helfer: helfer, Mitbringen: giltMitbringen(daten) ? T('mitbringt-schnellliste') : '', AuchDazu: ersteGruppenrunde(daten, gruppe) ? ' ' + T('schnell-berichte-zu-allen') : '' }).trim();
  return ersteGruppenrunde(daten, gruppe) ? text : text + '\n\n' + T(da.length ? 'schnell-davon-gebaut' : 'schnell-nur-aus-liste', namenAus(daten, da));
}
// Feste Sätze, die im Schnellmodus nicht gelten, werden ersetzt.
export const passendZurBauweise = (daten, text, agent = false) => fuerSchnellmodus(text, schnellzahl(daten), schnellabschnitt(daten, agent));

// Gibt es in dieser Runde etwas mit einer Nummer?
export const mitNummern = (teile) => teile.some((t) => t.ausgegeben && t.ausgegeben.some((x) => x.nr));
export const schnellschluss = (teile) => T('schnell-schluss') + (mitNummern(teile) ? ' ' + T('schnell-schluss-nummern') : '');

function auftragFuerAlle(daten, gruppe, mitgabe) {
  if (mitgabe && !mitgabe.erste && mitgabe.teile.length) return [T('auftrag-rueckgabe-alle', gruppe.length, mitgabe.runde) + mitbringauftrag(daten, gruppe), rueckgabeAuftrag(daten, gruppe), mitgabe.text, schnellschluss(mitgabe.teile)].filter(Boolean).join('\n\n');
  if (gruppe.every((e) => istGebaut(daten, e))) return T('auftrag-alle-gebaut', gruppe.length);
  return [T(ersteGruppenrunde(daten, gruppe) ? 'auftrag-alle' : 'auftrag-alle-warten', gruppe.length, fragensatz(daten)) + mitbringauftrag(daten, gruppe), mitgabe ? mitgabe.text : ''].filter(Boolean).join('\n\n');
}
// Womit die Rückgabe zu allen Etappen beginnt: alles gebaut, angehalten oder es fehlten Berichte
export function rueckgabeAuftrag(daten, gruppe) {
  const offen = gruppe.filter((e) => !istGebaut(daten, e));
  if (!offen.length) return T('rueckgabe-alle-fertig');
  const halt = offen.find((e) => rundenVon(daten, e.eintrag_id).some((r) => r.stand === 'angehalten'));
  return halt ? T('rueckgabe-alle-angehalten', inEinerZeile(etappenName(daten, halt))) : T('rueckgabe-alle-fehlt', namenAus(daten, offen));
}

// Fragen und Entscheidungen, zu denen der Nutzer noch nichts festgelegt hat
export const hatOffeneFragen = (daten) => daten.RUECKFRAGE.some((f) => !f.erledigt_am && frageGilt(daten, f.rueckfrage_id)) || eintraegeVon(daten, 'entscheidung').some((e) => statusName(daten, e) === 'Offen');
const fragensatz = (daten) => T(hatOffeneFragen(daten) ? 'offene-fragen-siehe' : 'alle-fragen-sind-geklaert');

// mitgabe: die offene Rückgabe samt Text, wenn mitten in einer Etappe ein neuer Chat beginnt
export const auftragssatz = (daten, mitgabe = null) => [auftragOhneTeile(daten, mitgabe), teilprojektteil(daten)].filter(Boolean).join('\n\n');
function auftragOhneTeile(daten, mitgabe) {
  const a = naechsterAuftrag(daten);
  if (a.gruppe) return auftragFuerAlle(daten, a.gruppe, mitgabe);
  const name = a.etappe ? inEinerZeile(etappenName(daten, a.etappe)) : '';
  if (mitgabe && a.etappe) return [mitgabe.erste ? T('auftrag-etappe', name, a.runde, fragensatz(daten)) + mitbringauftrag(daten, [a.etappe]) : T('auftrag-rueckgabe', name, a.runde) + mitbringauftrag(daten, [a.etappe]) + '\n\n' + T(zusatzMit(daten, a.etappe.eintrag_id).gebaut_am ? 'rueckgabe-fertig' : 'rueckgabe-angehalten'), mitgabe.text].filter(Boolean).join('\n\n');
  return a.art === 'plan' ? T('auftrag-plan') + (giltMitbringen(daten) ? ' ' + mitbringplan(daten) : '') : a.art === 'fertig' ? T('auftrag-fertig') : T(zusatzMit(daten, a.etappe.eintrag_id).gebaut_am ? 'auftrag-etappe-gebaut' : 'auftrag-etappe', name, a.runde, fragensatz(daten)) + mitbringauftrag(daten, [a.etappe]);
}

export const letzteFassung = (daten) => (daten.RUNDE.filter((r) => r.eingespielt_am && r.version).sort((a, b) => (a.eingespielt_am < b.eingespielt_am ? -1 : a.eingespielt_am > b.eingespielt_am ? 1 : 0)).pop() || {}).version || null;

// Je offene Änderung, die ein Teilprojekt macht, ein Satz: Hier nicht bauen. Leer, wenn es keine gibt
export function teilprojektteil(daten) {
  const zeilen = eintraegeVon(daten, 'aenderung').filter((e) => !istAbgeschlossen(daten, e) && beimTeilprojekt(daten, e)).map((e) => '- ' + T('macht-das-teilprojekt-nicht-bauen', inEinerZeile(N(e)), inEinerZeile(teilprojektVon(daten, e.eintrag_id).name)));
  return zeilen.length ? T('teil-machen-teilprojekte', zeilen.join('\n')) : '';
}
// Ob schon etwas gebaut ist, sagt die App, nicht der Nutzer.
export function baustand(daten, imOrdner = false) {
  const etappen = etappenVon(daten);
  const name = (e) => inEinerZeile(etappenName(daten, e));
  const gruppe = schnellEtappen(daten);
  if (gruppe.length) {
    const da = gruppe.filter((e) => istGebaut(daten, e));
    if (da.length) return T(imOrdner ? 'baustand-alle-ordner' : 'baustand-alle', namenAus(daten, da), da.length < gruppe.length ? ' ' + T('baustand-rest', namenAus(daten, gruppe.filter((e) => !da.includes(e)))) : '');
    // Holt der Nutzer mittendrin alles für einen neuen Chat, weiß die App nicht, wie weit die KI schon war.
    if (gruppe.some((e) => rundenVon(daten, e.eintrag_id).length)) return T(imOrdner ? 'baustand-vielleicht-ordner' : 'baustand-vielleicht');
    return T('baustand-nichts');
  }
  const laeuft = etappen.find((e) => etappenStand(daten, e) !== 'Abgenommen' && zusatzMit(daten, e.eintrag_id).gebaut_am);
  if (laeuft) return T(imOrdner ? 'baustand-laeuft-ordner' : 'baustand-laeuft', name(laeuft));
  const begonnene = etappen.find((e) => etappenStand(daten, e) !== 'Abgenommen' && rundenVon(daten, e.eintrag_id).some((r) => r.eingespielt_am));
  if (begonnene) return T('baustand-angehalten', name(begonnene));
  const fertig = etappen.filter((e) => etappenStand(daten, e) === 'Abgenommen').pop();
  if (!fertig) return T('baustand-nichts');
  const version = letzteFassung(daten);
  return imOrdner ? T('baustand-fertig-ordner', name(fertig)) : version ? T('baustand-fertig', name(fertig), version) : T('baustand-fertig-ohne', name(fertig));
}

// ---------- JETZT DU ----------

// bauen: Ohne Dateien folgt nach dem Hinweis noch der Code.
export const jetztDu = (danach, bauen = false) => { const v = vorlage('VORLAGE_JETZT_DU'); return setzeEin(bauen ? v.replace(T('hinweis-sonst-nichts'), () => T('hinweis-dann-code')) : v, { Danach: danach }).trimEnd(); };
// Wie der KI-Chat seine Dateien ausgibt, und was gilt, wenn er keine erzeugen kann. paket: Änderungspaket, dort gibt es keinen Bericht
export const dateienAbschnitt = (daten, paket = false) => setzeEin(vorlage(paket ? 'VORLAGE_DATEIEN_PAKET' : 'VORLAGE_DATEIEN'), { Name: alsAnwendungsname(inEinerZeile(daten.PROJEKT[0].name)) }).trimEnd();
// ordner: Unterordner im Arbeitsordner für die Antwort, leer = neben den Auftrag. oeffnen: Die Etappe wird gebaut. Dann sagt der Agent auch, wie sich die Anwendung öffnen lässt.
export const jetztDuAgent = (danach, datei, ordner = '', oeffnen = false) => setzeEin(vorlage('VORLAGE_JETZT_DU_AGENT'), { Danach: danach, Ausfuellen: oeffnen ? T('agent-fuellt-aus') : '', Oeffnen: oeffnen ? T('agent-oeffnen-zeile') + '\n\n' : '', Antwortdatei: datei, Ort: ordner ? T('antwort-ort-bauen', ordner) : T('antwort-ort-auftrag'), Liegt: ordner ? T('antwort-liegt-bauen', ordner) : T('antwort-liegt-auftrag') }).trimEnd();

// Ein Agent schreibt eine Datei. Die Kennung für den Kopierknopf gilt nur im KI-Chat.
export const ohneKennung = (text) => text.replace(/^```text$/gm, '```').replace(/(\*\*einem einzigen Codeblock\*\*) mit der Kennung `text`|(\*\*one single code block\*\*) with the label `text`/g, (_, de, en) => de || en);
// Geht ein fertiger Auftrag an einen Agenten, tritt sein Hinweis an die Stelle des Hinweises für den Chat.
export function fuerAgenten(mitSatz, datei) {
  const roh = ohneKennung(mitSatz);
  const [vorn] = vorlage('VORLAGE_JETZT_DU').split('{{Danach}}');
  const i = roh.indexOf(vorn);
  // Sonst steht im Auftrag nur der Satz zum Codeblock. Er gilt allein für den KI-Chat.
  const text = i < 0 ? roh.replace(T('codeblock-hier') + ' ', '') : roh;
  if (i < 0) return text.trimEnd() + '\n\n' + jetztDuAgent(T('danach-allgemein'), datei) + '\n';
  const [danach, ...rest] = text.slice(i + vorn.length).split('\n');
  return text.slice(0, i) + jetztDuAgent(danach, datei) + ['', ...rest].join('\n');
}

// Beim Agenten liegen die Bilder im Ordner. Herunterladen und einzeln kopieren gibt es dort nicht.
export const entwurfFuerAgenten = (text) => text.replace(/^1\. \*\*[^\n]*\n2\. \*\*[^\n]*\n3\. \*\*[^\n]*$/m, () => T('entwurf-schritte-agent')).replace(T('hier-in-den-chat'), T('hier-im-fenster')).replace(/^6\. .*$/m, (x) => x + ' ' + T('leg-bilder-in-ordner'));

// Titel, die 0.17.5 für eingeschobene Etappen vergeben hat. Ihr Dateiname bleibt, wie er war.
const ALTER_TITEL = /^(Verbesserungen|Improvements) \d+$/;
// So heißen die Antworten zur Sammelprüfung und zum Schnellmodus, in beiden Sprachen.
const NAME_VERGEBEN = /^(?:(?:Aenderungen|Changes)_\d+|alle_Etappen|all_Stages)(?:_(?:Teil|Part)_\d+)?$/i;
const ohneUmlaute = (x) => x.replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');

// Für Datei- und Ordnernamen: „Etappe_2“, „Etappe_Aenderungen_1“ oder „Fehler_beheben_1“. Keiner kommt zweimal vor: Die früher angelegte Etappe behält ihren, die spätere bekommt eine Zahl dazu.
export function etappenteil(daten, etappeId) {
  const vergeben = new Set(etappenVon(daten).map((e) => etappenNummer(daten, e)).filter(Boolean).map((nr) => T('etappe-dateiteil', nr).toLowerCase()));
  for (const e of daten.EINTRAG.filter((x) => x.art === 'etappe' && (x.eintrag_id === etappeId || x.ablage !== 'papierkorb'))) {
    const nr = etappenNummer(daten, e);
    if (nr) { if (e.eintrag_id === etappeId) return T('etappe-dateiteil', nr); continue; }
    const kurz = ohneUmlaute(e.titel).replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '').slice(0, 40) || T('datei-2');
    const roh = zusatzMit(daten, e.eintrag_id).herkunft === 'verbesserungen' && !ALTER_TITEL.test(e.titel) ? T('etappe-dateiteil', kurz) : NAME_VERGEBEN.test(kurz) ? T('etappe-dateiteil', kurz) : kurz;
    let teil = roh;
    for (let n = 2; vergeben.has(teil.toLowerCase()); n += 1) teil = roh + '-' + n;
    if (e.eintrag_id === etappeId) return teil;
    vergeben.add(teil.toLowerCase());
  }
  return T('datei-2');
}
// Der Unterordner für die Dateien einer Runde. Eingeschobene Etappen tragen das Wort „Etappe“ schon im Namen.
export function ordnerFuerRunde(daten, etappeId, runde) {
  const name = T('ordner-runde', etappenteil(daten, etappeId), runde);
  return istEingeschoben(daten, eintragMit(daten, etappeId)) ? name.replace(/^(Etappe|Stage)-(?=\1_)/, '') : name;
}
// Für eine laufende Runde gilt der Name, den der Agent in seinem Prompt gelesen hat. Der letzte steht im Hinweis am Ende. Leer: Der Prompt nennt keinen.
export const antwortdateiImPrompt = (runde) => (String((runde || {}).prompt || '').match(/`((?:Antwort|Answer)_[^`\n]+\.md)`/g) || []).map((x) => x.slice(1, -1)).pop() || '';
export function antwortdateiFuer(daten, etappeId, runde) {
  const nr = etappenteil(daten, etappeId);
  return runde > 1 ? T('antwortdatei-etappe-teil', nr, runde) : T('antwortdatei-etappe', nr);
}
// Alle Berichte des Schnellmodus stehen in einer Datei.
export const antwortdateiFuerAlle = (runde) => (runde > 1 ? T('antwortdatei-alle-teil', runde) : T('antwortdatei-alle'));

// ---------- Antwortformat ----------

// agent: Der Bericht kommt als Datei in den Arbeitsordner.
// Zu Verbesserungen und Fehlern legt die App die Tests des Nutzers selbst an, sonst gäbe es alles doppelt.
// nummern: In dieser Runde geht etwas mit einer Nummer mit. Tests gibt es, bis die Etappe zum ersten Mal fertig ist.
// Fehlt zu einer Seite ein bestätigter Entwurf?
export const ohneEntwurf = (d) => { const alle = eintraegeVon(d, 'ansicht'); return !alle.length || alle.some((e) => !gewaehlteVariante(d, e.eintrag_id)); };
export const seitenOhneEntwurf = (d) => eintraegeVon(d, 'ansicht').filter((e) => !gewaehlteVariante(d, e.eintrag_id));
// Welche Bilder gehen in eine Ausgabe zum Bauen nicht mit? stand: was der Browser über die geholte Ausgabe weiß, vor dem Holen null
// bilder: Zahl. seiten: ihre Namen und Seiten ganz ohne Bild. bestaetigt: Alles ist bestätigt, aber noch nicht neu geholt. null: nichts fehlt
export function fehlendeBilder(d, stand = null) {
  const { seiten, mit } = entwurfslage(d);
  const alle = mit.flatMap((s) => s.bilder);
  const am = d.PROJEKT[0].entwuerfe_am || '';
  const drin = (v) => (!stand ? false : Array.isArray(stand.entwuerfe) ? stand.entwuerfe.includes(v.variante_id) : v.gewaehlt && !(am && stand.wann && am > stand.wann));
  const offen = alle.filter((v) => !v.gewaehlt);
  const fehlt = offen.length ? offen : stand ? alle.filter((v) => !drin(v)) : [];
  if (!fehlt.length) return null;
  return { bilder: fehlt.length, seiten: mit.filter((s) => s.bilder.some((v) => fehlt.includes(v))).map((s) => N(s.eintrag)), ohne: seiten.filter((s) => !s.bilder.length).map((s) => N(s.eintrag)), bestaetigt: !offen.length };
}
// Erst Entwürfe, dann bauen. Das gilt, bis die Etappe zum ersten Mal fertig ist.
export function erstEntwuerfe(daten, etappe) {
  if (zusatzMit(daten, etappe.eintrag_id).gebaut_am || rundenVon(daten, etappe.eintrag_id).some((r) => r.stand === 'fertig')) return '';
  const alle = eintraegeVon(daten, 'ansicht');
  const ohne = alle.filter((e) => !gewaehlteVariante(daten, e.eintrag_id)).map((e) => inEinerZeile(N(e)));
  const lage = ohne.length < alle.length ? (ohne.length ? T('entwuerfe-fehlen-zu', ohne.join(', ')) : T('entwuerfe-alle-da')) : [T((daten.PROJEKT[0].uebersprungene_schritte || []).includes('Entwürfe') ? 'entwuerfe-uebersprungen-ki' : 'entwuerfe-gibt-es-keine'), ohne.length ? T('entwuerfe-seiten', ohne.join(', ')) : ''].filter(Boolean).join(' ');
  return setzeEin(vorlage(schnellEtappen(daten).includes(etappe) ? 'VORLAGE_SCHNELL_ENTWUERFE' : 'VORLAGE_ERST_ENTWUERFE'), { Lage: lage, Mitbringen: giltMitbringen(daten) ? ' ' + mitbringentwurf(daten) : '' }).trimEnd() + '\n\n';
}
// Mehrere Berichte in einer Antwort. teile: [{ etappeId, runde }], runde: die wievielte gemeinsame Runde es ist
export function berichtsformatFuerAlle(daten, teile, runde, agent = false, { nummern = false } = {}) {
  const dabei = teile.map((t) => ({ e: eintragMit(daten, t.etappeId), runde: t.runde }));
  const offen = dabei.filter((x) => !istGebaut(daten, x.e));
  const erste = ersteGruppenrunde(daten, schnellEtappen(daten));
  const datei = antwortdateiFuerAlle(runde);
  return (offen.length ? erstEntwuerfe(daten, offen[0].e) : '') + (agent ? '' : dateienAbschnitt(daten) + '\n\n') + setzeEin((agent ? ohneKennung : String)(vorlage('VORLAGE_SCHNELL_BERICHT')), {
    Umfang: T(erste ? 'schnell-umfang-alle' : 'schnell-umfang-rueckgabe'), RegelOrt: agent ? T('schnell-ort-agent', ordnerFuer(daten, 'antworten') + '/' + datei) : T('schnell-ort-chat'),
    Liste: dabei.map((x) => '  - ' + T('schnell-listenzeile', inEinerZeile(x.e.titel), x.runde)).join('\n'),
    RegelTests: offen.length ? [T(erste ? 'schnell-regel-tests' : 'schnell-regel-tests-spaeter'), T('bericht-regel-technik') + ' ' + T('bericht-regel-dein-test')].join('\n') + '\n' + mitbringtests(daten, offen.map((x) => x.e)) : '',
    RegelDatei: agent ? '' : T('bericht-regel-datei') + '\n', RegelRueckgabe: nummern ? T('schnell-regel-rueckgabe') + '\n' : '', MusterRueckgabe: nummern ? '\n' + T('bericht-muster-rueckgabe') + '\n' : '',
    MusterTests: offen.length ? '\n' + T('bericht-muster-technik') + '\n' + T('bericht-muster-dein-test') + '\n' : '',
    JetztDu: agent ? jetztDuAgent(T('danach-bauen'), datei, ordnerFuer(daten, 'antworten'), true) : jetztDu(T('danach-bauen'), true) }).trimEnd();
}
export function berichtsformat(daten, etappe, runde, agent = false, { nummern = false } = {}) {
  const hinweis = agent ? jetztDuAgent(T('danach-bauen'), antwortdateiFuer(daten, etappe.eintrag_id, runde), ordnerFuer(daten, 'antworten'), true) : jetztDu(T('danach-bauen'), true);
  const z = zusatzMit(daten, etappe.eintrag_id);
  const nurTechnik = ['verbesserungen', 'fehler'].includes(z.herkunft);
  const mitTests = !z.gebaut_am && !rundenVon(daten, etappe.eintrag_id).some((r) => r.stand === 'fertig');
  return erstEntwuerfe(daten, etappe) + (agent ? '' : dateienAbschnitt(daten) + '\n\n') + setzeEin((agent ? ohneKennung : String)(vorlage('VORLAGE_ETAPPENBERICHT')), { RegelDatei: agent ? '' : T('bericht-regel-datei') + '\n', Etappe: inEinerZeile(etappe.titel), Runde: String(runde), JetztDu: hinweis,
    RegelRueckgabe: nummern ? T('bericht-regel-rueckgabe') + '\n' : '', MusterRueckgabe: nummern ? '\n' + T('bericht-muster-rueckgabe') + '\n' : '',
    RegelTests: mitTests ? [T('bericht-regel-tests'), nurTechnik ? T('bericht-nur-technik') : '', T('bericht-regel-technik') + (nurTechnik ? '' : ' ' + T('bericht-regel-dein-test'))].filter(Boolean).join('\n') + '\n' + (nurTechnik ? '' : mitbringtests(daten, [etappe])) : '',
    MusterTests: mitTests ? '\n' + T('bericht-muster-technik') + '\n' + (nurTechnik ? '' : T('bericht-muster-dein-test') + '\n') : '' }).trimEnd();
}

// Regeln und Format stehen in der Vorlage für den Plan. Hier zählt nur der Teil ab „So muss deine Antwort aussehen“.
export function planformat(exportnummer, agentendatei = '', ordner = '') {
  const v = (agentendatei ? ohneKennung : String)(vorlage('VORLAGE_PLAN'));
  const hinweis = agentendatei ? jetztDuAgent(T('danach-plan'), agentendatei, ordner) : jetztDu(T('danach-plan'));
  return setzeEin(v.slice(v.indexOf('\n## 4. ') + 1).replace(/^## 4\. /, '## '), { Exportnummer: exportnummer, JetztDu: hinweis }).trimEnd();
}

// Der Schluss jedes Prompts, der zum Bauen führt
export function antwortteil(daten, exportnummer, agent = false, mitgabe = null) {
  const a = naechsterAuftrag(daten);
  if (a.gruppe) {
    // Ohne Rückgabe berichtet die KI nur über das, was noch zu bauen ist. Ist nichts zu tun, wartet sie.
    const teile = mitgabe ? mitgabe.teile : a.gruppe.filter((e) => !istGebaut(daten, e)).map((e) => ({ etappeId: e.eintrag_id, runde: rundeFuer(daten, e.eintrag_id) }));
    return teile.length ? berichtsformatFuerAlle(daten, teile, mitgabe ? mitgabe.runde : gruppenrundeFuer(daten), agent, { nummern: mitNummern(teile) }) : T('antwort-nichts-zu-tun');
  }
  return a.art === 'plan' ? planformat(exportnummer, agent ? dateiname('ANTWORT.md') : '', ordnerFuer(daten, 'antworten')) : a.art === 'etappe' ? berichtsformat(daten, a.etappe, a.runde, agent, { nummern: !!mitgabe && mitgabe.ausgegeben.some((x) => x.nr) }) : '';
}
