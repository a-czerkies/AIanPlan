// Suche im ganzen Projekt, auch im Archiv, aber nicht im Papierkorb. Reine Logik.
import { DATENTABELLEN, ZUSATZ } from './datenmodell.mjs';
import { reiterZu } from './eintraege.mjs';
import { N, beideNamen, zeigeText } from './sprache.mjs';
import { etappenName } from './plan.mjs';
import { REITER, listenpunkte } from './projekt.mjs';
import { formenVon } from './skizze.mjs';

// Welche Textfelder zu einem Eintrag gehören, steht im Datenmodell. Prüfungen der KI zählen nicht, sie sind kein Inhalt des Punkts. Der Hilfetext kommt vom Cockpit, nicht vom Nutzer.
const DURCHSUCHT = DATENTABELLEN.filter((t) => !['EINTRAG', 'PRUEFERGEBNIS', 'RUECKFRAGE_VORGABE', 'BEZIEHUNG', 'BAUSTEIN'].includes(t.name)).map((t) => ({
  name: t.name, zu: (t.felder.find((f) => f.pflicht && (f.ref === 'EINTRAG' || Object.values(ZUSATZ).includes(f.ref))) || {}).a, felder: t.felder.filter((f) => !f.typ && !f.werte && !f.ref && !['medientyp', 'hilfetext'].includes(f.a)).map((f) => f.a),
})).filter((t) => t.zu && t.felder.length);

const inhaltText = (b) => (b.typ === 'text' ? [b.inhalt] : b.typ === 'liste' ? listenpunkte(b.inhalt) : b.typ === 'skizze' && !b.ist_beispiel ? formenVon(b.inhalt).map((f) => f.text) : []);
const klein = (x) => x.toLocaleLowerCase('de');

function texteZu(daten) {
  const texte = new Map(daten.EINTRAG.map((e) => [e.eintrag_id, []]));
  const dazu = (id, x) => { if (typeof x === 'string' && x.trim() && texte.has(id)) texte.get(id).push(x.replace(/\s+/g, ' ').trim()); };
  daten.BAUSTEIN.forEach((b) => inhaltText(b).forEach((x) => dazu(b.eintrag_id, x)));
  for (const t of DURCHSUCHT) for (const z of daten[t.name]) for (const f of t.felder) dazu(z[t.zu], z[f]);
  // Wer nach einem Namen sucht, findet auch die Aufgaben dieser Person, in jeder Schreibweise.
  const namen = new Map(daten.PERSON.map((p) => [p.person_id, [p.name, ...(p.schreibweisen || [])]]));
  for (const a of daten.AUFGABE) for (const n of namen.get(a.person_id) || []) dazu(a.eintrag_id, n);
  return texte;
}

function ausschnittUm(text, wort) {
  const i = Math.max(0, klein(text).indexOf(wort));
  const von = i > 40 ? text.lastIndexOf(' ', i - 25) + 1 : 0;
  return (von ? '… ' : '') + text.slice(von, von + 110).trim() + (text.length > von + 110 ? ' …' : '');
}

const worteVon = (eingabe) => klein(String(eingabe || '')).split(/\s+/).filter(Boolean);
const nameVon = (daten, e) => (e.art === 'etappe' && e.ablage === 'aktiv' ? etappenName(daten, e) : N(e));
const allesVon = (daten, e, teile) => klein([...(e.art === 'vorgabe' ? beideNamen(e.titel) : [e.titel]), nameVon(daten, e), ...teile].join('\n'));

// Für die Suche in einer Liste: die Kennungen der Einträge, in denen alle Wörter vorkommen. Ohne Wort null.
export function trefferkennungen(daten, eingabe) {
  const worte = worteVon(eingabe);
  if (!worte.length) return null;
  const texte = texteZu(daten);
  return new Set(daten.EINTRAG.filter((e) => { const alles = allesVon(daten, e, texte.get(e.eintrag_id)); return worte.every((w) => alles.includes(w)); }).map((e) => e.eintrag_id));
}

// Mehrere Wörter müssen alle vorkommen. Treffer im Titel stehen vorn.
export function sucheImProjekt(daten, eingabe) {
  const worte = worteVon(eingabe);
  if (!worte.length) return [];
  const texte = texteZu(daten);
  const treffer = [];
  for (const e of daten.EINTRAG) {
    if (e.ablage === 'papierkorb') continue;
    const teile = texte.get(e.eintrag_id);
    const name = nameVon(daten, e);
    const alles = allesVon(daten, e, teile);
    if (!worte.every((w) => alles.includes(w))) continue;
    const fundort = teile.find((x) => worte.some((w) => klein(x).includes(w))) || teile[0] || '';
    treffer.push({ id: e.eintrag_id, reiter: reiterZu(e.art), titel: name, ausschnitt: ausschnittUm(fundort, worte.find((w) => klein(fundort).includes(w)) || ''), archiv: e.ablage === 'archiv', imTitel: worte.every((w) => klein(name).includes(w) || klein(e.titel).includes(w)) });
  }
  const platz = (t) => (REITER.includes(t.reiter) ? REITER.indexOf(t.reiter) : REITER.length);
  // Der Verlauf kommt zuletzt, sonst stünde vor dem Eintrag selbst, was mit ihm geschehen ist.
  const verlauf = daten.VERLAUF.map((v) => ({ v, text: [v.titel, v.text, v.grund].filter(Boolean).map(zeigeText).join(' · ').replace(/\s+/g, ' '), roh: [v.titel, v.text, v.grund].filter(Boolean).join(' ') })).filter(({ text, roh }) => worte.every((w) => klein(text + ' ' + roh).includes(w))).reverse()
    .map(({ v, text }) => ({ id: v.verlauf_id, verlauf: true, reiter: 'Projektverlauf', titel: zeigeText(v.titel), ausschnitt: ausschnittUm(zeigeText(v.text || v.grund) || text, worte[0]), archiv: false }));
  return [...treffer.sort((a, b) => b.imTitel - a.imTitel || a.archiv - b.archiv || platz(a) - platz(b)), ...verlauf];
}
