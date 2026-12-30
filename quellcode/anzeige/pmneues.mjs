// Was seit dem letzten Abgleich neu, anders oder widersprüchlich ist. Jede Angabe wird einzeln entschieden, jede lässt sich zurücknehmen.
// Alles aus der Antwort ist Text. Nichts davon wird als HTML eingesetzt.
import { N, T } from '../logik/sprache.mjs';
import { el, kiHinweis, knopf } from './bau.mjs';
import { quellenDerAntwort } from './pmsuche.mjs';
import { quelleRot, quelleVoll, satzhinweis, satzzeile, teilequelle } from './pmquelle.mjs';
import { angabenkacheln, angabenzeile, alleknopf, entschiedenteil, fundformular, fundkopf, leseprobleme, liegtnoch, mehrzeilen, nochAnders, unklarkarte, weiteresZeile } from './pmdurchgang.mjs';
import { andereSeite, FUNDGRUPPEN, angabenMitQuelle, eintragbar, feldwort, fundkarten, fundgruppeVon, inzwischenGeaendert, klarerFund, neuerWert, offenerAbgleich, sichtbareFunde, wertHeute, wertText } from '../logik/pmvorschlag.mjs';
import { pmWerte } from '../logik/pmstand.mjs';
import { vorigerAbgleichstag } from '../logik/pmweg.mjs';
import { gelbeHinweise } from './pmteile.mjs';
import { terminhinweise } from '../logik/unpassend.mjs';
import { zusatzMit, eintragMit } from '../logik/eintraege.mjs';
import { istTagwert, mitTagworten, tagWort } from '../logik/termine.mjs';
import { unterlagenDer } from '../logik/lesbar.mjs';

const NEUTITEL = { person: 'neu-person', aufgabe: 'neu-aufgabe', termin: 'neu-termin', etappe: 'neu-etappe', entscheidung: 'neu-entscheidung', aenderung: 'neu-aenderung', test: 'neu-test', idee: 'neu-idee', frage: 'neu-frage', vorgabe: 'neu-vorgabe' };
const neutitel = (v) => T(NEUTITEL[v.art], v.art === 'vorgabe' ? N({ art: 'vorgabe', titel: v.titel }) : v.titel);
const schildZu = (v) => (v.art === 'geaendert' ? el('span', { klasse: 'schild gelbschild' }, T('schild-geaendert')) : v.art === 'widerspruch' ? el('span', { klasse: 'schild rotrandschild' }, T('schild-widerspruch')) : el('span', { klasse: 'schild gutschild' }, T('art-neu')));
const fundkarte = (v, titel, ...inhalt) => el('section', { klasse: 'karte stapel eng fundpunkt neueskarte', id: 'fund-' + v.vorschlag_id, 'data-art': v.art }, el('div', { klasse: 'reihe eng' }, schildZu(v), el('h2', {}, titel)), ...inhalt);
const fundkasten = (kopf, neu, ...inhalt) => el('div', { klasse: 'fundkasten' + (neu ? ' neu' : '') }, el('b', {}, kopf), ...inhalt);

