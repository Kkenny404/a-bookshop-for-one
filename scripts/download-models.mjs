import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const assets = ['wooden_bookshelf_worn', 'modern_arm_chair_01', 'WoodenTable_01'];
for (const id of assets) {
  const files = await (await fetch(`https://api.polyhaven.com/files/${id}`)).json();
  const gltf = files.gltf['1k'].gltf;
  const directory = join('public', 'models', id);
  const downloads = [[`${id}.gltf`, gltf], ...Object.entries(gltf.include)];
  for (const [name, file] of downloads) {
    const destination = join(directory, name);
    await mkdir(join(destination, '..'), { recursive: true });
    const response = await fetch(file.url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    await writeFile(destination, Buffer.from(await response.arrayBuffer()));
    console.log(destination, file.size);
  }
}
