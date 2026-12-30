// Zwei Stände desselben Projekts vergleichen: der im Browser und der in der Projektdatei.

// neuer: datei, browser oder unklar. laden: Die Datei darf ohne Rückfrage geladen werden.
export function vergleicheStaende(imBrowser, inDatei, offen) {
  const [b, d] = [Date.parse(imBrowser), Date.parse(inDatei)];
  const neuer = Number.isNaN(b) || Number.isNaN(d) || b === d ? 'unklar' : d > b ? 'datei' : 'browser';
  return { neuer, laden: neuer === 'datei' && !offen };
}

const gleicheBytes = (a, b) => a === b || (!!a && !!b && a.length === b.length && a.every((x, i) => x === b[i]));

// Den Abdruck des Hauptprojekts ergänzt die App beim Öffnen still. Er allein macht zwei Stände nicht verschieden.
const ohneAbdruck = (daten) => JSON.stringify({ ...daten, PROJEKT: (daten.PROJEKT || []).map(({ hauptprojekt_abdruck, ...p }) => p) });

// a und b: { daten, anhaenge }. Fehlt einem Stand der Inhalt eines Anhangs oder ist er anders, sind sie nicht gleich.
export function gleicherInhalt(a, b) {
  return a.anhaenge.size === b.anhaenge.size && [...a.anhaenge.keys()].every((k) => b.anhaenge.has(k)) && ohneAbdruck(a.daten) === ohneAbdruck(b.daten) && [...a.anhaenge].every(([k, x]) => gleicheBytes(x, b.anhaenge.get(k)));
}
