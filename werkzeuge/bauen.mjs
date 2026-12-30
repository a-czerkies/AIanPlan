// Setzt den Quellcode zu einer HTML-Datei zusammen: node werkzeuge/bauen.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const wurzel = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const quelle = join(wurzel, 'quellcode');
const teile = [];
const fertig = new Set();
const namen = new Map();
// Was eine Datei aus einer anderen holt: [holt, Name, woher]. Fehlt es dort, bricht der Bau ab, sonst fiele es erst beim Klicken auf.
const geholt = [];

function nimm(pfad) {
  if (fertig.has(pfad)) return;
  fertig.add(pfad);
  const kurz = relative(quelle, pfad).replace(/\\/g, '/');
  let code = readFileSync(pfad, 'utf8').replace(/\r\n/g, '\n');
  code = code.replace(/^import \{[^}]*\} from '([^']+)';\n/gm, (alles, woher) => {
    if (!woher.startsWith('.')) throw new Error(kurz + ': fremde Bibliothek „' + woher + '“ ist nicht erlaubt');
    if (/ as /.test(alles)) throw new Error(kurz + ': Umbenennen beim Import geht nicht');
    for (const n of alles.match(/\{([^}]*)\}/)[1].split(',')) if (n.trim()) geholt.push([kurz, n.trim(), relative(quelle, resolve(dirname(pfad), woher)).replace(/\\/g, '/')]);
    nimm(resolve(dirname(pfad), woher));
    return '';
  });
  code = code.replace(/^export (?=(async |function|class|const))/gm, '');
  if (/^(import|export)\b/m.test(code)) throw new Error(kurz + ': Import oder Export nicht verstanden');
  for (const [, name] of code.matchAll(/^(?:async )?(?:function\*?|class|const|let|var) +(\w+)/gm)) {
    if (namen.has(name)) throw new Error('„' + name + '“ gibt es in ' + namen.get(name) + ' und ' + kurz);
    namen.set(name, kurz);
  }
  teile.push('// ' + kurz + '\n' + code.trim() + '\n');
}

nimm(join(quelle, 'start.mjs'));
for (const [wer, name, woher] of geholt) if (!namen.has(name) || namen.get(name) !== woher) throw new Error(wer + ' holt „' + name + '“ aus ' + woher + ', dort gibt es das nicht');
const skript = "\n'use strict';\n(() => {\n" + teile.join('\n') + '})();\n';
new vm.Script(skript);
// Der Inhalt wird auch schmal, wenn rechts die Hilfe offen ist. Jede Regel für schmale Fenster gilt deshalb ebenso für schmale Bereiche.
const fuerBereiche = (css) => css.replace(/@media (\(max-width: \d+px\)) (\{(?:[^{}]*\{[^{}]*\})*[^{}]*\})/g, (alles, breite, regeln) => alles + '\n@container seite ' + breite + ' ' + regeln);
// Maße ab 4 Punkten wachsen mit der Schriftgröße. Dünne Linien und die Grenzen für schmale Fenster bleiben, die Grenzen für Bereiche wachsen mit.
const mitwachsend = (css) => css.split('\n').map((z) => { const m = z.match(/^@media \([^)]*\)/); const kopf = m ? m[0] : ''; return kopf + z.slice(kopf.length).replace(/(?<![\w#.-])(\d*\.?\d+)px/g, (x, n) => (Number(n) < 4 ? x : Number(n) / 16 + 'rem')); }).join('\n');
const stil = mitwachsend(fuerBereiche('\n' + readFileSync(join(quelle, 'anzeige/stil.css'), 'utf8').replace(/\r\n/g, '\n')));
// Handbuch und Kurzanleitung stehen als reiner Text in der Seite. Kommentare werden zu {{…}}, damit HTML sie nicht falsch liest.
const alsText = (datei) => { const t = readFileSync(join(wurzel, datei), 'utf8').replace(/\r\n/g, '\n').replace(/<!-- (.*?) -->/g, '{{$1}}'); if (/<\/?script|<!--/i.test(t)) throw new Error(datei + ' enthält etwas, das die Seite zerstören würde'); return t; };
if (/<\/script|<!--/i.test(skript) || /<\/style/i.test(stil)) throw new Error('Der Code enthält ein HTML-Ende, das die Seite zerstören würde');

const summe = (x) => "'sha256-" + createHash('sha256').update(x, 'utf8').digest('base64') + "'";
const schutz = "default-src 'none'; script-src " + summe(skript) + '; style-src ' + summe(stil) + "; img-src blob: data:; connect-src 'none'; base-uri 'none'; form-action 'none'";
const lizenz = readFileSync(join(wurzel, 'LICENSE'), 'utf8').replace(/\r\n/g, '\n').trim();
if (/--/.test(lizenz)) throw new Error('LICENSE enthält „--“, das beendet den Kommentar');
const html = readFileSync(join(quelle, 'seite.html'), 'utf8').replace(/\r\n/g, '\n')
  // Der Lizenztext steht als Kommentar gleich nach der ersten Zeile. Er liegt vor Skript und Stil und ändert deshalb keine Prüfsumme.
  .replace('<!DOCTYPE html>\n', () => '<!DOCTYPE html>\n<!--\n' + lizenz + '\n-->\n').replace('{{SCHUTZ}}', () => schutz).replace('{{STIL}}', () => stil).replace('{{HANDBUCH}}', () => alsText('HANDBUCH.md')).replace('{{KURZ}}', () => alsText('KURZANLEITUNG.md')).replace('{{MANUAL}}', () => alsText('MANUAL.md')).replace('{{QUICK}}', () => alsText('QUICKSTART.md')).replace('{{SKRIPT}}', () => skript);

const ziel = process.argv[2] ? resolve(process.argv[2]) : join(wurzel, '1_AIanPlan_HTML/AIanPlan.html');
mkdirSync(dirname(ziel), { recursive: true });
writeFileSync(ziel, html);
console.log('Gebaut: ' + relative(wurzel, ziel) + ', ' + Math.round(html.length / 1024) + ' KB aus ' + fertig.size + ' Dateien');
