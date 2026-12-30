// Die Zurück-Taste des Browsers führt zur vorigen Seite in der App. Erst auf der Startseite verlässt sie die App.
// Im Verlauf des Browsers steht nur eine Nummer, nie etwas aus dem Projekt.

// verlauf: history des Browsers. horche(tu): ruft tu(zustand) bei „Zurück“ und „Vor“. gehe(seite): stellt eine Seite wieder her, liefert false, wenn die App bleibt, wo sie ist.
// stoert(): Es ist gerade eine Rückfrage offen. Dann schließt die Taste nur sie.
export function zuruecktaste({ verlauf, horche, gehe, stoert }) {
  let seiten = [];
  let hier = 0;
  // So viele Meldungen des Browsers kommen noch von eigenen Sprüngen.
  let eigene = 0;
  let unterwegs = false;
  let zuletzt = null;
  let wartet = null;
  const springe = (n) => { if (!n) return; eigene += 1; verlauf.go(n); };

  // Nach dem Neuladen beginnt es wieder auf der Startseite.
  const alt = verlauf.state && verlauf.state.nummer;
  if (alt > 0) springe(-alt);

  // seite: { ort, start, ersetzt, … }. Gleicher Ort heißt gleiche Seite. ersetzt: tritt an die Stelle der vorigen, wie ein Projekt nach dem Anlegen
  function merkeSeite(seite) {
    if (unterwegs) { zuletzt = seite; return; }
    if (eigene) { wartet = seite; return; }
    if (seiten[hier] && seiten[hier].ort === seite.ort) { seiten[hier] = seite; return; }
    if (seite.start || !seiten.length) { const weit = hier; hier = 0; seiten = [seite]; springe(-weit); return; }
    if (seite.ersetzt && hier > 0) { seiten[hier] = seite; return; }
    seiten.length = hier + 1;
    seiten.push(seite);
    hier += 1;
    verlauf.pushState({ nummer: hier }, '');
  }

  horche(async (stand) => {
    const n = (stand && stand.nummer) || 0;
    if (eigene) { eigene -= 1; if (!eigene && wartet) { const s = wartet; wartet = null; merkeSeite(s); } return; }
    if (n === hier) return;
    if (unterwegs || !seiten[n] || stoert()) { springe(hier - n); return; }
    const von = hier;
    unterwegs = true;
    zuletzt = null;
    let gut = false;
    try { gut = await gehe(seiten[n]); } finally { unterwegs = false; }
    if (gut === false) { springe(von - n); return; }
    hier = n;
    if (zuletzt && zuletzt.start) merkeSeite(zuletzt); else if (zuletzt) seiten[n] = zuletzt;
  });
  return { merkeSeite, stand: () => ({ hier, zahl: seiten.length }) };
}
