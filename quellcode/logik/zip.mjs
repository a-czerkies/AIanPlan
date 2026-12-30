// ZIP lesen und schreiben, ohne fremde Bibliothek.
// Geschrieben wird ohne Verdichtung. Gelesen werden auch verdichtete Dateien.
import { T } from './sprache.mjs';

export class DateiFehler extends Error {}

const CRC_TAFEL = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TAFEL[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function schreibeZip(eintraege, datum = new Date()) {
  if (eintraege.length > 65000) throw new DateiFehler(T('zip-1'));
  const zeit = (datum.getHours() << 11) | (datum.getMinutes() << 5) | (datum.getSeconds() >> 1);
  const tag = (Math.max(0, datum.getFullYear() - 1980) << 9) | ((datum.getMonth() + 1) << 5) | datum.getDate();
  const namen = eintraege.map((e) => new TextEncoder().encode(e.name));
  const vorne = eintraege.reduce((s, e, i) => s + 30 + namen[i].length + e.daten.length, 0);
  const hinten = namen.reduce((s, n) => s + 46 + n.length, 0);
  if (vorne + hinten + 22 > 0xfffffff0) throw new DateiFehler(T('zip-2'));
  const aus = new Uint8Array(vorne + hinten + 22);
  const v = new DataView(aus.buffer);
  let p = 0;
  let q = vorne;
  eintraege.forEach((e, i) => {
    const n = namen[i];
    const crc = crc32(e.daten);
    const gemeinsam = (o) => {
      v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 4, 0, true);
      v.setUint16(o + 6, zeit, true); v.setUint16(o + 8, tag, true); v.setUint32(o + 10, crc, true);
      v.setUint32(o + 14, e.daten.length, true); v.setUint32(o + 18, e.daten.length, true);
      v.setUint16(o + 22, n.length, true);
    };
    v.setUint32(q, 0x02014b50, true); v.setUint16(q + 4, 20, true); gemeinsam(q + 6);
    v.setUint32(q + 42, p, true); aus.set(n, q + 46); q += 46 + n.length;
    v.setUint32(p, 0x04034b50, true); gemeinsam(p + 4);
    aus.set(n, p + 30); aus.set(e.daten, p + 30 + n.length); p += 30 + n.length + e.daten.length;
  });
  v.setUint32(q, 0x06054b50, true);
  v.setUint16(q + 8, eintraege.length, true); v.setUint16(q + 10, eintraege.length, true);
  v.setUint32(q + 12, hinten, true); v.setUint32(q + 16, vorne, true);
  return aus;
}

async function entpacke(bytes, groesse, name) {
  if (typeof DecompressionStream === 'undefined') throw new DateiFehler(T('zip-3'));
  const aus = new Uint8Array(groesse);
  let n = 0;
  try {
    const leser = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    for (;;) {
      const { done, value } = await leser.read();
      if (done) break;
      if (n + value.length > groesse) { await leser.cancel(); throw new Error('zu lang'); }
      aus.set(value, n);
      n += value.length;
    }
  } catch {
    throw new DateiFehler(T('zip-7', name));
  }
  if (n !== groesse) throw new DateiFehler(T('zip-8', name));
  return aus;
}

const kaputt = () => new DateiFehler(T('zip-4'));

// Liest nur, was im ZIP steht, und entpackt noch nichts. Liefert Name → Angaben für liesEintrag.
// Namen ohne UTF-8 stammen meist aus älteren Windows-Programmen. Deren Zeichen ab 128:
const CP850 = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿\u00ae¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµþÞÚÛÙýÝ¯´\u00ad±‗¾¶§÷¸°¨·¹³²■\u00a0';
function eintragsname(roh) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(roh); } catch { return [...roh].map((b) => (b < 128 ? String.fromCharCode(b) : CP850[b - 128])).join(''); }
}

export function inhaltsverzeichnis(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let ende = -1;
  for (let i = bytes.length - 22; i >= 0 && i >= bytes.length - 22 - 65535; i--) {
    if (v.getUint32(i, true) === 0x06054b50) { ende = i; break; }
  }
  if (ende < 0) throw kaputt();
  const zahl = v.getUint16(ende + 10, true);
  let q = v.getUint32(ende + 16, true);
  if (zahl === 0xffff || q === 0xffffffff) throw new DateiFehler(T('zip-5'));
  const eintraege = new Map();
  try {
    for (let i = 0; i < zahl; i++) {
      if (v.getUint32(q, true) !== 0x02014b50) throw kaputt();
      const n = v.getUint16(q + 28, true);
      const name = eintragsname(bytes.subarray(q + 46, q + 46 + n)).replace(/\\/g, '/');
      const e = { name, merker: v.getUint16(q + 8, true), art: v.getUint16(q + 10, true), crc: v.getUint32(q + 16, true), gepackt: v.getUint32(q + 20, true), groesse: v.getUint32(q + 24, true), start: v.getUint32(q + 42, true) };
      q += 46 + n + v.getUint16(q + 30, true) + v.getUint16(q + 32, true);
      if (name.endsWith('/')) continue;
      if (eintraege.has(name)) throw new DateiFehler(T('zip-9', name));
      eintraege.set(name, e);
    }
  } catch (e) {
    throw e instanceof DateiFehler ? e : kaputt();
  }
  return eintraege;
}

// Entpackt einen Eintrag. hoechstens: erlaubte Größe in Bytes.
export async function liesEintrag(bytes, { name, merker, art, crc, gepackt, groesse, start }, hoechstens = Infinity) {
  try {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (merker & 1) throw new DateiFehler(T('zip-6'));
    if (art !== 0 && art !== 8) throw new DateiFehler(T('zip-10', name));
    if (groesse > hoechstens) throw new DateiFehler(T('zip-11', name));
    if (v.getUint32(start, true) !== 0x04034b50) throw kaputt();
    const ab = start + 30 + v.getUint16(start + 26, true) + v.getUint16(start + 28, true);
    if (ab + gepackt > bytes.length) throw kaputt();
    const roh = bytes.subarray(ab, ab + gepackt);
    const inhalt = art === 8 ? await entpacke(roh, groesse, name) : roh.slice();
    if (inhalt.length !== groesse || crc32(inhalt) !== crc) throw new DateiFehler(T('zip-12', name));
    return inhalt;
  } catch (e) {
    throw e instanceof DateiFehler ? e : kaputt();
  }
}

// Entpackt alles. grenze(name) nennt die erlaubte Größe je Eintrag.
export async function liesZip(bytes, grenze = () => Infinity) {
  const dateien = new Map();
  for (const [name, e] of inhaltsverzeichnis(bytes)) dateien.set(name, await liesEintrag(bytes, e, grenze(name)));
  return dateien;
}
