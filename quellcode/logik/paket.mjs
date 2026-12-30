// Paket: aus den Vorgaben werden die Projektdateien, mit denen eine KI bauen kann. Reine Logik.
import { protokollText } from './testuebersicht.mjs';
import { versuchsabsatz } from './versuche.mjs';
import { ST, N, T, jeSprache, W, dateiname, gebiet, sprache } from './sprache.mjs';
import { REGELN } from './datenmodell.mjs';
import { eintraegeVon, eintragMit, faelltAus, istAbgeschlossen, istErledigtAn, istVerworfen, statusName, testsAmPaar, zusatzMit } from './eintraege.mjs';
import { changelog, changelogZeile, KLASSEN, betrifftText } from './ideen.mjs';
import { anhaengeVon, istPm, neueKennung, rolleVon, textVon, vorgabenListe, zeitstempel } from './projekt.mjs';
import { antwortText, beantwortete, empfehlungZu, hatEntscheidungen, entscheidungText, entscheidungenText, entwurfsText, planText, selbstEntschieden, selbstText, testliste, testlisteZu, testsText } from './auftraege.mjs';
import { prioritaetName } from './ordnung.mjs';
import { ausgabetitel, merkeVerlauf, umfangstext } from './verlauf.mjs';
import { beimTeilprojekt, etappenName, etappenVon, gewaehlteVariante, traegergruppen } from './plan.mjs';
import { teilprojektVon } from './zuordnung.mjs';
import { TEAMREGELN, artVon } from './team.mjs';
import { KEIN_TEXT, alsAnwendungsname, alsDateiteil, anhangsplan, bildinhalt, dateiplan, exportNummer, linkOhnePfad, linksFuerKi, neuesteZuerst, nummerText, offeneFragen, offenesErgebnis, statusVon } from './pruefung.mjs';
import { vorlage } from './vorlagen_paket.mjs';
import { ereignisdatei } from './teilereignisse.mjs';
import { teilstandDatei } from './teilstandtext.mjs';
import { giltMitbringen } from './mitbringen.mjs';
import { hatNummern, ordnername } from './ordnernamen.mjs';
import { fuerChatFassung } from './schnelltexte.mjs';
import { mitbringAbschnitt, mitbringentwurf, mitbringhinweis, mitbringplan, mitbringpruefpunkt, mitbringzeile } from './mitbringtext.mjs';
import { teilprojektteil, antwortteil, auftragssatz, baustand, dateienAbschnitt, jetztDu, passendZurBauweise, schnellabschnitt } from './bauprompt.mjs';

// Diese Vorgaben haben eine eigene Datei. Die Nummer bleibt, auch wenn der Titel geändert wird.

export const eineZeile = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();

// ---------- Versionsnummer ----------

const teileVon = (nummer) => { const m = String(nummer).match(/^(\d{1,6})\.(\d{1,6})\.(\d{1,6})$/); return m ? m.slice(1).map(Number) : null; };
const alsNummer = (teile) => teile.join('.');

const hoehereZuerst = (a, b) => [0, 1, 2].map((i) => (b[i] || 0) - (a[i] || 0)).find((x) => x) || 0;

function hoechsteVersion(daten) {
  return daten.VERSION.map((v) => teileVon(v.nummer)).filter(Boolean).sort(hoehereZuerst)[0] || null;
}

export function naechsteVersion(daten) {
  const h = hoechsteVersion(daten);
  return h ? alsNummer([h[0], h[1] + 1, 0]) : '0.1.0';
}

// Liefert die Nummer in einheitlicher Schreibweise oder einen Fehlertext.
export function pruefeVersion(daten, eingabe) {
  const teile = teileVon(String(eingabe).trim());
  if (!teile) return { fehler: T('die-nummer-besteht-aus') };
  const nummer = alsNummer(teile);
  if (daten.VERSION.some((v) => { const t = teileVon(v.nummer); return t && alsNummer(t) === nummer; })) return { fehler: T('version-gibt-es-schon-frei', nummer, naechsteVersion(daten)) };
  return { nummer };
}

// enthalten: Kennungen der ausgegebenen Änderungen. Erledigtes, das noch in keiner Version steht, gehört ab jetzt zu dieser.
// Verworfenes, das schon ausgegeben war, meldet dieses Paket. Danach ist es erledigt und verliert seine Version.
// gemeldet: Was in den ausgegebenen Dateien schon als verworfen steht. Wer erst während der Ausgabe verwirft, erfährt es mit dem nächsten Paket.
// fuer: KI-Chat oder Agent, steht nur im Projektverlauf
export function merkeVersion(daten, nummer, jetzt = zeitstempel(), art = 'komplett', enthalten = [], gemeldet = null, fuer = '') {
  const v = { version_id: neueKennung(), projekt_id: daten.PROJEKT[0].projekt_id, nummer, ausgegeben_am: jetzt, art };
  daten.VERSION.push(v);
  if (fuer) merkeVerlauf(daten, 'Ausgegeben', ausgabetitel(v, fuer), { text: art === 'komplett' ? umfangstext(daten) : null }, jetzt);
  for (const z of daten.AENDERUNG) {
    const e = eintragMit(daten, z.eintrag_id);
    if (e && faelltAus(daten, e) && !enthalten.includes(z.eintrag_id)) { if (!gemeldet || gemeldet.includes(z.eintrag_id)) z.version_id = null; continue; }
    if (enthalten.includes(z.eintrag_id) || (!z.version_id && e && e.ablage !== 'papierkorb' && istErledigtAn(daten, e))) z.version_id = v.version_id;
  }
  daten.PROJEKT[0].geaendert_am = jetzt;
  return v;
}

// Bei gleicher Zeit steht die höhere Nummer vorn.
export const versionenVon = (daten) => [...daten.VERSION].sort((a, b) => neuesteZuerst(a.ausgegeben_am || '', b.ausgegeben_am || '') || hoehereZuerst(teileVon(a.nummer) || [], teileVon(b.nummer) || []));

// ---------- Was ist noch nicht geprüft? ----------

export function ungeprueft(daten) {
  const gruppen = { Leer: [], 'Übersprungen': [], Entwurf: [], 'Fragen offen': [], Vorschlag: [] };
  for (const { eintrag } of vorgabenListe(daten)) {
    const s = statusVon(daten, eintrag.eintrag_id);
    if (gruppen[s]) gruppen[s].push(N(eintrag));
  }
  return { gruppen, zahl: Object.values(gruppen).flat().length };
}

// ---------- Inhalt ----------

export const tagVon = (datum) => [nummerText(datum.getDate()), nummerText(datum.getMonth() + 1), datum.getFullYear()].join(sprache() === 'en' ? '/' : '.');
const tagFuerNamen = (datum) => [datum.getFullYear(), nummerText(datum.getMonth() + 1), nummerText(datum.getDate())].join('-');

