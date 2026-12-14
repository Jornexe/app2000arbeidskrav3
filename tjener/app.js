import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

export function openDatabase(filename) {
  const db = new DatabaseSync(filename);
  db.exec('BEGIN');
  try {
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='turruter'").get()) {
      db.exec(`CREATE TABLE turruter (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        navn TEXT NOT NULL, omrade TEXT NOT NULL,
        grad TEXT NOT NULL CHECK (grad IN ('lett','middels','krevende')),
        km REAL NOT NULL CHECK (km > 0)
      ) STRICT`);
      const insert = db.prepare('INSERT INTO turruter (navn,omrade,grad,km) VALUES (?,?,?,?)');
      insert.run('Besseggen', 'Jotunheimen', 'krevende', 14);
      insert.run('Gaustatoppen fra Stavsro', 'Telemark', 'middels', 8.6);
      insert.run('Rundt Sognsvann', 'Nordmarka', 'lett', 3.3);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    db.close();
    throw error;
  }
  return db;
}

export function createApp(db) {
  const app = express();
  const base = '/api/turruter';
  app.use(express.json());
  app.get(base, (req, res) => {
    res.json(db.prepare('SELECT * FROM turruter ORDER BY id').all());
  });
  app.param('id', (req, res, next, value) => {
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
      return res.status(400).json({ error: 'Ugyldig ID.' });
    }
    req.tur = db.prepare('SELECT * FROM turruter WHERE id=?').get(Number(value));
    if (!req.tur) return res.status(404).json({ error: 'Turruten finnes ikke.' });
    next();
  });
  function validate(req, res, next) {
    const { navn, omrade, grad, km } = req.body ?? {};
    if (![navn, omrade].every(s => typeof s === 'string' && s.trim() && s.trim().length <= 120)
        || !['lett','middels','krevende'].includes(grad) || !Number.isFinite(km) || km <= 0) {
      return res.status(400).json({ error: 'Oppgi navn, område, vanskelighetsgrad og positiv lengde i km.' });
    }
    req.values = [navn.trim(), omrade.trim(), grad, km];
    next();
  }
  app.get(base + '/:id', (req, res) => res.json(req.tur));
  app.post(base, validate, (req, res) => {
    const { lastInsertRowid } = db.prepare('INSERT INTO turruter (navn,omrade,grad,km) VALUES (?,?,?,?)').run(...req.values);
    res.location(base + '/' + lastInsertRowid).status(201).json(db.prepare('SELECT * FROM turruter WHERE id=?').get(lastInsertRowid));
  });
  app.put(base + '/:id', validate, (req, res) => {
    db.prepare('UPDATE turruter SET navn=?,omrade=?,grad=?,km=? WHERE id=?').run(...req.values, req.tur.id);
    res.json(db.prepare('SELECT * FROM turruter WHERE id=?').get(req.tur.id));
  });
  app.delete(base + '/:id', (req, res) => {
    db.prepare('DELETE FROM turruter WHERE id=?').run(req.tur.id);
    res.sendStatus(204);
  });
  app.use(express.static(fileURLToPath(new URL('./public/', import.meta.url))));
  app.use((err, req, res, next) => {
    if (!err.status) console.error(err);
    res.status(err.status ?? 500).json({ error: err.status === 400 ? 'Ugyldig JSON.' : 'Forespørselen kunne ikke behandles.' });
  });
  return app;
}
