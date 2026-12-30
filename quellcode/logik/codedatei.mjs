// Gibt ein KI-Chat Code statt einer Datei aus, macht die App daraus eine Datei. Der Code wird nur gelesen und gespeichert, nie angezeigt oder ausgeführt.
import { alsAnwendungsname } from './pruefung.mjs';
import { letzteFassung } from './bauprompt.mjs';

const ANFANG = [/^[ \t]*(?:<!doctype\s+html|<html[\s>])/im, /<!doctype\s+html|<html[\s>]/i];
const BERICHT = /COCKPIT-(?:ETAPPENBERICHT|STAGE-REPORT|AENDERUNGSPRUEFUNG|ÄNDERUNGSPRÜFUNG|CHANGE-CHECK|TESTBERICHT|TEST-REPORT)\b/i;
const letzte = (text, muster) => [...text.matchAll(muster)].reduce((_, x) => x.index, -1);

// Liefert { art, code }. art: leer, gut, abgeschnitten (das Ende fehlt), bericht oder anderes
export function liesCode(roh) {
  const text = String(roh || '');
  if (!text.trim()) return { art: 'leer' };
  const treffer = ANFANG.map((m) => m.exec(text)).find(Boolean);
  if (!treffer) return { art: BERICHT.test(text) ? 'bericht' : 'anderes' };
  let von = treffer.index;
  // Kommentare direkt vor der ersten Zeile gehören zum Code.
  const davor = /(?:<!-{2}(?:(?!-{2}>)[\s\S])*-{2}>\s*)+$/.exec(text.slice(0, von));
  if (davor) von = davor.index;
  const rest = text.slice(von);
  // Das Ende zählt nur, wenn es nicht mitten im Programm steht. Schließt danach der Kasten, ist alles Weitere Text der KI.
  const enden = [...rest.matchAll(/<\/html\s*>/gi)].map((x) => x.index + x[0].length).filter((bis) => { const code = rest.slice(0, bis); return letzte(code, /<script[\s>]/gi) <= letzte(code, /<\/script\s*>/gi); });
  if (!enden.length) return { art: 'abgeschnitten' };
  const bis = enden.find((x) => /^(?:\s|<!-{2}(?:(?!-{2}>)[\s\S])*-{2}>)*\n[ \t]*`{3,}[ \t]*(?:\r?\n|$)/.test(rest.slice(x))) ?? enden.at(-1);
  return { art: 'gut', code: rest.slice(0, bis) };
}

// Steht im Feld für den Bericht nur der Code der Anwendung?
export const istNurCode = (roh) => ANFANG[1].test(String(roh || '')) && !BERICHT.test(String(roh));

export function codedateiname(daten) {
  const version = letzteFassung(daten);
  return alsAnwendungsname(daten.PROJEKT[0].name) + (version ? '_' + version : '') + '.html';
}
