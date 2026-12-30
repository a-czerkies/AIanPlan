// Gesamtprüfung: Prüfordner zusammenstellen, Antwort der KI einlesen, verteilen und je Abschnitt eintragen.
// Reine Logik. Bilder aus Skizzen macht der Browser, die Funktion dafür wird übergeben.
import { N, T, W, dateiname, jeSprache } from './sprache.mjs';
import { frageGilt, fruehereNamen } from './eintraege.mjs';
import { liesAntwort, meldetNichts, vergleiche, werte } from './austausch.mjs';
import { istErlaubteAdresse, istVerdeckteAdresse, pruefeAdresse } from './adresse.mjs';
import { VORGABEN, anhaengeVon, bausteineVon, bildVon, ersetzeText, hatInhalt, neueKennung, setzeGeprueft, textVon, vorgabenListe, zeitstempel } from './projekt.mjs';
import { formenVon, skizzenworte } from './skizze.mjs';
import { vorlage } from './vorlagen_paket.mjs';
import { jetztDu } from './bauprompt.mjs';
import { mitbringAbschnitt } from './mitbringtext.mjs';
import { auswahlLesbar } from './lesbar.mjs';

export const nummerText = (n) => String(n).padStart(2, '0');
const einzeilig = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();

// Zum Sortieren. Bei gleicher Zeit bleibt die Reihenfolge, wie sie war.
export const neuesteZuerst = (a, b) => (a < b ? 1 : a > b ? -1 : 0);

// So steht eine Vorgabe da, deren Inhalt nur in Skizze, Bild, Datei oder Link steckt.
export const KEIN_TEXT = () => T('kein-text-siehe-unten');
// Nur zu solchen Punkten schlägt die KI von sich aus etwas vor.
export const UEBERSPRUNGEN = () => T('uebersprungen-bitte');

// ---------- Stand einer Vorgabe ----------

export function offenesErgebnis(daten, eintragId) {
  const wann = new Map(daten.PRUEFUNG.map((p) => [p.pruefung_id, p.eingespielt_am || '']));
  return daten.PRUEFERGEBNIS.filter((e) => e.vorgabe_id === eintragId && e.vorschlag && !e.eingetragen_am && !e.abgelehnt_am)
    .reverse().sort((a, b) => neuesteZuerst(wann.get(a.pruefung_id), wann.get(b.pruefung_id)))[0] || null;
}

// eintragId null: Fragen, die zu keinem einzelnen Punkt gehören
export function offeneFragen(daten, eintragId) {
  const zu = new Map();
  for (const z of daten.RUECKFRAGE_VORGABE) zu.set(z.rueckfrage_id, [...(zu.get(z.rueckfrage_id) || []), z.vorgabe_id]);
  return daten.RUECKFRAGE.filter((f) => !f.erledigt_am && (eintragId ? (zu.get(f.rueckfrage_id) || []).includes(eintragId) : !zu.has(f.rueckfrage_id)));
}

export function statusVon(daten, eintragId) {
  if (offenesErgebnis(daten, eintragId)) return 'Vorschlag';
  const v = daten.VORGABE.find((x) => x.eintrag_id === eintragId);
  if (!hatInhalt(daten, eintragId) && offeneFragen(daten, eintragId).some((f) => f.herkunft === 'unterlagen')) return 'Fragen offen';
  if (!hatInhalt(daten, eintragId)) return v && v.uebersprungen_am ? 'Übersprungen' : 'Leer';
  if (offeneFragen(daten, eintragId).length) return 'Fragen offen';
  return v && v.geprueft_am ? 'Geprüft' : 'Entwurf';
}

export function vorgabenStand(daten) {
  const punkte = vorgabenListe(daten).map(({ eintrag, vorgabe }) => ({ id: eintrag.eintrag_id, titel: eintrag.titel, nummer: vorgabe.nummer, status: statusVon(daten, eintrag.eintrag_id), fragen: offeneFragen(daten, eintrag.eintrag_id).length }));
  const zahl = (s) => punkte.filter((p) => p.status === s).length;
  return { punkte, geprueft: zahl('Geprüft'), vorschlaege: zahl('Vorschlag'), fragen: new Set([null, ...punkte.map((p) => p.id)].flatMap((id) => offeneFragen(daten, id))).size, leer: punkte.filter((p) => p.status === 'Leer').map((p) => p.titel) };
}

// ---------- Prüfordner ausgeben ----------

