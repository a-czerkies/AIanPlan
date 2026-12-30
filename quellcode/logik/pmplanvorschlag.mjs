// Der Plan, den die KI bei „Projektmanagement“ vorschlägt: Prompt ausgeben, Antwort lesen, vergleichen, freigeben. Reine Logik.
// Bis zur Freigabe liegt die Antwort in der Runde, und am Plan ändert sich nichts.
import { T } from './sprache.mjs';
import { liesPlan } from './austausch.mjs';
import { eintragMit, neuerEintrag, setzeFeld, zusatzMit } from './eintraege.mjs';
import { neueKennung, zeitstempel } from './projekt.mjs';
import { etappenVon, neueReihe, planfrage, setzeReihe } from './plan.mjs';
import { istZu, laufendePm } from './pmplan.mjs';
import { antwortzeilen, datumsfeldAus, istEigenerPrompt } from './pmformat.mjs';
import { pmNummer, promptPmPlan } from './pmprompts.mjs';
import { gibPmPlanFrei } from './pmvorschlag.mjs';
import { merkeAntwort } from './verlauf.mjs';

const pmWort = (x) => String(x || '').normalize('NFC').toLocaleLowerCase('de').replace(/\s+/g, ' ').trim();
const ohneZahl = (x) => String(x || '').replace(/^\s*\d+\s*[.)]\s+/, '').trim();
const planrunden = (daten) => daten.RUNDE.filter((r) => r.art === 'plan' && r.ausgegeben_am).sort((a, b) => a.nummer - b.nummer);
export const offenePmRunde = (daten) => planrunden(daten).filter((r) => !r.eingespielt_am).pop() || null;
export const planDa = (daten) => { const r = offenePmRunde(daten); return r && r.antwort_roh ? r : null; };

export function gibPmPlanAus(daten, jetzt = new Date()) {
  const wann = zeitstempel(jetzt);
  const da = offenePmRunde(daten);
  if (da && !da.antwort_roh && da.abdruck) { const x = promptPmPlan(daten, da.abdruck.export, jetzt); if (x.text === da.prompt) { da.ausgegeben_am = wann; return { text: x.text, runde: da }; } }
  const nummer = pmNummer(daten, jetzt);
  const { text, kennungen } = promptPmPlan(daten, nummer, jetzt);
  const runde = { runde_id: neueKennung(), projekt_id: daten.PROJEKT[0].projekt_id, etappe_id: null, art: 'plan', nummer: Math.max(0, ...planrunden(daten).map((r) => r.nummer)) + 1, gruppe_id: null, ordnung: false, nicht_dabei: null, ausgegeben_am: wann, eingespielt_am: null, stand: null, version: null, ki_name: null, ausgegeben: null, abdruck: { export: nummer, kennungen }, prompt: text, antwort_roh: null, meldungen: null };
  daten.RUNDE.push(runde);
  daten.PROJEKT[0].geaendert_am = wann;
  return { text, runde };
}

