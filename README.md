![AIanPlan](bilder/AIanPlan_Logo.png)

**Deutsch** · [English](README.en.md)

## ⬇ [AIanPlan herunterladen](../../releases/latest/download/AIanPlan.html)

Eine einzige Datei, kostenlos und ohne Installation. Nach dem Herunterladen einfach doppelt anklicken.

Mit AIanPlan bereitest du Projekte vor, planst sie Schritt für Schritt und hältst fest, was entschieden wurde. Allein, mit anderen oder zusammen mit deiner eigenen KI. Alles steckt in einer einzigen HTML-Datei, die auf deinem Rechner läuft. Du brauchst keine Installation, kein Konto und kein Internet.

![Ein Projekt in AIanPlan](bilder/01_Projekt.png)

## Warum es AIanPlan gibt

Eine KI kann heute ganze Anwendungen bauen. Ob du das Ergebnis gebrauchen kannst, entscheidet sich aber oft schon vorher: Was genau soll entstehen? Was gehört dazu und was nicht? Und woran merkst du, dass es fertig ist? Wer einfach drauflosschreibt, bessert am Ende lange nach.

Mir ging es genauso. Bei einem früheren Projekt mit KI habe ich im Ablauf Fehler gemacht, die viel Zeit gekostet haben. Daraus ist AIanPlan entstanden. Es soll den Umgang mit KI einfacher machen, damit auch Menschen etwas davon haben, die bisher kaum damit gearbeitet haben.

## Für wen es gedacht ist

- **Du hast wenig Erfahrung mit KI** und willst trotzdem ein vernünftiges Ergebnis. Auf Wunsch zeigt dir die App Schritt für Schritt, was du in die KI kopierst und wo die Antwort hinkommt.
- **Du hast eine Idee für eine eigene Anwendung**, kannst aber nicht programmieren.
- **Du arbeitest schon mit KI** und willst mehr Ordnung hineinbringen, oder vom KI-Chat zu einem Agenten wechseln, der direkt in einem Ordner auf deinem Rechner arbeitet.
- **Du willst ein Projekt im Griff behalten**, ob mit KI oder ganz ohne.

## Was du davon hast

- **Klare Schritte:** Du weißt, was als Nächstes dran ist, von der ersten Idee bis zum letzten Test.
- **Bessere Vorbereitung:** Die KI bekommt geordnete Vorgaben, bestätigte Entwürfe und einen Plan. Im besten Fall trifft sie damit schneller, was du meinst. Fehler macht sie trotzdem, deshalb testest du das Ergebnis selbst.
- **Nichts geht unter:** Entscheidungen, Änderungen und Tests stehen in deinem Projekt, auch wenn du einen neuen Chat anfängst oder die KI wechselst.
- **Du entscheidest:** Kein Vorschlag einer KI wird übernommen, ohne dass du zustimmst.

## Herunterladen und starten

1. Lade [AIanPlan.html](../../releases/latest/download/AIanPlan.html) herunter. Alle Dateien stehen bei der [neuesten Version](../../releases/latest).
2. Leg die Datei in einen eigenen Ordner, zum Beispiel „AIanPlan“ unter Dokumente.
3. Doppelklick auf die Datei. Am besten geht es mit Edge oder Chrome am PC.
4. Drück „Neues Projekt“. Auf Wunsch führt dich die App Schritt für Schritt.

`AIanPlan.ico` brauchst du nur, wenn du dir unter Windows eine Verknüpfung mit eigenem Bild anlegen willst.

## Zwei Arten von Projekten

- **Projektmanagement:** für alles, was kein Programm werden soll, zum Beispiel ein Fest, ein Umzug oder eine Einführung im Betrieb. Mit Etappen, Terminen, Aufgaben, Entscheidungen und einem Bericht für andere.
- **Anwendung bauen:** Du beschreibst in eigenen Worten, was du brauchst. AIanPlan macht daraus geordnete Unterlagen, mit denen deine KI die Anwendung baut. Danach testest du Punkt für Punkt.

![Projektmanagement mit Etappen und Terminen](bilder/02_Projektmanagement.png)

## Was drinsteckt

- Vorgaben, Entwürfe, Plan, Aufgaben, Termine, Ideen, Änderungen und Tests an einem Ort
- eine Startseite „Heute“ mit dem, was als Nächstes ansteht
- Hauptprojekt und Teilprojekte, die Aufgaben und Stände über Dateien austauschen
- Passwortschutz mit Verschlüsselung
- Deutsch und Englisch, hell und dunkel, größere Schrift und starker Kontrast
- Handbuch und Hilfe direkt in der App

## KI: nur wenn du willst

AIanPlan enthält keine KI und verbindet sich mit keiner. Die App schreibt dir fertige Texte, die du in eine KI deiner Wahl kopierst. Die Antwort fügst du wieder ein und entscheidest über jeden Vorschlag selbst. Mit „Ohne KI“ schaltest du das ganz aus.

Was du einer KI gibst, verlässt deinen Rechner. Nimm vorher echte Daten, Passwörter und Vertrauliches heraus.

## Deine Daten

- Jedes Projekt ist eine eigene Datei in deinem Ordner, sie endet auf `.plan.zip`. Im Browser liegt nur eine Sicherung.
- Die App sendet nichts und lädt nichts nach. Ins Internet geht es nur, wenn du selbst einen Link anklickst, den jemand im Projekt eingetragen hat.
- Ein vergessenes Passwort lässt sich nicht zurückholen.
- Leg regelmäßig eine Kopie deiner Projektdateien an einen zweiten Ort.

## Anleitungen

- [Kurzanleitung](KURZANLEITUNG.md), eine Seite
- [Handbuch](HANDBUCH.md)
- [Neue Version einspielen](UPDATE.md)
- [Was sich geändert hat](CHANGELOG.md)

## Wie es weitergeht

Voraussichtlich wird es regelmäßig Updates geben. Ob und wie oft, hängt von deiner Rückmeldung ab: Schreib unter [Issues](../../issues), was nicht klappt, was dir fehlt oder was gut funktioniert. Versprechen kann ich Updates und Antworten nicht, denn AIanPlan ist ein privates Projekt.

Neue Versionen erscheinen hier auf der Seite. Die App sucht nicht von selbst danach. So geht der Wechsel: [Neue Version einspielen](UPDATE.md).

## Gut zu wissen

- Getestet ist AIanPlan mit Edge und Chrome unter Windows. Safari, Firefox und echte Handys und Tablets sind nicht getestet.
- Entwickelt mit Claude Code, geprüft mit Antigravity, abgenommen von Alan Czerkies.

## Selbst bauen

Du brauchst nur Node.js ab Version 20, sonst nichts:

```
node werkzeuge/bauen.mjs
```

Das Ergebnis liegt in `1_AIanPlan_HTML/AIanPlan.html`. Der Quellcode steht in `quellcode/`, die Vorlagen für die KI in `vorlagen/`, die Tabellen im [Datenmodell](DATENMODELL.md). Fremde Bibliotheken gibt es nicht.

## Lizenz

[MIT](LICENSE), Copyright (c) 2026 Alan Czerkies. Du darfst AIanPlan kostenlos nutzen, ändern und weitergeben, solange der Lizenztext dabeibleibt. Es gilt der englische Text in `LICENSE`.

Du benutzt AIanPlan auf eigene Verantwortung. Es gibt keine Garantie, und die Haftung ist ausgeschlossen, soweit das Gesetz es erlaubt. Lies dazu [Hinweise und Haftung](HANDBUCH.md#k-hinweise).
