// Im Schnellmodus gelten einige feste Sätze nicht, zum Beispiel „Baue immer nur eine Etappe“. Hier steht zu jedem, was stattdessen gilt. Reine Logik.
import { mitTasten, sprache } from './sprache.mjs';

// [Anfang der Zeile in der Vorlage, ganze neue Zeile]. {0}: Zahl der Etappen, {1}: der Abschnitt „Schnellmodus“
export const SCHNELLZEILEN = {
  de: [
    // AGENTS.md und „Regeln“
    ['- Baue immer nur eine Etappe. Danach bleibst du stehen', '- Für alle {0} Etappen gilt, was unter „Schnellmodus“ steht. Danach bleibst du stehen, gibst zu jeder Etappe, die der Prompt dafür nennt, den Etappenbericht im verlangten Format aus und wartest auf die Rückgabe aus AIanPlan. Ohne Rückgabe baust du dann nichts weiter, auch nicht auf ein „ja“ im Gespräch. Einzige Ausnahme ist die Zustimmung zu Entwürfen für Seiten ohne bestätigten Entwurf. Sind diese {0} Etappen abgenommen, endet der Schnellmodus: Kommt danach ein Prompt zu einer einzelnen Etappe, baust du nur diese.'],
    ['- Tests für den Nutzer gibst du nur für das aus, was du gerade gebaut hast', '- Tests für den Nutzer gibst du zu jeder Etappe aus, die zum ersten Mal fertig ist, nie auf Vorrat, und so, dass sie mit der fertigen Anwendung klappen. In den Runden danach bleiben es dieselben Tests, bis sie bestanden sind. Was bestanden ist, ist erledigt. Prüfe vor jedem Etappenbericht selbst, dass es noch klappt.'],
    ['- Meldet dir der Prompt eine Etappe als abgeschlossen', '- Meldet dir der Prompt eine Etappe als abgeschlossen, trägst du ihre Tests als bestanden ein, gibst zu ihr nichts mehr aus und baust nur, was er nennt.'],
    ['- Bestätigte Entwürfe baust du genau so. Fehlt zu einer Seite', '- Bestätigte Entwürfe baust du genau so. Fehlt zu einer Seite in irgendeiner Etappe ein bestätigter Entwurf, baust du noch gar nichts, auch keine andere Etappe. Deine erste Antwort beginnt dann mit „Moment, zuerst brauchen wir Entwürfe. Danach geht es mit dem Bauen weiter.“ Danach zeigst du zu jeder solchen Seite genau einen Entwurf mit Beispieldaten, alle auf einmal, als HTML-Vorschau, sonst als Bild, sonst als HTML-Datei zum Doppelklicken. Zeichnungen aus Textzeichen sind verboten, auch als Notlösung. Was anders sein soll, änderst du im Gespräch, bis der Nutzer zustimmt. Erst dann baust du alle Etappen, ohne noch einmal nach Entwürfen zu fragen. Das ist die einzige Freigabe im Gespräch. Kleine Änderungen wie Text, Farbe oder ein einzelnes Feld brauchen keinen Entwurf.'],
    // Stand_sichern.md
    ['- Erinnere nach jeder Etappe an eine Kopie außerhalb', '- Sind alle Etappen fertig, erinnere an eine Kopie außerhalb des Projektordners.'],
    ['- Gib nach jeder Etappe und vor jeder größeren Änderung den vollständigen Stand', '- Gib den vollständigen Stand zum Herunterladen aus, wenn du zwischen zwei Etappen aufhörst und wenn alle fertig sind, am besten als ZIP mit Version und Datum im Namen. Geht das nicht, gib jede geänderte Datei vollständig aus, nie nur Ausschnitte.'],
    // Aufraeumen.md
    ['Einmal je Etappe oder Auftrag, **am Ende', 'Einmal, **ganz am Ende, wenn alle Etappen fertig sind, alles geprüft und der Stand gesichert ist**:'],
    // Agent_Arbeitsordner.md
    ['- Teste selbst, bevor du etwas als fertig meldest.', '- Teste selbst, bevor du etwas als fertig meldest. Nach jeder Etappe hängst du ihren Bericht an deine Antwortdatei an und beginnst die nächste. Erst wenn alle fertig sind, bleibst du stehen und wartest auf die Rückgabe aus AIanPlan.'],
    // Agent_Start.txt
    ['Baue immer nur eine Etappe. Teste sie selbst', '{1}'],
    // Chat_Auftrag.md
    ['- Baue genau eine Etappe je Antwort.', '- Gibst du die Anwendung aus, dann immer ganz, nie nur Ausschnitte.'],
    ['- Nach jeder Etappe bleibst du stehen und wartest', '\n{1}'],
    ['## Nach jeder Etappe', '## Wenn du die Anwendung ausgibst'],
    ['Pass die Anleitung an das Gebaute an', 'Pass die Anleitung an das Gebaute an und schreib in eine Änderungsliste, was neu ist. Gib den vollständigen Stand zum Herunterladen aus und bitte mich, ihn zu speichern. Jede Etappe bekommt eine neue Versionsnummer, beginnend mit 0.1.0. Du kannst nichts dauerhaft aufheben. Leg deshalb eine Datei „Übergabestand“ für einen neuen Chat dazu: was fertig ist, was offen ist, was als Nächstes kommt und welche Dateien dazugehören. Sind alle Etappen fertig, kommt danach der Block mit den Berichten. Kannst du in diesem Chat keine Dateien erzeugen, gibst du alles so aus, wie es der Prompt zum Bauen unter „So gibst du Dateien aus“ verlangt.'],
    // Start_Prompt.txt
    ['Halte den Stand nach jeder Etappe in PLAN.md fest.', '{1}\n\nHalte den Stand nach jeder Etappe in PLAN.md fest. PLAN.md gehört zu jeder Sicherung. An ENTSCHEIDUNGEN.md hältst du dich.'],
    // Agent_Nachtrag.txt
    ['Den Unterordner lässt du, wie er ist.', 'Den Unterordner lässt du, wie er ist.\n\n{1}'],
  ],
  en: [
    ['- Always build just one stage. Then stop', '- For all {0} stages, what is described under “Quick mode” applies. After that, stop, give the stage report on every stage the prompt names for it in the required format and wait for the feedback from AIanPlan. Without that feedback you then build nothing more, not even after a “yes” in the conversation. The only exception is approval of designs for pages without a confirmed design. Once these {0} stages are accepted, quick mode ends: if a prompt on a single stage comes after that, you build only that one.'],
    ['- Give the user tests only for what you have just built', '- Give the user tests for every stage that is done for the first time, never in advance, and in such a way that they work with the finished application. In the rounds after that, the same tests stay until they are passed. What is passed is finished. Before every stage report, check yourself that it still works.'],
    ['- If the prompt tells you that a stage is closed', '- If the prompt tells you that a stage is closed, record its tests as passed, give nothing more about it and build only what the prompt names.'],
    ['- Build confirmed designs exactly as they are. If a page', '- Build confirmed designs exactly as they are. If a page in any stage has no confirmed design, do not build anything at all yet, not even another stage. Your first answer then starts with “One moment, we need designs first. After that we go on building.” After that, show exactly one design with sample data for each such page, all at once, as an HTML preview, otherwise as an image, otherwise as an HTML file to double-click. Drawings made of text characters are forbidden, even as a last resort. Change what should be different in the conversation until the user agrees. Only then build all stages, without asking about designs again. That is the only approval in the conversation. Small changes such as text, colour or a single field need no design.'],
    ['- After every stage, remind the user to keep a copy', '- Once all stages are done, remind the user to keep a copy outside the project folder.'],
    ['- After every stage and before every larger change, give the user', '- Give the user the complete current version to download whenever you stop between two stages and when all stages are done, ideally as a ZIP with version and date in the name. If that is not possible, give every changed file in full, never just excerpts.'],
    ['Once per stage or request, **at the end', 'Once, **at the very end, when all stages are done, everything is checked and this version is saved**:'],
    ['- Test it yourself before you report anything as done.', '- Test it yourself before you report anything as done. After every stage, append its report to your answer file and start the next one. Only when all of them are done do you stop and wait for the feedback from AIanPlan.'],
    ['Always build only one stage. Test it yourself', '{1}'],
    ['- Build exactly one stage per answer.', '- When you give me the application, always give all of it, never just excerpts.'],
    ['- After every stage, stop and wait for my feedback', '\n{1}'],
    ['## After every stage', '## When you give me the application'],
    ['Update the instructions to match what is built', 'Update the instructions to match what is built and note what is new in a list of changes. Give me the complete current version to download and ask me to save it. Every stage gets a new version number, starting with 0.1.0. You cannot keep anything permanently. So add a file “handover status” for a new chat: what is done, what is open, what comes next and which files belong to it. Once all stages are done, the block with the reports comes after that. If you cannot create files in this chat, give me everything the way the prompt for building asks for under “How to give me files”.'],
    ['After every stage, record the status in PLAN.md.', '{1}\n\nAfter every stage, record the status in PLAN.md. PLAN.md is part of every saved copy. Follow DECISIONS.md.'],
    ['Leave the subfolder as it is.', 'Leave the subfolder as it is.\n\n{1}'],
  ],
};

