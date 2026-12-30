// Senkrechtes Verschieben mit der Maus. Für die Tastatur sorgt, wer es benutzt.

// knoepfe: was sich verschieben lässt. ablegen(von, nach): der gezogene und der, an dessen Platz er kommt.
// laeuft(an): Solange gezogen wird, zählt das Loslassen nicht als Klick.
export function macheZiehbar(knoepfe, ablegen, laeuft) {
  let zug = null;
  const zielBei = (y) => knoepfe.map((k) => { const r = k.getBoundingClientRect(); return { k, weg: Math.abs(y - (r.top + r.height / 2)) }; }).sort((a, b) => a.weg - b.weg)[0].k;
  const ende = () => {
    knoepfe.forEach((k) => k.classList.remove('gezogen', 'ziel'));
    if (zug && zug.an) setTimeout(() => laeuft(false));
    zug = null;
    removeEventListener('keydown', beiEscape, true);
  };
  const beiEscape = (e) => { if (e.key === 'Escape' && zug && zug.an) { e.preventDefault(); e.stopPropagation(); ende(); } };
  if (knoepfe.length < 2) return;
  for (const k of knoepfe) {
    k.addEventListener('pointerdown', (e) => { if (e.button !== 0 || e.pointerType === 'touch') return; zug = { y: e.clientY, an: false }; k.setPointerCapture(e.pointerId); addEventListener('keydown', beiEscape, true); });
    k.addEventListener('pointermove', (e) => {
      if (!zug || (!zug.an && Math.abs(e.clientY - zug.y) < 6)) return;
      if (!zug.an) laeuft(true);
      zug.an = true;
      k.classList.add('gezogen');
      const ziel = zielBei(e.clientY);
      knoepfe.forEach((x) => x.classList.toggle('ziel', x === ziel && x !== k));
    });
    k.addEventListener('pointerup', (e) => { if (!zug) return; const ziel = zug.an ? zielBei(e.clientY) : null; ende(); if (ziel && ziel !== k) ablegen(k, ziel); });
    k.addEventListener('pointercancel', ende);
  }
}
