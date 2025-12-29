# 📊 Agentur Projektmanagement-Tool

Ein vollständiges Projektmanagement-System für Agenturen mit Aufgabenverwaltung, Zeiterfassung und umfangreichen Auswertungen.

## Features

### 🎯 Aufgabenverwaltung
- Projekte erstellen und verwalten
- Aufgaben mit Prioritäten und Status
- Zuweisungen an Mitarbeiter
- Fälligkeitsdaten

### ⏱️ Zeiterfassung
- Timer-Funktion zum Starten/Stoppen
- Manuelle Zeiteinträge
- Zuordnung zu Projekten und Aufgaben
- Detaillierte Zeitübersicht

### 📈 Auswertungen
- Dashboard mit Übersicht
- Zeitauswertung pro Projekt
- Zeitauswertung pro Mitarbeiter
- Aufgaben-Status Statistiken
- Produktivitäts-Charts (letzte 30 Tage)

## Installation

1. **Abhängigkeiten installieren:**
```bash
npm install
```

2. **Server starten:**
```bash
npm start
```

Für Entwicklung mit Auto-Reload:
```bash
npm run dev
```

3. **Anwendung öffnen:**
Öffnen Sie Ihren Browser und navigieren Sie zu:
```
http://localhost:3000
```

## Verwendung

### Dashboard
- Schneller Überblick über aktive Projekte und offene Aufgaben
- Timer direkt vom Dashboard starten/stoppen
- Wochenstatistik der gearbeiteten Stunden

### Projekte
- Neue Projekte anlegen mit Name, Kunde und Beschreibung
- Status verwalten (aktiv, pausiert, abgeschlossen)
- Projekte bearbeiten und löschen

### Aufgaben
- Aufgaben erstellen und Projekten zuordnen
- Prioritäten festlegen (niedrig, mittel, hoch)
- Status verfolgen (offen, in Bearbeitung, abgeschlossen)
- Filtern nach Projekt und Status

### Zeiterfassung
- Timer für Live-Zeiterfassung
- Manuelle Einträge für vergangene Zeiten
- Detaillierte Übersicht aller Zeiteinträge
- Filterung nach Projekt und Zeitraum

### Auswertungen
- Zeitverteilung nach Projekten
- Mitarbeiter-Produktivität
- Aufgaben-Fortschritt
- Tagesweise Produktivitätsansicht

## Technologie-Stack

- **Backend:** Node.js mit Express
- **Datenbank:** SQLite
- **Frontend:** Vanilla JavaScript, HTML5, CSS3
- **Design:** Modernes, responsives UI

## Datenbank-Schema

### Projekte
- ID, Name, Beschreibung, Kunde, Status

### Aufgaben
- ID, Projekt-ID, Titel, Beschreibung, Status, Priorität, Zugewiesen an, Fälligkeitsdatum

### Zeiterfassung
- ID, Projekt-ID, Aufgabe-ID, Mitarbeiter, Beschreibung, Start-Zeit, End-Zeit, Dauer

## API Endpoints

Vollständige REST API verfügbar unter `/api`:

- `GET/POST /api/projekte` - Projekte verwalten
- `GET/POST /api/aufgaben` - Aufgaben verwalten
- `GET/POST /api/zeiterfassung` - Zeiteinträge verwalten
- `GET /api/auswertungen/*` - Verschiedene Reports

## Lizenz

ISC