// „Zeitraum“ und „Gehört dazu“ kennt der Leser für „Anwendung bauen“ nicht. Sie stehen dann im Text der Etappe und kommen hier wieder heraus.
const ZEITRAUM = /^(zeitraum|time ?span|period|time frame)\b/i;
const DAZU = /^(gehört dazu|gehoert dazu|belongs to it|belongs here|belongs|includes|included)\b/i;
// Die englische Vorlage hat eigene Überschriften. Der vorhandene Leser kennt nur einen Teil davon.
const KOPFWORT = [[/^stage\b(?=\s*(\d+)?\s*[:.–—-])/i, 'Etappe'], [/^(content|contents)$/i, 'Inhalt'], [/^(finished|done|complete|completed) when$/i, 'Fertig, wenn'], [/^(summary|closing|conclusion)$/i, 'Abschluss'], [/^objections$/i, 'Einwände'], [/^questions$/i, 'Fragen'], [/^stages$/i, 'Etappen']];
const deutscherKopf = (z) => { const m = /^(\s*#+\s*|\s*\*\*\s*)(.*?)([\s*:]*)$/.exec(z); if (!m) return z; for (const [r, w] of KOPFWORT) if (r.test(m[2])) return m[1] + m[2].replace(r, w) + m[3]; return z; };
export function liesSteuerplan(roh, heute = new Date()) {
  const { art, zeilen, ende, folgt } = antwortzeilen(roh);
  const englisch = /COCKPIT-MANAGEMENT-PLAN|END OF THE PLAN/i.test(roh);
  const g = liesPlan('# COCKPIT-PLAN 1\n' + zeilen.filter((z) => !/^[\s>*-]*Export(nummer| number)?\**\s*:/i.test(z)).map((z) => (englisch ? deutscherKopf(z) : z)).join('\n') + (englisch ? '\nEND OF THE PLAN' : ''));
  const m = zeilen.map((z) => /^[\s>*-]*Export(?:nummer| number)?\**\s*:\s*\**\s*([\w-]+)/i.exec(z)).find(Boolean);
  const etappen = g.etappen.map((e) => {
    const x = { name: e.name.trim(), von: null, bis: null, dazu: [] };
    const trenne = (text) => {
      let teil = '';
      return String(text).split('\n').filter((z) => {
        const kopf = /^\s*(#+|\*\*)/.test(z) || /:\s*$/.test(z) || DAZU.test(z.trim()) || ZEITRAUM.test(z.trim());
        const wort = z.replace(/^[\s#*_]+|[\s*_:]+$/g, '');
        if (kopf && (ZEITRAUM.test(wort) || DAZU.test(wort))) teil = ZEITRAUM.test(wort) ? 'zeit' : 'dazu'; else if (/^\s*#/.test(z)) teil = '';
        if (!teil) return true;
        if (teil === 'dazu') { x.dazu.push(...(z.toUpperCase().match(/\b[A-Z]\d+\b/g) || [])); return false; }
        // Die Überschrift „Inhalt“ ist hier schon weg. Der erste Satz ohne „Von“ und „Bis“ gehört zum Inhalt.
        let zeit = kopf || !z.trim();
        for (const y of z.replace(ZEITRAUM, '').split('|')) { const t = /^[\s>*-]*(Von|Bis|From|Until|To)\s*\**\s*:\s*\**\s*(.*)$/i.exec(y); if (t) { x[/^(von|from)$/i.test(t[1]) ? 'von' : 'bis'] = datumsfeldAus(t[2], heute).tag; zeit = true; } }
        if (!zeit) teil = '';
        return !zeit;
      }).join('\n').trim();
    };
    x.inhalt = trenne(e.inhalt);
    x.fertig = trenne(e.fertig);
    return x;
  }).filter((x) => x.name);
  return { art, export: m ? m[1] : '', ende, folgt, etappen, einwand: g.einwand, zahl: g.zahl, unklar: g.unklar };
}

// Was sich ändern würde. Abgeschlossene Etappen bleiben, bei laufenden wird nur Fehlendes ergänzt.
export function deutePmPlan(daten, runde, heute = new Date()) {
  const g = liesSteuerplan(runde.antwort_roh, heute);
  const da = etappenVon(daten);
  const laufend = new Set(laufendePm(daten).map((e) => e.eintrag_id));
  const kennungen = (runde.abdruck || {}).kennungen || {};
  const vergeben = new Set();
  const unbekannt = [];
  const gesehen = new Set();
  const alleMitZahl = g.etappen.length > 0 && g.etappen.every((q) => ohneZahl(q.name) !== q.name);
  const zeilen = [];
  for (const q of g.etappen) {
    const e = da.find((x) => pmWort(x.titel) === pmWort(q.name)) || da.find((x) => pmWort(x.titel) === pmWort(ohneZahl(q.name)));
    const name = e ? e.titel : alleMitZahl ? ohneZahl(q.name) : q.name;
    if (gesehen.has(pmWort(name))) { zeilen.push({ art: 'Doppelt', name, text: T('steht-zweimal-in-der'), dazu: [] }); continue; }
    gesehen.add(pmWort(name));
    const dazu = [];
    for (const k of q.dazu) {
      const x = kennungen[k] && eintragMit(daten, kennungen[k].id);
      if (!x || !['termin', 'aufgabe', 'aenderung', 'test'].includes(x.art) || x.ablage !== 'aktiv') { if (!kennungen[k]) unbekannt.push(k); continue; }
      if (!vergeben.has(x.eintrag_id)) { vergeben.add(x.eintrag_id); dazu.push(x.eintrag_id); }
    }
    const verkehrt = q.von && q.bis && q.von > q.bis;
    const neu = { inhalt: q.inhalt || null, fertig_wenn: q.fertig || null, von_am: verkehrt ? null : q.von, bis_am: verkehrt ? null : q.bis };
    if (!e) { zeilen.push({ art: 'Neu', name, neu, dazu, text: '' }); continue; }
    const z = zusatzMit(daten, e.eintrag_id);
    if (istZu(daten, e)) { zeilen.push({ art: 'Bleibt', name, id: e.eintrag_id, neu: {}, dazu: [], text: T('ist-abgeschlossen-bleibt') }); continue; }
    const nurLeeres = laufend.has(e.eintrag_id);
    const anders = Object.fromEntries(Object.entries(neu).filter(([f, w]) => w && (nurLeeres ? !z[f] : pmWort(w) !== pmWort(z[f]))));
    const wechsel = dazu.filter((id) => zusatzMit(daten, id).etappe_id !== e.eintrag_id && (!nurLeeres || !zusatzMit(daten, id).etappe_id));
    zeilen.push({ art: Object.keys(anders).length || wechsel.length ? 'Geändert' : nurLeeres ? 'Bleibt' : 'Gleich', name, id: e.eintrag_id, neu: anders, dazu: wechsel, text: nurLeeres ? T('laeuft-gerade') : '' });
  }
  const ohne = da.filter((e) => !gesehen.has(pmWort(e.titel))).length;
  if (ohne && g.etappen.length) zeilen.push({ art: 'Bleibt', name: ohne + (ohne === 1 ? T('weitere-etappe') : T('weitere-etappen')), text: T('stehen-nicht-in-der'), dazu: [] });
  const fragenDa = new Set(daten.RUECKFRAGE.filter((f) => f.herkunft === 'plan').map((f) => pmWort(f.text)));
  const fragen = g.einwand.filter((f) => f.titel && !fragenDa.has(pmWort(f.titel)) && fragenDa.add(pmWort(f.titel)));
  const hinweise = [g.zahl && g.zahl !== g.etappen.length ? T('die-ki-nennt-etappen', g.zahl, g.etappen.length) : '', unbekannt.length ? T('diese-kennungen-gibt-es-nicht', [...new Set(unbekannt)].join(', ')) : '',
    g.unklar.length ? T('nicht-zugeordnet-und-nicht', g.unklar.slice(0, 5).map((x) => T('zeichen', x.slice(0, 80))).join(', '), g.unklar.length > 5 ? T('und-weitere-zeilen', g.unklar.length - 5) : '') : ''].filter(Boolean);
  return { zahl: g.etappen.length, zeilen, fragen, hinweise };
}
// Welche Nummer jede Zeile nach dem Übernehmen hat
export function pmVorschaunummern(daten, zeilen) {
  const zu = (z) => (z.id ? eintragMit(daten, z.id) : z);
  const reihe = neueReihe(daten, zeilen.filter((z) => z.neu && z.art !== 'Bleibt').map(zu));
  return new Map(zeilen.filter((z) => z.neu).map((z) => [z, reihe.indexOf(zu(z)) + 1]));
}

export function pruefePmPlan(daten, roh) {
  if (!String(roh || '').trim()) return { fehler: 'leer' };
  if (istEigenerPrompt(roh)) return { fehler: 'eigen' };
  const g = liesSteuerplan(roh);
  if (g.art && g.art !== 'plan') return { fehler: 'keinplan' };
  if (!g.etappen.length && !g.einwand.length) return { fehler: 'unbekannt' };
  const alle = planrunden(daten);
  const runde = g.export ? alle.find((r) => (r.abdruck || {}).export === g.export) : offenePmRunde(daten);
  if (!runde) return { fehler: g.export ? 'fremd' : 'unbekannt' };
  if (runde.eingespielt_am) return { fehler: 'schon' };
  return { runde, ...(g.ende ? {} : { fehler: 'offen' }) };
}
// Die Fragen stehen sofort im Projekt. Ohne Etappe ist die Antwort damit verbraucht.
export function liesPmPlanEin(daten, runde, roh, jetzt = zeitstempel()) {
  runde.antwort_roh = roh;
  const q = deutePmPlan(daten, runde);
  q.fragen.forEach((f) => daten.RUECKFRAGE.push(planfrage(f)));
  if (!q.zahl) runde.eingespielt_am = jetzt;
  daten.PROJEKT[0].geaendert_am = jetzt;
  return q;
}
export function nimmPmPlan(daten, jetzt = zeitstempel()) {
  const runde = planDa(daten);
  if (!runde) return null;
  const q = deutePmPlan(daten, runde);
  const vorher = etappenVon(daten);
  const reihe = [];
  for (const z of q.zeilen) {
    if (!z.neu) continue;
    const e = z.id ? eintragMit(daten, z.id) : neuerEintrag(daten, 'etappe', z.name, { oben: false }, jetzt);
    for (const [f, w] of Object.entries(z.neu)) if (w) setzeFeld(daten, e.eintrag_id, f, w, jetzt);
    z.dazu.forEach((id) => setzeFeld(daten, id, 'etappe_id', e.eintrag_id, jetzt));
    if (z.art !== 'Bleibt') reihe.push(e);
  }
  setzeReihe(neueReihe(daten, reihe, vorher));
  for (const r of planrunden(daten)) if (!r.eingespielt_am) r.eingespielt_am = jetzt;
  gibPmPlanFrei(daten, jetzt);
  merkeAntwort(daten, 'Entschieden', 'Plan', {}, jetzt);
  return q;
}
// „Etwas passt nicht“: Der Vorschlag ist weg, die Antworten auf die Fragen bleiben.
export function verwirfPmPlan(daten, jetzt = zeitstempel()) { const r = planDa(daten); if (r) { r.eingespielt_am = jetzt; daten.PROJEKT[0].geaendert_am = jetzt; } return !!r; }
