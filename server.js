const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// ==================== PROJEKTE ENDPOINTS ====================

// Alle Projekte abrufen
app.get('/api/projekte', (req, res) => {
  db.all('SELECT * FROM projekte ORDER BY erstellt_am DESC', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Neues Projekt erstellen
app.post('/api/projekte', (req, res) => {
  const { name, beschreibung, kunde } = req.body;
  db.run(
    'INSERT INTO projekte (name, beschreibung, kunde) VALUES (?, ?, ?)',
    [name, beschreibung, kunde],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id: this.lastID });
    }
  );
});

// Projekt aktualisieren
app.put('/api/projekte/:id', (req, res) => {
  const { name, beschreibung, kunde, status } = req.body;
  db.run(
    'UPDATE projekte SET name = ?, beschreibung = ?, kunde = ?, status = ? WHERE id = ?',
    [name, beschreibung, kunde, status, req.params.id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ changes: this.changes });
    }
  );
});

// Projekt löschen
app.delete('/api/projekte/:id', (req, res) => {
  db.run('DELETE FROM projekte WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ changes: this.changes });
  });
});

// ==================== AUFGABEN ENDPOINTS ====================

// Alle Aufgaben abrufen
app.get('/api/aufgaben', (req, res) => {
  const { projekt_id, status } = req.query;
  let query = 'SELECT a.*, p.name as projekt_name FROM aufgaben a LEFT JOIN projekte p ON a.projekt_id = p.id WHERE 1=1';
  const params = [];

  if (projekt_id) {
    query += ' AND a.projekt_id = ?';
    params.push(projekt_id);
  }
  if (status) {
    query += ' AND a.status = ?';
    params.push(status);
  }
  query += ' ORDER BY a.erstellt_am DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Neue Aufgabe erstellen
app.post('/api/aufgaben', (req, res) => {
  const { projekt_id, titel, beschreibung, prioritaet, zugewiesen_an, faellig_am } = req.body;
  db.run(
    'INSERT INTO aufgaben (projekt_id, titel, beschreibung, prioritaet, zugewiesen_an, faellig_am) VALUES (?, ?, ?, ?, ?, ?)',
    [projekt_id, titel, beschreibung, prioritaet, zugewiesen_an, faellig_am],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id: this.lastID });
    }
  );
});

// Aufgabe aktualisieren
app.put('/api/aufgaben/:id', (req, res) => {
  const { titel, beschreibung, status, prioritaet, zugewiesen_an, faellig_am } = req.body;
  const abgeschlossen_am = status === 'abgeschlossen' ? new Date().toISOString() : null;

  db.run(
    'UPDATE aufgaben SET titel = ?, beschreibung = ?, status = ?, prioritaet = ?, zugewiesen_an = ?, faellig_am = ?, abgeschlossen_am = ? WHERE id = ?',
    [titel, beschreibung, status, prioritaet, zugewiesen_an, faellig_am, abgeschlossen_am, req.params.id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ changes: this.changes });
    }
  );
});

// Aufgabe löschen
app.delete('/api/aufgaben/:id', (req, res) => {
  db.run('DELETE FROM aufgaben WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ changes: this.changes });
  });
});

// ==================== ZEITERFASSUNG ENDPOINTS ====================

