// Die Prompts bei „Projektmanagement“: Stand holen, Neues abgleichen und Plan vorschlagen. Reine Logik.
import { N, T, W, sprache } from './sprache.mjs';
import { eintragMit, zusatzMit } from './eintraege.mjs';
import { heuteTag } from './heute.mjs';
import { jetztDu } from './bauprompt.mjs';
import { neueKennung, textVon, vorgabenListe, zeitstempel } from './projekt.mjs';
import { zuletztAbgeglichen } from './pmweg.mjs';
import { standMitKennungen, tagFuerKi } from './pmstand.mjs';
import { pmVorlage } from './vorlagen_pm.mjs';
import { teilstaendeText } from './teilstandtext.mjs';
import { andereVorlage, beendeSuche, suchwerte, wegVonAbgleich } from './unterlagensuche.mjs';

// Eindeutig je Projekt, über alles, was eine Nummer bekommt
export function pmNummer(daten, jetzt = new Date()) {
  const tag = heuteTag(jetzt);
  const alle = [...daten.PRUEFUNG.map((z) => z.export_nr), ...daten.ABGLEICH.map((z) => z.nummer), ...daten.RUNDE.filter((r) => r.art === 'plan').map((r) => (r.abdruck || {}).export)];
  const hoechste = Math.max(0, ...alle.map((x) => /^(\d{4}-\d\d-\d\d)-(\d+)$/.exec(String(x || ''))).filter((m) => m && m[1] === tag).map((m) => +m[2]));
  return tag + '-' + String(hoechste + 1).padStart(2, '0');
}
const grundwerte = (daten, nummer, jetzt, danach) => { const p = daten.PROJEKT[0]; const oder = (x) => String(x || '').trim() || T('nicht-angegeben'); return { Projektname: String(p.name).replace(/\s+/g, ' '), Exportnummer: nummer, Heute: tagFuerKi(heuteTag(jetzt)), Vorname: oder(p.ich_vorname), Nachname: oder(p.ich_nachname), Kuerzel: String(p.ich_kuerzel || '').trim() || W('keins'), JetztDu: jetztDu(danach) }; };
const vorgabenText = (daten) => vorgabenListe(daten).map(({ eintrag }) => '### ' + N(eintrag) + '\n' + (textVon(daten, eintrag.eintrag_id).trim() || T('leer-klammer'))).join('\n\n');

// Im Hauptprojekt steht der Stand der Teilprojekte unter dem eigenen, mit eigener Überschrift. Ohne eingelesenen Stand bleibt der Text, wie er ist.
const mitTeilstaenden = (daten, text, wohin) => [text, teilstaendeText(daten, '###', wohin)].filter(Boolean).join('\n\n');

// Woher die KI die Unterlagen bekommt. Beim Weg „haengt“ bleiben Vorlage und Werte, wie sie sind.
const woher = (art, weg, mehr) => (weg === 'haengt' ? [{}] : [suchwerte(art, weg, mehr), andereVorlage(art, weg)]);
export function promptStand(daten, nummer, jetzt = new Date(), weg = 'haengt', mehr = {}) {
  const [werte, anders] = woher('stand', weg, mehr);
  return { text: pmVorlage('STAND', { ...grundwerte(daten, nummer, jetzt, T('danach-stand')), Vorgaben: vorgabenText(daten), ...werte }, anders), kennungen: null };
}
export function promptAbgleich(daten, nummer, jetzt = new Date(), terminId = null, weg = 'haengt', mehr = {}) {
  const [werte, anders] = woher('neues', weg, mehr);
  const { text, kennungen } = standMitKennungen(daten, jetzt);
  const zuletzt = zuletztAbgeglichen(daten);
  const termin = eintragMit(daten, terminId);
  return { text: pmVorlage('ABGLEICH', { ...grundwerte(daten, nummer, jetzt, T('danach-abgleich')), Zuletzt: zuletzt ? tagFuerKi(heuteTag(new Date(zuletzt))) : T('noch-nie'), Termin: termin ? T('es-geht-um-den-termin', N(termin), tagFuerKi(zusatzMit(daten, terminId).datum)) + '\n' : '', Stand: mitTeilstaenden(daten, text, T('teilstaende-fragen')), ...werte }, anders), kennungen };
}
export function promptPmPlan(daten, nummer, jetzt = new Date()) {
  const { text, kennungen } = standMitKennungen(daten, jetzt);
  return { text: pmVorlage('PLAN', { ...grundwerte(daten, nummer, jetzt, T('danach-plan')), Stand: mitTeilstaenden(daten, text, T('teilstaende-einwaende')) }), kennungen };
}
export const dateinamePm = (art) => (sprache() === 'en' ? { stand: 'Gather_project_state.md', neues: 'Compare_new_documents.md', plan: 'Suggest_plan.md' } : { stand: 'Stand_holen.md', neues: 'Neues_abgleichen.md', plan: 'Plan_vorschlagen.md' })[art];

// Merkt sich, dass der Prompt hinausging. Ohne Änderung am Stand bleibt es bei derselben Nummer, damit „Noch einmal kopieren“ dasselbe liefert.
export const wartenderAbgleich = (daten, art, terminId = undefined, passt = () => true) => daten.ABGLEICH.filter((a) => a.art === art && passt(a) && a.ausgegeben_am && !a.eingelesen_am && (terminId === undefined || (a.termin_id || null) === (terminId || null))).sort((a, b) => (a.ausgegeben_am < b.ausgegeben_am ? 1 : -1))[0] || null;
export function gibAbgleichAus(daten, art, { termin_id = null, jetzt = new Date(), weg = 'haengt', pfad = '', angaben = null, abgleich: begonnen = null } = {}) {
  // Der Pfad steht nur im Prompt, nirgends in den Daten.
  const suche = begonnen ? begonnen.suche : weg === 'haengt' ? null : { weg, ...(angaben || {}) };
  const mehr = { pfad, suche };
  const baue = (nummer) => (art === 'stand' ? promptStand(daten, nummer, jetzt, weg, mehr) : promptAbgleich(daten, nummer, jetzt, termin_id, weg, mehr));
  const gleicheSuche = (a) => { const { quellen, ...s } = a.suche || {}; return JSON.stringify(s) === JSON.stringify(suche || {}); };
  const da = begonnen || wartenderAbgleich(daten, art, termin_id, (a) => wegVonAbgleich(a) === weg && gleicheSuche(a));
  const wann = zeitstempel(jetzt);
  // Wer einen anderen Weg nimmt, beendet damit eine begonnene Suche.
  if (!begonnen) for (const a of daten.ABGLEICH) if (a.art === art && wegVonAbgleich(a) === 'schritt' && !a.ausgegeben_am && !a.eingelesen_am) beendeSuche(a, wann);
  if (da) {
    const neu = baue(da.nummer);
    if (begonnen) da.kennungen = neu.kennungen;
    if (JSON.stringify(neu.kennungen) === JSON.stringify(da.kennungen ?? null)) { da.ausgegeben_am = wann; return { ...neu, abgleich: da }; }
  }
  const nummer = pmNummer(daten, jetzt);
  const x = baue(nummer);
  const abgleich = { abgleich_id: neueKennung(), projekt_id: daten.PROJEKT[0].projekt_id, termin_id: termin_id || null, art, nummer, ausgegeben_am: wann, eingelesen_am: null, kennungen: x.kennungen, antwort_roh: null, unterlagen: null, nicht_erkannt: null, unveraendert: null, suche };
  daten.ABGLEICH.push(abgleich);
  daten.PROJEKT[0].geaendert_am = wann;
  return { ...x, abgleich };
}
