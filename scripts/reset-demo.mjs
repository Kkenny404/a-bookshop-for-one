import { copyFile } from 'node:fs/promises';
await copyFile(new URL('../src/data/demo_fixture.json', import.meta.url), new URL('../src/data/store_state.json', import.meta.url));
console.log('Demo reset to the first visit.');