// Alle Zeiteinträge abrufen
app.get('/api/zeiterfassung', (req, res) => {
  const { projekt_id, aufgabe_id, mitarbeiter, von_datum, bis_datum } = req.query;
  let query = `
    SELECT z.*, a.titel as aufgabe_titel, p.name as projekt_name
    FROM zeiterfassung z
    LEFT JOIN aufgaben a ON z.aufgabe_id = a.id
    LEFT JOIN projekte p ON z.projekt_id = p.id
    WHERE 1=1
  `;
  const params = [];

  if (projekt_id) {
    query += ' AND z.projekt_id = ?';
    params.push(projekt_id);
  }
  if (aufgabe_id) {
    query += ' AND z.aufgabe_id = ?';
    params.push(aufgabe_id);
  }
  if (mitarbeiter) {
    query += ' AND z.mitarbeiter = ?';
    params.push(mitarbeiter);
  }
  if (von_datum) {
    query += ' AND DATE(z.start_zeit) >= ?';
    params.push(von_datum);
  }
  if (bis_datum) {
    query += ' AND DATE(z.start_zeit) <= ?';
    params.push(bis_datum);
  }
  query += ' ORDER BY z.start_zeit DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Neuen Zeiteintrag erstellen (Timer starten)
app.post('/api/zeiterfassung', (req, res) => {
  const { projekt_id, aufgabe_id, mitarbeiter, beschreibung, start_zeit } = req.body;
  db.run(
    'INSERT INTO zeiterfassung (projekt_id, aufgabe_id, mitarbeiter, beschreibung, start_zeit) VALUES (?, ?, ?, ?, ?)',
    [projekt_id, aufgabe_id, mitarbeiter, beschreibung, start_zeit || new Date().toISOString()],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id: this.lastID });
    }
  );
});

// Zeiteintrag beenden (Timer stoppen)
app.put('/api/zeiterfassung/:id/stop', (req, res) => {
  const end_zeit = new Date().toISOString();

  db.get('SELECT start_zeit FROM zeiterfassung WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: 'Eintrag nicht gefunden' });
      return;
    }

    const start = new Date(row.start_zeit);
    const end = new Date(end_zeit);
    const dauer_minuten = Math.round((end - start) / 1000 / 60);

    db.run(
      'UPDATE zeiterfassung SET end_zeit = ?, dauer_minuten = ? WHERE id = ?',
      [end_zeit, dauer_minuten, req.params.id],
      function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ changes: this.changes, dauer_minuten });
      }
    );
  });
});

// Zeiteintrag manuell erstellen (mit Start- und Endzeit)
app.post('/api/zeiterfassung/manuell', (req, res) => {
  const { projekt_id, aufgabe_id, mitarbeiter, beschreibung, start_zeit, end_zeit } = req.body;

  const start = new Date(start_zeit);
  const end = new Date(end_zeit);
  const dauer_minuten = Math.round((end - start) / 1000 / 60);

  db.run(
    'INSERT INTO zeiterfassung (projekt_id, aufgabe_id, mitarbeiter, beschreibung, start_zeit, end_zeit, dauer_minuten) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [projekt_id, aufgabe_id, mitarbeiter, beschreibung, start_zeit, end_zeit, dauer_minuten],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id: this.lastID, dauer_minuten });
    }
  );
});

// Zeiteintrag löschen
app.delete('/api/zeiterfassung/:id', (req, res) => {
  db.run('DELETE FROM zeiterfassung WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ changes: this.changes });
  });
});

// Laufenden Timer abrufen
app.get('/api/zeiterfassung/aktiv/:mitarbeiter', (req, res) => {
  db.get(
    `SELECT z.*, a.titel as aufgabe_titel, p.name as projekt_name
     FROM zeiterfassung z
     LEFT JOIN aufgaben a ON z.aufgabe_id = a.id
     LEFT JOIN projekte p ON z.projekt_id = p.id
     WHERE z.mitarbeiter = ? AND z.end_zeit IS NULL
     ORDER BY z.start_zeit DESC LIMIT 1`,
    [req.params.mitarbeiter],
    (err, row) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json(row || null);
    }
  );
});

// ==================== AUSWERTUNGEN / REPORTS ====================

