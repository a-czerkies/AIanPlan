// Was der KI-Chat schon hat und was ihm noch fehlt. Dazu: Hat jemand den eigenen Prompt statt der Antwort eingefügt? Reine Logik.
import { crc32, inhaltsverzeichnis, liesEintrag } from './zip.mjs';
import { MAX_ANHANG } from './projekt.mjs';
import { eintragMit } from './eintraege.mjs';
import { N, T } from './sprache.mjs';

// Zu welchen Einträgen die Dateien gehören: [{ id, titel, bilder, dateien }], in der Reihenfolge der Ausgabe
export function dateigruppen(daten, dateien) {
  const gruppen = new Map();
  for (const d of dateien) {
    const e = eintragMit(daten, d.von);
    const id = e ? e.eintrag_id : d.name;
    const g = gruppen.get(id) || { id, titel: e ? String(N(e)).replace(/\s+/g, ' ').trim() : d.name, eigen: !e, bilder: 0, dateien: 0 };
    g[istBildname(d.name) ? 'bilder' : 'dateien'] += 1;
    gruppen.set(id, g);
  }
  return [...gruppen.values()];
}
export const istBildname = (name) => /\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(name);

// Woran eine Datei wiedererkannt wird, auch wenn sie in der nächsten Runde anders heißt
// Woran die App erkennt, dass sich seit der letzten Ausgabe nichts geändert hat. Zeitstempel und Verlauf zählen nicht.
export const standabdruck = (daten, ...mehr) => dateiabdruck(new TextEncoder().encode(JSON.stringify([{ ...daten, VERLAUF: [], PROJEKT: [{ ...daten.PROJEKT[0], geaendert_am: null }] }, ...mehr])));
// Nimmt eine Ausgabe wieder heraus, damit derselbe Inhalt noch einmal entsteht. vorher: Kennung der Änderung und ihre Version davor
export function ohneAusgabe(daten, nummer, vorher = {}) {
  const v = daten.VERSION.find((x) => x.nummer === nummer);
  if (!v) return false;
  daten.VERSION = daten.VERSION.filter((x) => x !== v);
  for (const z of daten.AENDERUNG) if (z.version_id === v.version_id || z.eintrag_id in vorher) z.version_id = vorher[z.eintrag_id] ?? null;
  return true;
}
// Eine Abschrift, wie sie vor dieser Ausgabe war, oder null. s: Stand der Übergabe
export function vorDerAusgabe(daten, s) {
  const stand = structuredClone(daten);
  return s.version && ohneAusgabe(stand, s.version, s.vorher) ? stand : null;
}
export const dateiabdruck = (daten) => (crc32(daten) >>> 0).toString(16) + '-' + daten.length;

// hat: { Abdruck: { name, runde } }. In derselben Runde zählt nichts als schon mitgegeben, sonst ändert sich der Prompt beim zweiten Kopieren.
export const schonImChat = (hat, runde = '') => new Map(Object.entries(hat || {}).filter(([, x]) => !runde || x.runde !== runde).map(([k, x]) => [k, x.name]));

const ANTWORTKOPF = /COCKPIT-(?:ANTWORT|ANSWER|PLAN|TESTBERICHT|TEST-REPORT|ETAPPENBERICHT|STAGE-REPORT|AENDERUNGSPRUEFUNG|CHANGE-CHECK|FORMULIERUNG|WORDING)\b/i;
const FORMATTITEL = /^#+\s*(?:\d+\.\s*)?(?:So muss deine Antwort aussehen|What your answer must look like)\s*$/i;
const PROMPTANFANG = /^#\s*(?:(?:Auftrag|Prüfauftrag|Request|Check request)\s*:|Testauftrag|Test request|Rückgabe zu|Feedback on)/i;

