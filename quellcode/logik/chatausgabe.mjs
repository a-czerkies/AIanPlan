// Gesamtausgabe für einen KI-Chat: eine Textdatei nur mit dem, was jetzt zum Bauen nötig ist, dazu wenige Bilder. Reine Logik.
import { mitbringAbschnitt } from './mitbringtext.mjs';
import { N, T, W } from './sprache.mjs';
import { REGELN } from './datenmodell.mjs';
import { beantwortete, bereichName, empfehlungZu, empfehlungZuEntscheidung, entwurfsText, selbstEntschieden } from './auftraege.mjs';
import { alsLesbar } from './einedatei.mjs';
import { eintraegeVon, statusName, zusatzMit } from './eintraege.mjs';
import { tafelplan } from './gesamt.mjs';
import { aenderungenPlan, alsAbschnitt, eineZeile, entwurfsPlan, fuelle, hauptFehltText, hauptteil, nameIn, offeneAenderungen, paketplan, sammleDateien, tagVon, verworfeneAenderungen, vorgabenAbschnitt } from './paket.mjs';
import { ERGEBNISWORT, bestandenName, ergebnisVon, etappenName, etappenStand, etappenVon, gewaehlterWeg, istFrei, maengelText, naechsteEtappe, ohneMangel, schnellEtappen, sollVon, testnummern, testsVon } from './plan.mjs';
import { ordnername } from './ordnernamen.mjs';
import { alsAnwendungsname, alsDateiteil, exportNummer, offeneFragen } from './pruefung.mjs';
import { vorgabenListe } from './projekt.mjs';
import { artVon } from './team.mjs';
import { vorlage } from './vorlagen_paket.mjs';
import { teilstaendeText } from './teilstandtext.mjs';
import { fuerChatFassung } from './schnelltexte.mjs';
import { antwortteil, auftragssatz, baustand, passendZurBauweise, schnellzahl } from './bauprompt.mjs';

// Jede gültige Entscheidung in einer Zeile
export function gueltigeEntscheidungen(daten) {
  const alte = eintraegeVon(daten, 'entscheidung').filter((e) => statusName(daten, e) === 'Entschieden').map((e) => ({ frage: N(e), antwort: (gewaehlterWeg(daten, e.eintrag_id) || {}).text || zusatzMit(daten, e.eintrag_id).grund || T('ohne-festgehaltene-antwort') }));
  return [...alte, ...beantwortete(daten).map((f) => ({ frage: f.text, antwort: f.antwort })), ...selbstEntschieden(daten).map((v) => ({ frage: v.titel, antwort: T('entschieden-kurz', v.wer ? T('kurz-von', v.wer) : '', v.grund ? T('kurz-grund', v.grund) : '') }))].map((x) => ({ frage: eineZeile(x.frage), antwort: eineZeile(x.antwort) }));
}

const ohnePunkt = (text) => eineZeile(text).replace(/[.\s]+$/, '');

function planTeil(daten) {
  const etappen = etappenVon(daten);
  if (!etappen.length) return '';
  const naechste = naechsteEtappe(daten);
  const zusammen = schnellEtappen(daten);
  return T('plan-3', istFrei(daten) ? T('der-plan-ist-freigegeben-3', zusammen.length ? T('schnell-baust-du-alle', zusammen.length) : naechste ? T('als-naechstes-baust-du', etappenName(daten, naechste)) : T('alle-etappen-sind')) : T('der-plan-ist-noch-nicht-2'), etappen.map((e) => {
      const z = zusatzMit(daten, e.eintrag_id);
      const kopf = '## ' + eineZeile(etappenName(daten, e)) + '\n\n';
      const fertig = T('fertig-wenn', z.fertig_wenn ? alsAbschnitt(z.fertig_wenn) : T('noch-nicht-festgelegt'));
      // Abgenommenes ist gebaut und getestet. Dafür genügt, was es kann.
      return kopf + (etappenStand(daten, e) === 'Abgenommen' ? [T('schon-gebaut-und', fertig), maengelText(daten, testsVon(daten, e.eintrag_id))].filter(Boolean).join('\n\n') : [zusammen.includes(e) ? (z.gebaut_am ? T('sie-ist-schon-gebaut-aber').trim() : '') : e === naechste ? T('diese-etappe-ist-jetzt', z.gebaut_am ? T('sie-ist-schon-gebaut-aber') : '') : T('kommt-danach-2') + (z.gebaut_am ? T('sie-ist-schon-gebaut-aber') : ''), z.inhalt ? alsAbschnitt(z.inhalt) : '', fertig].filter(Boolean).join('\n\n'));
    }).join('\n\n'));
}