// Übersicht Dashboard
app.get('/api/auswertungen/dashboard', (req, res) => {
  const stats = {};

  // Anzahl Projekte
  db.get('SELECT COUNT(*) as count FROM projekte WHERE status = "aktiv"', [], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    stats.aktive_projekte = row.count;

    // Anzahl Aufgaben
    db.get('SELECT COUNT(*) as count FROM aufgaben WHERE status != "abgeschlossen"', [], (err, row) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      stats.offene_aufgaben = row.count;

      // Gesamtzeit diese Woche
      const einWocheZurueck = new Date();
      einWocheZurueck.setDate(einWocheZurueck.getDate() - 7);
      db.get(
        'SELECT SUM(dauer_minuten) as total FROM zeiterfassung WHERE start_zeit >= ?',
        [einWocheZurueck.toISOString()],
        (err, row) => {
          if (err) {
            res.status(500).json({ error: err.message });
            return;
          }
          stats.stunden_diese_woche = Math.round((row.total || 0) / 60 * 10) / 10;
          res.json(stats);
        }
      );
    });
  });
});

// Zeitauswertung pro Projekt
app.get('/api/auswertungen/zeit-pro-projekt', (req, res) => {
  const { von_datum, bis_datum } = req.query;
  let query = `
    SELECT
      p.id,
      p.name,
      p.kunde,
      SUM(z.dauer_minuten) as gesamt_minuten,
      COUNT(z.id) as anzahl_eintraege,
      ROUND(SUM(z.dauer_minuten) / 60.0, 2) as gesamt_stunden
    FROM projekte p
    LEFT JOIN zeiterfassung z ON p.id = z.projekt_id
    WHERE 1=1
  `;
  const params = [];

  if (von_datum) {
    query += ' AND DATE(z.start_zeit) >= ?';
    params.push(von_datum);
  }
  if (bis_datum) {
    query += ' AND DATE(z.start_zeit) <= ?';
    params.push(bis_datum);
  }

  query += ' GROUP BY p.id, p.name, p.kunde ORDER BY gesamt_minuten DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Zeitauswertung pro Mitarbeiter
app.get('/api/auswertungen/zeit-pro-mitarbeiter', (req, res) => {
  const { von_datum, bis_datum } = req.query;
  let query = `
    SELECT
      mitarbeiter,
      SUM(dauer_minuten) as gesamt_minuten,
      COUNT(id) as anzahl_eintraege,
      ROUND(SUM(dauer_minuten) / 60.0, 2) as gesamt_stunden
    FROM zeiterfassung
    WHERE 1=1
  `;
  const params = [];

  if (von_datum) {
    query += ' AND DATE(start_zeit) >= ?';
    params.push(von_datum);
  }
  if (bis_datum) {
    query += ' AND DATE(start_zeit) <= ?';
    params.push(bis_datum);
  }

  query += ' GROUP BY mitarbeiter ORDER BY gesamt_minuten DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Aufgaben-Status Übersicht
app.get('/api/auswertungen/aufgaben-status', (req, res) => {
  const { projekt_id } = req.query;
  let query = `
    SELECT
      status,
      COUNT(*) as anzahl,
      ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM aufgaben WHERE 1=1 ${projekt_id ? 'AND projekt_id = ?' : ''}), 2) as prozent
    FROM aufgaben
    WHERE 1=1
  `;
  const params = [];

  if (projekt_id) {
    query += ' AND projekt_id = ?';
    params.push(projekt_id);
  }

  query += ' GROUP BY status';

  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Produktivität nach Tag (letzte 30 Tage)
app.get('/api/auswertungen/produktivitaet', (req, res) => {
  const { mitarbeiter } = req.query;
  let query = `
    SELECT
      DATE(start_zeit) as datum,
      SUM(dauer_minuten) as minuten,
      ROUND(SUM(dauer_minuten) / 60.0, 2) as stunden,
      COUNT(id) as eintraege
    FROM zeiterfassung
    WHERE start_zeit >= date('now', '-30 days')
  `;
  const params = [];

  if (mitarbeiter) {
    query += ' AND mitarbeiter = ?';
    params.push(mitarbeiter);
  }

  query += ' GROUP BY DATE(start_zeit) ORDER BY datum DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Server starten
app.listen(PORT, () => {
  console.log(`Server läuft auf Port ${PORT}`);
  console.log(`Öffnen Sie http://localhost:${PORT} im Browser`);
});
