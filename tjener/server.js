import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp, openDatabase } from './app.js';

const directory = new URL('./data/', import.meta.url);
const temporary = process.argv.includes('--minne');
if (!temporary) mkdirSync(directory, { recursive: true });
const db = openDatabase(temporary ? ':memory:' : fileURLToPath(new URL('turapp.sqlite', directory)));
createApp(db).listen(3030, () => console.log('Turapp kjører på http://localhost:3030'));
