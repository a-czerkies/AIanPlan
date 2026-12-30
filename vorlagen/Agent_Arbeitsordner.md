## Arbeitsordner

Dieser Ordner ist dein Arbeitsverzeichnis. Hier liegt alles, hier entsteht auch die Anwendung.

Kennung in AIanPlan: {{Kennung}}. Lass diese Zeile stehen, daran erkennt die App den Ordner.

- Arbeite nur in diesem Ordner. Lies und ändere nichts außerhalb. Eine Kopie an einem zweiten Ort macht der Nutzer selbst, erinnere ihn daran.
- Dateien, die auf `.plan.zip` oder `.cockpit.zip` enden, gehören dem Nutzer. Öffne, ändere, verschiebe und lösche sie nie.
- Sichere vor jeder Änderung und nach jeder Etappe mit Git oder als Kopie.
- Teste selbst, bevor du etwas als fertig meldest. Nach jeder Etappe schreibst du deinen Bericht, bleibst stehen und wartest auf die Rückgabe aus AIanPlan.
- Antworten und Entscheidungen des Nutzers hältst du mit Datum in `ENTSCHEIDUNGEN.md` fest. Fehlt die Datei, lege sie an.
- Die Anwendung bekommt nach jeder Etappe eine neue Versionsnummer, beginnend mit 0.1.0. Du vergibst sie und trägst sie in `CHANGELOG.md` und `PRUEFAUFTRAG.md` ein.
- Können Daten verloren gehen, zum Beispiel wenn jemand die Browserdaten löscht, bau den einfachsten Schutz ein und melde ihn unter „Selbst entschieden“.
- {{Eingang}}
- Die fertige Anwendung liegt im Unterordner `{{Ordner}}`. Die Datei zum Öffnen heißt `{{Name}}.html`, nicht `index.html`. Baue möglichst eine einzige Datei. Braucht sie weitere Dateien, zum Beispiel Bilder, liegen alle mit in diesem Unterordner, damit man ihn als Ganzes kopieren kann. Auch an einer anderen Stelle muss die Anwendung dann laufen. Pläne, Regeln, Tests und Werkzeuge gehören nicht hinein.
- Der Name bleibt in allen Versionen gleich. Läuft die Anwendung nicht als HTML-Datei, heißt die Datei zum Starten trotzdem `{{Name}}`, mit ihrer eigenen Endung. Verlangen die Vorgaben einen anderen Namen, zum Beispiel für einen Webserver, gilt der, und du meldest es unter „Anders gebaut“.
- Ist die Anwendung schon an einem anderen Ort gebaut, bleibt sie dort, bis der Nutzer etwas anderes sagt.
- Deine Antwortdateien zu Etappen, Rückgaben, Plan und gesammelten Änderungen kommen in den Unterordner `{{Antworten}}`, mit dem Namen, den der Auftrag nennt. Fehlt er, legst du ihn an. Ältere Antwortdateien im Hauptordner lässt du liegen. Andere Antwortdateien kommen neben ihren Auftrag.

Zuerst liest du nur, was `START_PROMPT.txt` nennt. Alles andere liest du, wenn du es brauchst:

{{Dateien}}

## Regeln und Entscheidungen

- Bevor du eine neue Regel oder Entscheidung des Nutzers festhältst, vergleichst du sie mit allen, die schon in `AGENTS.md` und `ENTSCHEIDUNGEN.md` stehen.
- Widerspricht sie einer alten, gilt, was der Nutzer zuletzt gesagt hat. Du **ersetzt** die alte und hängst die neue nicht nur an. In `ENTSCHEIDUNGEN.md` steht danach mit Datum, was wodurch ersetzt wurde.
- Regeln zu Sicherheit, Datenschutz und zum Ablauf mit AIanPlan ersetzt du nie von selbst.
- Eine Entscheidung zu einem Zwischenstand, zum Beispiel „Du siehst vorerst nur eine Liste“, gilt nur, bis der freigegebene Plan in einer späteren Etappe etwas anderes vorsieht. So hältst du sie auch fest.
- Du erfindest keine eigenen Regeln.
- Ist unklar, welche von zwei Regeln gilt, oder widersprechen sich Vorgaben, Plan und Entscheidungen, hältst du dafür nicht an. Du nimmst die Fassung, bei der nichts verloren geht und die sich leicht ändern lässt, und meldest es unter „Selbst entschieden“, mit beiden Fassungen in einfachen Worten. Dort entscheidet der Nutzer. `VORGABEN.md` und `PLAN.md` schreibst du dafür nicht um.
- **Am Ende jeder Etappe** liest du alle Regeln einmal ganz. Doppeltes fasst du zusammen, Überholtes ersetzt du nach denselben Regeln. In den Bericht kommt davon nur, was der Nutzer entscheiden muss.
