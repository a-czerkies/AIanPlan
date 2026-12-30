# DATENMODELL

AIanPlan, Version 0.20, Stand 30.12.2026

Alles, was einen Titel hat, ist ein EINTRAG. Was nur eine Art braucht, steht in einer Zusatztabelle mit derselben Kennung.

## Dateikopf

### DATEIKOPF

Keine Tabelle: steht vor den Daten, auch bei Passwort lesbar

| Schlüssel | Feld | Bedeutung |
|---|---|---|
|  | format_nr | für den Umbau alter Dateien |
|  | app_version |  |
|  | verschluesselt | ja oder nein |
|  | schluesseldaten | Salz und Verfahren, nie das Passwort |

## Kern: 11 Tabellen für die erste Version

### PROJEKT

Eine Zeile je Projektdatei

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | projekt_id | UUID |
|  | name | Pflicht |
|  | farbe |  |
|  | projekttyp | anwendung = Anwendung bauen, projektmanagement = Projektmanagement. Steht nach dem Anlegen fest |
|  | ich_vorname | nur bei Projektmanagement: dein Vorname im Projekt, freiwillig |
|  | ich_nachname | ebenso dein Nachname |
|  | ich_kuerzel | ebenso dein Kürzel |
|  | mit_ki | Schalter Mit KI / Ohne KI |
|  | ki_einzeln | bei „Ohne KI“ einzeln aktivierte Felder |
|  | reiter_folge | Reihenfolge der Reiter, leer = Startreihenfolge. „Termine“ gibt es nur bei Projektmanagement |
|  | letzte_vorgabe_nr | höchste je vergebene Nummer, leer = aus den Vorgaben |
|  | projektart | einzel, haupt oder teil, leer = einzel |
|  | hauptprojekt_id | nur bei teil: projekt_id des Hauptprojekts. Es liegt in einer anderen Datei und darf fehlen |
|  | hauptprojekt_name | nur bei teil: Name zum Anzeigen, falls das Hauptprojekt hier fehlt |
|  | hauptprojekt_stand | nur bei teil: geaendert_am des zuletzt übernommenen Hauptprojekts |
|  | hauptprojekt_abdruck | nur bei teil: je Vorgabe und Entscheidung des Hauptprojekts ein kurzer Abdruck vom letzten „Übernommen“, nie der Text. Leer = es gilt hauptprojekt_stand |
|  | zustaendig | freiwillig: wer das Modul baut, nur ein Vermerk |
|  | abgabe_geholt_am | nur bei teil: von wann die zuletzt geholte Abgabe des Hauptprojekts ist, nach dessen Uhr |
|  | stand_abgegeben_am | nur bei teil: von wann der Stand ist, den du zuletzt abgegeben hast |
|  | plan_frei_am | leer = Plan noch nicht freigegeben |
|  | uebersprungene_schritte | was du auf dem Weg auslässt: Prüfen lassen, Entwürfe, Planen. „Bauen“ heißt: ohne Etappen von dir als gebaut bestätigt. Bei Projektmanagement: Stand holen, wenn du neu anfängst |
|  | bauweise | etappen = Etappe für Etappe, schnell = Schnellmodus. Gewählt vor dem Bauen |
|  | schnell_bestaetigt | für wie viele Etappen du den Schnellmodus trotz der Warnung bestätigt hast, leer = nicht gefragt |
|  | anwendung_gezeigt_am | wann der einmalige Hinweis erledigt war, wo die Anwendung liegt |
|  | ordner_nummeriert | ja = der Agent arbeitet in 1_Anwendung bis 5_Bereinigung, nein = Ordner wie vor 0.17.5 |
|  | chat_liefert | was dir der KI-Chat beim letzten Mal gegeben hat: datei oder code, leer = noch nicht gewählt |
|  | mitbringen | nur bei „Anwendung bauen“: was die gebaute Anwendung zusätzlich mitbringt: hilfe, ablauf, fuehrung, zweisprachig. Leer = Projekt aus einer Version vor 0.25.0, nichts davon gilt. Eine leere Liste = nichts zusätzlich, aber barrierefrei, hell und dunkel und Vollbild gelten |
|  | zielhinweis_zu_am | wann du den Hinweis bei „Ziel“ geschlossen hast |
|  | entwuerfe_am | wann du die Entwürfe bestätigt hast, leer = noch nicht |
|  | abgenommen_am | das ganze Projekt, leer = noch offen |
|  | zuletzt_abgenommen_am | wann das ganze Projekt zuletzt abgenommen wurde. Bleibt stehen, wenn etwas dazukommt |
|  | geteilt | ja = mehrere arbeiten mit dieser Datei |
|  | archiviert_am | leer = aktiv |
|  | angelegt_am |  |
|  | geaendert_am |  |

### EINTRAG