// Ein Wert so, wie er auf der Karte steht. Ein Name davor steht nur, wo er nötig ist.
const gross = (x) => x.slice(0, 1).toLocaleUpperCase('de') + x.slice(1);
const OHNENAMEN = new Set(['status', 'wer', 'inhalt', 'datum', 'uhrzeit', 'angabe']);
function kartenwert(v, wert, roh = null) {
  const { feld, feldname, zielart } = v.inhalt;
  if (feld === 'wer' && !wert && roh === null) return T('noch-niemand-wort');
  const text = roh !== null ? mitTagworten(roh) : wertText(feld, wert);
  if (['bis', 'von'].includes(feld) && zielart !== 'entscheidung' && istTagwert(wert)) return T(feld === 'bis' ? 'bis-tag' : 'von-tag', text);
  return OHNENAMEN.has(feld) ? gross(text) : feldwort(feld, feldname) + ': ' + text;
}
// Tag und Uhrzeit eines Termins stehen zusammen, auch wenn sich nur eins davon ändert. hol(v) liefert den Wert eines Felds.
function kartenzeilen(d, teile, hol) {
  const zeit = teile.filter((v) => v.inhalt.zielart === 'termin' && ['datum', 'uhrzeit'].includes(v.inhalt.feld));
  const uebrige = teile.filter((v) => !zeit.includes(v)).map((v) => { const x = hol(v); return kartenwert(v, x.wert, x.roh ?? null); });
  if (!zeit.length) return uebrige;
  const jetzt = pmWerte(d, 'termin', zeit[0].inhalt.id) || {};
  const teil = (feld) => { const v = zeit.find((x) => x.inhalt.feld === feld); if (!v) return jetzt[feld] ? { wert: jetzt[feld] } : null; return hol(v); };
  const [tag, uhr] = [teil('datum'), teil('uhrzeit')];
  const wort = (x, feld) => (!x ? null : x.roh ? mitTagworten(x.roh) : x.wert && feld === 'uhrzeit' ? T('uhr-kurz', x.wert) : x.wert || feld === 'datum' ? gross(wertText(feld, x.wert)) : zeit.length === 1 ? wertText(feld, x.wert) : null);
  return [[wort(tag, 'datum'), wort(uhr, 'uhrzeit')].filter(Boolean).join(', '), ...uebrige];
}
const neuerKartenwert = (d, v) => (eintragbar(d, v) ? { wert: neuerWert(v) } : { roh: v.inhalt.jetzt || '' });
// Verschiedene Quellen stehen nacheinander in einer Zeile.
const quellenzeile = (teile) => { const alle = [...new Set(teile.map((v) => v.fundstelle).filter(Boolean))]; return [quelleRot(alle.join('; ') || null), alle.length && teile.some((v) => !v.fundstelle) ? quelleRot(null) : null]; };