export function exportNummer(daten, datum = new Date()) {
  const tag = datum.getFullYear() + '-' + nummerText(datum.getMonth() + 1) + '-' + nummerText(datum.getDate());
  const da = daten.PRUEFUNG.map((p) => String(p.export_nr).match(/^(\d{4}-\d\d-\d\d)-(\d+)$/)).filter((m) => m && m[1] === tag).map((m) => +m[2]);
  return tag + '-' + nummerText(Math.max(0, ...da) + 1);
}

// Was beim letzten Ausgeben abgewählt war, bleibt abgewählt, damit Vertrauliches nicht aus Versehen mitgeht.
export function zuletztAbgewaehlt(daten) {
  const letzte = daten.PRUEFUNG.filter((p) => p.ausgegeben_am).reverse().sort((a, b) => neuesteZuerst(a.ausgegeben_am, b.ausgegeben_am))[0];
  if (!letzte) return new Set();
  const dabei = new Set(daten.PRUEFERGEBNIS.filter((e) => e.pruefung_id === letzte.pruefung_id).map((e) => e.vorgabe_id));
  return new Set(vorgabenListe(daten).filter((x) => !dabei.has(x.eintrag.eintrag_id) && (x.eintrag.angelegt_am || '') <= letzte.ausgegeben_am).map((x) => x.eintrag.eintrag_id));
}

export function alsDateiteil(text) {
  const t = String(text).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9-]+/g, '_').replace(/^_+|_+$/g, '');
  return t.slice(0, 60).replace(/_+$/, '') || T('datei-2');
}

// Der Name der Anwendung ist zugleich ein Ordner neben unseren festen Ordnern. Namen, die Windows nicht erlaubt oder die dort schon vergeben sind, bekommen einen Zusatz.
const VERGEBEN = /^(con|prn|aux|nul|com\d|lpt\d|antworten|answers|eingang|inbox|bilder|images|anhaenge|attachments|entwuerfe|designs|hauptprojekt|main_project|bereinigung|cleanup)$/i;
export const alsAnwendungsname = (text) => { const t = alsDateiteil(text); return VERGEBEN.test(t) ? t + '_App' : t; };

const BILDENDUNG = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/bmp': 'bmp', 'image/avif': 'avif' };

// Welche Dateien zu den gewählten Punkten gehören. Beispielskizzen kommen nie mit.
export function anhangsplan(daten, abgewaehlt) {
  return dateiplan(daten, vorgabenListe(daten).filter((x) => !abgewaehlt.has(x.eintrag.eintrag_id)).map(({ eintrag, vorgabe }) => ({ eintrag, nummer: vorgabe.nummer, vorne: nummerText(vorgabe.nummer) + '_' + alsDateiteil(N(eintrag)) + '_' })));
}

// punkte: [{ eintrag, nummer, vorne }]. vorne ist der Anfang jedes Dateinamens.
export function dateiplan(daten, punkte) {
  const vergeben = new Set();
  const plan = [];
  for (const { eintrag, nummer, vorne, anhaenge } of punkte) {
    const nimm = (art, endung, was, quelle) => {
      let name = vorne + art + endung;
      for (let n = 2; vergeben.has(name.toLowerCase()); n++) name = vorne + art + '_' + n + endung;
      vergeben.add(name.toLowerCase());
      plan.push({ id: eintrag.eintrag_id, nummer, titel: eintrag.titel, name, was, ...quelle });
    };
    for (const b of bausteineVon(daten, eintrag.eintrag_id)) {
      if (b.typ === 'skizze' && !b.ist_beispiel && formenVon(b.inhalt).length) nimm(T('skizze'), '.png', T('skizze'), { istBild: true, formen: formenVon(b.inhalt), beschreibung: b.beschreibung });
      const bild = b.typ === 'bild' ? bildVon(daten, b.baustein_id) : null;
      if (bild) nimm(T('bild'), '.' + (Object.hasOwn(BILDENDUNG, bild.medientyp) ? BILDENDUNG[bild.medientyp] : 'png'), T('bild'), { istBild: true, anhang: bild.anhang_id, beschreibung: bild.beschreibung });
    }
    for (const a of anhaenge || anhaengeVon(daten, eintrag.eintrag_id)) {
      if (a.typ !== 'datei') continue;
      const m = String(a.name || T('datei-2')).match(/^(.*?)(\.[A-Za-z0-9]{1,10})?$/s);
      nimm(alsDateiteil(m[1]), (m[2] || '').toLowerCase(), T('angehaengte-datei', einzeilig(a.name)), { anhang: a.anhang_id, beschreibung: a.beschreibung });
    }
  }
  return plan;
}

