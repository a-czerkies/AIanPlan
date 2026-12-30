// Wo eine KI nach Unterlagen suchen kann: die Runden und ihre Quellen. Nur hier stehen die Namen der Programme.
// Sie ändern sich. Sieh diese Datei etwa zweimal im Jahr an und trag dann das Datum ein.
import { sprache } from './sprache.mjs';

export const QUELLEN_GEPRUEFT = '2026-12-28';

// [Name, Zusatz, Weg]: Der Zusatz geht wörtlich in den Prompt. Der Weg sagt, wie man es selbst holt, siehe SELBST_HOLEN.
const QUELLENLISTE = {
  de: {
    microsoft: [
      ['Aufgaben', [['Planner', 'alle Pläne, auch geteilte, offene Aufgaben auch von vor dem Zeitraum', 'plan'], ['To Do', 'alle Listen, offene Aufgaben auch von vor dem Zeitraum', 'plan'], ['Gekennzeichnete Mails in Outlook']]],
      ['Mails und Kalender', [['Outlook-Mails', 'alle Ordner, auch Gesendet'], ['Outlook-Kalender', 'Termine im Zeitraum und alle, die noch kommen']]],
      ['Teams', [['Teams-Chats', 'Einzel- und Gruppenchats', 'chat'], ['Teams-Kanäle', 'Beiträge und Antworten', 'chat']]],
      ['Besprechungen', [['Besprechungsnotizen in Teams und Loop'], ['Mitschriften und Zusammenfassungen von Besprechungen']]],
      ['Dateien', [['Dateien in Teams'], ['SharePoint', 'alle Seiten und Bibliotheken'], ['OneDrive', 'auch mit mir geteilte Dateien'], ['Kommentare in Word, Excel und PowerPoint', 'besonders mit zugewiesener Aufgabe']]],
      ['Notizen und Listen', [['OneNote', 'alle Notizbücher, auch geteilte', 'seite'], ['Loop-Seiten und Loop-Aufgabenlisten', '', 'seite'], ['SharePoint-Listen', '', 'liste']]],
    ],
    google: [
      ['Mails und Kalender', [['Gmail', 'alle Labels, auch Gesendet'], ['Google Kalender', 'Termine im Zeitraum und alle, die noch kommen']]],
      ['Dateien', [['Google Drive', 'auch geteilte Ablagen und mit mir geteilte Dateien'], ['Google Docs, Sheets und Slides', 'auch Kommentare']]],
      ['Notizen und Aufgaben', [['Google Notizen', '', 'seite'], ['Google Tasks', 'offene Aufgaben auch von vor dem Zeitraum']]],
    ],
    woanders: [
      ['Alles auf einmal', [['Mails'], ['Kalender', 'Termine im Zeitraum und alle, die noch kommen'], ['Chats'], ['Dateien und Protokolle'], ['Aufgabenlisten und Notizen']]],
    ],
  },
  en: {
    microsoft: [
      ['Tasks', [['Planner', 'all plans, including shared ones, open tasks also from before the period', 'plan'], ['To Do', 'all lists, open tasks also from before the period', 'plan'], ['Flagged mails in Outlook']]],
      ['Mails and calendar', [['Outlook mails', 'all folders, including Sent'], ['Outlook calendar', 'appointments in the period and all that are still to come']]],
      ['Teams', [['Teams chats', 'one-to-one and group chats', 'chat'], ['Teams channels', 'posts and replies', 'chat']]],
      ['Meetings', [['Meeting notes in Teams and Loop'], ['Transcripts and summaries of meetings']]],
      ['Files', [['Files in Teams'], ['SharePoint', 'all pages and libraries'], ['OneDrive', 'including files shared with me'], ['Comments in Word, Excel and PowerPoint', 'especially with an assigned task']]],
      ['Notes and lists', [['OneNote', 'all notebooks, including shared ones', 'seite'], ['Loop pages and Loop task lists', '', 'seite'], ['SharePoint lists', '', 'liste']]],
    ],
    google: [
      ['Mails and calendar', [['Gmail', 'all labels, including Sent'], ['Google Calendar', 'appointments in the period and all that are still to come']]],
      ['Files', [['Google Drive', 'including shared drives and files shared with me'], ['Google Docs, Sheets and Slides', 'including comments']]],
      ['Notes and tasks', [['Google Keep', '', 'seite'], ['Google Tasks', 'open tasks also from before the period']]],
    ],
    woanders: [
      ['Everything at once', [['Mails'], ['Calendar', 'appointments in the period and all that are still to come'], ['Chats'], ['Files and minutes'], ['Task lists and notes']]],
    ],
  },
};

export const KI_NAMEN = ['Copilot', 'Gemini', 'Claude', 'ChatGPT'];
export const ORTE = ['microsoft', 'google', 'woanders'];
// Wo die Unterlagen bei dieser KI meist liegen
export const ortZurKi = (ki) => ({ Copilot: 'microsoft', Gemini: 'google' })[ki] || '';
// Die Runden eines Orts in der Sprache des Prompts: [{ name, quellen: [{ name, zusatz, weg }] }]
export const suchRundenVon = (ort, s = sprache()) => (QUELLENLISTE[s] || QUELLENLISTE.de)[ort].map(([name, quellen]) => ({ name, quellen: quellen.map(([n, zusatz = '', weg = '']) => ({ name: n, zusatz, weg })) }));
const glattname = (x) => String(x ?? '').toLocaleLowerCase('de').replace(/[*_`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// Welche Quelle meint die KI? Beide Sprachen, und auch wenn sie den Zusatz mitschreibt oder den Namen kürzt. Liefert die Stelle in der Runde oder -1.
export function quelleHeisst(ort, runde, text) {
  const x = glattname(text);
  if (!x) return -1;
  const namen = Object.keys(QUELLENLISTE).map((s) => QUELLENLISTE[s][ort][runde][1].map(([n]) => glattname(n)));
  for (const passt of [(n) => n === x, (n) => x.startsWith(n + ' ')]) for (const l of namen) { const i = l.findIndex(passt); if (i >= 0) return i; }
  const kurz = [...new Set(namen.flatMap((l) => l.map((n, i) => (n.startsWith(x + ' ') ? i : -1)).filter((i) => i >= 0)))];
  return kurz.length === 1 ? kurz[0] : -1;
}