// Etwas, das schon hier steht: links heute, rechts die neuen Unterlagen. Eine Karte je Eintrag, die Knöpfe gelten für alle Felder darauf.
function aenderungskarte(d, karte, tun) {
  const { teile, id } = karte;
  const [v] = teile;
  const i = v.inhalt;
  const offen = teile.filter((x) => !x.entschieden_am);
  const fertig = teile.filter((x) => x.entschieden_am);
  const ids = teile.map((x) => x.vorschlag_id);
  const frage = () => knopf(T('als-frage-merken'), () => tun.fundkarte(ids, 'frage'), '', { id: 'fundfrage-' + id, 'aria-label': T('als-frage-merken') + ': ' + v.titel });
  const lassen = () => knopf(T('so-lassen'), () => tun.fundkarte(ids, 'nein'), '', { id: 'fundnein-' + id, 'aria-label': T('so-lassen') + ': ' + v.titel });
  const zu = () => { const x = fertig.find((y) => y.entscheidung === 'übernommen') || fertig[0]; return el('div', { klasse: 'reihe eng' }, x.inhalt.offen ? el('span', { klasse: 'klein' }, T('steht-als-frage')) : null, entschiedenteil({ ...x, vorschlag_id: id }, { fundZurueck: () => tun.fundkarte(ids, 'zurueck') }, { nein: T('bleibt-so-wort') })); };
  // Eine Kennung, die es hier nicht gibt, wird gezeigt und nicht geraten.
  if (!i.id) return fundkarte(v, T('unbekannter-eintrag', i.ziel), el('p', {}, T('kennung-kennt-die-app-nicht', i.ziel)), el('p', { klasse: 'fliess' }, [i.feldname || feldwort(i.feld), i.jetzt || (i.angaben || []).map((a) => a.text).join(' / ')].filter(Boolean).join(': ')), quelleVoll(d, v, tun), fertig.length ? zu() : el('div', { klasse: 'reihe eng' }, knopf(T('verwerfen'), () => tun.fundVerwerfen(id), 'rahmenrot', { id: 'fundnein-' + id }), frage()));
  const angaben = i.angaben ? angabenMitQuelle(d, v) : null;
  const wahlen = angaben ? angaben.map((a, nr) => [a, nr]).filter(([a]) => eintragbar(d, v, a.text) && wertText(i.feld, neuerWert(v, new Date(), a.text)) !== wertText(i.feld, wertHeute(d, v))) : [];
  const heute = kartenzeilen(d, teile, (x) => ({ wert: x.entschieden_am && x.inhalt.vorher !== undefined ? x.inhalt.vorher : wertHeute(d, x) }));
  const angabe = (a) => kartenzeilen(d, teile, () => (eintragbar(d, v, a.text) ? { wert: neuerWert(v, new Date(), a.text) } : { roh: a.text }))[0];
  const gehtNicht = angaben ? (wahlen.length ? [] : [v]) : offen.filter((x) => !eintragbar(d, x));
  const nehmbar = offen.length - gehtNicht.length;
  // Was die andere Seite entscheidet, steht als eigener Satz da.
  const saetze = [...new Set((angaben ? angaben.map((a) => andereSeite(d, v, a.text)) : offen.map((x) => andereSeite(d, x))).filter(Boolean))];
  const unlesbar = gehtNicht.filter((x) => !(angaben ? saetze.length : andereSeite(d, x)));
  // Ändern sich Tag oder Uhrzeit, steht hier, ob der Termin danach noch passt.
  const neu = (feld) => { const x = offen.find((y) => y.inhalt.feld === feld); return x && !angaben && eintragbar(d, x) ? neuerWert(x) : undefined; };
  const [tag, uhr] = i.zielart === 'termin' ? [neu('datum'), neu('uhrzeit')] : [];
  const jetzt = tag || uhr ? zusatzMit(d, i.id) : null;
  return fundkarte(v, v.titel,
    el('div', { klasse: 'fundkaesten' }, fundkasten(T('steht-hier'), false, heute.map((x) => el('p', { klasse: 'fliess' }, x)), offen.some((x) => inzwischenGeaendert(d, x)) ? el('p', { klasse: 'klein inzwischen' }, T('inzwischen-geaendert')) : null),
      fundkasten(T('steht-in-neuen-unterlagen'), true, angaben ? angaben.map((a) => el('p', { klasse: 'fliess' }, el('mark', {}, angabe(a)), a.quelle && angaben.length > 1 ? ' ' + T('laut-quelle', mitTagworten(a.quelle)) : null, satzzeile(a.satz))) : kartenzeilen(d, teile, (x) => neuerKartenwert(d, x)).map((x) => el('p', { klasse: 'fliess' }, el('mark', {}, x))))), quellenzeile(teile), teilequelle(d, teile, tun), jetzt ? gelbeHinweise(terminhinweise(d, { id: i.id, datum: tag || jetzt.datum, uhrzeit: uhr || jetzt.uhrzeit, etappe_id: jetzt.etappe_id })) : null,
    fertig.length ? zu() : null,
    offen.length ? [saetze.map((x) => el('p', { klasse: 'andereseite' }, x)), unlesbar.length ? el('p', { klasse: 'klein' }, T('feld-nicht-von-selbst', unlesbar.map((x) => feldwort(x.inhalt.feld, x.inhalt.feldname)).join(', '))) : null,
      el('div', { klasse: 'reihe eng' }, angaben ? wahlen.map(([a, nr], k) => knopf(T('ohne-anfuehrung-uebernehmen', i.feld === 'uhrzeit' ? T('uhr-kurz', neuerWert(v, new Date(), a.text)) : kartenwert(v, neuerWert(v, new Date(), a.text))), () => tun.fundUebernehmen(id, nr), 'blau', { id: 'fundja-' + id + (k ? '-' + k : '') })) : nehmbar ? knopf(T('neues-uebernehmen'), () => tun.fundkarte(ids, 'ja'), 'blau', { id: 'fundja-' + id, 'aria-label': T('neues-uebernehmen') + ': ' + v.titel }) : null, lassen(), frage())] : null);
}
// Zwei neue Unterlagen widersprechen sich, und hier steht noch nichts dazu.
function neuerWiderspruch(d, v, tun) {
  const id = v.vorschlag_id;
  if (v.entschieden_am) return fundkarte(v, v.titel, el('p', {}, v.inhalt.offen ? T('steht-als-frage') : v.inhalt.beides ? T('beides-stimmt') : v.inhalt.antwort ? mitTagworten(v.inhalt.antwort) : ''), quelleRot(v.fundstelle), el('div', { klasse: 'reihe eng' }, entschiedenteil(v, tun, { ja: T('geklaert') })));
  return fundkarte(v, v.titel, angabenkacheln(d, v, tun, (i) => 'stimmt-' + id + '-' + i),
    el('div', { klasse: 'reihe eng' }, knopf(T('beides-stimmt'), () => tun.fundBeides(id), '', { id: 'fundbeides-' + id }), knopf(T('als-frage-merken'), () => tun.fundAlsFrage(id), '', { id: 'fundfrage-' + id }), knopf(T('verwerfen'), () => tun.fundVerwerfen(id), 'rahmenrot', { id: 'fundnein-' + id, 'aria-label': T('verwerfen-zu', v.titel) })));
}
function neukarte(d, fund, zustand, tun) {
  const v = klarerFund(d, fund);
  const id = v.vorschlag_id;
  const i = v.inhalt;
  if (v.art === 'person' && i.unklar) return unklarkarte(d, v, tun);
  if (!v.entschieden_am && zustand.pmseite.auf === id) return fundformular(d, v, tun, v.art === 'person' ? { los: T('speichern'), nur: 'person' } : {});
  const da = !v.entschieden_am && i.vielleichtId ? eintragMit(d, i.vielleichtId) : null;
  const angaben = v.art === 'person' ? [(i.genannt || []).length ? T('so-steht-es-da', i.genannt.join(', ')) : null].filter(Boolean) : angabenzeile(d, v);
  return fundkarte(v, neutitel(v), angaben.length ? el('div', { klasse: 'angaben' }, angaben) : null, v.art === 'vorgabe' ? el('p', { klasse: 'fliess' }, i.text) : null, mehrzeilen(v), weiteresZeile(v), v.art === 'frage' && !v.fundstelle ? null : quelleVoll(d, v, tun), nochAnders(d, fund),
    v.entschieden_am ? el('div', { klasse: 'reihe eng' }, entschiedenteil(v, tun, { nein: v.entscheidung === 'erledigt' ? T('geklaert') : T('verworfen-wort') }))
      : da ? el('div', { klasse: 'hellfeld stapel eng', id: 'dasselbe-' + id }, el('b', {}, T(v.art === 'termin' ? 'derselbe-termin' : v.art === 'aufgabe' ? 'dieselbe-aufgabe' : 'derselbe-eintrag')), el('p', {}, T('hier-steht-schon', N(da))), el('div', { klasse: 'reihe eng' }, knopf(T('ja-dasselbe'), () => tun.fundDasselbe(id, true), 'blau', { id: 'dasselbeja-' + id }), knopf(T('nein-etwas-neues'), () => tun.fundDasselbe(id, false), '', { id: 'dasselbenein-' + id })))
        : el('div', { klasse: 'reihe eng' }, knopf(T('uebernehmen-2'), () => tun.fundUebernehmen(id), 'blau', { id: 'fundja-' + id, 'aria-label': T('uebernehmen-zu', v.titel) }), knopf(T('aendern-2'), () => tun.fundAendern(id), '', { id: 'fundaendern-' + id, 'aria-label': T('aendern-zu', v.titel) }), knopf(T('verwerfen'), () => tun.fundVerwerfen(id), 'rahmenrot', { id: 'fundnein-' + id, 'aria-label': T('verwerfen-zu', v.titel) })));
}
const einzeln = (d, karte, zustand, tun) => { const [v] = karte.teile; return v.art === 'geaendert' || (v.art === 'widerspruch' && v.inhalt.ziel) ? aenderungskarte(d, karte, tun) : v.art === 'widerspruch' ? neuerWiderspruch(d, v, tun) : neukarte(d, v, zustand, tun); };