// Was zu einem Bild geschrieben ist: der Text darin und deine Beschreibung
export const bildinhalt = (p) => (p.formen && skizzenworte(p.formen) ? T('darin-steht', skizzenworte(p.formen)) : '') + (p.beschreibung ? T('zu-sehen-ist', einzeilig(p.beschreibung)) : '');

// Die Links eines Eintrags für die KI. Einer mit unsichtbaren Zeichen geht nicht mit.
export const linksFuerKi = (daten, id) => anhaengeVon(daten, id).filter((a) => a.typ === 'link' && !istVerdeckteAdresse(a.adresse));
// Ein Dateipfad verrät den Benutzernamen. Weitergegeben wird nur der letzte Teil.
export function linkOhnePfad(a) {
  const pfad = !istErlaubteAdresse(a.adresse) || pruefeAdresse(a.adresse).art === 'pfad';
  const name = einzeilig(a.name || a.adresse);
  if (!pfad) return name + (a.name === a.adresse ? '' : ', ' + a.adresse);
  return T('liegt-nur-auf-dem-rechner', /[\\/]/.test(name) ? name.split(/[\\/]/).filter(Boolean).pop() || T('datei-2') : name);
}

// Liefert { dateien: [{ name, daten }], fehlt: [Namen] }. macheBild(formen) liefert ein PNG als Bytes.
export async function bauePruefordner(daten, anhaenge, abgewaehlt, nr, macheBild) {
  const punkte = vorgabenListe(daten).filter((x) => !abgewaehlt.has(x.eintrag.eintrag_id));
  const name = einzeilig(daten.PROJEKT[0].name);
  const dateien = [];
  const fehlt = [];
  const weg = [];
  const plan = [];
  for (const p of anhangsplan(daten, abgewaehlt)) {
    const bytes = p.formen ? await macheBild(p.formen) : anhaenge.get(p.anhang);
    if (!bytes) { fehlt.push(p.name); weg.push(p); continue; }
    plan.push(p);
    dateien.push({ name: p.name, daten: bytes, anhang: true, von: p.id });
  }
  const mitgebracht = mitbringAbschnitt(daten);
  const ersetzt = {
    '{{Projektname}}': name, '{{Exportnummer}}': nr, '{{JetztDu}}': jetztDu(T('danach-pruefung')), '{{Mitbringen}}': mitgebracht ? T('mitbringt-pruefauftrag') : '',
    [T('umfang-alle-punkte')]: abgewaehlt.size && punkte.length < vorgabenListe(daten).length ? T('umfang-nur-die-punkte', punkte.map((x) => nummerText(x.vorgabe.nummer)).join(', ')) : T('umfang-alle-punkte'),
  };
  const auftrag = vorlage('VORLAGE_PRUEFAUFTRAG').split('\n').flatMap((z) => (z.startsWith('{{je Anhang') ? plan.map((p) => T('zu-punkt', p.name, p.was, nummerText(p.nummer))) : [z])).join('\n')
    .replace(/\{\{Projektname\}\}|\{\{Exportnummer\}\}|\{\{JetztDu\}\}|\{\{Mitbringen\}\}|Umfang: alle Punkte|Scope: all points/g, (x) => ersetzt[x]);
  const teile = [T('vorgaben-4', name), T('export-punkte', nr, punkte.length)];
  for (const { eintrag, vorgabe } of punkte) {
    const id = eintrag.eintrag_id;
    const dazu = [...plan.filter((p) => p.id === id).map((p) => T('anhang', p.name, bildinhalt(p))), ...weg.filter((p) => p.id === id).map((p) => T('anhang-fehlt-nicht', p.name)), ...linksFuerKi(daten, id).map((a) => T('link-3', linkOhnePfad(a)))];
    teile.push('## ' + nummerText(vorgabe.nummer) + ' ' + einzeilig(N(eintrag)), textVon(daten, id) || (dazu.length ? KEIN_TEXT() : vorgabe.uebersprungen_am ? UEBERSPRUNGEN() : T('leer-klammer')));
    if (dazu.length) teile.push(dazu.join('\n'));
  }
  const offeneFragen = daten.RUECKFRAGE.filter((f) => !f.erledigt_am && f.herkunft !== 'plan' && frageGilt(daten, f.rueckfrage_id, abgewaehlt)).map((f) => '- ' + einzeilig(f.text));
  if (offeneFragen.length) teile.push(T('schon-gestellte-fragen', offeneFragen.join('\n')));
  if (mitgebracht) teile.push(mitgebracht.replace('\n\n', () => T('mitbringt-kenntnis') + '\n\n'));
  const text = (x) => new TextEncoder().encode(x);
  return { fehlt, dateien: [{ name: dateiname('A_Auftrag.md'), daten: text(auftrag) }, { name: dateiname('B_Vorgaben.md'), daten: text(teile.join('\n\n') + '\n') }, ...dateien] };
}

