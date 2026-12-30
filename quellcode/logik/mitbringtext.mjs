// Was die gebaute Anwendung mitbringt, als Text für die KI. Der Abschnitt steht nur in vorlagen/Mitbringen.md. In die Prompts kommen nur feste Texte der App.
// Bei Projekten aus früheren Versionen, bei „Projektmanagement“ und ohne KI ist jeder Text hier leer. Dann ändert sich an keinem Prompt ein Zeichen.
import { T } from './sprache.mjs';
import { zusatzMit } from './eintraege.mjs';
import { giltMitbringen, mitgebracht, zumSchluss } from './mitbringen.mjs';
import { etappenVon, istEingeschoben } from './plan.mjs';
import { vorlage } from './vorlagen_paket.mjs';

// Nur Kommas: „Hell und Dunkel“ trägt sein „und“ schon im Namen.
const aufzaehlen = (l) => l.join(', ');
const NAMEN = { hilfe: 'mitbringen-hilfe', ablauf: 'mitbringen-ablauf', fuehrung: 'mitbringen-fuehrung', zweisprachig: 'mitbringen-zweisprachig' };
const TESTS = { hilfe: 'mitbringt-test-hilfe', ablauf: 'mitbringt-test-ablauf', fuehrung: 'mitbringt-test-fuehrung', zweisprachig: 'mitbringt-test-zweisprachig' };
const namenVon = (werte) => werte.map((w) => T(NAMEN[w]));
const immerNamen = () => [T('mitbringt-barrierefrei'), T('mitbringt-hell-dunkel'), T('mitbringt-vollbild')];
// Was vom ersten Tag an gilt
const vonAnfang = (daten) => [...immerNamen(), ...namenVon(mitgebracht(daten).filter((x) => x === 'zweisprachig'))];

// Die kleinen Knöpfe am Rand
function knoepfe(daten) {
  const hat = (x) => mitgebracht(daten).includes(x);
  return [T('mitbringt-hell-dunkel'), T('mitbringt-vollbild'), ...(hat('hilfe') ? [T('mitbringt-knopf-hilfe')] : hat('ablauf') ? [T('mitbringt-knopf-ablauf')] : []), ...(hat('fuehrung') ? [T('mitbringen-fuehrung')] : []), ...(hat('zweisprachig') ? [T('mitbringt-knopf-sprache')] : [])];
}

// Der ganze Abschnitt für VORGABEN.md. Nur was gewählt ist, steht darin.
export function mitbringAbschnitt(daten) {
  if (!giltMitbringen(daten)) return '';
  const da = mitgebracht(daten);
  const hat = (x) => da.includes(x);
  const schluss = zumSchluss(daten).length > 0;
  const gilt = { zweisprachig: hat('zweisprachig'), schluss, kein_schluss: !schluss, hilfe: hat('hilfe'), ablauf_mit_hilfe: hat('ablauf') && hat('hilfe'), ablauf_ohne_hilfe: hat('ablauf') && !hat('hilfe'), fuehrung: hat('fuehrung'), anpassen: da.length > 0 };
  return vorlage('VORLAGE_MITBRINGEN').split('\n').flatMap((z) => { const m = z.match(/^\{\{wenn_(\w+)\}\}/); return !m ? [z] : gilt[m[1]] ? [z.slice(m[0].length)] : []; }).join('\n')
    .replace('{{Anpassen}}', () => aufzaehlen(namenVon(da))).replace('{{Knoepfe}}', () => aufzaehlen(knoepfe(daten))).replace(/\n{3,}/g, '\n\n').trim();
}
// Für Menschen: eine Zeile ohne Anweisungen
export const mitbringzeile = (daten) => (giltMitbringen(daten) ? T('mitbringt-doku', [...immerNamen(), ...namenVon(mitgebracht(daten))].join(', ')) : '');

