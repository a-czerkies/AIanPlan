// Wer ein geteiltes Projekt gerade offen hat, steht in einer kleinen Textdatei neben der Projektdatei. Sie ist nur eine Warnung, keine Sperre.
// Darin steht nie etwas aus dem Projekt. Die Wörter sind fest und zweisprachig, damit jede Fassung der App sie versteht.
export const ENDUNG_BELEGUNG = '.offen.txt';
export const FRISCH_MS = 10 * 60 * 1000;
export const MAX_NAME = 60;

const KOPF = `AIanPlan
Diese Projektdatei ist gerade offen. Diese kleine Datei verschwindet beim Schließen von selbst.
This project file is open right now. This small file disappears when it is closed.`;
const FELDER = [['name', 'Name'], ['seit', 'Offen seit / open since'], ['zuletzt', 'Zuletzt erneuert / last renewed'], ['fenster', 'Fenster / window']];

// Eine Zeile, ohne Steuerzeichen. Sonst könnte ein Name einen zweiten Eintrag vortäuschen.
// eslint-disable-next-line no-control-regex
export const saubererName = (x) => [...String(x || '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').trim()].slice(0, MAX_NAME).join('').trim();

export const belegungAlsText = (liste) => [KOPF, ...liste.map((e) => FELDER.map(([k, n]) => n + ': ' + (k === 'name' ? saubererName(e.name) : e[k])).join('\n'))].join('\n\n') + '\n';

// Liest nur, was vollständig ist. Alles andere in der Datei zählt nicht.
export function belegungAusText(text) {
  const liste = [];
  for (const block of String(text).slice(0, 20000).replace(/\r/g, '').split(/\n\s*\n/)) {
    const e = Object.fromEntries(FELDER.map(([k, n]) => { const z = block.split('\n').find((x) => x.startsWith(n + ':')); return [k, z ? z.slice(n.length + 1).trim() : null]; }));
    if (e.name === null || !/^[\w-]{3,80}$/.test(e.fenster || '') || Number.isNaN(Date.parse(e.seit)) || Number.isNaN(Date.parse(e.zuletzt))) continue;
    liste.push({ ...e, name: saubererName(e.name) });
  }
  return liste;
}

// Auch eine Zeit weit in der Zukunft gilt nicht als frisch, sonst bliebe ein Eintrag mit falscher Uhr lange stehen.
export const istFrisch = (e, jetzt = Date.now()) => Math.abs(jetzt - Date.parse(e.zuletzt)) < FRISCH_MS;
