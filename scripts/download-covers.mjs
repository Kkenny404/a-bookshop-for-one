import { readFile, writeFile } from 'node:fs/promises';
const books = JSON.parse(await readFile(new URL('../src/data/books.json', import.meta.url)));
for (const book of books) {
  const url = new URL('https://openlibrary.org/search.json');
  url.searchParams.set('title', book.title);
  url.searchParams.set('author', book.author);
  url.searchParams.set('fields', 'cover_i,title,author_name');
  url.searchParams.set('limit', '5');
  try {
    const found = await (await fetch(url, {signal: AbortSignal.timeout(15000)})).json();
    const coverId = found.docs.find(item => item.cover_i)?.cover_i;
    if (!coverId) throw new Error('no cover');
    const image = await fetch(`https://covers.openlibrary.org/b/id/${coverId}-L.jpg?default=false`, {signal: AbortSignal.timeout(15000)});
    if (!image.ok) throw new Error(`cover ${image.status}`);
    const bytes = Buffer.from(await image.arrayBuffer());
    if (bytes.length < 3000) throw new Error('image too small');
    await writeFile(new URL(`../public/covers/${book.id}.jpg`, import.meta.url), bytes);
    console.log(book.id, coverId, bytes.length);
  } catch (error) { console.error(book.id, error.message); }
}