// Die Karten je Gruppe. Solange die Seite offen ist, bleibt jede in ihrer Gruppe, auch wenn sie entschieden ist.
export function gruppenkarten(d, abgleich, zustand) {
  const fest = zustand.pmseite.gruppen ||= {};
  const karten = fundkarten(d, sichtbareFunde(d, abgleich).zeigen);
  for (const k of karten) fest[k.id] ||= fundgruppeVon(d, k);
  return FUNDGRUPPEN.map((name) => ({ name, karten: karten.filter((k) => fest[k.id] === name) })).filter((g) => g.karten.length);
}

export function ansichtPmNeues(p, zustand, tun) {
  const d = p.daten;
  const abgleich = offenerAbgleich(d, 'neues');
  const seit = abgleich ? vorigerAbgleichstag(d, abgleich) : null;
  const { zeigen, gleich } = abgleich ? sichtbareFunde(d, abgleich) : { zeigen: [], gleich: 0 };
  const offen = zeigen.some((v) => !v.entschieden_am);
  const zurueck = (text) => knopf(text, () => tun.pmZurueck(), (offen ? '' : 'weiter ') + 'gross', { id: 'neuesfertig' });
  if (!zeigen.length) return el('main', { klasse: 'mitte ablaufseite', id: 'neuesseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'listentitel', tabindex: '-1' }, abgleich ? T('nichts-hat-sich-geaendert') : T('hier-wartet-nichts')), abgleich ? el('p', {}, T('nichts-geaendert-satz', unterlagenDer(abgleich).length), gleich ? ' ' + (gleich === 1 ? T('eine-angabe-gleich') : T('n-angaben-gleich', gleich)) : '') : null), el('div', { klasse: 'reihe' }, zurueck(T('zurueck-zum-projekt') + ' →')), abgleich ? leseprobleme(d, abgleich) : null);
  const gruppen = gruppenkarten(d, abgleich, zustand);
  const alle = gruppen.flatMap((g) => g.karten);
  const auf = !!zustand.pmseite.gleiches;
  const unterlagen = unterlagenDer(abgleich);
  return el('main', { klasse: 'mitte ablaufseite', id: 'neuesseite' }, el('div', { klasse: 'seitenkopf' }, el('h1', { id: 'listentitel', tabindex: '-1' }, seit ? T('das-ist-neu-seit', tagWort(seit)) : T('das-ist-neu')), fundkopf(d, alle),
    gleich || unterlagen.length ? el('div', { klasse: 'reihe eng gleichzeile' }, el('p', { klasse: 'neben' }, el('b', {}, T('nicht-geaendert-titel')), ' ', !gleich ? T('gleiches-nicht-genannt') : gleich === 1 ? T('nicht-geaendert-1') : T('nicht-geaendert-n', gleich)), unterlagen.length ? knopf(T('gelesene-zeigen'), () => tun.gleichesZeigen(), '', { id: 'gelesenezeigen', 'aria-expanded': String(auf), 'aria-controls': 'gelesene' }) : null) : null),
    auf && unterlagen.length ? el('section', { klasse: 'karte stapel eng', id: 'gelesene' }, el('b', {}, T('gelesen-hat-sie')), el('ul', { klasse: 'schmalliste' }, unterlagen.map((u) => el('li', {}, [u.name || u.kennung, u.datum ? tagWort(u.datum) : null].filter(Boolean).join(', '))))) : null,
    kiHinweis(), satzhinweis(zeigen), quellenDerAntwort(abgleich), leseprobleme(d, abgleich),
    gruppen.map(({ name, karten }) => el('section', { klasse: 'fundgruppe', 'data-gruppe': name, 'aria-labelledby': 'gruppe-' + name }, el('div', { klasse: 'reihe eng' }, el('h2', { id: 'gruppe-' + name }, T(`gruppe-${name}`)), el('span', { klasse: 'gruppenzahl' }, String(karten.length))), karten.map((k) => einzeln(d, k, zustand, tun)), name === 'klaeren' || karten.length < 2 ? null : [(() => { const k = alleknopf(d, karten, tun, { wo: name }); return k.length ? el('div', { klasse: 'reihe eng' }, k) : null; })(), liegtnoch(d, karten)])),
    el('section', { klasse: 'karte stapel eng alleskarte' }, el('div', { klasse: 'reihe' }, alleknopf(d, alle, tun, { klasse: 'blau gross' }), zurueck(T('fertig-wort') + ' →')), liegtnoch(d, alle)));
}
