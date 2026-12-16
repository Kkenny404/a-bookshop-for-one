import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const statePath = fileURLToPath(new URL('../src/data/store_state.json', import.meta.url));
const fixturePath = fileURLToPath(new URL('../src/data/demo_fixture.json', import.meta.url));
const allowedSignals = new Set(['dwell', 'pick_up', 'put_back', 'repeat_pick_up', 'share', 'note']);

export async function readState() { return JSON.parse(await readFile(statePath, 'utf8')); }
export async function writeState(state) {
  const tempPath = `${statePath}.tmp`;
  await writeFile(tempPath, `${JSON.stringify(state, null, 2)}\n`);
  await rename(tempPath, statePath);
  return state;
}
export async function resetState() { return writeState(JSON.parse(await readFile(fixturePath, 'utf8'))); }
export async function recordSignal(input) {
  const state = await readState();
  const { type, bookId } = input;
  if (!allowedSignals.has(type) || typeof bookId !== 'string' || ![...state.permanent, ...state.stock.map((item) => item.bookId)].includes(bookId)) {
    throw new Error('Invalid signal');
  }
  if (type === 'share' && !state.permanent.includes(bookId)) throw new Error('Only a personal book can be shared');
  const weight = type === 'share' || type === 'note' ? 3 : type === 'repeat_pick_up' ? 2 : 1;
  const signal = { visit: state.visit, t: new Date().toISOString(), type, bookId, weight };
  if (type === 'note') signal.text = String(input.text || '').trim().slice(0, 240);
  state.signals.push(signal);
  await writeState(state);
  return signal;
}

export async function addPermanentBook(bookId) {
  if (typeof bookId !== 'string' || !bookId.trim()) throw new Error('Invalid book');
  const state = await readState();
  if (!state.permanent.includes(bookId)) state.permanent.push(bookId);
  return writeState(state);
}
export async function nextDay() {
  const state = await readState();
  state.visit += 1;
  if (state.curation?.effective_visit !== state.visit) return writeState(state);
  for (const pair of state.curation.neighbours) {
    const a = state.stock.find((item) => item.bookId === pair.a);
    const b = state.stock.find((item) => item.bookId === pair.b);
    if (!a || !b || state.curation.table.includes(a.bookId) || state.curation.table.includes(b.bookId)) continue;
    a.shelf = pair.shelf;
    b.shelf = pair.shelf;
    const row = state.stock.filter((item) => item.shelf === pair.shelf && !state.curation.table.includes(item.bookId)).sort((x, y) => x.slot - y.slot);
    const withoutB = row.filter((item) => item !== b);
    withoutB.splice(withoutB.indexOf(a) + 1, 0, b);
    withoutB.forEach((item, slot) => { item.slot = slot; });
  }
  return writeState(state);
}
