// Eine ganze Ausgabe in einer einzigen Textdatei, für Chats, die weder Ordner noch ZIP lesen. Reine Logik.
import { T } from './sprache.mjs';
import { dateiabdruck } from './mitgabe.mjs';

const TEXTENDUNG = /\.(md|txt|csv|tsv|json|xml|html?|css|m?js|ts|py|sql|ya?ml|ini|log)$/i;
// Größere Textanhänge würden den Auftrag erdrücken. Sie kommen als eigene Datei mit.
const MAX_TEXTANHANG = 200 * 1024;

export function alsLesbar(d) {
  if (!TEXTENDUNG.test(d.name) || (d.anhang && d.daten.length > MAX_TEXTANHANG)) return null;
  try {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(d.daten);
    return text.includes('\0') ? null : text;
  } catch { return null; }
}

// dateien: [{ name, daten, anhang }] wie für Ordner und ZIP. anhang: vom Nutzer, nicht vom Cockpit geschrieben.
// vorsatz: steht vor jedem einzelnen Dateinamen, damit im Download-Ordner nichts mit älteren Ausgaben verwechselt wird. start: Name der Datei, mit der die KI beginnt.
// hat: Abdruck → Name von Dateien, die derselbe Chat schon bekommen hat. Sie gehen nicht noch einmal mit.
// Liefert { text, einzeln: [{ name, daten }] }. einzeln: Bilder und Anhänge, die daneben mitgegeben werden.
export function alsEineDatei(dateien, projekt, start, vorsatz = '', hat = new Map()) {
  const texte = [];
  const einzeln = [];
  const schonDa = [];
  const vergeben = new Set();
  for (const d of dateien) {
    const text = alsLesbar(d);
    if (text !== null) { texte.push({ name: d.name, text }); continue; }
    const da = hat.get(dateiabdruck(d.daten));
    if (da) { schonDa.push({ pfad: d.name, name: da }); continue; }
    const m = ((vorsatz && vorsatz + '__') + d.name.replace(/\//g, '__')).match(/^(.*?)(\.[^.]*)?$/s);
    let name = m[1] + (m[2] || '');
    for (let n = 2; vergeben.has(name.toLowerCase()); n++) name = m[1] + '_' + n + (m[2] || '');
    vergeben.add(name.toLowerCase());
    einzeln.push({ name, pfad: d.name, daten: d.daten, von: d.von });
  }
  // Die Kennung darf in keinem Inhalt vorkommen, sonst ließe sich eine Datei vortäuschen oder zerreißen.
  const kennung = T('trenner') + '-';
  let n = 1;
  while (texte.some((x) => x.text.includes(kennung + n) || x.name.includes(kennung + n)) || String(projekt).includes(kennung + n)) n++;
  const trenner = '===== ' + kennung + n;
  const anfang = texte.find((x) => x.name === start);
  const rest = texte.filter((x) => x !== anfang);
  const verzeichnis = [...(anfang ? [T('steht-ganz-am-anfang', start)] : []), ...rest.map((x) => T('in-diesem-text', x.name)), ...einzeln.map((x) => T('eigene-datei-muss', x.pfad, x.name)), ...schonDa.map((x) => T('hast-du-schon-im-chat', x.pfad, x.name))];
  const text = T('alle-dateien-in-einem-text', anfang ? anfang.text.trimEnd() + '\n\n' : '', projekt, trenner, einzeln.length ? (anfang && anfang.text.includes(T('datei-fehlt-satz')) ? T('bilder-und-andere-anhaenge').replace(' ' + T('datei-fehlt-satz'), '') : T('bilder-und-andere-anhaenge')) : '', verzeichnis.map((x, i) => (i + 1) + '. ' + x).join('\n'), rest.map((x) => trenner + T('anfang-marke') + x.name + ' =====\n' + x.text + (x.text.endsWith('\n') ? '' : '\n') + trenner + T('ende-marke') + x.name + ' =====\n').join('\n'));
  return { text, einzeln };
}
