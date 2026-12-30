// Dateien und Links an einem Eintrag, gleich in allen Reitern.
import { T } from '../logik/sprache.mjs';
import { BILDARTEN, ablageflaeche, el, knopf, symbol } from './bau.mjs';
import { pruefeAdresse, sichtbar } from '../logik/adresse.mjs';
import { anhaengeVon, groesseAlsText } from '../logik/projekt.mjs';

// Nur was der Browser zeigt, ohne etwas darin auszuführen
const zeigbar = (art) => art === 'application/pdf' || art === 'text/plain' || BILDARTEN.test(art || '');

export function anhangzeile(a, tun) {
  let ziel = null;
  if (a.typ === 'link') try { ziel = pruefeAdresse(a.adresse); } catch { /* wird als Text gezeigt */ }
  const pfad = ziel && ziel.art === 'pfad';
  // Steht in der Adresse ein anderer Rechner, als der Browser öffnet, zum Beispiel wegen fremder Buchstaben, dann zeigt die Zeile das wirkliche Ziel.
  const [name, adresse] = a.typ !== 'link' ? [a.name, ''] : [sichtbar(a.name), ziel ? ziel.anzeige : sichtbar(a.adresse)];
  const oeffnen = ziel && (!pfad || location.protocol === 'file:') ? el('a', { klasse: 'knopf', href: ziel.ziel, target: '_blank', rel: 'noopener noreferrer', 'aria-label': T('oeffnen', a.name) }, T('oeffnen-2')) : null;
  return el('li', { klasse: 'karte' }, symbol(a.typ === 'link' ? 'link' : 'datei', 22),
    el('span', { klasse: 'dateiname' }, name, a.typ === 'link' && name !== adresse ? el('span', { klasse: 'klein adresse' }, adresse) : null),
    el('span', { klasse: 'klein' }, a.typ === 'datei' ? groesseAlsText(a.groesse_bytes || 0) : ziel ? (pfad ? T('dateipfad') : T('link')) : T('adresse-nicht-erlaubt')),
    a.typ === 'datei' && zeigbar(a.medientyp) ? knopf(T('oeffnen-2'), () => tun.oeffneAnhang(a), '', { 'aria-label': T('oeffnen', a.name) }) : null,
    a.typ === 'datei' ? knopf(T('herunterladen'), () => tun.sichereAnhang(a), '', { 'aria-label': T('herunterladen-2', a.name) }) : null,
    oeffnen, pfad ? knopf(T('pfad-kopieren'), () => tun.kopiere(a.adresse), '', { 'aria-label': T('pfad-kopieren-2', a.name) }) : null,
    knopf(T('entfernen-2'), () => tun.entferneAnhang(a), 'rahmenrot', { 'aria-label': T('entfernen-4', a.name) }));
}

// Ein Link, der getippt, aber noch nicht hinzugefügt ist, bleibt über jedes Neuzeichnen stehen. Verlässt man den Bereich, fügt ihn die App hinzu, siehe aktionen_links.mjs.
// art: anhang oder teil. felder: Kennungen von Adresse, Name, Fehlertext und Knopf
export function linkform(art, id, [adressId, nameId, fehlerId, knopfId], tun) {
  const da = tun.linkEntwurf(art, id) || { adresse: '', name: '', fehler: '' };
  const merke = () => tun.merkeLinkEntwurf(art, id, { adresse: adresse.value, name: name.value });
  const adresse = el('input', { type: 'text', id: adressId, value: da.adresse, placeholder: T('https-oder-c-ordner-datei'), autocomplete: 'off', spellcheck: 'false', 'aria-describedby': fehlerId, 'aria-invalid': da.fehler ? 'true' : null, beiInput: merke });
  const name = el('input', { type: 'text', id: nameId, value: da.name, placeholder: T('zum-beispiel-preisliste'), autocomplete: 'off', maxlength: 300, beiInput: merke });
  const fehler = el('div', { klasse: 'fehlertext', id: fehlerId, role: 'alert' }, da.fehler);
  return [el('form', { klasse: 'linkform', novalidate: true, 'data-linkform': art + '|' + id, beiSubmit: (e) => {
    e.preventDefault();
    const grund = tun.fuegeLinkEin(art, id, { name: name.value, adresse: adresse.value });
    if (grund) { fehler.textContent = grund; adresse.setAttribute('aria-invalid', 'true'); adresse.focus(); }
  } }, el('label', { klasse: 'feld' }, el('b', {}, T('link-oder-dateipfad')), adresse), el('label', { klasse: 'feld' }, el('b', {}, T('name-wenn-du-magst')), name), el('span', { klasse: 'zeilenumbruch' }), el('button', { type: 'submit', klasse: 'knopf', id: knopfId }, T('link-hinzufuegen'))), fehler];
}
export const anhangliste = (daten, id, tun) => { const l = anhaengeVon(daten, id); return l.length ? el('ul', { klasse: 'anhaenge' }, l.map((a) => anhangzeile(a, tun))) : null; };

export function anhangfeld(id, tun) {
  const ablage = ablageflaeche({ klasse: 'ablage', fett: T('datei-hineinziehen'), zusatz: T('bis-10-mb'), nimm: (dateien) => tun.haengeAn(id, dateien), knoepfe: knopf(T('datei-auswaehlen'), () => tun.dateienWaehlen(id)) });
  return el('section', { klasse: 'karte anhangfeld', 'aria-label': T('datei-oder-link') }, ablage, linkform('anhang', id, ['linkadresse', 'linkname', 'linkfehler', null], tun));
}

// Bei den Vorgaben: alle Anhänge eines Punkts in einer Karte, mit Ablage und Feld für einen Link
export function anhangkarte(daten, id, zustand, tun) {
  const liste = anhaengeVon(daten, id);
  if (!liste.length && zustand.anhangOffen !== id && !tun.linkEntwurf('anhang', id)) return null;
  return el('section', { klasse: 'karte baustein anhangkarte', 'aria-label': T('anhaenge') }, el('div', { klasse: 'bausteinkopf' }, el('h2', {}, T('anhaenge')), knopf(T('anhaenge-entfernen'), () => tun.entferneAnhaenge(id), 'rahmenrot')),
    anhangliste(daten, id, tun), anhangfeld(id, tun));
}

// Kurze Fassung für die Reiter mit Liste: vorhandene Anhänge, Ablage und auf Wunsch das Feld für einen Link.
export function anhangblock(daten, id, zustand, tun, text) {
  const offen = zustand.anhangOffen === id || !!tun.linkEntwurf('anhang', id);
  const ablage = ablageflaeche({ klasse: 'ablage', fett: text, zusatz: T('bis-10-mb'), nimm: (dateien) => tun.haengeAn(id, dateien), knoepfe: [knopf(T('datei-auswaehlen'), () => tun.dateienWaehlen(id)), knopf(T('plus-link'), () => tun.anhangUm(id), '', { id: 'anhangknopf-' + id, 'aria-expanded': String(offen) })] });
  return [anhangliste(daten, id, tun), offen ? anhangfeld(id, tun) : ablage];
}