function testTeil(daten) {
  const zusammen = schnellzahl(daten);
  const offen = etappenVon(daten).filter((e) => etappenStand(daten, e) !== 'Abgenommen').slice(0, zusammen || 2);
  const nr = testnummern(daten);
  const teile = offen.map((e) => ({ e, tests: testsVon(daten, e.eintrag_id) })).filter((x) => x.tests.length);
  return !teile.length ? '' : T(zusammen ? 'schnell-tests-aller' : 'tests-nur-die-laufende-und', teile.map(({ e, tests }) => '## ' + eineZeile(etappenName(daten, e)) + '\n\n' + [ohneMangel(daten, tests).map((t) => {
    const z = zusatzMit(daten, t.eintrag_id);
    const erg = ergebnisVon(daten, t.eintrag_id);
    return T('so-erwartet-2', nr.get(t.eintrag_id), eineZeile(bestandenName(daten, t.eintrag_id)), bereichName(z.bereich), ohnePunkt(z.vorgehen || T('nicht-beschrieben')), ohnePunkt(sollVon(daten, t.eintrag_id) || T('nicht-beschrieben')), erg ? T('bisher-2', ERGEBNISWORT[erg]) : '');
  }).join('\n'), maengelText(daten, tests)].filter(Boolean).join('\n\n')).join('\n\n'));
}

// Was der KI-Chat nicht bekommt, in einer Zeile, damit die KI danach fragen kann
function weggelassen(daten, dabei = 0) {
  const zahl = (n, eins, mehr) => (n ? n + ' ' + (n === 1 ? eins : mehr) : '');
  const naechste = etappenVon(daten).filter((e) => etappenStand(daten, e) !== 'Abgenommen').slice(0, schnellzahl(daten) || 2);
  const andere = etappenVon(daten).filter((e) => !naechste.includes(e)).reduce((n, e) => n + testsVon(daten, e.eintrag_id).length, 0);
  const teile = [zahl(andere, T('test-anderer-etappen'), T('tests-anderer-etappen')), daten.TESTERGEBNIS.length ? T('der-testverlauf') : '', zahl(eintraegeVon(daten, 'idee').length, T('idee-nicht-beauftragt'), T('ideen-nicht-beauftragt')),
    zahl(offeneAenderungen(daten).length - dabei, T('offene-aenderung-noch'), T('offene-aenderungen-noch')), T('gruende-und-verlauf-der'), T('das-changelog')].filter(Boolean);
  return T('weggelassen-brauchst-du', teile.join('; '));
}