Gemeinsames aller Punkte in allen Reitern

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | eintrag_id | UUID |
| FK | projekt_id | → PROJEKT, Pflicht |
| FK | status_id | → STATUS, nicht bei Vorgaben, Terminen und Berichten |
|  | art | vorgabe, aufgabe, idee, aenderung, ansicht, etappe, test, entscheidung, termin, bericht |
|  | titel | Pflicht |
|  | rang | Reihenfolge |
|  | fundstelle | aus welcher Unterlage der Eintrag stammt, mit Datum, zum Beispiel „Protokoll vom 12.12.2026“, leer = von dir |
|  | ablage | aktiv, archiv, papierkorb |
|  | abgelegt_am | Pflicht, wenn nicht aktiv |
|  | angelegt_am |  |
|  | geaendert_am |  |

### STATUS

Auswahl je Art, selbst erweiterbar

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | status_id | UUID |
| FK | projekt_id | → PROJEKT, Pflicht |
|  | art | gilt für welche Einträge |
|  | name | eindeutig je Art |
|  | rang |  |
|  | ist_abschluss | zählt als erledigt |

### VORGABE

Zusatz zu EINTRAG, 1 zu 1

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK FK | eintrag_id | → EINTRAG |
|  | nummer | ganze Zahl, eindeutig, nie neu vergeben |
|  | hilfetext |  |
|  | geprueft_am | leert sich bei jeder Inhaltsänderung |
|  | geprueft_von | du oder KI-Vorschlag |
|  | uebersprungen_am | leer = nicht übersprungen. Leert sich, sobald etwas darin steht |

### BAUSTEIN

Text, Liste, Skizze oder Bild an einem Eintrag

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | baustein_id | UUID |
| FK | eintrag_id | → EINTRAG, Pflicht |
|  | typ | text, liste, skizze, bild |
|  | rang |  |
|  | inhalt | Text oder Zeichnung |
|  | ist_beispiel | wird nie ausgegeben |
|  | beschreibung | bei Skizzen: was zu sehen ist, freiwillig |

### ANHANG

Datei oder Link, am Eintrag oder an einem Baustein

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | anhang_id | UUID, ist auch der Dateiname |
| FK | eintrag_id | → EINTRAG, Pflicht |
| FK | baustein_id | → BAUSTEIN, leer = am Eintrag |
| FK | ergebnis_id | → TESTERGEBNIS, nur bei Bildern zu einem Testergebnis |
|  | typ | datei oder link |
|  | ist_bild | das Bild des Bausteins selbst |
|  | name | Pflicht, so siehst du ihn |
|  | adresse | Pflicht bei Link, auch ein Dateipfad |
|  | medientyp | für Vorschau und Ausgabe |
|  | groesse_bytes | höchstens 10 MB, sonst nur als Link |
|  | angelegt_am |  |
|  | beschreibung | bei Bildern: was zu sehen ist, freiwillig |

### PRUEFUNG

Einmal Vorgaben prüfen lassen

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | pruefung_id | UUID |
| FK | projekt_id | → PROJEKT, Pflicht |
|  | export_nr | eindeutig je Projekt |
|  | stand | ausgegeben, teilweise, vollständig |
|  | ausgegeben_am |  |
|  | eingespielt_am |  |
|  | ki_name | Name der KI, freiwillig, mehrere mit Komma getrennt |
|  | antwort_roh | ganze Antwort, unverändert |
|  | anhang_bericht | was die KI lesen konnte |

### PRUEFERGEBNIS

Antwort der KI je Vorgabe

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK FK | pruefung_id | → PRUEFUNG |
| PK FK | vorgabe_id | → VORGABE |
|  | ki_status | geändert, unverändert, leer, vorgeschlagen (nur bei übersprungenen Punkten) |
|  | original | Text beim Ausgeben |
|  | vorschlag | Fassung der KI |
|  | begruendung | was geändert wurde und warum |
|  | auswahl | deine Wahl je Abschnitt |
|  | eingetragen_am | leer = noch offen |
|  | abgelehnt_am | Vorschlag zu einem übersprungenen Punkt passt nicht |
|  | verschoben_am | gesetzt bei „Später entscheiden“ |

### RUECKFRAGE

Fragen und Widersprüche der KI und deine Antwort

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | rueckfrage_id | UUID |
| FK | pruefung_id | → PRUEFUNG, leer bei Fragen aus dem Plan und beim Bauen |
|  | text | Pflicht |
|  | art | wichtig, später, widerspruch |
|  | herkunft | prüfung, plan, bauen (die KI hat angehalten) oder unterlagen (offene Frage aus dem Stand oder einem Abgleich) |
|  | empfehlung | fertiger Satz der KI |
|  | empfehlung_grund | warum die KI das empfiehlt |
|  | wege | weitere fertige Antworten der KI, höchstens zwei |
|  | nur_nutzer | ja = das kannst nur du wissen |
|  | antwort | was jetzt gilt |
|  | antwort_art | empfehlung, weg (eine der weiteren Antworten) oder eigene |
|  | verschoben_am | gesetzt bei „Später entscheiden“ |
|  | erledigt_am | leer = noch offen |

