// Passwortschutz mit der Verschlüsselung des Browsers (Web Crypto). Kein eigenes Verfahren.
// Ein Geheimnis besteht aus { schluessel, schluesseldaten }. Der Schlüssel lebt nur im Arbeitsspeicher und lässt sich nicht auslesen.
import { T } from './sprache.mjs';
export const MIN_PASSWORT = 12;
const DURCHLAEUFE = 600000;
const PROBE = 'Projekt-Cockpit';

const alsText64 = (b) => btoa(String.fromCharCode(...b));
const ausText64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const alsBytes = (x) => new TextEncoder().encode(x);

export const kannVerschluesseln = () => !!(globalThis.crypto && globalThis.crypto.subtle);

// Dasselbe Zeichen kann je nach Gerät verschieden zusammengesetzt sein, zum Beispiel „ä“ auf einem Apple-Gerät.
const glattesPasswort = (p) => String(p).normalize('NFC');

// Liefert den Grund, warum das Passwort nicht geht, oder einen leeren Text.
export function pruefePasswort(eins, zwei) {
  if ([...glattesPasswort(eins)].length < MIN_PASSWORT) return T('passwort-zu-kurz');
  return glattesPasswort(eins) === glattesPasswort(zwei) ? '' : T('passwoerter-ungleich');
}

async function leiteAb(passwort, salz, durchlaeufe) {
  const roh = await crypto.subtle.importKey('raw', alsBytes(glattesPasswort(passwort)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salz, iterations: durchlaeufe }, roh, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

// Der Name gehört zum verschlüsselten Inhalt. So fällt auf, wenn jemand Teile vertauscht.
export async function verschluessle(schluessel, name, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const inhalt = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: alsBytes(name) }, schluessel, bytes));
  const aus = new Uint8Array(12 + inhalt.length);
  aus.set(iv);
  aus.set(inhalt, 12);
  return aus;
}

// Bricht mit einem Fehler ab, wenn der Schlüssel nicht passt oder auch nur ein Zeichen verändert wurde.
export async function entschluessle(schluessel, name, bytes) {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12), additionalData: alsBytes(name) }, schluessel, bytes.subarray(12)));
}

export async function neuesGeheimnis(passwort) {
  const salz = crypto.getRandomValues(new Uint8Array(16));
  const schluessel = await leiteAb(passwort, salz, DURCHLAEUFE);
  return { schluessel, schluesseldaten: { verfahren: 'PBKDF2-SHA-256', durchlaeufe: DURCHLAEUFE, salz: alsText64(salz), inhalt: 'AES-GCM-256', probe: alsText64(await verschluessle(schluessel, 'probe', alsBytes(PROBE))) } };
}

// Liefert null, wenn diese Angaben nicht vom Cockpit stammen können.
function pruefeSchluesseldaten(s) {
  try {
    if (!s || s.verfahren !== 'PBKDF2-SHA-256' || s.inhalt !== 'AES-GCM-256' || !Number.isInteger(s.durchlaeufe) || s.durchlaeufe < 100000 || s.durchlaeufe > 2000000) return null;
    const x = { salz: ausText64(s.salz), probe: ausText64(s.probe) };
    return x.salz.length >= 16 && x.probe.length > 28 ? x : null;
  } catch { return null; }
}
export const sindSchluesseldaten = (s) => !!pruefeSchluesseldaten(s);

// Liefert das Geheimnis oder null, wenn das Passwort nicht stimmt.
export async function oeffneGeheimnis(passwort, schluesseldaten) {
  const x = pruefeSchluesseldaten(schluesseldaten);
  if (!x) return null;
  const schluessel = await leiteAb(passwort, x.salz, schluesseldaten.durchlaeufe);
  try { await entschluessle(schluessel, 'probe', x.probe); } catch { return null; }
  return { schluessel, schluesseldaten };
}

// Beide ohne Schutz oder beide mit demselben Schlüssel
export const gleicherSchutz = (a, b) => (a ? a.schluesseldaten.salz : '') === (b ? b.schluesseldaten.salz : '');
