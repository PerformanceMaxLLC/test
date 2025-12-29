const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'projektmanagement.db');
const db = new sqlite3.Database(dbPath);

// Datenbank initialisieren
db.serialize(() => {
  // Projekte Tabelle
  db.run(`CREATE TABLE IF NOT EXISTS projekte (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    beschreibung TEXT,
    kunde TEXT,
    status TEXT DEFAULT 'aktiv',
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Aufgaben Tabelle
  db.run(`CREATE TABLE IF NOT EXISTS aufgaben (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    projekt_id INTEGER,
    titel TEXT NOT NULL,
    beschreibung TEXT,
    status TEXT DEFAULT 'offen',
    prioritaet TEXT DEFAULT 'mittel',
    zugewiesen_an TEXT,
    faellig_am DATE,
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP,
    abgeschlossen_am DATETIME,
    FOREIGN KEY (projekt_id) REFERENCES projekte(id) ON DELETE CASCADE
  )`);

  // Zeiterfassung Tabelle
  db.run(`CREATE TABLE IF NOT EXISTS zeiterfassung (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    aufgabe_id INTEGER,
    projekt_id INTEGER,
    mitarbeiter TEXT NOT NULL,
    beschreibung TEXT,
    start_zeit DATETIME NOT NULL,
    end_zeit DATETIME,
    dauer_minuten INTEGER,
    erstellt_am DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (aufgabe_id) REFERENCES aufgaben(id) ON DELETE CASCADE,
    FOREIGN KEY (projekt_id) REFERENCES projekte(id) ON DELETE CASCADE
  )`);

  console.log('Datenbank erfolgreich initialisiert');
});

module.exports = db;