// Diese Sätze stehen auch in den Ausgaben für den Agenten und bleiben dort. Im KI-Chat gibt es vielleicht keine Dateien, dort lauten sie anders.
export const CHATSAETZE = {
  de: [
    [' aus, dann den Etappenbericht, und bleib stehen.', ' aus, dazu den Etappenbericht, und bleib stehen.'],
    ['Geht das nicht, gib jede geänderte Datei vollständig aus, nie nur Ausschnitte.', 'Kannst du keine Dateien erzeugen, gilt, was der Prompt zum Bauen unter „So gibst du Dateien aus“ verlangt.'],
    ['- Der Bericht steht in **einem einzigen Codeblock** mit der Kennung `text`. Danach kommt nur noch der Hinweis JETZT DU.', '- Der Bericht steht in **einem einzigen Codeblock** mit der Kennung `text`. Danach kommt der Hinweis JETZT DU. Kannst du keine Dateien erzeugen, folgt danach noch der Code der Anwendung in einem eigenen Codeblock.'],
    ['Dann gibst du die ganze Anwendung zum Herunterladen aus und schreibst als Letztes genau das:', 'Dann gibst du die ganze Anwendung als Datei zum Herunterladen aus und schreibst als Letztes genau das:'],
    ['mit den Berichten zu **allen** Etappen.', 'mit den Berichten zu **allen** Etappen. Ohne Dateien gilt die Reihenfolge unter „So gibst du Dateien aus“.'],
  ],
  en: [
    [', then the stage report, and stop there.', ', along with the stage report, and stop there.'],
    ['If that is not possible, give every changed file in full, never just excerpts.', 'If you cannot create files, what the prompt for building asks for under “How to give me files” applies.'],
    ['- The report is in **one single code block** with the label `text`. After it comes only the note YOUR TURN.', '- The report is in **one single code block** with the label `text`. After it comes the note YOUR TURN. If you cannot create files, the code of the application follows after that in a code block of its own.'],
    ['Then give me the whole application to download and write exactly this as the last thing:', 'Then give me the whole application as a file to download and write exactly this as the last thing:'],
    ['with the reports on **all** stages.', 'with the reports on **all** stages. Without files, the order under “How to give me files” applies.'],
  ],
};
// Im Schnellmodus: der Satz, wenn die KI zwischen zwei Etappen aufhört, und dahinter derselbe für einen Chat ohne Dateien
const PAUSE = {
  de: [/^( {2}\*\*Etappe \{n\} von \d+ ist fertig\. Füg noch nichts in AIanPlan ein\. )Speicher die Datei und schreib mir hier: Weiter\*\*$/m, 'Kannst du in diesem Chat keine Dateien erzeugen, gibst du dort noch keinen Code aus und schreibst als Letztes genau das. Der ganze Code kommt erst am Ende:', 'Schreib mir hier: Weiter**'],
  en: [/^( {2}\*\*Stage \{n\} of \d+ is done\. Do not paste anything into AIanPlan yet\. )Save the file and write to me here: Continue\*\*$/m, 'If you cannot create files in this chat, do not give any code there yet and write exactly this as the last thing. The whole code comes only at the end:', 'Write to me here: Continue**'],
};
export function fuerChatFassung(text) {
  const [pause, dazu, ohneDatei] = PAUSE[sprache()];
  return CHATSAETZE[sprache()].reduce((t, [agent, chat]) => t.replaceAll(mitTasten(agent), () => mitTasten(chat)), text).replace(pause, (ganz, vorn) => ganz + '\n\n  ' + dazu + '\n\n' + vorn + ohneDatei);
}

// zahl: wie viele Etappen, 0 = Etappe für Etappe, dann bleibt der Text, wie er ist. abschnitt: Text für {1}
export function fuerSchnellmodus(text, zahl, abschnitt = '') {
  if (!zahl) return text;
  const paare = SCHNELLZEILEN[sprache()];
  return text.split('\n').map((z) => { const p = paare.find(([anfang]) => z.startsWith(anfang)); return p ? mitTasten(p[1]).replaceAll('{0}', String(zahl)).replaceAll('{1}', () => abschnitt.trim()) : z; }).join('\n');
}
