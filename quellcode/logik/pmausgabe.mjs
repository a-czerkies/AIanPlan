// Was bei „Projektmanagement“ herauskommt: alles für einen neuen KI-Chat, der Zusatz zur Dokumentation und was beim Abschließen noch offen ist. Reine Logik.
// Für die KI nie: Notizen, Links, Teilnehmer, Archiv und Papierkorb.
import { N, T, W, dateiname, zeigeText } from './sprache.mjs';
import { eintraegeVon, eintragMit, istAbgeschlossen, statusName, zusatzMit } from './eintraege.mjs';
import { etappenVon } from './plan.mjs';
import { heuteTag } from './heute.mjs';
import { werMacht, personenListe } from './personen.mjs';
import { textVon } from './projekt.mjs';
import { nachZeit } from './termine.mjs';
import { istZu, offenGrund, offenIn } from './pmplan.mjs';
import { tagFuerKi } from './pmstand.mjs';
import { alsDateiteil } from './pruefung.mjs';
import { entwurfsPlan, paketplan, sammleDateien } from './paket.mjs';
import { pmVorlage } from './vorlagen_pm.mjs';
import { teilstaendeVon, teilstandDatei } from './teilstandtext.mjs';
import { berichtLesbar, unterlagenDer, vorschlagLesbar } from './lesbar.mjs';
import { angabenMitQuelle } from './pmvorschlag.mjs';
import { berichteVon, berichtsdatei, berichtsstand, standteile, standtext } from './bericht.mjs';

const PLAETZE_CHAT = 10;
const ohneUmbruch = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
const textBytes = (x) => new TextEncoder().encode(x);
const abschnittsliste = (titel, zeilen, leer = T('nichts-eingetragen')) => '## ' + titel + '\n\n' + (zeilen.length ? zeilen.map((z) => '- ' + z).join('\n') : leer);
const offeneWidersprueche = (daten) => daten.VORSCHLAG.filter((v) => v.art === 'widerspruch' && !v.entschieden_am && vorschlagLesbar(v));

// daten: Im Hauptprojekt mit eingelesenen Ständen kommt eine Datei dazu.
export const CHATDATEIEN = (daten = null) => [['AUFTRAG.md', T('was-auftrag')], ['PROJEKT.md', T('was-projekt')], ['PLAN.md', T('was-plan')], ['TERMINE.md', T('was-termine')], ['AUFGABEN.md', T('was-aufgaben')], ['OFFEN.md', T('was-offen')], ...(daten && teilstaendeVon(daten).length ? [['TEILPROJEKTE.md', T('was-teilprojekte')]] : []), ['SO_GEHT_ES_WEITER.txt', T('was-weiter')]].map(([n, x]) => [dateiname(n), x]);