export const ordnernameFuer = (daten, nr) => T('pruefung-2', alsDateiteil(daten.PROJEKT[0].name), nr);

// Merkt sich die Ausgabe und den Text jeder Vorgabe, damit spätere Änderungen auffallen.
// ausgegeben: der Stand, der wirklich in den Dateien steht, falls inzwischen weitergeschrieben wurde.
export function merkeAusgabe(daten, abgewaehlt, nr, jetzt = zeitstempel(), ausgegeben = daten) {
  const p = { pruefung_id: neueKennung(), projekt_id: daten.PROJEKT[0].projekt_id, export_nr: nr, stand: 'ausgegeben', ausgegeben_am: jetzt, eingespielt_am: null, ki_name: null, antwort_roh: null, anhang_bericht: null };
  daten.PRUEFUNG.push(p);
  for (const { eintrag } of vorgabenListe(daten)) {
    if (abgewaehlt.has(eintrag.eintrag_id)) continue;
    daten.PRUEFERGEBNIS.push({ pruefung_id: p.pruefung_id, vorgabe_id: eintrag.eintrag_id, ki_status: null, original: textVon(ausgegeben, eintrag.eintrag_id), vorschlag: null, begruendung: null, auswahl: null, eingetragen_am: null });
  }
  daten.PROJEKT[0].geaendert_am = jetzt;
  return p;
}

// ---------- Antwort einlesen ----------

const mitFragen = (text, n) => text + (n ? ', ' + n + (n === 1 ? T('frage-3') : T('fragen-3')) : '');
// „keine gefunden“ oder „Keine weiteren Fragen.“ ist keine Rückfrage
const istKeine = (x) => meldetNichts(x) || /^\W*(keine?|none|no)(\s+(gefunden|erkannt|erkennbar|vorhanden|festgestellt|weiteren?|offenen?|widersprüche|widerspruch|fragen|rückfragen|found|further|other|open|more|contradictions?|questions?))*\W*$/i.test(x);
const ohneText = (x) => /^\(?(leer|kein text, siehe unten|übersprungen(, bitte vorschlagen)?|empty|no text, see below|skipped(, please suggest)?)\)?\.?$/i.test(x);

// zuordnung: je unklarem Block „weg“, die Nummer eines fehlenden Punkts, { an: Nummer } zum Anhängen oder { statt: Nummer } zum Ersetzen.
const ohneAntwort = (e) => !e.ki_status && !e.vorschlag && !e.eingetragen_am && !e.abgelehnt_am;
const beantwortetIn = (daten, pruefung, id) => daten.PRUEFERGEBNIS.some((e) => e.pruefung_id === pruefung.pruefung_id && e.vorgabe_id === id && !ohneAntwort(e));
// Punkte, die zuletzt mitgegangen sind, zu denen in der Antwort aber nichts stand
export function ohneKiAntwort(daten) {
  const p = daten.PRUEFUNG.filter((x) => x.eingespielt_am && x.ausgegeben_am).sort((a, b) => (a.ausgegeben_am < b.ausgegeben_am ? -1 : 1)).pop();
  if (!p) return [];
  const ids = new Set(daten.PRUEFERGEBNIS.filter((e) => e.pruefung_id === p.pruefung_id && ohneAntwort(e)).map((e) => e.vorgabe_id));
  return vorgabenListe(daten).filter((x) => ids.has(x.eintrag.eintrag_id) && !x.vorgabe.geprueft_am).map((x) => x.eintrag);
}
// Der Hilfetext zu „Noch offen“ hängt davon ab, ob eine KI mitarbeitet.
// So kurz steht es auf der Seite. In den Ausgaben für die KI bleibt der ausführliche Satz.
const hilfetextZu = (name) => VORGABEN.find(([n]) => n === name)[1];
const KURZHILFE = jeSprache(() => ({ [hilfetextZu('Daten')]: T('kurzhilfe-daten'), [hilfetextZu('Datenmodell')]: T('kurzhilfe-datenmodell'), [hilfetextZu('Sicherheit')]: T('kurzhilfe-sicherheit') }));
export const hilfeZu = (daten, text) => (Object.hasOwn(KURZHILFE, text) ? KURZHILFE[text] : text !== hilfetextZu('Noch offen') ? W(text) : daten.PROJEKT[0].mit_ki === false ? T('hilfe-noch-offen-ohne') : T('hilfe-noch-offen-ki'));