### RUECKFRAGE_VORGABE

Welche Vorgaben eine Rückfrage betrifft

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK FK | rueckfrage_id | → RUECKFRAGE |
| PK FK | vorgabe_id | → VORGABE |

### VERSION

Jedes ausgegebene Paket

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | version_id | UUID |
| FK | projekt_id | → PROJEKT, Pflicht |
|  | nummer | z. B. 0.2.0, eindeutig je Projekt |
|  | ausgegeben_am |  |
|  | art | komplett oder Änderungspaket |

## Später: 21 Tabellen für die übrigen Reiter

### AUFGABE

Zusatz zu EINTRAG, 1 zu 1

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK FK | eintrag_id | → EINTRAG |
|  | faellig_am |  |
|  | prioritaet | blocker, kritisch, hoch, mittel, niedrig, leer = keine |
|  | quelle | E-Mail, Anruf, Besprechung |
|  | wer | freiwillig: wer sich darum kümmert. Nur im Hauptprojekt zu sehen, geht nie an die KI. Bei Projektmanagement gilt person_id |
| FK | person_id | → PERSON, nur bei Projektmanagement, leer = noch ohne Namen |
| FK | etappe_id | → ETAPPE, nur bei Projektmanagement |
|  | teilprojekt_id | nur im Hauptprojekt: projekt_id des Teilprojekts, das sie macht. Leer = dieses Projekt |
|  | teilprojekt_name | sein Name, falls es hier fehlt |
|  | teil_text | nur im Hauptprojekt: „Was muss das Teilprojekt wissen?“ Geht beim Abgeben mit |
|  | teil_links | nur im Hauptprojekt: „Links für das Teilprojekt“, Liste aus Name und Adresse. Geht beim Abgeben mit |
|  | heute_am | für welchen Tag gewählt |
|  | heute_rang | Platz auf der Startseite |

### IDEE

Zusatz zu EINTRAG, 1 zu 1

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK FK | eintrag_id | → EINTRAG |
|  | von_ki | Vorschlag der KI oder von dir |
|  | nutzen |  |
|  | aufwand |  |
|  | grund | warum verworfen |

### AENDERUNG

Zusatz zu EINTRAG, 1 zu 1

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK FK | eintrag_id | → EINTRAG |
| FK | version_id | → VERSION, für den Changelog |
| FK | etappe_id | → ETAPPE, in der sie umgesetzt wird, leer = gesammelt |
| FK | betrifft_etappe_id | → ETAPPE, zu der sie inhaltlich gehört, freiwillig |
|  | etappe_seit | seit wann sie zu dieser Etappe gehört, für „danach geändert“ |
|  | herkunft | leer = von dir. „anders gebaut“ und „selbst entschieden“ meldet die KI: ist = was sie gebaut hat, soll = was geplant war oder was du willst, grund = ihr Grund |
|  | klasse | fehler oder wunsch. umbau nur in älteren Projekten, gilt wie wunsch |
|  | betrifft | Liste aus anzeige, logik, datenmodell, auch leer |
|  | prioritaet | blocker, kritisch, hoch, mittel, niedrig, leer = keine |
|  | faellig_am |  |
|  | wo |  |
|  | ist |  |
|  | soll |  |
|  | bleibt_gleich |  |
|  | schritte | nur bei Fehlern |
|  | grund | warum verworfen, freiwillig. Bei Meldungen der KI: ihr Grund |
|  | ki_einschaetzung | was die KI beim Prüfen der gesammelten Änderungen dazu gesagt hat |
|  | teilprojekt_id | nur im Hauptprojekt: projekt_id des Teilprojekts, das sie macht. Leer = dieses Projekt |
|  | teilprojekt_name | sein Name, falls es hier fehlt |
|  | teil_links | nur im Hauptprojekt: „Links für das Teilprojekt“, Liste aus Name und Adresse. Geht beim Abgeben mit |
|  | heute_am | für welchen Tag gewählt, nur ohne KI |
|  | heute_rang | Platz auf der Startseite |

### VARIANTE

Entwurf zu einer Ansicht

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | variante_id | UUID |
| FK | ansicht_id | → EINTRAG, Pflicht, Art ansicht |
| FK | anhang_id | → ANHANG, das Bild |
|  | name | z. B. Bild 1 |
|  | herkunft | KI-Chat oder selbst, leer = unbekannt |
|  | verworfen_am | leer = gilt. Verworfene Bilder bleiben und lassen sich zurückholen |
|  | vorteil | nur in älteren Projekten |
|  | nachteil | nur in älteren Projekten |
|  | gewaehlt | ja = bestätigter Entwurf, höchstens einer je Ansicht |

