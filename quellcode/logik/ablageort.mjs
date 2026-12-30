// Wo die App selbst liegt, aus der Adresse im Browser. Reine Logik.
// Der Pfad verlässt die App nie: Er wird nur angezeigt und nirgends gespeichert, ausgegeben oder weitergereicht.

// „file:///C:/Meine%20Dateien/AIanPlan.html“ wird „C:\Meine Dateien\AIanPlan.html“. Lässt sich nichts Brauchbares lesen, kommt ''.
export function lesbarerPfad(adresse) {
  const [, rechner, rest] = /^file:\/\/([^/?#]*)(\/[^?#]*)/i.exec(String(adresse || '')) || [];
  if (!rest) return '';
  let pfad = '';
  try { pfad = decodeURIComponent(rest); } catch { return ''; }
  // Handys und Tablets zeigen hier nur einen inneren Ort, mit dem niemand etwas anfangen kann.
  if (/^\/(private\/var|var\/mobile|data|storage|sdcard)\//i.test(pfad)) return '';
  if (/^\/[a-z]:\//i.test(pfad)) return pfad.slice(1).replaceAll('/', '\\');
  if (rechner && rechner.toLowerCase() !== 'localhost') return '\\\\' + rechner + pfad.replaceAll('/', '\\');
  return pfad;
}

// 'temp': läuft aus einem vorübergehenden Ordner, etwa direkt aus einer ZIP-Datei. 'downloads': liegt noch dort, wo der Browser sie abgelegt hat. Sonst ''
export function unguterOrt(pfad) {
  const ordner = pfad.split(/[\\/]/).slice(0, -1).map((x) => x.toLowerCase());
  return ordner.some((x) => x === 'temp' || x === 'tmp') ? 'temp' : ordner.includes('downloads') ? 'downloads' : '';
}
