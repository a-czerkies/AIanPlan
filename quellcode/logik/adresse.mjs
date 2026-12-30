// Prüft, was der Nutzer als Link einträgt. Erlaubt sind https:, http:, mailto: und ein Dateipfad auf diesem Rechner.
import { T } from './sprache.mjs';

// Zeichen, die man nicht sieht. Damit sähe eine Adresse anders aus, als sie ist. Die Liste steht nur hier.
const TRENNENDE = '\\u0000-\\u001f\\u007f-\\u009f\\u2028\\u2029';
const OHNE_BREITE = '\\u00ad\\u061c\\u180e\\u200b-\\u200f\\u202a-\\u202e\\u2060-\\u206f\\ufeff\\u{e0000}-\\u{e007f}';
const VERDECKT = new RegExp('[' + TRENNENDE + OHNE_BREITE + ']', 'u');
const hatVerdecktes = (x) => VERDECKT.test(x);
// Für Text: Steuerzeichen und Umbrüche werden zum Leerzeichen, was keine Breite hat, fällt weg.
export const ohneVerdecktes = (x) => String(x ?? '').replace(new RegExp('[' + TRENNENDE + ']+', 'gu'), ' ').replace(new RegExp('[' + OHNE_BREITE + ']+', 'gu'), '');
// Zum Anzeigen: Aus dem unsichtbaren Zeichen wird sein Name, zum Beispiel [U+202E].
export const sichtbar = (x) => String(x ?? '').replace(new RegExp(VERDECKT, 'gu'), (z) => '[U+' + z.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') + ']');
// „%E2%80%AE“ ist dasselbe Zeichen, nur verschlüsselt. Im Namen des Rechners löst der Browser das auf.
const entschluesselt = (x) => x.replace(/(?:%[0-9a-f]{2})+/gi, (m) => new TextDecoder('utf-8', { ignoreBOM: true }).decode(Uint8Array.from(m.slice(1).split('%'), (h) => parseInt(h, 16))));
const rechnerteil = (t) => (/^mailto:/i.test(t) ? t.replace(/\?.*$/s, '') : (/^https?:[\\/]*([^\\/?#]*)/i.exec(t) || ['', ''])[1]);

// Wer eine Internetadresse von Hand eintippt, lässt oft „https://“ weg. Nur dafür. Aus fremden Dateien bleibt jede Adresse, wie sie ist.
// „Angebot.pdf“ ist eher der Name einer Datei als eine Adresse. Mit „www.“ davor oder einem Pfad dahinter gilt es als Adresse.
const DATEIENDE = /\.(pdf|docx?|xlsx?|pptx?|odt|ods|odp|txt|csv|md|rtf|png|jpe?g|gif|webp|svg|bmp|heic|mp[34]|mov|wav|zip|rar|7z|exe|msg|eml|html?|json|xml|js|mjs|css)$/i;
export function ergaenzeHttps(text) {
  const t = String(text ?? '').trim();
  const m = /^((?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+(?:\p{L}{2,}|xn--[a-z0-9-]+))\.?(:\d{1,5})?([/?#].*)?$/isu.exec(t);
  if (!m || (!m[2] && !m[3] && !/^www\./i.test(t) && DATEIENDE.test(m[1]))) return t;
  return 'https://' + t;
}

// Liefert { art: 'web' | 'mail' | 'pfad', adresse, ziel, rechner, anzeige } oder löst einen Fehler mit einer lesbaren Meldung aus.
// ziel: was der Browser wirklich öffnet. rechner: der Name darin, bei fremden Buchstaben in der umgewandelten Form „xn--…“
export function pruefeAdresse(text) {
  const t = String(text ?? '').trim();
  if (hatVerdecktes(t) || hatVerdecktes(entschluesselt(rechnerteil(t)))) throw new Error(T('die-adresse-enthaelt'));
  return liesAdresse(t);
}
function liesAdresse(text) {
  const t = String(text ?? '').trim();
  if (!t) throw new Error(T('trag-eine-adresse-oder'));
  if (/^[a-z]:[\\/]/i.test(t) || /^\/(?![\\/])/.test(t)) return { art: 'pfad', adresse: t, ziel: pfadAlsUrl(t), rechner: '', anzeige: t };
  let u = null;
  try { u = new URL(t); } catch { /* gleich gemeldet */ }
  const web = /^https?:\/\/[^/]/i.test(t);
  if (!u || !(web || u.protocol === 'mailto:')) throw new Error(T('das-geht-nicht-als-link'));
  if (u.username || u.password) throw new Error(T('in-der-adresse-stecken'));
  return { art: web ? 'web' : 'mail', adresse: t, ziel: u.href, ...(web ? rechnerUndAnzeige(t, u.href, rechnerteil(t), u.host, u.hostname) : rechnerUndAnzeige(t, u.href, rechnerteil(t).split('@').pop(), mailrechner(t))) };
}
// anzeige: die Adresse, wie sie dasteht. Nennt sie einen anderen Rechner, als der Browser öffnet, dann das wirkliche Ziel.
const rechnerUndAnzeige = (t, ziel, steht, ist, rechner = ist) => ({ rechner, anzeige: !ist || steht.toLowerCase() === ist ? t : ziel });
function mailrechner(t) {
  try { return new URL('https://' + rechnerteil(t).split('@').pop()).hostname; } catch { return ''; }
}

function pfadAlsUrl(pfad) {
  const teile = pfad.replace(/\\/g, '/').split('/').map((x, i) => (i === 0 && /^[a-z]:$/i.test(x) ? x : encodeURIComponent(x)));
  return 'file://' + (pfad.startsWith('/') ? '' : '/') + teile.join('/');
}

// Bis 0.23.1 ließ sich ein Link mit unsichtbaren Zeichen anlegen. Er steht nur noch als Text da und ist kein Fehler der Datei.
export function istVerdeckteAdresse(text) {
  if (istErlaubteAdresse(text)) return false;
  try { liesAdresse(ohneVerdecktes(entschluesselt(String(text ?? '')))); return true; } catch { return false; }
}
export function istErlaubteAdresse(text) {
  try { pruefeAdresse(text); return true; } catch { return false; }
}