### ETAPPE

Zusatz zu EINTRAG, 1 zu 1

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK FK | eintrag_id | → EINTRAG |
|  | inhalt |  |
|  | fertig_wenn | Maßstab der Abnahme |
|  | herkunft | nutzer = selbst angelegt, verbesserungen, fehler = von der App angelegt, leer = aus dem Plan der KI oder unbekannt |
|  | schnellmodus | ja = wird mit den anderen Etappen im Schnellmodus gebaut |
|  | von_am | nur bei Projektmanagement: Beginn |
|  | bis_am | nur bei Projektmanagement: Ende |
|  | geplant_am |  |
|  | gebaut_am |  |
|  | doku_am |  |
|  | abgenommen_am | leer = noch offen |

### TEST

Zusatz zu EINTRAG, 1 zu 1

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK FK | eintrag_id | → EINTRAG |
| FK | etappe_id | → ETAPPE, freiwillig |
| FK | traeger_id | → EINTRAG der Art aenderung oder aufgabe, freiwillig. Etappe oder Träger ist gefüllt, nur bei Projektmanagement dürfen beide leer sein |
|  | bereich | Technik oder dein Test |
|  | vorgehen |  |
|  | erwartet |  |
|  | wartet_auf_ki | ja = Prüfung zu einer Änderung, die die KI noch nicht als erledigt gemeldet hat |
| FK | gruppe_id | → PRUEFGRUPPE, nur bei Projektmanagement. Leer = ohne Gruppe |

### PRUEFGRUPPE

Nur bei Projektmanagement: eigene Gruppen für Prüfungen

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | gruppe_id | UUID |
| FK | projekt_id | → PROJEKT, Pflicht |
|  | name | Name der Gruppe, je Projekt nur einmal |
|  | rang | Reihenfolge |

### TESTERGEBNIS

Jeder Durchlauf und jeder Schritt bleibt stehen

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | ergebnis_id | UUID |
| FK | test_id | → TEST, Pflicht |
|  | getestet_am |  |
|  | ergebnis | bestanden, nicht, mit Mangel; leer = nur ein Schritt |
|  | gemeldet_von | du oder KI |
|  | notiz | was passiert ist, Pflicht bei leerem Ergebnis |
| FK | folge_id | → EINTRAG, nur bei „nicht“: die Änderung oder Aufgabe, die aus genau diesem Versuch entstanden ist. Leer = keine |

### RUNDE

Einmal hin und zurück beim Bauen, beim Plan oder beim Prüfen der gesammelten Änderungen

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | runde_id | UUID |
| FK | projekt_id | → PROJEKT, Pflicht |
| FK | etappe_id | → ETAPPE, nur bei der Art etappe |
|  | art | etappe, plan, sammelprüfung |
|  | nummer | laufend je Etappe, beim Plan und bei der Sammelprüfung je Projekt |
|  | gruppe_id | gleich bei allen Runden, die im Schnellmodus zusammen hinausgingen, sonst leer |
|  | ordnung | ja = Die KI kennt den Ordner für Antworten und den Namen der Anwendung |
|  | ausgegeben_am |  |
|  | eingespielt_am | leer = die App wartet auf die Antwort |
|  | stand | fertig oder angehalten, aus dem Bericht der KI |
|  | version | Version der gebauten Fassung |
|  | ki_name | von welcher KI, freiwillig |
|  | ausgegeben | Liste: was mit welcher Nummer mitging, mit dem Wortlaut von damals |
|  | nicht_dabei | Liste: was beim Ausgeben gesammelt war und nicht mitging, mit der Zahl der Bilder und Dateien |
|  | abdruck | Stand von Vorgaben, Plan und Entwürfen beim Ausgeben, für „Das hat sich geändert“. Beim Planvorschlag im Projektmanagement die Nummer und die Kennungen aus dem Prompt |
|  | prompt | der ausgegebene Text, für „Noch einmal kopieren“ |
|  | antwort_roh | ganze Antwort, unverändert |
|  | meldungen | was in der Antwort stand und was du dazu entschieden hast |

### ENTSCHEIDUNG

Nur in Projekten aus Versionen vor 0.13.0. Zusatz zu EINTRAG, die Frage ist der Titel

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK FK | eintrag_id | → EINTRAG |
|  | grund |  |
|  | entschieden_am | leer = noch offen |
|  | verschoben_am | gesetzt bei „Später entscheiden“ |

### LOESUNGSWEG

Mögliche Antworten zu einer ENTSCHEIDUNG, auch deine eigene

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | weg_id | UUID |
| FK | entscheidung_id | → ENTSCHEIDUNG, Pflicht |
|  | text | Pflicht |
|  | empfohlen | höchstens einer |
|  | gewaehlt | höchstens einer |
|  | verworfen_weil |  |

### BEZIEHUNG

