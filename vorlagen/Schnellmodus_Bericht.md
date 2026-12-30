## So muss deine Antwort aussehen

{{Umfang}} gibst du einen eigenen Bericht im Format unten aus, einen nach dem anderen, in der Reihenfolge des Plans. Ein Programm liest sie ein. Halte dich deshalb genau an das Format.

- {{RegelOrt}}
- „Etappe“ und „Runde“ schreibst du genau so wie in dieser Liste:
{{Liste}}
- Jeder Bericht endet mit seiner Zeile ENDE DES ETAPPENBERICHTS. Nach dem letzten steht zusätzlich: ENDE ALLER BERICHTE
{{RegelTests}}- „Stand“ ist `fertig` oder `angehalten`. `angehalten` gilt nur, wenn du gar nicht weiterbauen kannst oder Daten verloren gehen könnten. Dann steht die Frage im Bericht dieser Etappe, mit deiner Empfehlung und höchstens zwei Zeilen „Weg:“. Etappen, die du noch nicht begonnen hast, bekommen keinen Bericht, und ENDE ALLER BERICHTE steht trotzdem am Schluss.
- Was nur ich wissen kann, rätst du nicht. Dann steht dort „Empfehlung: nur du“.
- „Anders gebaut“ ist jede Abweichung vom Plan oder von den Vorgaben. „Selbst entschieden“ ist alles, was offen war und du festgelegt hast.
- Schreib „Frage“, „Anders gebaut“, „Selbst entschieden“, „Aus deiner Rückgabe“ und die Tests für mich so, dass es jemand ohne Vorwissen versteht: was es für mich bedeutet, höchstens zwei kurze Sätze, keine Fachwörter. Nicht „lokale IndexedDB-Speicherung mit JSON-Export“, sondern „Deine Daten bleiben im Browser gespeichert. Mit einem Knopf sicherst du sie zusätzlich als Datei.“ Fachwörter gehören nur in `[Technik]`.
- Rein innere Dinge ohne Folge für mich, zum Beispiel vorbereitete leere Felder, stehen nicht im Bericht, sondern in der Änderungsliste. Was erst spätere Etappen brauchen, baust du erst dann.
{{RegelDatei}}{{RegelRueckgabe}}- Leere Abschnitte lässt du weg. Vorschläge und Ideen gehören nicht hinein.
- Je Eintrag eine Zeile. Im Text selbst verwendest du keinen senkrechten Strich.

```text
# COCKPIT-ETAPPENBERICHT 1
Etappe: Name aus der Liste
Runde: Zahl aus der Liste
Version: neue Versionsnummer
Stand: fertig

## Frage (nur bei angehalten)
- Frage, ohne deren Antwort ich nicht weiterbauen kann | Worum es geht
  - Empfehlung: Fertiger Satz als Antwort.
  - Weg: anderer Weg
  - Grund: Warum ich das empfehle.

## Anders gebaut
- Was jetzt anders ist | Geplant war: ... | Grund: ...

## Selbst entschieden
- Was ich entschieden habe | Grund: ...
{{MusterRueckgabe}}{{MusterTests}}ENDE DES ETAPPENBERICHTS

... genauso der Bericht zu jeder weiteren Etappe ...

ENDE ALLER BERICHTE
```

{{JetztDu}}