// Eine Antwort zu den Vorgaben, die schon übernommen ist, während eine neue fehlt. Liefert die Runde, 0 = nein.
// Fordert der Nutzer fehlende Punkte nach, gehört die Antwort zur selben Runde. Alt ist sie dann nur, wenn genau dieser Text schon da war.
export function alteAntwortrunde(daten, a, roh) {
  const p = a.pruefung;
  if (!p || !p.eingespielt_am) return 0;
  const neuer = daten.PRUEFUNG.some((x) => x !== p && !x.eingespielt_am && (x.ausgegeben_am || '') >= (p.ausgegeben_am || ''));
  if (!String(p.antwort_roh || '').includes(String(roh).trim()) && !(neuer && p.stand === 'vollständig')) return 0;
  return 1 + daten.PRUEFUNG.filter((x) => (x.ausgegeben_am || '') < (p.ausgegeben_am || '')).length;
}
// Wartet gerade eine neuere Prüfung auf ihre Antwort?
export const wartetPruefung = (daten) => daten.PRUEFUNG.some((x) => x.ausgegeben_am && !x.eingespielt_am);

// Die Antwort gehört zur wartenden Prüfung und ist vollständig. Nur dann geht es ohne Knopf weiter.
export const ohneWarnung = (a) => !!a.pruefung && !a.pruefung.eingespielt_am && a.ende && !a.fehlend.length && !a.punkte.some((w) => w.ohneText);
export function deuteAntwort(daten, roh, zuordnung = {}) {
  const alle = vorgabenListe(daten).filter((x) => Number.isInteger(x.vorgabe.nummer) && x.vorgabe.nummer > 0);
  const nummer = liesAntwort(roh, []).nummer;
  const pruefung = daten.PRUEFUNG.find((p) => p.export_nr === nummer) || null;
  const dabei = pruefung && new Set(daten.PRUEFERGEBNIS.filter((e) => e.pruefung_id === pruefung.pruefung_id).map((e) => e.vorgabe_id));
  const liste = alle.filter((x) => !dabei || dabei.has(x.eintrag.eintrag_id));
  const nach = new Map(liste.map((x) => [x.vorgabe.nummer - 1, x]));
  const titel = Array.from({ length: Math.max(0, ...nach.keys()) + 1 }, (_, k) => (nach.has(k) ? nach.get(k).eintrag.titel : 'nicht ausgegeben ' + k));
  const texte = titel.map((_, k) => (nach.has(k) ? textVon(daten, nach.get(k).eintrag.eintrag_id) : ''));
  const gefuellt = titel.map((_, k) => nach.has(k) && hatInhalt(daten, nach.get(k).eintrag.eintrag_id));
  const uebersprungen = titel.map((_, k) => nach.has(k) && !!nach.get(k).vorgabe.uebersprungen_am);
  const frueher = titel.map((_, k) => (nach.has(k) ? fruehereNamen(daten, nach.get(k).eintrag.eintrag_id) : []));
  const erg = liesAntwort(roh, titel, frueher);
  for (const b of [...Object.values(erg.punkte), ...erg.fremd]) if (ohneText(b.fassung)) b.fassung = '';
  // Widersprüche kommen aus dem Abschluss und werden dort allen genannten Punkten zugeordnet.
  for (const b of Object.values(erg.punkte)) b.fragen = b.fragen.filter((f) => !f.widerspruch && !istKeine(f.text));
  const widersprueche = erg.widersprueche.filter((w) => w.empfehlung || w.wege || !istKeine(w.text)).map(({ text: ganz, wichtig, ...mehr }) => {
    // Die Nummern stehen vorn, „Punkt 03 und 07: …“, oder hinten als „Punkte: 03, 07“.
    const hinten = ganz.match(/\s+(?:Punkte|Points)\s*:\s*([\d\s,]+|\d+(?:\s*(?:und|and)\s*\d+)+)\W*$/i);
    const text = hinten ? ganz.slice(0, hinten.index).trim() : ganz;
    const m = (hinten ? 'Punkt ' + hinten[1].trim() : text).match(/^(?:Punkte?|Points?)\s+(\d{1,2}(?:\s*(?:,\s*and|,|und|and|&|\/|\+)\s*(?:Punkte?\s+|Points?\s+)?\d{1,2})*)/i);
    return { text, ...mehr, punkte: m ? [...new Set(m[1].match(/\d+/g).map((n) => +n - 1))].filter((k) => nach.has(k)) : [] };
  });

  const vorher = new Set(Object.keys(erg.punkte).map(Number));
  const frei = [];
  erg.fremd.forEach((b, n) => {
    const z = zuordnung[n];
    if (z === 'weg') return;
    if (Number.isInteger(z) && nach.has(z) && !erg.punkte[z]) { erg.punkte[z] = b; return; }
    if (z && typeof z === 'object' && erg.punkte[z.statt]) { erg.punkte[z.statt] = b; return; }
    const p = z && typeof z === 'object' ? erg.punkte[z.an] : null;
    if (p) {
      p.fassung = [p.fassung || texte[z.an], b.k >= 0 ? '' : b.kopf, b.fassung].filter(Boolean).join('\n');
      p.fragen = [...p.fragen, ...b.fragen];
      const grund = 'änderungen';
      if (b.teile[grund]) p.teile[grund] = (p.teile[grund] || '') + b.teile[grund];
      return;
    }
    frei.push({ n, kopf: b.kopf, text: b.fassung, fragen: b.fragen.map((f) => f.text), grund: (b.teile['änderungen'] || '').trim(), hinter: vorher.has(b.nach) ? b.nach : null, doppelt: b.k >= 0, fortsetzung: !!b.fortsetzung });
  });
  const punkte = werte(erg, titel, texte, gefuellt, uebersprungen).filter((w) => nach.has(w.k)).map((w) => {
    const b = erg.punkte[w.k];
    const fragen = b ? b.fragen : [];
    return { ...w, id: nach.get(w.k).eintrag.eintrag_id, nummer: w.k + 1, titel: titel[w.k], fragen, text: w.fragen ? w.text : mitFragen(w.text, fragen.length),
      status: w.vorgeschlagen ? 'vorgeschlagen' : ['geändert', 'unverändert', 'leer'].find((s) => b && b.status === s) || null, grund: b ? (b.teile['änderungen'] || '').trim() : '' };
  });
  for (const f of frei) f.ziele = punkte.filter((p) => !erg.punkte[p.k]).map((p) => ({ k: p.k, titel: p.titel }));
  return {
    pruefung, punkte, frei, widersprueche, format: erg.format, nummer, ende: erg.ende, weiter: erg.weiter, titel,
    fehlend: !pruefung ? [] : punkte.filter((p) => !erg.punkte[p.k] && !beantwortetIn(daten, pruefung, p.id)).map((p) => ({ id: p.id, nummer: p.nummer, titel: p.titel })),
    erkannt: punkte.filter((p) => erg.punkte[p.k]).length, neu: punkte.filter((p) => p.art === 'neu').length,
    allgemein: erg.allgemein.filter((f) => !istKeine(f.text)),
    bericht: erg.schluss ? [erg.schluss.teile.davor, erg.schluss.teile['anhänge']].filter(Boolean).join('\n').trim() : '',
  };
}

