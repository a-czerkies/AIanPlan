// „Entwürfe“ bei „Projektmanagement“: jede Dateiart, je Entwurf eine oder mehrere Fassungen. Reine Logik.
import { T } from './sprache.mjs';
import { eintraegeVon, neuerEintrag } from './eintraege.mjs';
import { zeitstempel } from './projekt.mjs';
import { beruehrt, neueVariante, variantenVon } from './plan.mjs';

const ENDUNGEN = [[/\.pdf$/i, 'PDF', 'rot'], [/\.(docx?|docm|dotx?|odt|rtf)$/i, 'Word', 'blau'], [/\.(xlsx?|xlsm|xltx?|ods|csv)$/i, 'Excel', 'gruen'], [/\.(pptx?|pptm|ppsx?|odp)$/i, 'PowerPoint', 'orange']];
// Was die App damit tut: „bild“ zeigt sie, „pdf“ öffnet der Browser, alles andere lässt sich nur herunterladen. HTML und SVG gehören zu „datei“.
export function dateiart(name, medientyp = '') {
  const da = ENDUNGEN.find(([r]) => r.test(name || ''));
  if (/^image\/(png|jpeg|gif|webp|bmp|avif)$/.test(medientyp)) return { art: 'bild', wort: T('bild'), farbe: '' };
  if (medientyp === 'application/pdf') return { art: 'pdf', wort: 'PDF', farbe: 'rot' };
  const endung = (/\.([A-Za-z0-9]{1,8})$/.exec(name || '') || [])[1];
  return { art: 'datei', wort: da ? da[1] : endung ? endung.toUpperCase() : T('datei-wort'), farbe: da ? da[2] : '' };
}
// Aus „Raumplan_neues_Heim.pdf“ wird „Raumplan neues Heim“.
export function entwurfstitel(daten, dateiname) {
  const kern = String(dateiname || '').replace(/^.*[\\/]/, '').replace(/\.[A-Za-z0-9]{1,8}$/, '').replace(/[_\s]+/g, ' ').trim().slice(0, 120) || T('entwurf-wort');
  const da = new Set(eintraegeVon(daten, 'ansicht').map((e) => e.titel.toLocaleLowerCase('de')));
  let name = kern;
  for (let i = 2; da.has(name.toLocaleLowerCase('de')); i += 1) name = kern + ' ' + i;
  return name;
}
// ansichtId: eine weitere Fassung zu einem vorhandenen Entwurf, sonst wird jede Datei ein eigener.
export function legeEntwurfAn(daten, anhaenge, datei, ansichtId = null, jetzt = zeitstempel()) {
  const id = ansichtId || neuerEintrag(daten, 'ansicht', entwurfstitel(daten, datei.name), { oben: false }, jetzt).eintrag_id;
  const v = neueVariante(daten, anhaenge, id, datei, jetzt);
  v.herkunft = 'selbst';
  return v;
}
// Je Entwurf gilt höchstens eine Fassung.
export function bestaetigeEntwurf(daten, varianteId, jetzt = zeitstempel()) {
  const v = daten.VARIANTE.find((x) => x.variante_id === varianteId);
  if (!v || v.verworfen_am || v.gewaehlt) return false;
  for (const x of variantenVon(daten, v.ansicht_id)) x.gewaehlt = x === v;
  beruehrt(daten, v.ansicht_id, jetzt);
  return true;
}
export const bestaetigteEntwuerfe = (daten) => eintraegeVon(daten, 'ansicht').flatMap((e) => variantenVon(daten, e.eintrag_id).filter((v) => v.gewaehlt).map((v) => ({ eintrag: e, variante: v, anhang: daten.ANHANG.find((a) => a.anhang_id === v.anhang_id) || null }))).filter((x) => x.anhang);
