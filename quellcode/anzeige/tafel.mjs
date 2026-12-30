// Bildtafeln für den KI-Chat: mehrere Bilder beschriftet auf einer Fläche.
import { T } from '../logik/sprache.mjs';
const alsBitmap = (bytes) => createImageBitmap(new Blob([bytes]));

// Breite und Höhe eines Bildes, null, wenn der Browser es nicht kennt
export async function bildmasse(bytes) {
  try { const b = await alsBitmap(bytes); const m = { breite: b.width, hoehe: b.height }; b.close(); return m; } catch { return null; }
}

// tafel: { felder: [{ name, titel, x, y, breite, hoehe }], breite, hoehe }. bilder: [{ name, daten }]
export async function zeichneTafel(tafel, bilder) {
  const c = document.createElement('canvas');
  c.width = tafel.breite;
  c.height = tafel.hoehe;
  const z = c.getContext('2d');
  z.fillStyle = '#ffffff';
  z.fillRect(0, 0, c.width, c.height);
  z.imageSmoothingQuality = 'high';
  z.textBaseline = 'alphabetic';
  for (const f of tafel.felder) {
    const b = await alsBitmap(bilder.find((x) => x.name === f.name).daten);
    z.drawImage(b, f.x, f.y, f.breite, f.hoehe);
    b.close();
    z.strokeStyle = '#7a8786';
    z.lineWidth = 2;
    z.strokeRect(f.x - 1, f.y - 1, f.breite + 2, f.hoehe + 2);
    // Zu lange Namen werden gekürzt. Die Nummer steht vorn und bleibt immer lesbar.
    z.fillStyle = '#12211f';
    z.font = 'bold 22px Arial, sans-serif';
    let t = f.titel;
    while (t.length > 3 && z.measureText(t).width > f.breite) t = t.slice(0, -2).trimEnd() + '…';
    z.fillText(t, f.x, f.y - 14);
  }
  const blob = await new Promise((gut) => c.toBlob(gut, 'image/png'));
  if (!blob) throw new Error(T('aus-den-bildern-liess-sich'));
  return new Uint8Array(await blob.arrayBuffer());
}