// Trägt Vorschläge und Fragen ein. An den Texten der Vorgaben ändert sich dabei nichts.
export function verteileAntwort(daten, roh, zuordnung, jetzt = zeitstempel(), datum = new Date()) {
  const a = deuteAntwort(daten, roh, zuordnung);
  if (!a.erkannt) throw new Error(T('in-dieser-antwort-wurde'));
  if (a.frei.length) throw new Error(T('ordne-zuerst-die-unklaren-2'));
  let p = a.pruefung;
  if (!p) {
    p = merkeAusgabe(daten, new Set(), exportNummer(daten, datum), jetzt);
    p.ausgegeben_am = null;
  }
  const zeilen = daten.PRUEFERGEBNIS.filter((e) => e.pruefung_id === p.pruefung_id);
  for (const w of a.punkte) {
    if (w.art === 'fehlt' && !w.status && !w.fragen.length) continue;
    const e = zeilen.find((x) => x.vorgabe_id === w.id);
    const seitdem = !a.pruefung || textVon(daten, w.id) !== (e.original || '') || (p.ausgegeben_am && (daten.EINTRAG.find((x) => x.eintrag_id === w.id).geaendert_am || '') > p.ausgegeben_am);
    // Ein noch nicht entschiedener Vorschlag bleibt, wenn die neue Antwort zu diesem Punkt keinen Text bringt.
    if (w.art !== 'neu' && e.vorschlag && !e.eingetragen_am && !e.abgelehnt_am) continue;
    Object.assign(e, { ki_status: w.status, vorschlag: w.art === 'neu' ? w.fassung : null, begruendung: w.grund || null, auswahl: null, abgelehnt_am: null, verschoben_am: null, eingetragen_am: w.art === 'neu' ? null : jetzt });
    if (w.art === 'neu') {
      setzeGeprueft(daten, w.id, null, jetzt);
      // Ein älterer, noch offener Vorschlag zu diesem Punkt ist damit überholt.
      for (const alt of daten.PRUEFERGEBNIS) if (alt !== e && alt.vorgabe_id === w.id && alt.vorschlag && !alt.eingetragen_am && !alt.abgelehnt_am) alt.eingetragen_am = jetzt;
    } else if (w.fragen.length) setzeGeprueft(daten, w.id, null, jetzt);
    else if (w.art === 'gleich' && !seitdem && !daten.VORGABE.find((v) => v.eintrag_id === w.id).geprueft_am) setzeGeprueft(daten, w.id, 'KI-Vorschlag', jetzt);
  }
  // Auch was aus einer früheren Runde noch offen ist, steht kein zweites Mal da.
  const gleichname = (x) => x.replace(/\s+/g, ' ').trim().toLocaleLowerCase('de');
  const bekannt = new Map(daten.RUECKFRAGE.filter((f) => f.pruefung_id === p.pruefung_id || (!f.erledigt_am && f.herkunft !== 'plan')).map((f) => [gleichname(f.text), f]));
  const frage = (text, art, ids, mehr = {}) => {
    if (!text.trim()) return;
    let f = bekannt.get(gleichname(text));
    if (f && f.erledigt_am) return;
    if (!f) {
      f = { rueckfrage_id: neueKennung(), pruefung_id: p.pruefung_id, text, art, herkunft: 'prüfung', empfehlung: mehr.empfehlung || null, empfehlung_grund: mehr.grund || null, wege: mehr.wege && mehr.wege.length ? [...new Set(mehr.wege)] : null, nur_nutzer: mehr.nurNutzer || null, antwort: null, antwort_art: null, verschoben_am: null, erledigt_am: null };
      daten.RUECKFRAGE.push(f);
      bekannt.set(gleichname(text), f);
    }
    // Dieselbe Frage bei mehreren Punkten ist eine Frage mit mehreren Zuordnungen.
    for (const id of new Set(ids)) if (!daten.RUECKFRAGE_VORGABE.some((z) => z.rueckfrage_id === f.rueckfrage_id && z.vorgabe_id === id)) daten.RUECKFRAGE_VORGABE.push({ rueckfrage_id: f.rueckfrage_id, vorgabe_id: id });
  };
  const idVon = new Map(a.punkte.map((w) => [w.k, w.id]));
  for (const w of a.widersprueche) {
    frage(w.text, 'widerspruch', w.punkte.map((k) => idVon.get(k)), w);
    w.punkte.forEach((k) => setzeGeprueft(daten, idVon.get(k), null, jetzt));
  }
  for (const w of a.punkte) for (const f of w.fragen) frage(f.text, f.wichtig ? 'wichtig' : 'später', [w.id], f);

  for (const f of a.allgemein) frage(f.text, f.wichtig ? 'wichtig' : 'später', [], f);

  if (!p.antwort_roh) p.antwort_roh = roh;
  else if (!p.antwort_roh.includes(roh)) p.antwort_roh += '\n\n' + roh;
  if (a.bericht) p.anhang_bericht = a.bericht;
  p.eingespielt_am = jetzt;
  p.stand = zeilen.every((e) => e.ki_status) && (a.ende || p.stand === 'vollständig') ? 'vollständig' : 'teilweise';
  daten.PROJEKT[0].geaendert_am = jetzt;
  const erster = a.punkte.find((w) => w.art === 'neu') || a.punkte.find((w) => w.fragen.length);
  return { neu: a.neu, erster: erster ? erster.id : null, pruefung: p };
}

