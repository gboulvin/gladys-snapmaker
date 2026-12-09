# Snapmaker

Überwachen Sie einen Snapmaker 3D-Drucker, CNC oder Laser in Gladys, komplett in Ihrem lokalen Netzwerk.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Snapmaker** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: die Integration erscheint in der Liste.

## Konfiguration

1. Aktivieren Sie das WLAN der Maschine und notieren Sie die IP-Adresse (Einstellungen > WLAN auf dem Touchscreen).
2. Geben Sie sie im Reiter **Konfiguration** unter **Adresse der Maschine** ein und speichern Sie.
3. Starten Sie **Mit der Maschine verbinden** und bestätigen Sie die Anfrage auf dem Touchscreen.
4. Starten Sie **Verbindung testen**: Der Status der Maschine wird angezeigt.
5. Optional: Aktualisierungsintervall ändern (standardmäßig 30 s, mindestens 10 s).

## Verwendung

Die Integration erstellt ein Gerät **Snapmaker** mit: Status, Druckfortschritt, Düsentemperatur, Druckbetttemperatur, Restzeit, Dateiname und Gehäusetür. Alles wird lokal über die HTTP-API der Snapmaker-2.0-Maschinen (Port 8080) gelesen: keine Cloud, kein Konto. Das Kopplungstoken liegt im Datenvolumen der Integration. Ist die Maschine aus oder nicht erreichbar, zeigt der Verbindungsstatus einen Fehler, bis sie wieder antwortet.

## Szenen und Dashboards

- **Auslöser**: _Auftrag gestartet_, _Auftrag beendet_ (ein manueller Stopp zählt nicht) und _Filament leer_, mit dem Dateinamen als Variable.
- **Aktionen**: _Maschinenstatus aktualisieren_, _Auftrag pausieren_ und _Auftrag fortsetzen_.
- **Widget**: _Snapmaker-Status_ zeigt Status, Fortschritt, Temperaturen und eine Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-snapmaker/issues).
