# A Bookshop for One

**Kening Yan · Independent creative prototype**  
React, Three.js, and LLM curation

A browser-based bookshop that changes between visits. Browse shelves, lift a book to read its back cover, or leave a note. The next visit presents a new display, a printed card, and dusk lighting.

![The entrance after curation](public/screenshots/02-entrance-after.png)

## Run locally

With Node.js and npm installed:

```sh
npm install
npm run demo:reset
npm run dev
```

Open the local address printed in the terminal. Click a shelf view, then click a book to pick it up or put it back. The side-table card opens the note editor. Click the wooden door to start the next visit. Reset replaces the local runtime state with the saved fixture.

The default mode replays the recorded four-book selection: *Walden*, *Idle Thoughts*, *Pride and Prejudice*, and *Meditations*. It runs without an API key. The [saved visitor note and model log](docs/curation-evidence.json) match the display in the [before](public/screenshots/01-entrance-before.png) and [after](public/screenshots/02-entrance-after.png) views.

For live curation, set the server-side `OPENAI_API_KEY` in `.env.local`, restart the server, and open `/?live=1`. Leave a new trace before clicking the door. The server makes one model call, validates and saves the result, and advances the visit.

The prototype uses local file state and behavioural heuristics. Effects on immersion have not been established. Verify locally with `npm test` and `npm run build`.