// Im eigenen Prompt steht das Muster der Antwort genau einmal. Steht danach oder davor noch eine Antwort, zählt nur sie.
export function ohneEigenenPrompt(roh) { const x = ohnePrompt(roh); return { ...x, text: ohneCode(x.text) }; }
// Kann der KI-Chat keine Dateien erzeugen, steht unter dem Bericht der Code der Anwendung. Fügt der Nutzer die ganze Antwort ein, kommt nur der Bericht ins Projekt.
const BERICHTANFANG = /COCKPIT-(?:ETAPPENBERICHT|STAGE-REPORT)\b/i;
const BERICHTSCHLUSS = /^[\s#*_>`-]*(?:ENDE\s+(?:DES\s+ETAPPENBERICHTS|ALLER\s+BERICHTE)|END\s+OF\s+(?:THE\s+)?(?:STAGE\s+REPORT|ALL\s+REPORTS))/i;
const CODEZEILE = /<!doctype\s+html|<html[\s>]/i;
function ohneCode(text) {
  if (!CODEZEILE.test(text)) return text;
  const zeilen = text.replace(/\r/g, '').split('\n');
  const code = zeilen.findIndex((z) => CODEZEILE.test(z));
  const kopf = zeilen.findIndex((z) => BERICHTANFANG.test(z));
  const schluss = zeilen.findLastIndex((z) => BERICHTSCHLUSS.test(z));
  if (kopf < 0 || schluss < kopf || (code > kopf && code < schluss)) return text;
  return zeilen.slice(kopf, schluss + 1).join('\n');
}
function ohnePrompt(roh) {
  const zeilen = String(roh || '').replace(/\r/g, '').split('\n');
  const titel = zeilen.findLastIndex((z) => FORMATTITEL.test(z));
  if (titel < 0) return { eigener: false, text: String(roh || '') };
  const koepfe = zeilen.flatMap((z, i) => (ANTWORTKOPF.test(z) ? [i] : []));
  const danach = koepfe.filter((i) => i > titel);
  // Im Schnellmodus stehen mehrere Berichte in einer Antwort. Dann beginnt sie gleich nach dem Muster.
  const mehrere = danach.length > 1 && zeilen.slice(titel, danach[1]).some((z) => /^(?:ENDE ALLER BERICHTE|END OF ALL REPORTS)\s*$/.test(z));
  if (danach.length > 1) return { eigener: false, text: zeilen.slice(mehrere ? danach[1] : danach.at(-1)).join('\n') };
  const anfang = zeilen.findIndex((z) => PROMPTANFANG.test(z));
  if (anfang > 0 && koepfe.some((i) => i < anfang)) return { eigener: false, text: zeilen.slice(0, anfang).join('\n') };
  return { eigener: true, text: '' };
}

// Holt die Bilder aus einer ZIP, auch aus Unterordnern. Alles andere wird nie entpackt, nur genannt.
// Liefert { bilder: [{ name, medientyp, inhalt }], fremd: [Namen], fehler: [{ stelle, text }] }. Eine Projektdatei der App ist keine Sammlung von Bildern und löst einen Fehler aus.
const ZIPBILDER = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', avif: 'image/avif' };
const ZIP_GESAMT = 200 * 1024 * 1024;
export async function bilderAusZip(bytes) {
  const eintraege = [...inhaltsverzeichnis(bytes)];
  if (eintraege.some(([n]) => /^([^/]+\/)?kopf\.json$/.test(n)) && eintraege.some(([n]) => /^([^/]+\/)?daten\.(json|bin)$/.test(n))) throw new Error(T('zip-ist-projektdatei'));
  const [bilder, fremd, fehler] = [[], [], []];
  let gesamt = 0;
  for (const [pfad, e] of eintraege) {
    const name = pfad.split('/').pop();
    // Beigaben von macOS und versteckte Dateien sagen dem Nutzer nichts.
    if (/(^|\/)__MACOSX\//.test(pfad) || /^\./.test(name) || /^(thumbs\.db|desktop\.ini)$/i.test(name)) continue;
    const medientyp = ZIPBILDER[(name.match(/\.([a-z0-9]+)$/i) || ['', ''])[1].toLowerCase()];
    if (!medientyp) { fremd.push(name); continue; }
    try {
      if (gesamt + e.groesse > ZIP_GESAMT) throw new Error(T('zip-zu-gross'));
      const inhalt = await liesEintrag(bytes, e, MAX_ANHANG);
      // Nur was übernommen wird, zählt mit. Sonst nimmt ein zu großes Bild den kleinen danach den Platz.
      gesamt += e.groesse;
      bilder.push({ name, medientyp, inhalt });
    } catch (x) { fehler.push({ stelle: name, text: x.message }); }
  }
  return { bilder, fremd, fehler };
}

// Der Name der Seite aus dem Dateinamen eines Bilds. Nichtssagende Namen wie „image.png“ ergeben nichts, dann fragt die App.
const buchstaben = (x) => x.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[^\p{L}\d]/gu, '');
export function seiteAusDateiname(datei, vorhandene = []) {
  const x = String(datei || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_\s]+/g, ' ').replace(/ ?\(\d+\)$/, '').replace(/^(entwurf|draft|seite|page)[ -]+(?=\p{L})/iu, '').replace(/^\d+[ .-]+(?=\p{L})/u, '').trim();
  const da = vorhandene.find((y) => buchstaben(y) && buchstaben(y) === buchstaben(x));
  if (da) return da;
  if (/^(chatgpt|gemini|dall|copilot|designer|firefly|whatsapp)\b/i.test(x) || /^(image|img|bild|unbenannt|untitled|screenshot|bildschirmfoto|screen shot|download|grafik|foto|photo|clipboard|generated image|output|file|datei|entwurf|draft|seite|page)?[\d\s.,:_-]*$/i.test(x) || /^[0-9a-f-]{12,}$/i.test(x)) return '';
  return x.replace(/(\p{L})-(?=\p{Ll})/gu, '$1 ').replace(/^\p{Ll}/u, (b) => b.toUpperCase());
}
