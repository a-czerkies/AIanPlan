// Nebeneinander liegende Knöpfe mit der Maus oder mit Strg, Umschalt und Pfeil verschieben. Für die Reiter und die kleinen Kacheln der Startseite.

// verschiebe(knopf, nachbar, dahinter) wird erst beim Loslassen gerufen. Liefert:
// taste(e) für keydown und gesperrt(): Direkt nach einem Ziehen zählt das Loslassen nicht als Klick.
export function machVerschiebbar(knoepfe, verschiebe) {
  let gezogen = null;
  let klickSperre = false;
  const raeumeAuf = () => {
    knoepfe.forEach((k) => k.classList.remove('gezogen', 'davor', 'dahinter'));
    if (gezogen && gezogen.laeuft) { klickSperre = true; setTimeout(() => { klickSperre = false; }); }
    gezogen = null;
    removeEventListener('keydown', beiEscape, true);
  };
  const beiEscape = (e) => { if (e.key === 'Escape' && gezogen && gezogen.laeuft) { e.preventDefault(); raeumeAuf(); } };
  // Stehen alle untereinander, zählt oben und unten statt links und rechts.
  const untereinander = () => new Set(knoepfe.map((k) => Math.round(k.getBoundingClientRect().left))).size === 1;

  // Der Knopf, neben dem abgelegt würde, und auf welcher Seite
  const zielBei = (x, y) => {
    const andere = knoepfe.filter((k) => k !== gezogen.knopf);
    const senkrecht = untereinander();
    let bestes = null;
    for (const k of andere) {
      const r = k.getBoundingClientRect();
      const mitte = senkrecht ? r.top + r.height / 2 : r.left + r.width / 2;
      const hier = senkrecht ? y : x;
      // Bei mehreren Zeilen zählt zuerst die Zeile, dann der Abstand
      const abstand = (senkrecht ? 0 : Math.max(0, r.top - y, y - r.bottom) * 1000) + Math.abs(hier - mitte);
      if (!bestes || abstand < bestes.abstand) bestes = { knopf: k, dahinter: hier > mitte, abstand };
    }
    return bestes;
  };

  for (const k of knoepfe) {
    k.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.pointerType === 'touch' || knoepfe.length < 2) return;
      gezogen = { knopf: k, x: e.clientX, y: e.clientY, laeuft: false };
      k.setPointerCapture(e.pointerId);
      addEventListener('keydown', beiEscape, true);
    });
    k.addEventListener('pointermove', (e) => {
      if (!gezogen) return;
      if (!gezogen.laeuft && Math.abs(untereinander() ? e.clientY - gezogen.y : e.clientX - gezogen.x) < 6) return;
      gezogen.laeuft = true;
      const ziel = zielBei(e.clientX, e.clientY);
      knoepfe.forEach((q) => q.classList.remove('davor', 'dahinter'));
      k.classList.add('gezogen');
      ziel.knopf.classList.add(ziel.dahinter ? 'dahinter' : 'davor');
    });
    k.addEventListener('pointerup', (e) => {
      if (!gezogen) return;
      const ziel = gezogen.laeuft ? zielBei(e.clientX, e.clientY) : null;
      raeumeAuf();
      if (ziel) verschiebe(k, ziel.knopf, ziel.dahinter);
    });
    k.addEventListener('pointercancel', raeumeAuf);
  }
  return {
    gesperrt: () => klickSperre,
    taste: (e) => {
      const weg = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!weg || !e.ctrlKey || !e.shiftKey || gezogen) return;
      e.preventDefault();
      const nachbar = knoepfe[knoepfe.indexOf(e.currentTarget) + weg];
      if (nachbar) verschiebe(e.currentTarget, nachbar, weg > 0);
    },
  };
}