// werkzeuge: { macheBild(formen), masse(bytes, name), macheTafel(tafel, bilder) }. einzeln: keine Bildtafeln.
// Hier zählt der Inhalt: Der Prüfstand entfällt, und Punkte ohne Text stehen gesammelt in einer Zeile.
function chatVorgaben(daten, dazuVon) {
  const leere = [];
  const teile = vorgabenListe(daten).map((x) => {
    const text = vorgabenAbschnitt(daten, x, dazuVon(x.eintrag.eintrag_id), true).replace(/^(## .*\n\n)(?:Stand|Status): .*\n\n/, '$1');
    const m = text.match(/^## (.*)\n\n\((?:leer|empty)\)$/);
    if (m) leere.push(m[1]);
    return m ? '' : text;
  });
  return T('vorgaben-alles-hier-gilt', leere.length ? T('zu-diesen-punkten-steht', leere.join(', ')) : '', [...teile, mitbringAbschnitt(daten)].filter(Boolean).join('\n\n'));
}

// Liefert { text, dateien: [{ name, daten }], fehlt, ohnePlatz }. ohnePlatz: im Projekt da, aber mehr als die erlaubte Zahl
export async function baueChatausgabe(daten, anhaenge, nummer, { macheBild, masse, macheTafel }, { datum = new Date(), haupt = null, einzeln = false, mitgabe = null, hoechstens = Infinity } = {}) {
  const name = eineZeile(daten.PROJEKT[0].name);
  const vorsatz = T('gesamtausgabe-2', alsDateiteil(name), nummer);
  const entwuerfe = entwurfsPlan(daten);
  const { bilder, fehlend, dazuVon } = await sammleDateien(daten, anhaenge, [...entwuerfe, ...paketplan(daten), ...(mitgabe ? aenderungenPlan(daten).filter((p) => mitgabe.aenderungen.includes(p.id)).concat(mitgabe.bilder ? mitgabe.bilder(false) : []) : [])], macheBild);
  const h = await hauptteil(daten, haupt, macheBild, true);
  const alle = [...bilder, ...h.bilder];

  const istBild = (b) => /\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(b.name);
  const mass = [];
  for (const b of alle.filter(istBild)) { const m = einzeln ? null : await masse(b.daten, b.name); mass.push({ name: b.name, breite: m ? m.breite : 0, hoehe: m ? m.hoehe : 0 }); }
  let plan = einzeln ? { tafeln: [], einzeln: mass.map((b) => b.name) } : tafelplan(mass);
  // Reichen die Plätze nicht, rücken die Bilder enger zusammen, bevor eines fehlt.
  const andere = alle.filter((b) => !istBild(b) && alsLesbar(b) === null).length;
  for (const m of [0.5, 0.35, 0.2]) if (!einzeln && plan.tafeln.length + plan.einzeln.length + andere > hoechstens) { const enger = tafelplan(mass, m); if (enger.tafeln.length + enger.einzeln.length < plan.tafeln.length + plan.einzeln.length) plan = enger; }
  // Wo ein Bild am Ende steht, im Wortlaut für den Text
  const wo = new Map();
  const dateien = [];
  let nr = 0;
  for (const [i, t] of plan.tafeln.entries()) {
    const datei = T('bildtafel-png', vorsatz, i + 1);
    const felder = t.felder.map((f) => { nr += 1; wo.set(f.name, T('auf-feld', datei, nr)); return { ...f, titel: nr + '  ' + f.name.split('/').pop().replace(/\.\w+$/, '').replace(/_/g, ' ') }; });
    dateien.push({ name: datei, daten: await macheTafel({ ...t, felder }, alle) });
  }
  const eigene = [];
  const ohnePlatz = [];
  const vergeben = new Set(dateien.map((d) => d.name.toLowerCase()));
  // Bilder zuerst: Bei wenig Platz fehlt eher ein Anhang als ein Entwurf.
  for (const b of [...alle.filter(istBild), ...alle.filter((x) => !istBild(x))]) {
    if (wo.has(b.name)) continue;
    const text = istBild(b) ? null : alsLesbar(b);
    if (text !== null) { wo.set(b.name, T('steht-unten-im-text-als', b.name)); eigene.push({ name: b.name, text }); continue; }
    if (dateien.length >= hoechstens) { wo.set(b.name, T('liegt-nicht-bei', b.name.split('/').pop())); ohnePlatz.push(b.name.split('/').pop()); continue; }
    const m = (vorsatz + '__' + b.name.split('/').slice(1).join('_')).match(/^(.*?)(\.[^.]*)?$/s);
    let datei = m[0];
    for (let n = 2; vergeben.has(datei.toLowerCase()); n++) datei = m[1] + '_' + n + (m[2] || '');
    vergeben.add(datei.toLowerCase());
    wo.set(b.name, T('eigene-datei', datei));
    dateien.push({ name: datei, daten: b.daten });
  }
  // In den Abschnitten stehen die Namen aus dem Paket. Hier zeigen sie auf Tafel, Datei oder Anhang im Text.
  const verweise = (text) => text.replace(/`([^`\n]+)`/g, (ganz, n) => wo.get(n) || ganz);

  const bildname = (id) => { const n = nameIn(entwuerfe)(id); return wo.has(n) ? n : ''; };
  const entwurf = entwurfsText(daten, bildname, alsAbschnitt).replace(/^(?:Bild|Image): /gm, T('bild-4'));
  const entscheidungen = gueltigeEntscheidungen(daten);
  const offene = [...offeneFragen(daten, null).map((f) => f.text + ' ' + empfehlungZu(f)), ...eintraegeVon(daten, 'entscheidung').filter((e) => statusName(daten, e) === 'Offen').map((e) => N(e) + ' ' + empfehlungZuEntscheidung(daten, e))].map(eineZeile);
  const verworfen = verworfeneAenderungen(daten);
  const auftrag = fuerChatFassung(fuelle(passendZurBauweise(daten, vorlage('VORLAGE_CHAT')), { Projektname: name, Name: alsAnwendungsname(name), Stand: T('version-vom', nummer, tagVon(datum)), Beilagen: dateien.length ? T('und-in', dateien.length === 1 ? T('einer-beigelegten-datei') : T('beigelegten-dateien', dateien.length)) : '', Baustand: baustand(daten), Auftrag: auftragssatz(daten, mitgabe && { ...mitgabe, text: verweise(mitgabe.text(dazuVon)) }), Antwort: antwortteil(daten, exportNummer(daten, datum), false, mitgabe) }));
  const zaun = (text) => { let z = '~~~'; while (text.includes(z)) z += '~'; return z; };
  const teile = [auftrag.trimEnd(),
    dateien.length ? T('beigelegte-dateien-fehlt', dateien.map((d) => '- `' + d.name + '`').join('\n')) : '',
    artVon(daten) === 'teil' && !h.da ? T('teilprojekt-2', hauptFehltText()) : '',
    h.da ? verweise(alsHauptteil(h.texte['HAUPTPROJEKT.md'])) : '',
    verweise(chatVorgaben(daten, dazuVon)),
    teilstaendeText(daten),
    entwurf ? T('gewaehlte-entwuerfe-so', verweise(entwurf)) : '',
    planTeil(daten), testTeil(daten),
    entscheidungen.length ? T('entschieden-daran-haeltst', entscheidungen.map((x) => '- ' + x.frage + ' → ' + x.antwort).join('\n')) : '',
    offene.length ? T('noch-nicht-entschieden-2', offene.map((x) => '- ' + x).join('\n')) : '',
    verworfen.length ? T('verworfen-nicht-mehr-bauen', verworfen.map((x) => '- ' + eineZeile(N(x.eintrag))).join('\n')) : '',
    T('regeln-2', passendZurBauweise(daten, REGELN.find((r) => r.titel.startsWith('Für die KI')).zeilen.filter((x) => !/Paket|REVIEW\.md|Projektdateien/.test(x)).map((x) => '- ' + W(x)).join('\n'))),
    alsAufraeumteil(passendZurBauweise(daten, vorlage('VORLAGE_AUFRAEUMEN').replaceAll('{{Bereinigung}}', ordnername('bereinigung', false)))),
    eigene.length ? T('anhaenge-im-text', eigene.map((x) => '## `' + x.name + '`\n\n' + zaun(x.text) + '\n' + x.text.trimEnd() + '\n' + zaun(x.text)).join('\n\n')) : '',
    weggelassen(daten, mitgabe ? mitgabe.aenderungen.length : 0)];
  return { name: vorsatz, text: teile.filter(Boolean).join('\n\n') + '\n\n' + T('ende-der-datei') + '\n', dateien, fehlt: [...fehlend.map((p) => p.name), ...h.fehlt], ohnePlatz };
}
const alsAufraeumteil = (text) => text.trim().replace(/^## /, '# ');

// Mehr als zehn Dateien nehmen manche Chats nicht an. AUFTRAG.md und die Anleitung zählen mit.
export const CHAT_DATEIEN = 10;
// Die eine ZIP-Datei für den KI-Chat, ohne Unterordner. q: Ergebnis von baueChatausgabe. weiter: Text der Anleitung für den Nutzer
export const chatDateien = (q, weiter, namen = ['AUFTRAG.md', 'SO_GEHT_ES_WEITER.txt']) => [{ name: namen[0], daten: new TextEncoder().encode(q.text) }, ...q.dateien, { name: namen[1], daten: new TextEncoder().encode(weiter) }];
// Dieselben Schritte wie in der App, für den Nutzer. satz: was er der KI schreibt. fassung: Er hängt auch seine gebaute Anwendung an. entwuerfeZuerst: der Satz an die KI, wenn sie zuerst Entwürfe zeigt
export function chatAnleitung({ zip, satz, fassung = false, entwuerfeZuerst = '', schnell = false }) {
  const schritte = [T('haeng-die-zip-an') + ' ' + T('zip-in-den-chat-ziehen') + ' (' + zip + ')', fassung ? T('haeng-letzte-fassung-an') : '', T('fueg-satz-dazu') + '\n   ' + T('zeichen', satz)].filter(Boolean);
  return [T('so-geht-es-weiter-kopf'), T('jetzt-ganz-neuer-chat'), schritte.map((x, i) => (i + 1) + '. ' + x).join('\n\n'), T('chat-nimmt-zip-nicht') + '\n' + T('entpacke-und-zieh-alle'),
    entwuerfeZuerst ? T('ki-zeigt-zuerst') + ' ' + T('ki-zeigt-zuerst-satz') + '\n' + T('zeichen', entwuerfeZuerst) : '', T(schnell ? 'schnell-geht-es-danach' : 'so-geht-es-danach')].filter(Boolean).join('\n\n') + '\n';
}

// Das Hauptprojekt steht in derselben Datei. „VORGABEN.md“ gibt es hier nicht.
const alsHauptteil = (text) => text.trimEnd().replace(T('steht-in-vorgaben-md'), T('steht-unten-unter-vorgaben'));