// Liefert { name, dateien, ohnePlatz, fehlt }
export async function bauePmChatzip(daten, anhaenge, macheBild, jetzt = new Date()) {
  const s = berichtsstand(daten, jetzt);
  const t = standteile(s);
  const kopf = '# ' + T('stand-kopf', s.name, tagFuerKi(s.tag));
  const personen = personenListe(daten).map((p) => [ohneUmbruch(p.name), (p.schreibweisen || []).length ? T('genannt-wort') + ': ' + p.schreibweisen.map(ohneUmbruch).join(', ') : null, p.bin_ich ? T('ich-wort') : null].filter(Boolean).join(' | '));
  const widersprueche = offeneWidersprueche(daten).map((v) => ohneUmbruch(v.titel) + ': ' + angabenMitQuelle(daten, v).map((a) => '„' + ohneUmbruch(a.text) + '“' + (a.quelle ? ' (' + ohneUmbruch(a.quelle) + ')' : '')).join(' / '));
  const ideen = eintraegeVon(daten, 'idee').filter((e) => !istAbgeschlossen(daten, e)).map((e) => ohneUmbruch(e.titel) + ' | ' + T('status-wort') + ': ' + W(statusName(daten, e)));
  const offen = [t.fragen, abschnittsliste(T('widersprueche'), widersprueche), ideen.length ? abschnittsliste(T('ideen-unentschieden'), ideen) : null];
  const texte = { 'PROJEKT.md': [kopf, t.vorgaben, personen.length ? abschnittsliste(T('personen-wort'), personen) : null, t.entscheidungen], 'PLAN.md': [kopf, t.etappen, t.aenderungen, t.tests], 'TERMINE.md': [kopf, t.termine], 'AUFGABEN.md': [kopf, t.aufgaben], 'OFFEN.md': [kopf, ...offen] };
  const teile = teilstandDatei(daten)['TEILPROJEKTE.md'];
  if (teile) texte['TEILPROJEKTE.md'] = [teile.trimEnd()];
  const { bilder, fehlend } = await sammleDateien(daten, anhaenge, [...entwurfsPlan(daten), ...paketplan(daten)], macheBild);
  const platz = PLAETZE_CHAT - Object.keys(texte).length - 2;
  const vergeben = new Set();
  const beilagen = bilder.map((b) => { const voll = b.name.split('/').pop(); const m = /^(.*?)(\.[^.]*)?$/s.exec(voll); let n = voll; for (let i = 2; vergeben.has(n.toLowerCase()); i += 1) n = m[1] + '_' + i + (m[2] || ''); vergeben.add(n.toLowerCase()); const e = eintragMit(daten, b.von); return { name: n, daten: b.daten, zeile: '- ' + n + ': ' + (e.art === 'ansicht' ? T('bestaetigter-entwurf', N(e)) : T('datei-zum-punkt', N(e))) }; });
  const name = T('neuer-chat-zip', alsDateiteil(s.name), s.tag);
  const auftrag = pmVorlage('AUFTRAG_PM', { Projektname: s.name, Heute: tagFuerKi(heuteTag(jetzt)), Dateien: [...(teile ? ['- ' + dateiname('TEILPROJEKTE.md') + ': ' + T('was-teilprojekte')] : []), ...beilagen.slice(0, platz).map((b) => b.zeile)].join('\n') }).replace(/\n{3,}/g, '\n\n');
  const weiter = [T('so-geht-es-weiter-kopf'), T('jetzt-ganz-neuer-chat'), '1. ' + T('zieh-zip-hinein') + ' ' + T('chat-nimmt-keine-zip-einzeln') + ' (' + name + '.zip)', '2. ' + T('schreib-dazu', T('lies-auftrag-kurz')), '3. ' + T('stell-deine-fragen'), T('nichts-kommt-zurueck')].join('\n\n') + '\n';
  return { name, ohnePlatz: beilagen.slice(platz).map((b) => b.name), fehlt: fehlend.map((x) => x.name.split('/').pop()),
    dateien: [[ 'AUFTRAG.md', auftrag], ...Object.entries(texte).map(([n, x]) => [n, x.filter(Boolean).join('\n\n') + '\n'])].map(([n, x]) => ({ name: dateiname(n), daten: textBytes(x) })).concat(beilagen.slice(0, platz).map(({ name: n, daten: x }) => ({ name: n, daten: x })), [{ name: dateiname('SO_GEHT_ES_WEITER.txt'), daten: textBytes(weiter) }]) };
}

