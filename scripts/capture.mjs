import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';

const port = process.env.CAPTURE_PORT || '5184';
const debugPort = process.env.CAPTURE_DEBUG_PORT || '9234';
const mode = process.argv[2] || 'first';
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader',
  `--remote-debugging-port=${debugPort}`, `--user-data-dir=/tmp/spatial-codex-capture-${debugPort}`, '--window-size=1440,900',
  `http://127.0.0.1:${port}/${mode === 'next' || mode === 'counter' ? '?debug=1' : ''}`
], { stdio: ['ignore', 'ignore', 'pipe'] });
let chromeError = '';
chrome.stderr.on('data', (chunk) => { chromeError += chunk.toString(); });
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
try {
  let pages;
  for (let i = 0; i < 40; i++) {
    try { pages = await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json(); if (pages.some((item) => item.type === 'page')) break; } catch {}
    await pause(250);
  }
  if (!pages) throw new Error(`Chrome debug endpoint unavailable: ${chromeError.slice(0, 900)}`);
  const page = pages.find((item) => item.type === 'page');
  if (!page) throw new Error('Chrome page unavailable');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
  let id = 0;
  const pending = new Map();
  const externalRequests = [];
  ws.addEventListener('message', (event) => { const result = JSON.parse(event.data); if (result.method === 'Runtime.exceptionThrown' || result.method === 'Log.entryAdded' || result.method === 'Network.loadingFailed') console.log('Browser event:', JSON.stringify(result).slice(0, 700)); if (result.method === 'Network.requestWillBeSent' && !result.params.request.url.startsWith(`http://127.0.0.1:${port}/`) && !result.params.request.url.startsWith('data:')) externalRequests.push(result.params.request.url); if (pending.has(result.id)) { pending.get(result.id)(result); pending.delete(result.id); } });
  const call = (method, params = {}) => new Promise((resolve) => { const next = ++id; pending.set(next, resolve); ws.send(JSON.stringify({ id: next, method, params })); });
  await call('Page.enable'); await call('Runtime.enable'); await call('Network.enable');
  await pause(18000);
  if (mode === 'door') {
    const before = await call('Runtime.evaluate', {
      expression: `(() => {
        const veil = document.querySelector('.visit-veil');
        window.visitTitles = [];
        new MutationObserver(() => window.visitTitles.push(veil.textContent))
          .observe(veil, { childList: true, subtree: true, characterData: true });
        return Boolean(document.querySelector('.bookstore-actions, .counter-toggle'));
      })()`, returnByValue: true,
    });
    if (before.result?.result?.value !== false) throw new Error('Unexpected first visit controls');
    const x = Number(process.env.CAPTURE_CLICK_X || 57);
    const y = Number(process.env.CAPTURE_CLICK_Y || 416);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await call('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    }
    let visit;
    for (let attempt = 0; attempt < 30; attempt++) {
      await pause(500);
      const after = await call('Runtime.evaluate', {
        expression: `({ titles: window.visitTitles,
          counter: Boolean(document.querySelector('.counter-toggle')),
          entrance: document.querySelector('.walk-nav button[aria-pressed=true]')?.textContent,
          opacity: getComputedStyle(document.querySelector('.visit-veil')).opacity })`,
        returnByValue: true,
      });
      visit = after.result?.result?.value;
      if (visit?.counter && visit.opacity === '0') break;
    }
    if (!visit?.titles?.includes('The Next Day · Dusk') || !visit.counter || visit.entrance !== 'Entrance' || visit.opacity !== '0') {
      throw new Error(JSON.stringify({ visit }));
    }
    console.log('Door transition verified:', visit);
  }
  if (mode === 'next' || mode === 'counter') {
    await call('Runtime.evaluate', { expression: "[...document.querySelectorAll('button')].find(b => b.textContent.includes('The next day'))?.click()" });
    await pause(5500);
  }
  if (mode === 'walk') { await call('Runtime.evaluate', { expression: "[...document.querySelectorAll('.walk-nav button')].find(b => b.textContent === 'Window')?.click()" }); await pause(3500); }
  const stop = process.env.CAPTURE_STOP || { shelf: 'Fiction', owner: 'Personal shelf', nature: 'Nature', table: 'Central table', held: 'Central table', history: 'History', art: 'Art' }[mode];
  if (stop) {
    await call('Runtime.evaluate', { expression: `[...document.querySelectorAll('.walk-nav button')].find(b => b.textContent === ${JSON.stringify(stop)})?.click()` });
    await pause(3500);
  }
  if (mode === 'held') {
    await call('Runtime.evaluate', { expression: "(()=>{const fetchPage=window.fetch;window.capturedSignals=[];window.fetch=(url,options)=>{if(url==='/api/demo/signal'){window.capturedSignals.push(JSON.parse(options.body).type);return Promise.resolve(new Response('{}'));}return fetchPage(url,options);};})()" });
    const x = Number(process.env.CAPTURE_CLICK_X || 700);
    const y = Number(process.env.CAPTURE_CLICK_Y || 380);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await call('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    }
    await pause(1800);
  }
  if (mode === 'counter') { await call('Runtime.evaluate', { expression: "[...document.querySelectorAll('button')].find(b => b.textContent.includes('Behind the counter'))?.click()" }); await pause(500); }
  if (mode === 'trace') {
    await call('Input.dispatchMouseEvent', { type: 'mousePressed', x: 754, y: 352, button: 'left', clickCount: 1 });
    await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 754, y: 352, button: 'left', clickCount: 1 });
    await pause(800);
  }
  const ready = await call('Runtime.evaluate', { expression: "({ready:document.readyState,labels:document.querySelectorAll('.demo-shelf-label').length,url:location.href,canvas:document.querySelector('canvas')?.width,contextLost:document.querySelector('canvas')?.getContext('webgl2')?.isContextLost()})", returnByValue: true });
  console.log('Page state:', ready.result?.result?.value || ready.error);
  if (process.argv[2] === 'debug') { const data = await call('Runtime.evaluate', { expression: "document.querySelector('canvas').toDataURL('image/png')", returnByValue: true }); console.log('Canvas data length:', data.result?.result?.value?.length, data.error); if (data.result?.result?.value) await writeFile('public/screenshots/05-garden-canvas.png', Buffer.from(data.result.result.value.split(',')[1], 'base64')); ws.close(); process.exit(0); }
  await call('Runtime.evaluate', { expression: "(()=>{const c=document.querySelector('canvas');const i=new Image();i.src=c.toDataURL('image/png');i.style.cssText=c.getAttribute('style');c.parentElement.insertBefore(i,c);c.style.display='none';})()" });
  await pause(300);
  const result = process.env.CAPTURE_CANVAS_ONLY ? {} : await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, fromSurface: false });
  const sceneImage = result.result?.data ? null : await call('Runtime.evaluate', {
    expression: "document.querySelector('canvas').previousElementSibling.src",
    returnByValue: true,
  });
  const png = result.result?.data || sceneImage?.result?.result?.value?.split(',')[1];
  if (!png) throw new Error(JSON.stringify({ page: page.url, result }));
  const output = process.env.CAPTURE_OUTPUT || `public/screenshots/${mode === 'trace' ? '02-leave-a-trace' : mode === 'next' ? '03-second-day' : mode === 'counter' ? '04-behind-counter' : mode === 'garden' ? '05-garden-space' : mode === 'walk' ? '06-walk-to-window' : mode === 'cinematic' ? '07-cinematic-room' : mode === 'shelf' ? '08-shelf-closeup' : mode === 'owner' ? '09-personal-shelf' : mode === 'door' ? '15-door-arrival' : '01-first-visit'}.png`;
  await writeFile(output, Buffer.from(png, 'base64'));
  console.log(output);
  console.log('External page requests:', externalRequests);
  if (mode === 'held') {
    const trace = await call('Runtime.evaluate', { expression: 'window.capturedSignals', returnByValue: true });
    console.log('Captured signals:', trace.result?.result?.value);
    if (!trace.result?.result?.value?.includes('pick_up')) throw new Error('Capture did not pick up a book');
  }
  ws.close();
} finally { chrome.kill(); }

process.exit(0);
