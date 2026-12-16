import React, { useEffect, useRef, useState } from 'react';
import books from './data/books.json';
import BookstoreScene from './scene/BookstoreScene';
import IngestionPanel from './ingestion/IngestionPanel';
import { bookRepository } from './ingestion/bookRepository';
import { walkStops } from './scene/camera/BookshopWalkRig';

const params = new URLSearchParams(window.location.search);
const debug = params.get('debug') === '1';
const liveCuration = params.get('live') === '1';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let signalQueue = Promise.resolve();

function signal(type, bookId, text) {
  const body = JSON.stringify({ type, bookId, text });
  signalQueue = signalQueue.then(() => fetch('/api/demo/signal', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body,
  })).catch(console.error);
  return signalQueue;
}

export default function App() {
  const [selected, setSelected] = useState(null);
  const [ingestionOpen, setIngestionOpen] = useState(false);
  const [owned, setOwned] = useState([]);
  const [state, setState] = useState(null);
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState('');
  const [behindCounter, setBehindCounter] = useState(false);
  const [viewId, setViewId] = useState('entry');
  const activeCuration = state?.curation?.effective_visit <= state?.visit ? state.curation : null;
  const placedBooks = [...books, ...owned].map((book) => ({ ...book, ...(state?.stock?.find((item) => item.bookId === book.id) || {}) }));
  const veil = useRef(null);
  const changingVisit = useRef(false);
  const [transitionTitle, setTransitionTitle] = useState('');
  const [transitionError, setTransitionError] = useState('');
  const hoverTimer = useRef(null);
  const picked = useRef(new Map());
  useEffect(() => { fetch('/api/demo/state').then((response) => response.json()).then(setState); bookRepository.listAll().then((items) => setOwned(items.filter((item) => !books.some((book) => book.id === item.id)))); }, []);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);
  const onHover = (book) => {
    clearTimeout(hoverTimer.current);
    if (book) hoverTimer.current = setTimeout(() => signal('dwell', book.id), 8000);
  };
  const onSelect = (book) => {
    if (!book) return setSelected(null);
    if (selected?.id === book.id) return putBack();
    if (selected) putBack();
    const count = picked.current.get(book.id) || 0;
    picked.current.set(book.id, count + 1);
    signal(count ? 'repeat_pick_up' : 'pick_up', book.id);
    setSelected(book);
  };
  const putBack = () => { if (selected) signal('put_back', selected.id); setSelected(null); };
  const leaveShop = async (useLiveCuration = liveCuration) => {
    if (!state || changingVisit.current) return;
    changingVisit.current = true;
    const overlay = veil.current;
    overlay.style.pointerEvents = 'auto';
    setTransitionError('');
    clearTimeout(hoverTimer.current);
    putBack();
    const fade = async (from, to) => {
      const animation = overlay.animate([{ opacity: from }, { opacity: to }], {
        duration: 600, easing: 'ease-in-out', fill: 'forwards',
      });
      await animation.finished;
      overlay.style.opacity = to;
      animation.cancel();
    };

    try {
      await fade(0, 1);
      setTransitionTitle(state.visit === 1 ? 'The Next Day · Dusk' : `Day ${state.visit + 1} · Dusk`);
      const advance = async () => {
        await signalQueue;
        const url = useLiveCuration ? '/api/demo/next-day?live=1' : '/api/demo/next-day';
        const response = await fetch(url, { method: 'POST' });
        const next = await response.json();
        if (!response.ok) throw new Error(next.error || 'Could not reopen the shop.');
        return next;
      };
      const [result] = await Promise.allSettled([advance(), wait(1500).then(() => setTransitionTitle(''))]);
      if (result.status === 'rejected') throw result.reason;
      picked.current.clear();
      setWriting(false);
      setNote('');
      setBehindCounter(false);
      setViewId('entry');
      setState(result.value);
    } catch (error) {
      setTransitionError(error.message || 'The door could not open. Try again.');
    } finally {
      setTransitionTitle('');
      await fade(1, 0);
      overlay.style.pointerEvents = 'none';
      changingVisit.current = false;
    }
  };

  return <main className="app-shell bookstore-app">
    <div className="scene-stage"><BookstoreScene books={placedBooks} curation={activeCuration} selectedId={selected?.id} viewId={viewId} visit={state?.visit} onSelect={onSelect} onHover={onHover} onExit={leaveShop} onWriteNote={() => setWriting(true)} /></div>
    {debug && state?.visit === 1 && <div className="bookstore-actions"><button onClick={() => leaveShop(false)}>The next day →</button></div>}
    {state?.visit >= 2 && <button className="counter-toggle" onClick={() => setBehindCounter((value) => !value)}>{behindCounter ? 'Back to the shop' : 'Behind the counter'}</button>}
    <div ref={veil} className="visit-veil" aria-hidden={!transitionTitle}><span>{transitionTitle}</span></div>
    {transitionError && <p className="visit-error" role="status">{transitionError}</p>}
    <nav className="walk-nav" aria-label="Move around the bookshop"><span>Go to</span>{walkStops.map((stop) => <button key={stop.id} type="button" className={viewId === stop.id ? 'active' : ''} onClick={() => setViewId(stop.id)} aria-pressed={viewId === stop.id}>{stop.label}</button>)}</nav>
    {behindCounter ? <aside className="counter-panel"><button className="panel-close" onClick={() => setBehindCounter(false)}>×</button><div className="counter-kicker">CURATOR’S NOTEBOOK</div><h2>Behind the counter</h2>{state?.log?.map((entry) => <article key={entry.visit}><h3>After the visit</h3><dl><dt>Noticed</dt><dd>{entry.noticed}</dd><dt>Changed</dt><dd>{entry.changed}</dd><dt>Why</dt><dd>{entry.why}{entry.untouched_why && <div>{entry.untouched_why}</div>}</dd>{entry.visit === activeCuration?.effective_visit && activeCuration.cards?.[0]?.text && <><dt>Curator’s note</dt><dd style={{ whiteSpace: 'pre-line' }}>{activeCuration.cards[0].text}</dd></>}<dt>Deliberately left alone</dt><dd><div>I did not move any of the owner’s own books.</div>{entry.deliberately_not}</dd></dl></article>)}<button className="ingest-link" onClick={() => setIngestionOpen(true)}>Add a book of your own</button></aside> : null}
    {writing && <form className="bookstore-detail" onSubmit={(event) => {
      event.preventDefault();
      if (!note.trim()) return;
      signal('note', selected?.id || 'room-ones-own', note.trim());
      setNote('');
      setWriting(false);
    }}>
      <button type="button" className="panel-close" aria-label="Close note" onClick={() => setWriting(false)}>×</button>
      <textarea aria-label="Handwritten note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Leave a note…" maxLength={240} />
      <div className="detail-actions"><button disabled={!note.trim()}>Leave note</button></div>
    </form>}
    <IngestionPanel open={ingestionOpen} onClose={() => setIngestionOpen(false)} onBookCreated={async (book) => { setOwned((value) => [...value, { ...book, shelf: 'permanent', category: 'Personal library' }]); if (book) { await fetch('/api/demo/permanent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookId: book.id }) }); signal('share', book.id); } }} />
  </main>;
}
