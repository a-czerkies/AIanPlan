## Aufräumen
Einmal je Etappe oder Auftrag, **am Ende, wenn alles geprüft und der Stand gesichert ist**:
1. Such Dateien, die nicht mehr gebraucht werden: überholte Fassungen, alte Prüfbilder, Zwischenstände, doppelte Dateien. „Nicht mehr gebraucht“ heißt belegt: Weder Code noch Tests noch eine andere Datei verweist darauf. Bist du unsicher, bleibt sie liegen.
2. Verschieb sie in den Ordner `{{Bereinigung}}`, mit denselben Unterordnern wie vorher. **Lösche nichts.**
3. Bau danach neu und lass alle Tests laufen. Schlägt etwas fehl, kommt die Datei zurück.
4. Trag jede Datei in `{{Bereinigung}}/LISTE.md` ein: Datum, alter Ort, Grund, Größe.
5. Prüf bei jedem Durchlauf auch, was schon in `{{Bereinigung}}` liegt. Wird etwas doch wieder gebraucht, kommt es an seinen alten Ort zurück und aus der Liste heraus.
6. Sag dem Nutzer am Ende in einem Satz, wie viele Dateien dort liegen und wie groß sie zusammen sind, und dass er den Inhalt löschen kann, wenn er einverstanden ist.

Nie aussortieren: Dateien des Nutzers, Projektdateien, Sicherungen, Testdateien früherer Fassungen, `AGENTS.md`, Vorgaben, Plan, Entscheidungen, Changelog und alles, was du nicht selbst angelegt hast und nicht sicher zuordnen kannst.

Arbeitest du nur im Chat, verschiebst du nichts. Nenn stattdessen die Dateien, die der Nutzer nicht mehr aufheben muss, und den Grund.
