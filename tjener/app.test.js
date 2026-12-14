import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createApp, openDatabase } from './app.js';

test('CRUD via HTTP, validering og gjenåpning av databasen', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'tiu-'));
  const filename = join(directory, 'turer.sqlite');
  let db = openDatabase(filename);
  const server = createApp(db).listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
    rmSync(directory, { recursive:true });
  });
  await new Promise(resolve => server.once('listening', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/turruter';
  const send = (url, method, body) => fetch(url, { method, headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body) });
  const input = { navn:'Testtur', omrade:'Telemark', grad:'lett', km:5 };
  const created = await send(url, 'POST', input);
  assert.equal(created.status, 201);
  const row = await created.json();
  const item = url + '/' + row.id;
  assert.deepEqual(await (await fetch(item)).json(), { ...input, id:row.id });
  assert.ok((await (await fetch(url)).json()).some(r => r.id === row.id));
  assert.equal((await send(item, 'PUT', { ...input, km:-1 })).status, 400);
  assert.equal((await send(item, 'PUT', { ...input, km:7 })).status, 200);
  const reopened = openDatabase(filename);
  try { assert.equal(reopened.prepare('SELECT km FROM turruter WHERE id=?').get(row.id).km, 7); }
  finally { reopened.close(); }
  assert.equal((await fetch(item, { method:'DELETE' })).status, 204);
  assert.equal((await fetch(item)).status, 404);
  assert.equal((await fetch(url + '/abc')).status, 400);
});