// ---------- Je Abschnitt entscheiden ----------

const istGeaendert = (t) => [...t.alt, ...t.neu].some((x) => x.art);

// Sehr lange Texte werden als Ganzes verglichen, sonst bliebe der Browser stehen.
export function abschnitteVon(alt, neu) {
  const saetzeUngefaehr = (x) => (x.match(/[.!?\n]/g) || []).length + 1;
  const laengster = (x) => Math.max(0, ...x.split(/[.!?\n]/).map((s) => s.length));
  if (saetzeUngefaehr(alt) * saetzeUngefaehr(neu) > 90000 || laengster(alt) * laengster(neu) > 1e8) {
    return [{ alt: [{ text: alt, art: 'weg' }], neu: [{ text: neu, art: 'dazu' }], altNach: '', neuNach: '', geaendert: true }];
  }
  return vergleiche(alt, neu).map((t) => ({ ...t, geaendert: istGeaendert(t) }));
}

export function vorschlagZu(daten, eintragId) {
  const e = offenesErgebnis(daten, eintragId);
  if (!e) return null;
  const heute = textVon(daten, eintragId);
  const teile = abschnitteVon(heute, e.vorschlag);
  const gilt = auswahlLesbar(e.auswahl) && e.auswahl.basis === heute ? e.auswahl.wahl : [];
  const wahl = teile.map((t, i) => (t.geaendert && ['alt', 'neu'].includes(gilt[i]) ? gilt[i] : null));
  return { ergebnis: e, teile, wahl, heute, offen: teile.filter((t, i) => t.geaendert && !wahl[i]).length, seitdemGeaendert: heute !== (e.original || '') };
}