Verbindet zwei Einträge

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK FK | von_id | → EINTRAG |
| PK FK | nach_id | → EINTRAG |
| PK | typ | umgewandelt in, gemeldet als, ersetzt durch, Aufgabe zu (von der Änderung zur Aufgabe), Termin zu (vom Termin zu Aufgabe, Änderung, Test oder Idee) |
|  | angelegt_am | für „übernommen am“ |

### VERLAUF

Schreibt von selbst mit, was entschieden, geändert, verworfen und ausgegeben wurde, dazu selbst eingetragene Entscheidungen

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | verlauf_id | UUID |
| FK | projekt_id | → PROJEKT, Pflicht |
| FK | eintrag_id | → EINTRAG, freiwillig, wird leer, wenn der Eintrag gelöscht ist |
| FK | rueckfrage_id | → RUECKFRAGE, nur bei beantworteten Fragen, zum Wiederöffnen |
|  | zeit |  |
|  | art | Entschieden, Geändert, Verworfen, Ausgegeben, Ersetzt (eine Antwort, die nicht mehr gilt) |
|  | titel | Pflicht |
|  | text | was genau |
|  | grund | von dir, lässt sich ergänzen |
|  | von | du oder KI |
|  | selbst | ja = von dir eingetragen oder aus Unterlagen übernommen. Nur solche Zeilen lassen sich ändern und löschen |
|  | wer | nur bei selbst eingetragenen: von wem die Entscheidung ist, freiwillig |
| FK | termin_id | → TERMIN, bei dem es herauskam, freiwillig |
|  | fundstelle | aus welcher Unterlage es stammt |

### PERSON

Wer im Projekt etwas tut oder entscheidet, nur bei Projektmanagement

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | person_id | UUID |
| FK | projekt_id | → PROJEKT, Pflicht |
|  | name | voller Name, Pflicht |
|  | schreibweisen | Liste: wie sie in Unterlagen noch genannt wird |
|  | bin_ich | ja = das bist du, höchstens eine |
|  | fundstelle | aus welcher Unterlage sie stammt |
|  | angelegt_am |  |

### TERMIN

Zusatz zu EINTRAG, 1 zu 1, nur bei Projektmanagement

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK FK | eintrag_id | → EINTRAG |
|  | datum | leer = noch kein Datum |
|  | uhrzeit | HH:MM, leer = ganzer Tag |
|  | ort |  |
| FK | etappe_id | → ETAPPE, freiwillig |
|  | ergebnisse_am | wann du „Fertig“ oder „Es kam nichts heraus“ gedrückt hast, leer = Ergebnisse fehlen |
|  | ohne_ergebnis | ja = es kam nichts heraus |
|  | kalender_id | Kennung aus der Kalenderdatei, zum Wiedererkennen |
|  | uhrzeit_pruefen | ja = die Zeitzone in der Kalenderdatei war unbekannt |

### BERICHT

Zusatz zu EINTRAG, 1 zu 1: ein geholter Bericht zum Projektstand mit dem Stand von damals

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK FK | eintrag_id | → EINTRAG |
|  | art | zwischenbericht oder abschlussbericht |
|  | geholt_am | von wann der Stand ist |
|  | gemerkt_am | leer = du hast noch nicht gesagt, ob der Bericht fertig ist |
|  | stand | der Stand von damals als Text und Listen, ohne Bilder und Anhänge |

### ABGLEICH

Einmal „Stand von der KI holen“ oder „Neues abgleichen“

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | abgleich_id | UUID |
| FK | projekt_id | → PROJEKT, Pflicht |
| FK | termin_id | → TERMIN, wenn es um die Ergebnisse eines Termins geht |
|  | art | stand oder neues |
|  | nummer | Exportnummer, eindeutig je Projekt |
|  | ausgegeben_am |  |
|  | eingelesen_am | leer = die App wartet auf die Antwort |
|  | kennungen | welche Kennung (A4, T3) zu welchem Eintrag gehörte, mit den Werten von damals |
|  | antwort_roh | ganze Antwort, unverändert |
|  | unterlagen | Liste: Kennung, Name, Datum und ob die KI sie lesen konnte |
|  | nicht_erkannt | Liste: Zeilen der Antwort, die die App nicht zuordnen konnte |
|  | unveraendert | wie viele Aussagen laut KI schon genauso dastanden |
|  | suche | Angaben und Ergebnisse, wenn die KI die Unterlagen selbst sucht. Leer = du hast sie angehängt |

### VORSCHLAG

Was die KI in den Unterlagen gefunden hat, und was du dazu entschieden hast

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | vorschlag_id | UUID |
| FK | abgleich_id | → ABGLEICH, Pflicht |
|  | art | widerspruch, person, vorgabe, etappe, termin, aufgabe, entscheidung, frage, aenderung, test, idee oder geaendert |
|  | rang | Reihenfolge in der Antwort |
|  | titel | Pflicht |
|  | inhalt | die übrigen Angaben aus der Antwort, als Text |
|  | fundstelle | Quelle mit Datum, leer = ohne Quelle |
|  | entschieden_am | leer = noch offen |
|  | entscheidung | übernommen, verworfen oder erledigt (hat sich durch etwas anderes geklärt) |
| FK | ergebnis_id | → EINTRAG, der daraus entstanden oder damit geändert ist |