// Ist das die letzte geplante Etappe, und ist sie noch nicht gebaut? Eingeschobene Etappen für Verbesserungen und Fehler zählen nicht.
// War das Ganze schon einmal abgenommen, gibt es Hilfe, Ablauf und den Rest schon. Eine Etappe, die danach dazukommt, passt sie nur an.
export function istLetzteZuBauen(daten, etappe) {
  if (!etappe || !giltMitbringen(daten) || daten.PROJEKT[0].zuletzt_abgenommen_am || zusatzMit(daten, etappe.eintrag_id).gebaut_am) return false;
  const geplant = etappenVon(daten).filter((e) => !istEingeschoben(daten, e) && !['verbesserungen', 'fehler'].includes(zusatzMit(daten, e.eintrag_id).herkunft));
  return geplant[geplant.length - 1] === etappe;
}
// Die Zeilen der letzten Etappe aus dem Abschnitt
const schlusszeilen = (daten) => { const namen = namenVon(zumSchluss(daten)); return mitbringAbschnitt(daten).split('\n').filter((z) => namen.some((n) => z.startsWith('- **' + n + ':**'))).join('\n'); };

// Für jeden Prompt zum Weiterbauen: kurz, dass alles auch für Neues gilt. Vor der letzten Etappe steht, was jetzt gebaut wird. etappen: was in dieser Runde dran ist
export function mitbringhinweis(daten, etappen = []) {
  if (!giltMitbringen(daten)) return '';
  const schluss = zumSchluss(daten);
  const immer = T('mitbringt-gilt', aufzaehlen(vonAnfang(daten)));
  if (!etappen.some((e) => istLetzteZuBauen(daten, e))) return '\n\n' + immer + (schluss.length ? ' ' + T('mitbringt-anpassen', aufzaehlen(namenVon(schluss))) : '');
  return '\n\n' + immer + '\n\n' + T(etappen.length > 1 ? 'mitbringt-in-der-letzten' : 'mitbringt-ist-die-letzte') + ' ' + (schluss.length ? T('mitbringt-jetzt-bauen', schlusszeilen(daten)) + '\n\n' + T('mitbringt-danach-pruefen') : T('mitbringt-nur-pruefen'));
}
// Für die Gesamtausgabe. Dort steht der Abschnitt schon, es fehlt nur der Hinweis, dass er jetzt dran ist.
export function mitbringauftrag(daten, etappen) {
  if (!etappen.some((e) => istLetzteZuBauen(daten, e))) return '';
  const schluss = zumSchluss(daten);
  return ' ' + T(etappen.length > 1 ? 'mitbringt-in-der-letzten' : 'mitbringt-ist-die-letzte') + ' ' + (schluss.length ? T('mitbringt-auftrag-bauen', aufzaehlen(namenVon(schluss))) : T('mitbringt-nur-pruefen'));
}
// Für den Plan
export function mitbringplan(daten) {
  if (!giltMitbringen(daten)) return '';
  const schluss = zumSchluss(daten);
  return T('mitbringt-plan') + ' ' + (schluss.length ? T('mitbringt-plan-schluss', aufzaehlen(namenVon(schluss))) : T('mitbringt-plan-ohne'));
}
export const mitbringentwurf = (daten) => (giltMitbringen(daten) ? T('mitbringt-entwurf', aufzaehlen(knoepfe(daten))) : '');
// Tests für den Nutzer in der letzten Etappe: je Gewähltem einer, dazu einer für Hell und Dunkel
export function mitbringtests(daten, etappen) {
  if (!etappen.some((e) => istLetzteZuBauen(daten, e))) return '';
  return [T('mitbringt-tests'), ...mitgebracht(daten).map((w) => '  - ' + T(NAMEN[w]) + ': ' + T(TESTS[w])), '  - ' + T('mitbringt-hell-dunkel') + ': ' + T('mitbringt-test-hell-dunkel'), T('mitbringt-tests-selbst')].join('\n') + '\n';
}
// Für die Zweitprüfung. nr: Nummer des Punkts in der Liste
export const mitbringpruefpunkt = (daten, nr) => (giltMitbringen(daten) ? '\n' + T('mitbringt-pruefpunkt', nr, [...immerNamen(), ...namenVon(mitgebracht(daten))].join(', ')) : '');