// Nach diesen Abkürzungen endet kein Satz.
const ABKUERZUNG = /(?:^|[\s(„"])(?:bzw|inkl|exkl|zzgl|max|min|evtl|ggf|usw|etc|ca|vgl|sog|bspw|insb|mind|Nr|Abb|Std|Min|Sek|Tel|Str|Dr|Prof|Co|St)\.$/i;

function saetzeVon(zeile) {
  const aus = [];
  for (const x of zeile.split(/(?<=[\p{L})“"]{3}[.!?]|\d{2}[!?])\s+(?=[\p{Lu}„"])/u)) {
    if (aus.length && ABKUERZUNG.test(aus[aus.length - 1])) aus[aus.length - 1] += ' ' + x;
    else aus.push(x);
  }
  return aus;
}

// Der offene Codeblock nach dieser Zeile, leer, wenn keiner offen ist.
function zaunNach(zaun, zeile) {
  const z = zeile.match(/^\s*(`{3,}|~{3,})(.*)$/);
  if (!z || (zaun && (z[1][0] !== zaun[0] || z[1].length < zaun.length || z[2].trim()))) return zaun;
  return zaun ? '' : z[1];
}

// Aus einem Text werden Punkte zum Abhaken: je Zeile, und je Satz, wenn eine Zeile mehrere hat.
// Überschriften, Einleitungen mit Doppelpunkt, Tabellen und Codeblöcke bleiben, bekommen aber kein Kästchen.
export function abnahmePunkte(text) {
  let zaun = '';
  const block = [];
  const aus = String(text).split('\n').flatMap((roh) => {
    const vorher = zaun;
    zaun = zaunNach(zaun, roh);
    if (vorher || zaun) {
      block.push(roh);
      return zaun ? [] : [{ text: block.splice(0).join('\n'), haken: false }];
    }
    const zeile = roh.trim();
    if (!zeile) return [];
    if (/^#{1,6}\s/.test(zeile)) return [{ text: '**' + zeile.replace(/^#+\s+|[\s#]+$/g, '') + '**', haken: false }];
    if (/^\|/.test(zeile) || /:$/.test(zeile) || /^([-*_=]\s*){3,}$/.test(zeile) ) return [{ text: zeile, haken: false }];
    return saetzeVon(zeile.replace(/^(?:[-*•]\s*(?:\[[ xX]?\]\s*)?|\d{1,2}[.)]\s+)/, '')).map((x) => ({ text: x.trim(), haken: true })).filter((x) => x.text);
  });
  // Ein Codeblock ohne Ende würde alles danach verschlucken.
  return zaun ? [...aus, { text: [...block, zaun].join('\n'), haken: false }] : aus;
}

function abnahmeText(punkte) {
  return punkte.map((x, i) => (i && !(x.haken && punkte[i - 1].haken) && !(x.text.startsWith('|') && punkte[i - 1].text.startsWith('|')) ? '\n' : '') + (x.haken ? '- [ ] ' : '') + x.text).join('\n');
}

// Damit ein Text den Aufbau der Datei nicht stört: Überschriften rutschen unter die der Datei, offene Codeblöcke werden geschlossen.
export function alsAbschnitt(text) {
  let zaun = '';
  const aus = [];
  for (const zeile of String(text).split('\n')) {
    const z = zeile.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
    if (z && (!zaun || (z[1][0] === zaun[0] && z[1].length >= zaun.length && !z[2].trim()))) zaun = zaun ? '' : z[1];
    else if (!zaun) {
      const h = zeile.match(/^\s{0,3}(#{1,6})(?=\s)/);
      if (h) { aus.push('#'.repeat(Math.min(6, h[1].length + 2)) + zeile.trimStart().slice(h[1].length)); continue; }
      // Eine Zeile nur aus = oder - würde den Satz darüber zur Überschrift machen.
      if (/^\s{0,3}(=+|-+)\s*$/.test(zeile) && aus.length && aus[aus.length - 1].trim()) aus.push('');
    }
    aus.push(zeile);
  }
  if (zaun) aus.push(zaun);
  return aus.join('\n');
}

// Skizzen und Bilder liegen unter „bilder“, angehängte Dateien unter „anhaenge“. nummeriert: im Arbeitsordner mit nummerierten Ordnern
export const inOrdner = (plan, nummeriert = false) => plan.map((p) => ({ ...p, name: (nummeriert ? ordnername(p.istBild ? 'entwuerfe' : 'anhaenge', true) : dateiname(p.istBild ? 'bilder' : 'anhaenge')) + '/' + p.name }));
export const paketplan = (daten, nummeriert = false) => inOrdner(anhangsplan(daten, new Set()), nummeriert);

const KENNZEICHEN = jeSprache(() => ({ Leer: T('leer-klein'), 'Übersprungen': T('uebersprungen-nicht'), Entwurf: T('nicht-geprueft'), 'Fragen offen': T('nicht-geprueft-rueckfragen'), Vorschlag: T('nicht-geprueft-ein'), 'Geprüft': T('geprueft-3') }));

export const fuelle = (vorlage, werte) => vorlage.replace(/\{\{(\w+)\}\}/g, (_, x) => werte[x]);

// Gehört in jedes Paket, auch in das Änderungspaket.
export const pruefauftrag = (daten, nummer, datum) => fuelle(artVon(daten) === 'teil' ? vorlage('VORLAGE_CODEPRUEFUNG').replace(T('kannst-du-die-anwendung'), () => T('kannst-du-die-anwendung-2', PRUEFPUNKT_TEAM() + mitbringpruefpunkt(daten, 6))) : vorlage('VORLAGE_CODEPRUEFUNG'), { Mitbringen: artVon(daten) === 'teil' ? '' : mitbringpruefpunkt(daten, 5), Projektname: eineZeile(daten.PROJEKT[0].name), Version: nummer, Datum: tagVon(datum) });
const PRUEFPUNKT_TEAM = () => T('5-zusammenspiel-dies-ist');

// Holt den Inhalt zu einem Dateiplan. dazuVon(id) nennt, was zu einem Eintrag gehört.
export async function sammleDateien(daten, anhaenge, geplant, macheBild) {
  const bilder = [];
  const fehlend = [];
  const plan = [];
  for (const p of geplant) {
    const bytes = p.formen ? await macheBild(p.formen) : anhaenge.get(p.anhang);
    if (!bytes) { fehlend.push(p); continue; }
    plan.push(p);
    // von: der Eintrag, zu dem die Datei gehört
    bilder.push({ name: p.name, daten: bytes, anhang: true, von: p.id });
  }
  const dazuVon = (id) => [...plan.filter((p) => p.id === id).map((p) => '- ' + p.was + ': `' + p.name + '`' + bildinhalt(p)), ...linksFuerKi(daten, id).map((a) => T('link-2', linkOhnePfad(a))),
    ...fehlend.filter((p) => p.id === id).map((p) => T('fehlt-und-ist-nicht', p.name))];
  return { bilder, fehlend, dazuVon };
}

const alsDateien = (texte) => Object.entries(texte).map(([n, x]) => ({ name: dateiname(n), daten: new TextEncoder().encode(x) }));

// Vor dem Bauen soll die KI bei Offenem nachfragen oder etwas vorschlagen. Beim Bauen fragt sie nicht mehr, sondern nimmt die einfachste Lösung und meldet sie.
export const jeRunde = (bauen, schluessel, ...werte) => T(bauen ? schluessel + '-bauen' : schluessel, ...werte);
const nichtFestgelegt = (daten, eintrag) => !!offenesErgebnis(daten, eintrag.eintrag_id) || daten.PRUEFERGEBNIS.some((x) => x.vorgabe_id === eintrag.eintrag_id && x.abgelehnt_am);

// Eine Vorgabe mit Stand, vollem Text, offenem Vorschlag, Rückfragen und Dateien
export function vorgabenAbschnitt(daten, { eintrag, vorgabe }, dazu, bauen = false) {
  const id = eintrag.eintrag_id;
  const fragen = offeneFragen(daten, id).map((f) => '- ' + (f.art === 'später' ? '' : '[' + W(f.art) + '] ') + eineZeile(f.text) + (bauen ? ' ' + empfehlungZu(f) : ''));
  const offen = offenesErgebnis(daten, id);
  const text = textVon(daten, id);
  return ['## ' + nummerText(vorgabe.nummer) + ' ' + eineZeile(N(eintrag)), T('stand-3', KENNZEICHEN[statusVon(daten, id)]), text ? alsAbschnitt(text) : dazu.length ? KEIN_TEXT() : nichtFestgelegt(daten, eintrag) ? jeRunde(bauen, 'nicht-festgelegt-bitte') : vorgabe.uebersprungen_am ? jeRunde(bauen, 'uebersprungen-bitte') : T('leer-klammer'),
    offen ? jeRunde(bauen, 'vorschlag-der-ki-noch', offen.vorschlag.split('\n').map((z) => ('> ' + z).trimEnd()).join('\n')) : '',
    fragen.length ? jeRunde(bauen, 'offene-rueckfragen-nicht', fragen.join('\n')) : '', dazu.length ? T('dazu-gehoert', dazu.join('\n')) : ''].filter(Boolean).join('\n\n');
}

// Nur beim Teilprojekt: das Hauptprojekt zum Nachlesen. haupt: { daten, anhaenge }, oder ohne Daten, wenn es hier fehlt oder gesperrt ist
export async function hauptteil(daten, haupt, macheBild, bauen = false, nummeriert = false) {
  if (artVon(daten) !== 'teil' || !haupt || !haupt.daten) return { da: false, texte: {}, bilder: [], fehlt: [] };
  const h = haupt.daten;
  // Personen gehen nie mit. Bei „Projektmanagement“ stehen sie im Punkt „Beteiligte“.
  const ohne = new Set(istPm(h) ? vorgabenListe(h).filter((x) => rolleVon(x.vorgabe) === 'beteiligte').map((x) => x.eintrag.eintrag_id) : []);
  const { bilder, fehlend, dazuVon } = await sammleDateien(h, haupt.anhaenge, paketplan(h, nummeriert).filter((p) => !ohne.has(p.id)).map((p) => ({ ...p, name: p.name.replace('/', '/' + dateiname('hauptprojekt') + '/') })), macheBild);
  const entschieden = eintraegeVon(h, 'entscheidung').filter((e) => statusName(h, e) === 'Entschieden');
  const wann = h.PROJEKT[0].geaendert_am;
  const text = T('hauptprojekt-stand-vom-nur', eineZeile(h.PROJEKT[0].name), wann ? T('uhr', tagVon(new Date(wann)), new Date(wann).toLocaleTimeString(gebiet(), { hour: '2-digit', minute: '2-digit' })) : T('unbekannt'), vorgabenListe(h).filter((x) => !ohne.has(x.eintrag.eintrag_id)).map((x) => vorgabenAbschnitt(h, x, dazuVon(x.eintrag.eintrag_id), bauen)).join('\n\n'), entschieden.map((e) => '### ' + eineZeile(N(e)) + '\n\n' + entscheidungText(h, e, alsAbschnitt)).concat(beantwortete(h).map((f) => '### ' + eineZeile(f.text) + '\n\n' + antwortText(f, alsAbschnitt))).join('\n\n') || T('noch-keine'));
  return { da: true, texte: { 'HAUPTPROJEKT.md': text }, bilder, fehlt: fehlend.map((p) => p.name) };
}

const HAUPT_FEHLT = () => T('hauptprojekt-md-liegt');
export const hauptFehltText = () => T('das-ist-ein-teilprojekt');

// fuer: '' für alles in einem, 'agent' für den neuen Arbeitsordner, 'weiter' für einen, in dem ein Agent eine Anwendung aus dem KI-Chat übernimmt, 'nachtrag' für eine spätere Ausgabe unter „eingang“
function startprompt(daten, name, stand, hauptDa, fuer, datum, mitgabe) {
  // Der Agent sagt hier nur, was er vorfindet. Gebaut wird erst mit dem nächsten Prompt, deshalb steht kein Auftrag dabei.
  if (fuer === 'weiter') return teilstart(daten, fuelle(vorlage('VORLAGE_AGENT_WEITER'), { Projektname: name, Stand: tagVon(datum), Ordner: ordnername('anwendung', true), Mitbringen: giltMitbringen(daten) ? T('mitbringt-weiter') : '' }), hauptDa);
  const agent = fuer === 'agent' || fuer === 'nachtrag';
  const werte = { Projektname: name, Stand: stand, Baustand: baustand(daten, agent), Auftrag: auftragssatz(daten, mitgabe), Antwort: antwortteil(daten, exportNummer(daten, datum), agent, mitgabe) };
  if (fuer === 'nachtrag') return fuelle(passendZurBauweise(daten, vorlage('VORLAGE_AGENT_NACHTRAG'), true), werte).trimEnd() + '\n' + (artVon(daten) === 'teil' && !hauptDa ? T('das-ist-ein-teilprojekt-2', HAUPT_FEHLT()) : '');
  return teilstart(daten, (agent ? String : fuerChatFassung)(fuelle(passendZurBauweise(daten, vorlage(agent ? 'VORLAGE_AGENT_START' : 'VORLAGE_START_PROMPT'), agent), werte)).trimEnd() + '\n', hauptDa);
}

function teilstart(daten, text, hauptDa) {
  if (artVon(daten) !== 'teil') return text;
  return hauptDa ? text.replace(T('agents-md-vorgaben-md'), T('agents-md-hauptprojekt-md')) : text.replace(T('fang-noch-nicht-an'), () => T('fang-noch-nicht-an-das-ist', HAUPT_FEHLT()));
}

function agentsText(daten, eigene, hauptDa, mitOffenen = false, agent = false, chat = !agent, nummeriert = false) {
  const art = artVon(daten);
  const schnell = schnellabschnitt(daten, agent);
  const unten = (schnell ? schnell + '\n\n' : '') + passendZurBauweise(daten, vorlage('VORLAGE_STAND_SICHERN') + '\n' + vorlage('VORLAGE_AUFRAEUMEN').replaceAll('{{Bereinigung}}', ordnername('bereinigung', nummeriert)));
  const team = TEAMREGELN[art] ? T('im-grossprojekt', TEAMREGELN[art], art === 'teil' && !hauptDa ? '\n\n' + HAUPT_FEHLT() : '') : '';
  return T('regeln-fuer-die-ki-projekt', eineZeile(daten.PROJEKT[0].name), team, passendZurBauweise(daten, REGELN.find((r) => r.titel.startsWith('Für die KI')).zeilen.map((x) => '- ' + W(x)).join('\n')), mitOffenen ? T('offene-aenderungen-md') : '', chat ? fuerChatFassung(unten) : unten, eigene('sicherheit', T('dazu-gibt-es-noch-keine-2')));
}

// Der Inhalt einer Vorgabe für ihre eigene Datei. Steht er nur in einer Skizze oder Datei, wird darauf verwiesen.
const eigeneDatei = (daten, dazuVon) => (rolle, sonst, mache = alsAbschnitt) => {
  const x = vorgabenListe(daten).find((q) => rolleVon(q.vorgabe) === rolle);
  if (!x) return sonst;
  const id = x.eintrag.eintrag_id;
  const text = textVon(daten, id);
  const dazu = dazuVon(id);
  if (!text && !dazu.length) return sonst;
  return T('stand-4', KENNZEICHEN[statusVon(daten, id)], text ? mache(text) : T('dazu-gibt-es-keinen-text'), dazu.length ? T('dazu-gehoert-2', dazu.join('\n')) : '');
};

// Neueste Version oben. nummer: die Version, die gerade ausgegeben wird, oder null, wenn dabei keine entsteht. enthalten: die Änderungen daraus
function changelogText(daten, nummer, datum, art, enthalten) {
  const frueher = versionenVon(daten).filter((v) => v.nummer !== nummer);
  const teile = changelog(daten, frueher);
  const ohne = teile[0] && !teile[0].version ? teile.shift().zeilen : [];
  const neu = enthalten.map((id) => changelogZeile({ eintrag: eintragMit(daten, id), aenderung: zusatzMit(daten, id) }));
  const zeilen = (l) => l.map((z) => '- ' + z.art + ': ' + eineZeile(z.text)).join('\n');
  const offen = eintraegeVon(daten, 'aenderung').filter((e) => !istAbgeschlossen(daten, e) && !enthalten.includes(e.eintrag_id)).map((e) => { const x = changelogZeile({ eintrag: e, aenderung: zusatzMit(daten, e.eintrag_id) }); const t = beimTeilprojekt(daten, e) && teilprojektVon(daten, e.eintrag_id); return t ? { ...x, text: x.text + ' ' + T('klammer-macht-teilprojekt', eineZeile(t.name)) } : x; });
  const block = (kopf, was, l) => T('ausgegeben', kopf, was, l.length ? zeilen(l) + '\n' : '');
  return T('changelog-neueste', offen.length ? T('noch-offen-nicht-umgesetzt', zeilen(offen)) : '', nummer ? block(nummer + ', ' + tagVon(datum), art === 'komplett' ? T('paket') : W('Änderungspaket'), ohne) : ohne.length ? '\n## ' + T('noch-in-keiner-ausgabe') + '\n\n' + zeilen(ohne) + '\n' : '', neu.length ? T('in-dieser-version', zeilen(neu)) : '', teile.map((t) => block(t.version.nummer + (t.version.ausgegeben_am ? ', ' + tagVon(new Date(t.version.ausgegeben_am)) : ''), t.version.art === 'Änderungspaket' ? W('Änderungspaket') : T('paket'), t.zeilen)).join(''));
}

function ideenText(daten, name, stand, dazuVon) {
  const liste = eintraegeVon(daten, 'idee');
  return T('ideen-nichts-davon-ist', name, stand, liste.length ? liste.map((e) => {
    const z = zusatzMit(daten, e.eintrag_id);
    const text = textVon(daten, e.eintrag_id);
    const dazu = dazuVon(e.eintrag_id);
    return '\n## ' + eineZeile(N(e)) + '\n\n' + [T('stand-nutzen-aufwand', ST(statusName(daten, e)), W(z.nutzen || 'offen'), W(z.aufwand || 'offen'), z.von_ki ? T('vorschlag-einer-ki') : ''), text && alsAbschnitt(text), z.grund && statusName(daten, e) === 'Verworfen' && T('verworfen-weil', eineZeile(z.grund)), dazu.length && dazu.join('\n')].filter(Boolean).join('\n\n') + '\n';
  }).join('') : T('noch-keine-2'));
}

export const ideenPlan = (daten, nummeriert = false) => inOrdner(dateiplan(daten, eintraegeVon(daten, 'idee').map((eintrag) => ({ eintrag, nummer: null, vorne: T('idee-2', alsDateiteil(N(eintrag))) }))), nummeriert);

// Von den Entwürfen kommt nur das bestätigte Bild mit.
export const entwurfsPlan = (daten, nummeriert = false) => { const vergeben = new Set(); return eintraegeVon(daten, 'ansicht').flatMap((eintrag) => {
  const v = gewaehlteVariante(daten, eintrag.eintrag_id);
  return v ? dateiplan(daten, [{ eintrag, nummer: null, vorne: T('entwurf', alsDateiteil(N(eintrag))) }]).filter((p) => p.anhang === v.anhang_id).map((p) => {
    const basis = ordnername('entwuerfe', nummeriert) + '/' + T('entwurf-datei') + alsDateiteil(N(eintrag));
    const endung = (p.name.match(/\.\w+$/) || ['.png'])[0];
    let name = basis + endung;
    // Zwei Ansichten können als Dateiname gleich aussehen, auch nur in Groß und Klein verschieden.
    for (let i = 2; vergeben.has(name.toLowerCase()); i++) name = basis + '_' + i + endung;
    vergeben.add(name.toLowerCase());
    return { ...p, name };
  }) : [];
}); };
export const nameIn = (plan) => (anhangId) => (plan.find((p) => p.anhang === anhangId) || {}).name || '';

// Änderungen mit Tests. Tests an Aufgaben ohne Änderung gehen nicht an die KI.
const getesteteAenderungen = (daten, bauen = false) => traegergruppen(daten).map((g) => ({ eintrag: g.eintraege.find((e) => e.art === 'aenderung'), tests: g.tests })).filter((g) => g.eintrag && g.eintrag.ablage !== 'papierkorb' && !istVerworfen(daten, g.eintrag) && !(bauen && beimTeilprojekt(daten, g.eintrag)));

// PLAN.md, TESTS.md und ENTSCHEIDUNGEN.md, soweit es etwas zu sagen gibt
function begleitdateien(daten, name, stand, bauen = false, fuerKi = bauen) {
  const kopf = name + '\n\n' + stand;
  const etappen = etappenVon(daten).length;
  return { ...(etappen ? { 'PLAN.md': planText(daten, kopf, alsAbschnitt, bauen) } : {}), ...(etappen || getesteteAenderungen(daten, fuerKi).length ? { 'TESTS.md': testsText(daten, kopf, getesteteAenderungen(daten, fuerKi)) } : {}), ...(hatEntscheidungen(daten) ? { 'ENTSCHEIDUNGEN.md': entscheidungenText(daten, kopf, alsAbschnitt, bauen) } : {}) };
}

// Liefert { dateien: [{ name, daten }], fehlt: [Namen] }. macheBild(formen) liefert ein PNG als Bytes. fuer 'doku': nur zum Lesen für Menschen
// mitgabe: aus rueckgabeTeile, was die KI sofort umsetzen soll
export async function bauePaket(daten, anhaenge, nummer, macheBild, datum = new Date(), haupt = null, fuer = '', mitgabe = null) {
  const bauen = fuer !== 'doku';
  const nummern = !!fuer && bauen && hatNummern(daten);
  const name = eineZeile(daten.PROJEKT[0].name);
  const stand = T('version-vom', nummer, tagVon(datum));
  const { bilder, fehlend, dazuVon } = await sammleDateien(daten, anhaenge, [...paketplan(daten, nummern), ...ideenPlan(daten, nummern), ...entwurfsPlan(daten, nummern), ...aenderungenPlan(daten, nummern, !bauen), ...(mitgabe && mitgabe.bilder ? mitgabe.bilder(nummern) : [])], macheBild);
  const jetztDran = new Set(mitgabe ? mitgabe.aenderungen : []);
  const offene = offeneAenderungen(daten, !bauen).filter((x) => !jetztDran.has(x.eintrag.eintrag_id));
  const verworfen = verworfeneAenderungen(daten);
  const macheTeile = bauen ? teilprojektteil(daten) : '';
  const mitOffenen = offene.length + verworfen.length > 0 || !!macheTeile;
  const dazu = begleitdateien(daten, name, stand, bauen);
  const h = await hauptteil(daten, haupt, macheBild, bauen, nummern);
  const eigene = eigeneDatei(daten, dazuVon);
  const vorgaben = vorgabenListe(daten).map((x) => vorgabenAbschnitt(daten, x, dazuVon(x.eintrag.eintrag_id), bauen));
  const allgemein = offeneFragen(daten, null).filter((f) => !bauen || f.herkunft !== 'plan').map((f) => '- ' + eineZeile(f.text) + (bauen ? ' ' + empfehlungZu(f) : ''));
  if (allgemein.length) vorgaben.push(jeRunde(bauen, 'offene-rueckfragen-zum', allgemein.join('\n')));
  const entwuerfe = entwurfsText(daten, (id) => (bilder.some((b) => b.name === nameIn(entwurfsPlan(daten, nummern))(id)) ? nameIn(entwurfsPlan(daten, nummern))(id) : ''), alsAbschnitt);
  if (entwuerfe) vorgaben.push(T('gewaehlte-entwuerfe-so-2', entwuerfe));
  const mitgebracht = bauen ? mitbringAbschnitt(daten) : mitbringzeile(daten);
  if (mitgebracht) vorgaben.push(mitgebracht);
  const { gruppen } = ungeprueft(daten);
  const nicht = Object.entries(gruppen).filter(([g]) => g !== 'Leer').flatMap(([, l]) => l).map(eineZeile);
  const leer = gruppen.Leer.map(eineZeile);

  const texte = {
    'START_PROMPT.txt': startprompt(daten, name, stand, h.da, fuer, datum, mitgabe && { ...mitgabe, text: mitgabe.text(dazuVon) }),
    'AGENTS.md': agentsText(daten, eigene, h.da, mitOffenen, !!fuer && bauen, !(!!fuer && bauen), nummern),
    ...h.texte,
    'CLAUDE.md': T('agents-md-alle-regeln'),
    'VORGABEN.md': T('vorgaben-2', name, stand, [nicht.length ? jeRunde(bauen, 'noch-nicht-geprueft-was', nicht.length === 1 ? T('1-vorgabe-ist') : T('vorgaben-sind', nicht.length), nicht.join(', ')) : '', leer.length ? jeRunde(bauen, 'zu-steht-nichts-fest-frag', leer.length === 1 ? T('1-punkt') : T('punkten', leer.length), leer.join(', ')) : ''].filter(Boolean).join('\n\n') || T('alle-vorgaben-sind'), vorgaben.join('\n\n')),
    ...(bauen ? teilstandDatei(daten) : {}),
    'DATENMODELL.md': T('datenmodell-2', name, stand, eigene('datenmodell', T('noch-nicht-beschrieben'))),
    'ABNAHME.md': T('abnahme', name, stand, eigene('abnahme', T('noch-nicht-festgelegt-frag-2'), (x) => T('fertig-ist-es-wenn-alles', abnahmeText(abnahmePunkte(x))))),
    'PRUEFAUFTRAG.md': pruefauftrag(daten, nummer, datum),
    'README.md': T('mit-einer-ki', name, stand, eigene('ziel', T('das-ziel-ist-noch-nicht')), vorlage('HINWEIS_LETZTER_STAND'), h.da ? T('hauptprojekt-md-das-ganze') : '', mitOffenen ? T('offene-aenderungen-md-2') : '', dazu['PLAN.md'] ? T('plan-md-etappen-und-ihr') : '', dazu['TESTS.md'] ? T('tests-md-tests-und') : '', dazu['ENTSCHEIDUNGEN.md'] ? T('entscheidungen-md-offene') : ''),
    'CHANGELOG.md': changelogText(daten, nummer, datum, 'komplett', []),
    'IDEEN.md': ideenText(daten, name, stand, dazuVon),
    ...(mitOffenen ? { 'OFFENE_AENDERUNGEN.md': offeneText(daten, name, stand, offene, dazuVon, verworfen, macheTeile) } : {}),
    ...dazu,
  };
  if (fuer && bauen) texte['AGENTS.md'] = texte['AGENTS.md'].trimEnd() + '\n\n' + fuelle(passendZurBauweise(daten, vorlage('VORLAGE_AGENT_ORDNER'), true), { Name: alsAnwendungsname(name), Ordner: nummern ? ordnername('anwendung', true) : alsAnwendungsname(name), Antworten: ordnername('antworten', nummern), Eingang: T(nummern ? 'ordner-eingang-neu' : 'ordner-eingang-alt', ordnername('anhaenge', nummern)), Dateien: dateiwegweiser([...Object.keys(texte), ...[...bilder, ...h.bilder].map((b) => b.name)], nummern), Kennung: daten.PROJEKT[0].projekt_id });
  if (fuer === 'weiter') texte['AGENTS.md'] = texte['AGENTS.md'].replace(T('versionen-ab-null'), () => T('versionen-weiter'));
  return { fehlt: [...fehlend.map((p) => p.name), ...h.fehlt], dateien: [...alsDateien(texte), ...bilder, ...h.bilder] };
}

// Welche Datei wofür da ist und wann der Agent sie liest
const WEGWEISER = jeSprache(() => ([['START_PROMPT.txt', T('der-auftrag'), T('zuerst-klein')], ['HAUPTPROJEKT.md', T('das-ganze-zu-dem-dieses'), T('vor-dem-planen-und-wenn')], ['VORGABEN.md', T('was-gebaut-werden-soll'), T('vor-dem-planen-danach-den')], ['TEILPROJEKTE.md', T('was-teilprojekte'), T('was-teilprojekte-wann')], ['DATENMODELL.md', T('tabellen-und-beziehungen'), T('bevor-du-etwas-speicherst')], ['PLAN.md', T('die-etappen-und-ihr-stand'), T('vor-jeder-etappe')], ['TESTS.md', T('tests-und-ergebnisse'), T('vor-und-nach-jeder-etappe')], ['ENTSCHEIDUNGEN.md', T('was-entschieden-ist-mit'), T('bevor-du-etwas-anders')], ['ABNAHME.md', T('woran-der-nutzer-erkennt'), T('am-anfang-und-vor-dem')],
  ['CHANGELOG.md', T('was-sich-geaendert-hat'), T('zum-eintragen-nach-jeder')], ['README.md', T('einstieg-fuer-menschen'), T('zum-ergaenzen-nach-jeder')], ['IDEEN.md', T('ideen-nicht-beauftragt'), T('nur-wenn-der-nutzer-danach')], ['OFFENE_AENDERUNGEN.md', T('offene-aenderungen-nicht'), T('nur-wenn-der-nutzer-sie')], ['PRUEFAUFTRAG.md', T('auftrag-fuer-eine-andere'), T('nicht-fuer-dich-nur')], ['CLAUDE.md', T('verweist-auf-diese-datei'), T('gar-nicht')]]));
function dateiwegweiser(namen, nummern) {
  const ordner = (deutsch, was, wann) => { const n = nummern ? ordnername(deutsch === 'bilder' ? 'entwuerfe' : 'anhaenge', true) : dateiname(deutsch); return namen.some((x) => x.startsWith(n + '/')) ? ['| `' + n + '/` | ' + was + ' | ' + wann + ' |'] : []; };
  return T('datei-wofuer-wann-lesen', [...WEGWEISER.filter(([n]) => namen.includes(n)).map((z) => '| `' + dateiname(z[0]) + '` | ' + z[1] + ' | ' + z[2] + ' |'), ...ordner('bilder', T('skizzen-bilder-und'), T('bevor-du-an-der')), ...ordner('anhaenge', T('dateien-des-nutzers-inhalt'), T('wenn-eine-vorgabe-darauf'))].join('\n'));
}

export const arbeitsordnerFuer = (daten) => T('arbeitsordner', alsDateiteil(daten.PROJEKT[0].name));
// Bis zum Plan arbeitet ein Agent in einem eigenen Ordner. Gebaut wird in einem neuen, leeren.
export const planungsordnerFuer = (daten) => T('planungsordner', alsDateiteil(daten.PROJEKT[0].name));
export const planungsregeln = (daten) => T('planungsordner-regeln', eineZeile(daten.PROJEKT[0].name), daten.PROJEKT[0].projekt_id);

// Alles zum Lesen für Menschen, ohne Aufträge an eine KI
const NUR_KI = ['START_PROMPT.txt', 'AGENTS.md', 'CLAUDE.md', 'PRUEFAUFTRAG.md', 'README.md', 'ABNAHME.md', 'DATENMODELL.md'];
export const dokumentationsname = (daten, datum = new Date(), nummer = '') => T('dokumentation-2', alsDateiteil(daten.PROJEKT[0].name) + (nummer ? '_' + nummer : ''), tagFuerNamen(datum));
export async function baueDokumentation(daten, anhaenge, macheBild, datum = new Date(), haupt = null, nummer = '') {
  const { dateien, fehlt } = await bauePaket(daten, anhaenge, nummer || naechsteVersion(daten), macheBild, datum, haupt, 'doku');
  const text = (d) => new TextDecoder().decode(d.daten);
  const stand = nummer ? T('version-vom', nummer, tagVon(datum)) : T('stand-vom', tagVon(datum));
  const texte = dateien.filter((d) => !d.anhang && !NUR_KI.some((n) => dateiname(n) === d.name)).map((d) => ({ name: d.name, text: d.name === 'CHANGELOG.md' ? changelogText(daten, null, datum, 'komplett', []) : text(d).replace(T('version-vom', nummer || naechsteVersion(daten), tagVon(datum)), () => stand) }));
  const protokoll = protokollText(daten);
  const beiTeilen = ereignisdatei(daten);
  if (beiTeilen) texte.push({ name: dateiname('TEILPROJEKTE.md'), text: beiTeilen });
  if (protokoll) texte.push({ name: dateiname('TESTPROTOKOLL.md'), text: protokoll });
  return { name: dokumentationsname(daten, datum, nummer), fehlt, dateien: [...alsDateien(Object.fromEntries(texte.map((x) => [x.name, x.text]))), ...dateien.filter((d) => d.anhang)] };
}

export const paketnameFuer = (daten, nummer, art = 'komplett') => (art === 'komplett' ? T('gesamtausgabe-3') : T('aenderungspaket-3')) + alsDateiteil(daten.PROJEKT[0].name) + '_' + nummer;

// ---------- Änderungspaket ----------

// Was seit der letzten Ausgabe anders ist und welche Änderungen hineinkommen. basis ist null, solange es kein Paket gibt.
export function aenderungsstand(daten) {
  const basis = versionenVon(daten)[0] || null;
  const seit = (zeit) => !!basis && !!zeit && zeit >= (basis.ausgegeben_am || '');
  const offen = offeneAenderungen(daten);
  const verworfen = verworfeneAenderungen(daten);
  // Mit geht, was da ist. Keine Änderung bleibt draußen, weil Angaben fehlen.
  const drin = offen;
  const vorgaben = vorgabenListe(daten).filter((x) => seit(x.eintrag.geaendert_am));
  // Was beim letzten Paket noch galt und seitdem abgelegt wurde, muss die KI auch erfahren.
  const entfallen = daten.EINTRAG.filter((e) => e.art === 'vorgabe' && e.ablage !== 'aktiv' && seit(e.abgelegt_am) && (e.angelegt_am || '') < basis.ausgegeben_am);
  const entscheidungen = eintraegeVon(daten, 'entscheidung').filter((e) => istAbgeschlossen(daten, e) && seit(e.geaendert_am)).map((e) => ({ titel: N(e), text: () => entscheidungText(daten, e, alsAbschnitt) })).concat(beantwortete(daten).filter((f) => seit(f.erledigt_am)).map((f) => ({ titel: f.text, text: () => antwortText(f, alsAbschnitt) })), selbstEntschieden(daten).filter((v) => seit(v.zeit)).map((v) => ({ titel: v.titel, text: () => selbstText(v, alsAbschnitt) })));
  return { basis, offen: offen.length, drin, verworfen, vorgaben, entfallen, entscheidungen, leer: !basis || !(drin.length + verworfen.length + vorgaben.length + entfallen.length + entscheidungen.length) };
}

const feldZeile = (name, wert) => (String(wert || '').trim() ? '**' + name + ':** ' + alsAbschnitt(String(wert).trim()) : '');

const etappeZu = (daten, z) => { const e = z.etappe_id && eintragMit(daten, z.etappe_id); return e && e.ablage !== 'papierkorb' ? (e.ablage === 'aktiv' ? etappenName(daten, e) : N(e)) : ''; };

// Eine Änderung mit allem, was über sie bekannt ist
export const aenderungAbschnitt = (daten, { eintrag, aenderung: z, schon }, kopf, dazu, mitTests = true) => [kopf + eineZeile(N(eintrag)), schon ? T('hinweis-2', schon) : '',
  feldZeile(T('art'), KLASSEN[z.klasse]), feldZeile(T('gehoert-zu-etappe'), etappeZu(daten, z)), feldZeile(T('wo'), z.wo), feldZeile(T('ist-2'), z.ist), versuchsabsatz(daten, eintrag.eintrag_id), feldZeile(T('soll'), z.soll), feldZeile(T('darf-sich-nicht-aendern'), z.bleibt_gleich), feldZeile(T('betrifft'), betrifftText(z)),
  feldZeile(T('prioritaet'), prioritaetName(z.prioritaet)), feldZeile(T('faellig'), z.faellig_am && z.faellig_am.split('-').reverse().join(sprache() === 'en' ? '/' : '.')),
  z.klasse === 'fehler' ? feldZeile(T('schritte-bis-zum-fehler'), z.schritte) : '', mitTests && testsAmPaar(daten, eintrag.eintrag_id).length ? T('tests-7', testlisteZu(daten, testsAmPaar(daten, eintrag.eintrag_id))) : '', dazu.length ? T('dazu-gehoert', dazu.join('\n')) : ''].filter(Boolean).join('\n\n');

// Schon ausgegeben und danach verworfen: Das nächste Paket sagt der KI, dass sie das nicht mehr bauen soll.
export const verworfeneAenderungen = (daten) => daten.EINTRAG.filter((e) => e.art === 'aenderung' && faelltAus(daten, e)).map((eintrag) => ({ eintrag, aenderung: zusatzMit(daten, eintrag.eintrag_id) })).filter((x) => x.aenderung.version_id);
const verworfenText = (liste) => T('verworfen-nicht-mehr-bauen-2', liste.map((x) => '- ' + eineZeile(N(x.eintrag)) + (eineZeile(x.aenderung.grund) ? T('grund-4', eineZeile(x.aenderung.grund)) : '')).join('\n'));

const aenderungVorne = (eintrag, i) => T('aenderung-2', nummerText(i + 1), alsDateiteil(N(eintrag)));

// Was ein Teilprojekt macht, gehört nicht in den Auftrag an die KI, sonst würde es doppelt gebaut. auchTeile: zum Lesen und Zählen
export function offeneAenderungen(daten, auchTeile = false) {
  const schon = (z) => { const v = daten.VERSION.find((x) => x.version_id === z.version_id); return v ? T('schon-in-ausgegeben-noch', v.nummer) : ''; };
  return eintraegeVon(daten, 'aenderung').filter((e) => !istAbgeschlossen(daten, e) && (auchTeile || !beimTeilprojekt(daten, e))).map((eintrag) => { const aenderung = zusatzMit(daten, eintrag.eintrag_id); return { eintrag, aenderung, schon: schon(aenderung) }; });
}
export const aenderungenPlan = (daten, nummeriert = false, auchTeile = false) => inOrdner(dateiplan(daten, offeneAenderungen(daten, auchTeile).map(({ eintrag }, i) => ({ eintrag, nummer: null, vorne: aenderungVorne(eintrag, i) }))), nummeriert);

// Im kompletten Paket: damit die KI weiß, was noch kommt, ohne es zu bauen
const offeneText = (daten, name, stand, offene, dazuVon, verworfen, macheTeile) => T('offene-aenderungen-offen', name, stand, [...offene.map((x, i) => aenderungAbschnitt(daten, x, '## ' + (i + 1) + '. ', dazuVon(x.eintrag.eintrag_id))), ...(verworfen.length ? ['## ' + verworfenText(verworfen)] : []), macheTeile].filter(Boolean).join('\n\n'));

const aenderungsplan = (daten, s, sicherheit, nummern) => inOrdner(dateiplan(daten, [...[...s.vorgaben, ...sicherheit].map((x) => ({ eintrag: x.eintrag, nummer: x.vorgabe.nummer, vorne: nummerText(x.vorgabe.nummer) + '_' + alsDateiteil(N(x.eintrag)) + '_' })),
    ...s.drin.map((x, i) => ({ eintrag: x.eintrag, nummer: null, vorne: aenderungVorne(x.eintrag, i) }))]), nummern);
const ohneNeueSicherheit = (daten, s) => vorgabenListe(daten).filter((x) => rolleVon(x.vorgabe) === 'sicherheit' && !s.vorgaben.includes(x));
// Gehören zum nächsten Änderungspaket Bilder oder andere Dateien?
export const paketHatDateien = (daten) => { const s = aenderungsstand(daten); return !!s.basis && aenderungsplan(daten, s, ohneNeueSicherheit(daten, s), false).length > 0; };
export async function baueAenderungspaket(daten, anhaenge, nummer, macheBild, datum = new Date(), haupt = null, agent = false) {
  const nummern = agent && hatNummern(daten);
  const h = await hauptteil(daten, haupt, macheBild, true, nummern);
  const s = aenderungsstand(daten);
  const name = eineZeile(daten.PROJEKT[0].name);
  const sicherheit = ohneNeueSicherheit(daten, s);
  const plan = aenderungsplan(daten, s, sicherheit, nummern);
  const { bilder, fehlend, dazuVon } = await sammleDateien(daten, anhaenge, plan, macheBild);
  const delta = [...s.vorgaben.map((x) => '#' + vorgabenAbschnitt(daten, x, dazuVon(x.eintrag.eintrag_id), true).replace('## ', T('vorgabe-2'))), ...s.entfallen.map((e) => T('entfallen-diese-vorgabe', eineZeile(N(e)))),
    ...s.entscheidungen.map((e) => T('entscheidung-3', eineZeile(e.titel), e.text())), ...(s.verworfen.length ? ['### ' + verworfenText(s.verworfen)] : []), ...(teilprojektteil(daten) ? ['#' + teilprojektteil(daten)] : [])];
  const umzusetzen = s.drin.map((x, i) => aenderungAbschnitt(daten, x, '### ' + (i + 1) + '. ', dazuVon(x.eintrag.eintrag_id)));
  const werte = { Projektname: name, Version: nummer, Basis: s.basis.nummer, Geaendert: delta.join('\n\n') || T('nichts'), Aenderungen: umzusetzen.join('\n\n') || T('keine-einzelne-aenderung'), Mitbringen: mitbringhinweis(daten) };
  const texte = {
    'Aenderungsauftrag.md': fuelle(vorlage('VORLAGE_AENDERUNG'), werte) + (agent ? '' : '\n' + dateienAbschnitt(daten, true) + '\n'),
    'AGENTS.md': agentsText(daten, eigeneDatei(daten, dazuVon), h.da, false, false, !agent, nummern),
    ...h.texte,
    'PRUEFAUFTRAG.md': pruefauftrag(daten, nummer, datum),
    'README.md': T('aenderungspaket-version', name, nummer, tagVon(datum), s.basis.nummer, vorlage('HINWEIS_LETZTER_STAND')),
    'CHANGELOG.md': changelogText(daten, nummer, datum, 'Änderungspaket', s.drin.map((x) => x.eintrag.eintrag_id)),
  };
  return { fehlt: [...fehlend.map((p) => p.name), ...h.fehlt], dateien: [...alsDateien(texte), ...bilder, ...h.bilder], enthalten: s.drin.map((x) => x.eintrag.eintrag_id) };
}

// ---------- Einzelne Aufträge ----------

// Diese Vorgaben genügen für Entwürfe: Ziel, Funktionen, Nutzer, Typischer Ablauf, Vorbild, Technische Grenzen
const FUER_ENTWURF = ['ziel', 'funktionen', 'nutzer', 'ablauf', 'vorbild', 'grenzen'];
export const vorgabenFuerEntwurf = (daten) => vorgabenListe(daten).filter((x) => FUER_ENTWURF.includes(rolleVon(x.vorgabe)));

// seiten: was der Nutzer genannt hat. Leer heißt, die KI schlägt sie vor.
export function entwurfsauftrag(daten, seiten = '') {
  const da = eintraegeVon(daten, 'ansicht').map((e) => eineZeile(N(e))).join(', ');
  return fuelle(vorlage('VORLAGE_ENTWURF'), { Projektname: eineZeile(daten.PROJEKT[0].name), Seiten: eineZeile(seiten) ? T('diese-seiten-brauche-ich', eineZeile(seiten)) : T('schlage-vor-welche-noetig', da ? T('schon-angelegt', da) : ''), Dabei: vorgabenFuerEntwurf(daten).map((x) => eineZeile(N(x.eintrag))).join(', ') || T('noch-keine-vorgaben'), Mitbringen: giltMitbringen(daten) ? '\n' + (sprache() === 'en' ? 8 : 7) + '. ' + mitbringentwurf(daten) : '' });
}

export const auftragsname = (daten, art, datum = new Date()) => ({ entwurf: T('entwuerfe-2'), plan: T('planauftrag'), test: T('testauftrag'), zweitpruefung: T('zweitpruefung-2') })[art].replace(/ /g, '_') + '_' + alsDateiteil(daten.PROJEKT[0].name) + '_' + tagFuerNamen(datum);
// art: entwurf, plan, test oder zweitpruefung. Liefert { name, dateien, fehlt, danach }.
export async function baueAuftrag(daten, anhaenge, art, macheBild, { etappe, version = '', datum = new Date(), haupt = null, seiten = '', gezeichnet = [], imArbeitsordner = false } = {}) {
  const nummern = imArbeitsordner && hatNummern(daten);
  // Planen und prüfen lässt sich ein Modul nur mit dem Blick auf das Ganze.
  const h = art === 'plan' || art === 'zweitpruefung' ? await hauptteil(daten, haupt, macheBild, false, nummern) : { texte: {}, bilder: [], fehlt: [] };
  const projekt = eineZeile(daten.PROJEKT[0].name);
  const stand = T('stand-vom', tagVon(datum));
  const nur = art === 'entwurf' ? vorgabenFuerEntwurf(daten) : vorgabenListe(daten);
  const mitDateien = art === 'entwurf' || art === 'plan';
  // Was die KI in diesem Chat selbst gezeichnet hat, kennt sie schon.
  // Das gilt nur für ihr letztes Bild je Seite. Ein früheres muss mit, sonst nähme sie das falsche.
  const zuletzt = new Map(gezeichnet.map((id) => daten.VARIANTE.find((v) => v.variante_id === id)).filter(Boolean).map((v) => [v.ansicht_id, v.anhang_id]));
  const imChat = new Set(zuletzt.values());
  const plan = mitDateien ? [...inOrdner(dateiplan(daten, nur.map((x) => ({ eintrag: x.eintrag, nummer: x.vorgabe.nummer, vorne: nummerText(x.vorgabe.nummer) + '_' + alsDateiteil(N(x.eintrag)) + '_' }))), nummern), ...(art === 'plan' ? entwurfsPlan(daten, nummern).filter((p) => !imChat.has(p.anhang)) : [])] : [];
  const { bilder, fehlend, dazuVon } = await sammleDateien(daten, anhaenge, plan, macheBild);
  const vorhanden = (id) => { const n = nameIn(plan)(id); return bilder.some((b) => b.name === n) ? n : ''; };
  const entwuerfe = art === 'plan' ? entwurfsText(daten, vorhanden, alsAbschnitt, (v) => imChat.has(v.anhang_id)) : '';
  const vorgaben = T('vorgaben-3', projekt, stand, [...nur.map((x) => vorgabenAbschnitt(daten, x, dazuVon(x.eintrag.eintrag_id))), mitbringAbschnitt(daten)].filter(Boolean).join('\n\n'), entwuerfe ? T('gewaehlte-entwuerfe', entwuerfe) : '');
  const modell = T('datenmodell-2', projekt, stand, eigeneDatei(daten, dazuVon)('datenmodell', T('noch-nicht-beschrieben-2')));
  const begleitung = begleitdateien(daten, projekt, stand, false, true);
  const e = etappe && eintragMit(daten, etappe);
  let texte;
  if (art === 'entwurf') texte = { 'Entwurfsauftrag.md': entwurfsauftrag(daten, seiten), 'VORGABEN.md': vorgaben };
  else if (art === 'plan') {
    const dabei = { ...h.texte, 'VORGABEN.md': vorgaben, ...teilstandDatei(daten), 'DATENMODELL.md': modell, ...begleitung };
    const was = { 'TEILPROJEKTE.md': T('was-teilprojekte'), 'HAUPTPROJEKT.md': T('das-ganze-zu-dem-dieses-2'), 'VORGABEN.md': T('was-gebaut-werden-soll'), 'DATENMODELL.md': T('tabellen-und-beziehungen'), 'PLAN.md': T('die-bisherigen-etappen'), 'TESTS.md': T('bisherige-tests-und'), 'ENTSCHEIDUNGEN.md': T('offene-und-getroffene') };
    const ohneHaupt = artVon(daten) === 'teil' && !h.da ? T('das-ist-ein-teilprojekt-3', HAUPT_FEHLT()) : '';
    texte = { 'Planauftrag.md': fuelle(vorlage('VORLAGE_PLAN'), { Projektname: projekt, Exportnummer: exportNummer(daten, datum), Dateien: [...Object.keys(dabei).map((n) => '- ' + dateiname(n) + ': ' + was[n]), ...[...bilder, ...h.bilder].map((b) => T('gehoert-zu-den-vorgaben', b.name, h.bilder.includes(b) ? T('des-hauptprojekts') : ''))].join('\n') + ohneHaupt, Mitbringen: giltMitbringen(daten) ? '\n8. ' + mitbringplan(daten) : '', JetztDu: jetztDu(T('danach-plan')) }), ...dabei };
  } else if (art === 'test') texte = { 'Testauftrag.md': fuelle(vorlage('VORLAGE_TEST'), { Projektname: projekt, Etappe: eineZeile(etappenName(daten, e)), Fertig: alsAbschnitt(zusatzMit(daten, etappe).fertig_wenn || T('nicht-festgelegt')), Tests: testliste(daten, etappe) }) };
  else texte = { 'PRUEFAUFTRAG.md': pruefauftrag(daten, version, datum), ...h.texte, 'VORGABEN.md': vorgaben, 'DATENMODELL.md': modell, ...begleitung };
  return { name: auftragsname(daten, art, datum), fehlt: [...fehlend.map((p) => p.name), ...h.fehlt], dateien: [...alsDateien(texte), ...bilder, ...h.bilder] };
}