### TEILSTAND

Nur im Hauptprojekt: der zuletzt eingelesene Stand eines Teilprojekts, je Teilprojekt höchstens einer

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | teilstand_id | UUID |
| FK | projekt_id | → PROJEKT, Pflicht |
|  | teilprojekt_id | projekt_id des Teilprojekts. Es liegt in einer anderen Datei und darf fehlen |
|  | name | Name des Teilprojekts, Pflicht |
|  | zustaendig | wer das Teilprojekt macht, freiwillig |
|  | projekttyp | anwendung oder projektmanagement |
|  | erstellt_am | von wann der Stand ist |
|  | eingelesen_am |  |
|  | stand | Etappen, Termine, Aufgaben, Änderungen, Tests, Entscheidungen und offene Fragen von damals. Keine Texte der Vorgaben, Notizen, Links oder Dateien |

### ABGABE

Nur im Hauptprojekt: was an welches Teilprojekt abgegeben ist, je Eintrag und Teilprojekt eine Zeile

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | abgabe_id | UUID |
| FK | projekt_id | → PROJEKT, Pflicht |
|  | eintrag_id | Kennung des Eintrags. Er darf endgültig gelöscht sein, das Teilprojekt muss es trotzdem erfahren |
|  | teilprojekt_id | projekt_id des Teilprojekts. Es liegt in einer anderen Datei und darf fehlen |
|  | teilprojekt_name | sein Name beim Abgeben |
|  | art | aufgabe oder aenderung |
|  | fassung | steigt mit jedem Abgeben, bei dem sich an diesem Eintrag etwas geändert hat |
|  | neu_fassung | mit welcher Fassung der Eintrag dort zuletzt neu war |
|  | abgegeben_am | wann diese Fassung abgegeben wurde |
|  | inhalt | der abgegebene Inhalt von damals: Titel, Termin, Priorität, Text, Links, bei Änderungen ihre Felder. Nie Notizen, Anhänge oder Personen |
|  | zurueckgezogen_am | wann das Zurückziehen abgegeben wurde, leer = gilt |
|  | geoeffnet_am | wann der Eintrag hier zuletzt wieder geöffnet wurde |
|  | geoeffnet_grund | „Was fehlt noch?“, freiwillig |
|  | geoeffnet_fassung | mit welcher Fassung das Teilprojekt es erfährt, leer = noch nicht abgegeben |
|  | bestaetigt_fassung | welche Fassung laut letztem Stand im Teilprojekt angekommen ist |
|  | bestaetigt_am | von wann dieser Stand ist |
|  | dort | Zustand laut diesem Stand: offen, erledigt oder verworfen |
|  | dort_am | seit wann erledigt oder verworfen |
|  | dort_grund | warum verworfen |

### GEHOLT

Nur im Teilprojekt: was vom Hauptprojekt kam, je Eintrag eine Zeile

| Schlüssel | Feld | Bedeutung |
|---|---|---|
| PK | geholt_id | UUID |
| FK | projekt_id | → PROJEKT, Pflicht |
| FK | eintrag_id | → EINTRAG, der hier dazu gehört. Leer = endgültig gelöscht, nachdem er zurückgezogen war |
|  | quelle_id | Kennung des Eintrags im Hauptprojekt. Daran erkennt ihn jede Seite wieder |
|  | hauptprojekt_id | aus welchem Hauptprojekt |
|  | art | aufgabe oder aenderung |
|  | fassung | welche Fassung du kennst |
|  | inhalt | der geholte Inhalt |
|  | geholt_am |  |
|  | zustand_seit | seit wann er hier erledigt, verworfen oder wieder offen ist |
|  | zurueckgezogen_am | wann du das Zurückziehen übernommen hast |
|  | geoeffnet_am | wann das Hauptprojekt den Eintrag zuletzt wieder geöffnet hat, laut seiner Abgabe |
|  | geoeffnet_grund | was ihm noch fehlt, freiwillig. Fremder Text |
|  | gemeldet | der Zustand, den das Hauptprojekt zuletzt von hier kennt: offen, erledigt oder verworfen. Leer = aus der Zeit vor 0.28.0, noch nicht wieder abgegeben |
|  | gemeldet_am | wann er gemeldet wurde |
|  | gemeldet_seit | seit wann er laut dieser Meldung erledigt oder verworfen ist. Kehrt der Eintrag dahin zurück, gilt wieder dieses Datum |
|  | getrennt_am | das Teilprojekt gehört seitdem nicht mehr zu diesem Hauptprojekt. Der Eintrag ist frei, Text und Links bleiben zu lesen |