// Für Menschen: Termine mit Teilnehmern, Personen, alle Aufgaben, Quellen und gemerkte Berichte
export function pmDokumentation(daten, anhaenge) {
  const kopf = (titel) => '# ' + titel + '\n\n' + ohneUmbruch(daten.PROJEKT[0].name);
  const feld = (name, wert) => (wert ? '- ' + name + ': ' + ohneUmbruch(wert) : null);
  const etappe = (z) => { const e = z.etappe_id && eintragMit(daten, z.etappe_id); return e && e.ablage !== 'papierkorb' ? N(e) : ''; };
  const block = (e, felder) => '## ' + ohneUmbruch(N(e)) + '\n\n' + [...felder, feld(T('quelle-wort'), e.fundstelle)].filter(Boolean).join('\n');
  const datei = (titel, bloecke) => (bloecke.length ? [kopf(titel), ...bloecke].join('\n\n') + '\n' : null);
  const mitNotiz = (e) => textVon(daten, e.eintrag_id).trim();
  const termine = nachZeit(daten, eintraegeVon(daten, 'termin')).map((e) => { const z = zusatzMit(daten, e.eintrag_id); const notiz = mitNotiz(e); return block(e, [feld(T('datum-wort'), tagFuerKi(z.datum)), feld(T('uhrzeit-wort'), z.uhrzeit), feld(T('ort-wort'), z.ort), feld(T('etappe-wort'), etappe(z))]) + (notiz ? '\n\n' + notiz : ''); });
  const aufgaben = eintraegeVon(daten, 'aufgabe').map((e) => { const z = zusatzMit(daten, e.eintrag_id); const notiz = mitNotiz(e); return block(e, [feld(T('wer-wort'), werMacht(daten, e.eintrag_id) || T('niemand-genannt')), feld(T('bis'), tagFuerKi(z.faellig_am)), feld(T('etappe-wort'), etappe(z)), feld(T('status-wort'), istAbgeschlossen(daten, e) ? T('erledigt-klein') : T('offen-2'))]) + (notiz ? '\n\n' + notiz : ''); });
  const personen = personenListe(daten).map((p) => '- ' + [ohneUmbruch(p.name), (p.schreibweisen || []).length ? T('genannt-wort') + ': ' + p.schreibweisen.join(', ') : null, p.fundstelle ? T('quelle-ist', p.fundstelle) : null].filter(Boolean).join(' | '));
  const unterlagen = daten.ABGLEICH.filter((a) => a.eingelesen_am).flatMap((a) => unterlagenDer(a).map((u) => '- ' + [ohneUmbruch(u.name) || u.kennung, tagFuerKi(u.datum), u.gelesen ? null : T('nicht-lesbar-klein')].filter(Boolean).join(' | ')));
  const berichte = berichteVon(daten).map((b) => '## ' + T('bericht-vom', tagFuerKi(heuteTag(new Date(b.geholt_am)))) + '\n\n' + (berichtLesbar(b) ? standtext(b.stand).replace(/^#/gm, '##') : T('bericht-nicht-lesbar')));
  const texte = { 'TERMINE.md': datei(T('termine-wort'), termine), 'AUFGABEN.md': datei(T('aufgaben-wort'), aufgaben), 'PERSONEN.md': personen.length ? kopf(T('personen-wort')) + '\n\n' + personen.join('\n') + '\n' : null, 'QUELLEN.md': unterlagen.length ? kopf(T('gelesene-unterlagen')) + '\n\n' + [...new Set(unterlagen)].join('\n') + '\n' : null, 'BERICHTE.md': datei(T('fruehere-berichte'), berichte) };
  const dateien = berichteVon(daten).map((b) => berichtsdatei(daten, b.eintrag_id)).filter((a) => a && anhaenge.has(a.anhang_id)).map((a, i) => ({ name: dateiname('BERICHTE.md').replace(/\.md$/, '') + '/' + String(i + 1).padStart(2, '0') + '_' + a.name.replace(/[\\/:*?"<>|]/g, '_'), daten: anhaenge.get(a.anhang_id), anhang: true }));
  return { dateien: [...Object.entries(texte).filter(([, x]) => x).map(([n, x]) => ({ name: dateiname(n), daten: textBytes(x) })), ...dateien] };
}

// Was beim Abschließen noch offen ist. Es sperrt nichts.
export function abschlusslage(daten, jetzt = new Date()) {
  const zeile = (art, l) => (l.length ? [{ art, zahl: l.length, id: l[0].id, namen: l.map((x) => x.name) }] : []);
  const etappen = etappenVon(daten);
  const mitWer = (e) => { const wer = werMacht(daten, e.eintrag_id); return { id: e.eintrag_id, name: N(e) + (wer ? ' · ' + wer : '') }; };
  const mitGrund = (e) => ({ id: e.eintrag_id, name: N(e) + ' · ' + offenGrund(daten, e, jetzt) });
  const imPlan = [...new Set(etappen.flatMap((e) => offenIn(daten, e.eintrag_id, jetzt)))];
  const offene = (art) => eintraegeVon(daten, art).filter((e) => !istAbgeschlossen(daten, e));
  return { etappen: etappen.length, zu: etappen.filter((e) => istZu(daten, e)).length,
    offen: [...zeile('etappe', etappen.filter((e) => !istZu(daten, e)).map((e) => ({ id: e.eintrag_id, name: N(e) }))), ...zeile('termin', [...new Set([...imPlan.filter((e) => e.art === 'termin'), ...eintraegeVon(daten, 'termin').filter((e) => { const z = zusatzMit(daten, e.eintrag_id); return !z.ergebnisse_am; })])].map(mitGrund)), ...zeile('aufgabe', offene('aufgabe').map(mitWer)), ...zeile('aenderung', offene('aenderung').map((e) => ({ id: e.eintrag_id, name: N(e) }))), ...zeile('test', imPlan.filter((e) => e.art === 'test').map(mitGrund)),
      ...zeile('frage', daten.RUECKFRAGE.filter((f) => !f.erledigt_am).map((f) => ({ id: (daten.RUECKFRAGE_VORGABE.find((x) => x.rueckfrage_id === f.rueckfrage_id) || {}).vorgabe_id || null, name: zeigeText(f.text) }))), ...zeile('fund', daten.VORSCHLAG.filter((v) => !v.entschieden_am && vorschlagLesbar(v) && (daten.ABGLEICH.find((a) => a.abgleich_id === v.abgleich_id) || {}).eingelesen_am).map((v) => ({ id: v.vorschlag_id, name: v.titel })))] };
}