// welcher: Nummer des Abschnitts oder null für alle
export function waehleAbschnitt(daten, eintragId, welcher, was, jetzt = zeitstempel()) {
  const v = vorschlagZu(daten, eintragId);
  v.ergebnis.auswahl = { basis: v.heute, wahl: v.wahl.map((w, i) => ((welcher === null || welcher === i) && v.teile[i].geaendert ? was : w)) };
  daten.PROJEKT[0].geaendert_am = jetzt;
}

// Setzt den Text aus den gewählten Abschnitten zusammen. Die Zeilenwechsel kommen aus der Fassung, zu der der Übergang gehört.
export function textAusWahl(teile, wahl) {
  const seite = (i) => (wahl[i] === 'neu' ? 'neu' : 'alt');
  let aus = '';
  teile.forEach((t, i) => {
    const text = t[seite(i)].map((z) => z.text).join('');
    if (!text) return;
    const nimm = t.geaendert ? seite(i) : teile[i + 1] && teile[i + 1].geaendert ? seite(i + 1) : wahl.includes('neu') && !wahl.includes('alt') ? 'neu' : 'alt';
    const [erst, dann] = nimm === 'neu' ? [t.neuNach, t.altNach] : [t.altNach, t.neuNach];
    aus += text + (erst || dann || ' ');
  });
  return aus.trim();
}

export function trageEin(daten, eintragId, jetzt = zeitstempel()) {
  const v = vorschlagZu(daten, eintragId);
  if (!v || v.offen) return false;
  const neu = v.wahl.includes('neu');
  if (neu) ersetzeText(daten, eintragId, v.wahl.includes('alt') ? textAusWahl(v.teile, v.wahl) : v.ergebnis.vorschlag, jetzt);
  v.ergebnis.eingetragen_am = jetzt;
  setzeGeprueft(daten, eintragId, neu ? 'KI-Vorschlag' : 'du', jetzt);
  return true;
}

// ---------- Mit KI / Ohne KI ----------

export const kiOffen = (daten, feld) => daten.PROJEKT[0].mit_ki !== false || (Array.isArray(daten.PROJEKT[0].ki_einzeln) && daten.PROJEKT[0].ki_einzeln.includes(feld));

export function schalteKiFeld(daten, feld, an, jetzt = zeitstempel()) {
  const p = daten.PROJEKT[0];
  p.ki_einzeln = [...(Array.isArray(p.ki_einzeln) ? p.ki_einzeln : []).filter((x) => x !== feld), ...(an ? [feld] : [])];
  p.geaendert_am = jetzt;
}