## Für die Daten

- Fehlt in einer Projektdatei die Reihenfolge der Reiter, gilt die Startreihenfolge: Vorgaben, Entwürfe, Plan, Termine (nur bei Projektmanagement), Tests, Ideen, Änderungen, Aufgaben. Fehlt nur ein Teil, kommt er ans Ende.
- Ein Teilprojekt gehört zu genau einem Hauptprojekt. Ein Hauptprojekt gehört nie zu einem anderen. Wird es archiviert oder gelöscht, bleiben die Teilprojekte.
- Jede Kennung ist eine UUID, damit es auch beim Kopieren zwischen Rechnern keine doppelten Nummern gibt.
- Verweise wie vorgabe_id oder etappe_id zeigen immer auf die eintrag_id der jeweiligen Zusatztabelle.
- Endgültig löschen entfernt alles, was daran hängt: Zusatz, Texte, Listen, Skizzen, Bilder, Dateien, Beziehungen, Varianten, Prüfergebnisse, Testergebnisse und Lösungswege. Im Projektverlauf bleibt die Zeile stehen, nur ohne Link. Selbst eingetragene Entscheidungen löschst du einzeln.
- Eine Rückfrage wird mitgelöscht, wenn ihre letzte Vorgabe weg ist. Ohne Vorgabe von Anfang an gilt sie für das ganze Projekt.
- Löschst du eine Etappe, kommen ihre Tests und Ergebnisse mit in den Papierkorb. Tests, die auch zu einer Aufgabe oder Änderung gehören, bleiben dort nutzbar und werden nie mitgelöscht. Die App nennt vorher die Anzahl. Zurückholen holt alles gemeinsam zurück.
- Eine Änderung wird in höchstens einer Etappe umgesetzt. Ohne Etappe ist sie gesammelt. Welche Etappe sie inhaltlich betrifft, steht getrennt davon. Wird eine Etappe endgültig gelöscht, bleibt die Änderung ohne sie stehen.
- Ein Fehler gehört ab sofort zur laufenden Etappe, auch wenn er eine fertige betrifft. Ein Wunsch wird gesammelt. „Umbau“ gibt es nur noch in älteren Projekten und verhält sich wie „Wunsch“.
- Eine Änderung hat höchstens eine verknüpfte Aufgabe und umgekehrt. Priorität und Fälligkeit gelten für beide, Titel und Texte gehören jeder Seite selbst.
- Ein Versuch ist eine Zeile in TESTERGEBNIS mit einem Ergebnis. Wie viele es sind, zählt die App immer neu, die Zahl steht nirgends. Wird die Änderung oder Aufgabe zu einem Versuch endgültig gelöscht, wird folge_id leer, und der Versuch bleibt mit seiner Begründung stehen.
- Wird eine Gruppe von Prüfungen gelöscht, bleiben ihre Prüfungen und stehen ohne Gruppe da.
- Ein Test gehört zu einer Etappe, zu einer Änderung oder Aufgabe, oder zu beidem. Für die Abnahme zählt er nur bei seiner Etappe. Ist eine Änderung mit einer Aufgabe verknüpft, zeigen beide dieselben Tests.
- Löschst du eine Änderung oder Aufgabe mit Tests, gehen sie zur verknüpften anderen Seite über. Gibt es dort keine aktive, kommen sie mit in den Papierkorb und gemeinsam zurück.
- Eine verworfene Änderung ist abgeschlossen, aber nicht erledigt. Sie steht nie im Changelog.
- Erledigte Änderungen gehen von selbst ins Archiv, mit „Rückgängig“. Aufgaben nicht, außer der Aufgabe zu einer verworfenen Änderung. Öffnest du eine Seite eines Paars wieder, kommt die erledigte andere aus dem Archiv zurück. Archivieren von Hand ändert den Status nicht. Ist der Eintrag noch nicht abgeschlossen, fragt die App vorher.
- Bei „Anwendung bauen“ gehören Aufgaben nie zu einer Etappe, bei „Projektmanagement“ dürfen sie es. Eine Änderung in Arbeit legt keine Aufgabe an.
- Ein Projekt ist entweder „Anwendung bauen“ oder „Projektmanagement“. Das steht nach dem Anlegen fest. Projekte aus Versionen vor 0.18.0 sind „Anwendung bauen“.
- Zu wem eine Aufgabe gehört, sagt bei „Projektmanagement“ die Person und nie ein Vergleich von Namen.
- Was eine KI in Unterlagen findet, steht in VORSCHLAG und kommt erst durch deinen Klick ins Projekt.
- Kennungen wie A4 oder T3 gelten nur für die Ausgabe, mit der sie hinausgingen. Die Zuordnung steht in ABGLEICH.
- Ein gemerkter Bericht hält den Stand vom Holen der Datei fest und ändert sich nie mehr. Bilder und Anhänge stehen nicht darin.
- Zu jeder Änderung, die die KI umsetzt, gehört eine Prüfung durch den Nutzer. Sie wird erst fällig, wenn die KI die Änderung als erledigt meldet.
- Zu jeder Seite gibt es höchstens einen bestätigten Entwurf. Verworfene Bilder bleiben erhalten.
- Was die App mit welcher Nummer an die KI gegeben hat, steht in RUNDE. Nur danach ordnet sie die Antwort zu, auch wenn sich der Eintrag inzwischen geändert hat oder gelöscht ist.
- Löschst du einen benutzten Status, fragt die App, welcher Status stattdessen gilt.
- Ändert sich Titel, Text, Liste, Skizze, Bild oder Datei einer Vorgabe, ist sie nicht mehr geprüft. Verschieben ändert daran nichts.
- Eine Linie in einer Skizze kann je Ende an einem Rechteck hängen. Fehlt das Rechteck, gilt das Ende als nicht verbunden.
- Beispielskizzen zählen nicht: Eine Vorgabe nur mit Beispiel gilt als leer.
- Eine entfernte Skizze und ein entferntes Bildfeld merkt sich ein leerer Baustein mit „ist_beispiel“. Er wird nicht angezeigt und nie ausgegeben.
- Übersprungen kann nur ein leerer Punkt sein. Sobald etwas darin steht, gilt er nicht mehr als übersprungen. Ein Vorschlag der KI dazu steht erst in den Vorgaben, wenn du ihn nimmst.
- Fragen und Antworten stehen in RUECKFRAGE. ENTSCHEIDUNG und LOESUNGSWEG gibt es nur noch für Projekte aus früheren Versionen. Neue Fragen entstehen dort nicht. Beantwortest du eine alte offene Frage mit eigenen Worten, kommt deine Antwort als Lösungsweg dazu.
- Der Projektverlauf hält Ereignisse fest, keine einzelnen Eingaben. „Rückgängig“ nimmt die Zeile wieder zurück.
- Hast du eine Vorgabe seit dem Ausgeben geändert, warnt die App vor dem Übernehmen der KI-Fassung.
- Macht ein Teilprojekt eine Aufgabe oder Änderung, bestimmt das Hauptprojekt Text und Termin, und nur das Teilprojekt hakt ab. Das Hauptprojekt kann sie wieder öffnen.
- Was zurückgezogen ist, ergibt sich aus dem Vergleich: abgegeben, aber nicht mehr zugeordnet, abgelegt oder gelöscht. Die Zeile in ABGABE bleibt, bis das Teilprojekt es weiß, und darüber hinaus für den Fall, dass es den Eintrag wieder bekommt.
- Eine Meldung des Teilprojekts gilt nur für die Fassung, die es kennt. Sie hebt nie eine neuere Entscheidung des Hauptprojekts auf.

## Prüft die App beim Öffnen und Speichern

- Jeder Verweis führt zu einer vorhandenen Zeile im selben Projekt.
- Jede Zusatzzeile gehört zu einem Eintrag der passenden Art. Der Status passt zur Art, bei Vorgaben, Terminen und Berichten ist er leer.
- Jeder Test hat eine Etappe oder einen Träger, bei „Projektmanagement“ geht es auch ohne. Der Träger ist eine Änderung oder eine Aufgabe.
- Eine Runde der Art etappe nennt ihre Etappe, solange es sie gibt. Je Etappe gibt es jede Rundennummer nur einmal.
- „Aufgabe zu“ führt von einer Änderung zu einer Aufgabe, je Seite höchstens einmal. Priorität und Fälligkeit sind bei beiden gleich.
- Hängt ein Anhang an einem Baustein, gehören beide zum selben Eintrag.
- Kein Eintrag ist mit sich selbst verbunden. „Termin zu“ geht immer von einem Termin aus.
- Höchstens eine Person ist als „das bin ich“ markiert.
- Eine Uhrzeit steht als HH:MM da.
- Nur ein Teilprojekt nennt ein Hauptprojekt, und nie sich selbst. Fehlt das Hauptprojekt auf diesem Rechner, ist das kein Fehler.
- Je Eintrag und Teilprojekt gibt es höchstens eine Abgabe, je Eintrag des Hauptprojekts höchstens einen geholten Eintrag.
- Exportnummer, Versionsnummer und Vorgabennummer gibt es je Projekt nur einmal.
- Je Entscheidung höchstens ein empfohlener und ein gewählter Weg, je Ansicht höchstens ein bestätigter Entwurf. Ein verworfenes Bild ist nie bestätigt.
- Pflichtfelder sind gefüllt: ein Link hat eine Adresse, ein abgelegter Eintrag ein Datum.
- Findet die App einen Fehler, nennt sie die Stelle und löscht nichts von selbst.
