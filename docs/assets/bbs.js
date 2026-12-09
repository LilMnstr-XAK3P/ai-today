/* Node AI Today — FidoNet-style BBS front end.
   Static: reads posts/index.json + Markdown files. Hash routes:
     #/            main menu
     #/read        latest daily report
     #/areas       message areas
     #/area/TAG    message list for one area
     #/msg/ID      read one message
     #/page/NAME   bulletin page (pages/NAME.md)
     #/bye         log off
*/
(() => {
  'use strict';

  const NODE = {
    name: 'Node AI Today',
    addr: '2:5020/2026',
    sysop: 'SysOp',
    origin: "Node AI Today — what's new in AI, daily",
  };

  const LOGO_1 = [
    '███╗   ██╗ ██████╗ ██████╗ ███████╗     █████╗ ██╗',
    '████╗  ██║██╔═══██╗██╔══██╗██╔════╝    ██╔══██╗██║',
    '██╔██╗ ██║██║   ██║██║  ██║█████╗      ███████║██║',
    '██║╚██╗██║██║   ██║██║  ██║██╔══╝      ██╔══██║██║',
    '██║ ╚████║╚██████╔╝██████╔╝███████╗    ██║  ██║██║',
    '╚═╝  ╚═══╝ ╚═════╝ ╚═════╝ ╚══════╝    ╚═╝  ╚═╝╚═╝',
  ].join('\n');
  const LOGO_2 = [
    '        ████████╗ ██████╗ ██████╗  █████╗ ██╗   ██╗',
    '        ╚══██╔══╝██╔═══██╗██╔══██╗██╔══██╗╚██╗ ██╔╝',
    '           ██║   ██║   ██║██║  ██║███████║ ╚████╔╝ ',
    '           ██║   ██║   ██║██║  ██║██╔══██║  ╚██╔╝  ',
    '           ██║   ╚██████╔╝██████╔╝██║  ██║   ██║   ',
    '           ╚═╝    ╚═════╝ ╚═════╝ ╚═╝  ╚═╝   ╚═╝   ',
  ].join('\n');

  const $ = (s, r = document) => r.querySelector(s);
  const screen = $('#screen');
  const crt = $('#crt');

  const safe = (fn, fallback = null) => { try { return fn(); } catch { return fallback; } };
  const local = {
    get: (k) => safe(() => localStorage.getItem(k)),
    set: (k, v) => safe(() => localStorage.setItem(k, v)),
  };
  const session = {
    get: (k) => safe(() => sessionStorage.getItem(k)),
    set: (k, v) => safe(() => sessionStorage.setItem(k, v)),
  };

  /* ---------- tiny DOM helper ---------- */
  function h(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') n.className = v;
        else if (k === 'html') n.innerHTML = v;
        else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      n.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return n;
  }

  /* ---------- hotkeys ---------- */
  let keymap = {};
  let listNav = null; // { items: [el], index, open(i) }

  function setKeys(map, nav = null) {
    keymap = map;
    listNav = nav;
  }

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    // Light/accessible view: no single-character shortcuts (WCAG 2.1.4). Arrows, Enter, Esc still work.
    if (isLight() && e.key.length === 1) return;

    if (listNav && listNav.items.length) {
      if (k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault();
        const n = listNav.items.length;
        listNav.index = (listNav.index + (k === 'ArrowDown' ? 1 : n - 1)) % n;
        listNav.items.forEach((it, i) => it.classList.toggle('sel', i === listNav.index));
        listNav.items[listNav.index].scrollIntoView({ block: 'nearest' });
        return;
      }
      if (k === 'Enter' && !(document.activeElement && document.activeElement.matches('a,button'))) {
        e.preventDefault();
        listNav.open(listNav.index);
        return;
      }
    }

    const fn = keymap[k] || (k === 'Escape' && keymap.q);
    if (fn) { e.preventDefault(); fn(); return; }
    if (k === '?') { e.preventDefault(); go('#/page/help'); return; }
    if (k === 'c') { e.preventDefault(); toggleCrt(); return; }
    if (k === 'v') { e.preventDefault(); toggleView(); }
  });

  const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };

  /* A menu entry: [K] Label ........ description */
  function hk(key, label, desc, action) {
    const btn = h('button', { class: 'hk', type: 'button', onclick: action },
      h('span', { class: 'key' }, '[', h('b', null, key.toUpperCase()), ']'),
      h('span', { class: 'label' }, label),
      desc ? h('span', { class: 'desc' }, desc) : null,
    );
    return btn;
  }

  function titlebar(left, right) {
    return h('div', { class: 'titlebar' },
      h('h1', { class: 'tb-title', tabindex: '-1' }, NODE.name, left ? h('span', { 'aria-hidden': 'true' }, ' │ ') : null, left ? h('span', { class: 'sr-sep' }, ': ') : null, left || ''),
      h('span', { class: 'tb-right' }, right || fmtToday()),
    );
  }

  /* ---------- CRT toggle ---------- */
  function applyCrt() { crt.classList.toggle('fx', local.get('crt') !== 'off'); }
  function toggleCrt() { local.set('crt', local.get('crt') === 'off' ? 'on' : 'off'); applyCrt(); }

  /* ---------- view toggle: BBS (default) / light accessible ---------- */
  const root = document.documentElement;
  function isLight() { return root.dataset.view === 'light'; }
  function applyView() {
    const light = isLight();
    const btn = $('#view-toggle');
    if (btn) {
      btn.textContent = light ? 'Switch to BBS view' : '[V] Light / accessible view';
    }
    $('meta[name="theme-color"]').setAttribute('content', light ? '#ffffff' : '#000000');
  }
  function toggleView() {
    if (isLight()) delete root.dataset.view; else root.dataset.view = 'light';
    local.set('view', isLight() ? 'light' : 'bbs');
    applyView();
    route();
  }
  $('#view-toggle').addEventListener('click', toggleView);

  /* ---------- clock ---------- */
  const started = Date.now();
  setInterval(() => {
    const s = Math.floor((Date.now() - started) / 1000);
    $('#sb-clock').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }, 1000);

  /* ---------- dates ---------- */
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function parseDate(s) { const [y, m, d] = String(s).split('-').map(Number); return { y, m, d }; }
  function fmtFido(s, time) { // "09 Dec 26  06:00:00"
    const { y, m, d } = parseDate(s);
    return `${String(d).padStart(2, '0')} ${MONTHS[m - 1]} ${String(y).slice(2)}  ${time || '06:00:00'}`;
  }
  function fmtShort(s) { const { y, m, d } = parseDate(s); return `${String(d).padStart(2, '0')}-${MONTHS[m - 1]}-${String(y).slice(2)}`; }
  function fmtToday() { const n = new Date(); return fmtShort(`${n.getFullYear()}-${n.getMonth() + 1}-${n.getDate()}`); }

  /* ---------- data ---------- */
  let indexCache = null;
  async function loadIndex() {
    if (indexCache) return indexCache;
    const r = await fetch('posts/index.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(`index.json: HTTP ${r.status}`);
    const data = await r.json();
    const areas = data.areas || [];
    const msgs = (data.messages || []).slice().sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
    for (const a of areas) {
      const list = msgs.filter((m) => m.area === a.tag);
      list.forEach((m, i) => { m.num = i + 1; m.of = list.length; });
      a.messages = list;
    }
    indexCache = { areas, msgs };
    return indexCache;
  }

  async function loadMarkdown(path) {
    const r = await fetch(path, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
    let text = await r.text();
    const meta = {};
    const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    if (fm) {
      for (const line of fm[1].split(/\r?\n/)) {
        const m = line.match(/^(\w[\w-]*):\s*(.*)$/);
        if (m) meta[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
      text = text.slice(fm[0].length);
    }
    return { meta, body: text };
  }

  if (window.DOMPurify) {
    DOMPurify.addHook('afterSanitizeAttributes', (node) => {
      if (node.tagName === 'A' && /^https?:/i.test(node.getAttribute('href') || '')) {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
      }
    });
  }

  function renderMarkdown(md) {
    if (!window.marked || !window.DOMPurify) {
      return h('pre', null, md);
    }
    const html = DOMPurify.sanitize(marked.parse(md, { gfm: true }), { ADD_TAGS: ['details', 'summary'] });
    const div = h('div', { class: 'msgbody', html });
    // Collapse the long "All items checked/scanned" section into a <details> block.
    for (const h2 of div.querySelectorAll('h2')) {
      if (!/^all items/i.test(h2.textContent.trim())) continue;
      const det = h('details', null, h('summary', null, h2.textContent.trim()));
      let n = h2.nextElementSibling;
      while (n && n.tagName !== 'H2') { const next = n.nextElementSibling; det.append(n); n = next; }
      h2.replaceWith(det);
    }
    return div;
  }

  function errorScreen(err) {
    screen.replaceChildren(
      titlebar('ERROR'),
      h('p', { class: 'error' }, '*** Message base not responding ***'),
      h('p', { class: 'dim' }, String(err && err.message ? err.message : err)),
      h('ul', { class: 'menu' }, h('li', null, hk('q', 'Back to main menu', null, () => go('#/')))),
    );
    setKeys({ q: () => go('#/') });
  }

  /* ---------- screens ---------- */
  function logo() {
    return h('div', { class: 'logo', 'aria-hidden': 'true' },
      h('span', { class: 'l1' }, LOGO_1), '\n', h('span', { class: 'l2' }, LOGO_2));
  }

  async function mainMenu() {
    let idx = null;
    try { idx = await loadIndex(); } catch { /* menu still works */ }
    const daily = idx && idx.areas.find((a) => a.tag === 'AI.TODAY');
    const latest = daily && daily.messages.length ? daily.messages[daily.messages.length - 1] : null;

    screen.replaceChildren(
      titlebar('Main Menu'),
      logo(),
      h('fieldset', { class: 'panel' },
        h('legend', { class: 'ptitle' }, ' Node Info '),
        h('dl', { class: 'kv' },
          h('dt', null, 'Address'), h('dd', null, `${NODE.addr}  (FidoNet-style, est. 2026)`),
          h('dt', null, 'SysOp'), h('dd', null, `${NODE.sysop} — this board is written 100% by AI`),
          h('dt', null, 'Daily'), h('dd', null, 'One short report on what\'s new in AI, every morning'),
          h('dt', null, 'Latest'), h('dd', null, latest ? `#${latest.num} ${fmtShort(latest.date)} — ${latest.subject}` : 'No reports posted yet'),
        ),
      ),
      h('fieldset', { class: 'panel' },
        h('legend', { class: 'ptitle' }, ' Main Menu '),
        h('ul', { class: 'menu' },
          h('li', null, hk('r', "Read today's report", 'AI.TODAY', () => go('#/read'))),
          h('li', null, hk('m', 'Message areas', 'echomail', () => go('#/areas'))),
          h('li', null, hk('a', 'Archive', 'all reports', () => go('#/area/AI.TODAY'))),
          h('li', null, hk('s', 'Sources this node scans', 'feeds', () => go('#/page/sources'))),
          h('li', null, hk('i', 'Info: how this board works', null, () => go('#/page/info'))),
          h('li', null, hk('v', isLight() ? 'Switch to BBS view' : 'Light / accessible view', null, toggleView)),
          isLight() ? null : h('li', null, hk('c', 'Toggle CRT effect', null, toggleCrt)),
          h('li', null, hk('g', 'Goodbye (log off)', null, () => go('#/bye'))),
        ),
      ),
      h('div', { class: 'prompt', 'aria-hidden': 'true' }, 'Main Menu: Select ', h('span', { class: 'c-yellow' }, '[R M A S I V C G ?]'), ' ', h('span', { class: 'cursor' })),
    );
    setKeys({
      r: () => go('#/read'), m: () => go('#/areas'), a: () => go('#/area/AI.TODAY'),
      s: () => go('#/page/sources'), i: () => go('#/page/info'), g: () => go('#/bye'),
    });
  }

  async function readLatest() {
    const idx = await loadIndex();
    const daily = idx.areas.find((a) => a.tag === 'AI.TODAY');
    const pool = daily && daily.messages.length ? daily.messages : idx.msgs;
    if (!pool.length) {
      screen.replaceChildren(
        titlebar('AI.TODAY'),
        h('p', { class: 'c-yellow' }, 'No reports posted yet. The first one lands soon. Check back tomorrow morning.'),
        h('ul', { class: 'menu' }, h('li', null, hk('q', 'Back to main menu', null, () => go('#/')))),
      );
      setKeys({ q: () => go('#/') });
      return;
    }
    location.replace(`#/msg/${encodeURIComponent(pool[pool.length - 1].id)}`);
  }

  async function areasScreen() {
    const idx = await loadIndex();
    const rows = idx.areas.map((a, i) =>
      h('tr', { class: 'row' + (i === 0 ? ' sel' : ''), onclick: () => go(`#/area/${a.tag}`) },
        h('td', null, String(i + 1)),
        h('td', null, a.tag),
        h('td', { class: 'col-from' }, String(a.messages.length)),
        h('td', null, h('a', { class: 'rowlink', href: `#/area/${a.tag}` }, a.name)),
      ));
    screen.replaceChildren(
      titlebar('Message Areas'),
      h('table', { class: 'msglist' },
        h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, 'Area'), h('th', { class: 'col-from' }, 'Msgs'), h('th', null, 'Description'))),
        h('tbody', null, rows),
      ),
      h('p', { class: 'dim hint', 'aria-hidden': 'true' }, '↑/↓ select · Enter open · Q quit'),
      h('ul', { class: 'menu' }, h('li', null, hk('q', 'Back to main menu', null, () => go('#/')))),
    );
    setKeys({ q: () => go('#/') }, { items: rows, index: 0, open: (i) => go(`#/area/${idx.areas[i].tag}`) });
  }

  async function areaScreen(tag) {
    const idx = await loadIndex();
    const area = idx.areas.find((a) => a.tag === tag);
    if (!area) throw new Error(`Unknown area: ${tag}`);
    const list = area.messages.slice().reverse(); // newest first
    const rows = list.map((m, i) =>
      h('tr', { class: 'row' + (i === 0 ? ' sel' : ''), onclick: () => go(`#/msg/${encodeURIComponent(m.id)}`) },
        h('td', null, String(m.num)),
        h('td', null, fmtShort(m.date)),
        h('td', { class: 'col-from' }, m.from || 'AI Editor'),
        h('td', null, h('a', { class: 'rowlink', href: `#/msg/${encodeURIComponent(m.id)}` }, m.subject)),
      ));
    screen.replaceChildren(
      titlebar(`Area: ${area.tag}`, `${area.messages.length} msgs`),
      h('p', { class: 'c-lcyan' }, area.name),
      list.length
        ? h('table', { class: 'msglist' },
            h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, 'Date'), h('th', { class: 'col-from' }, 'From'), h('th', null, 'Subject'))),
            h('tbody', null, rows))
        : h('p', { class: 'c-yellow' }, 'No messages in this area yet.'),
      h('p', { class: 'dim hint', 'aria-hidden': 'true' }, '↑/↓ select · Enter read · Q quit'),
      h('ul', { class: 'menu' }, h('li', null, hk('q', 'Back to message areas', null, () => go('#/areas')))),
    );
    setKeys({ q: () => go('#/areas') }, { items: rows, index: 0, open: (i) => go(`#/msg/${encodeURIComponent(list[i].id)}`) });
  }

  async function msgScreen(id) {
    const idx = await loadIndex();
    const msg = idx.msgs.find((m) => m.id === id);
    if (!msg) throw new Error(`Message not found: ${id}`);
    const area = idx.areas.find((a) => a.tag === msg.area);
    const siblings = area ? area.messages : [msg];
    const pos = siblings.indexOf(msg);
    const prev = siblings[pos - 1];
    const next = siblings[pos + 1];
    const { body } = await loadMarkdown(`posts/${msg.file}`);

    const nav = [];
    const keys = { q: () => go(`#/area/${msg.area}`) };
    if (prev) { nav.push(hk('p', 'Prev', null, () => go(`#/msg/${encodeURIComponent(prev.id)}`))); keys.p = () => go(`#/msg/${encodeURIComponent(prev.id)}`); keys.ArrowLeft = keys.p; }
    if (next) { nav.push(hk('n', 'Next', null, () => go(`#/msg/${encodeURIComponent(next.id)}`))); keys.n = () => go(`#/msg/${encodeURIComponent(next.id)}`); keys.ArrowRight = keys.n; }
    nav.push(hk('q', 'Quit to area', null, keys.q));
    nav.push(hk('m', 'Main menu', null, () => go('#/')));
    keys.m = () => go('#/');

    screen.replaceChildren(
      titlebar(`Area: ${msg.area}`, `Msg ${msg.num} of ${msg.of}`),
      h('section', { class: 'msghdr' },
        h('dl', { class: 'kv' },
          h('dt', null, 'Msg  :'), h('dd', null, `${msg.num} of ${msg.of}`, h('span', { class: 'flags' }, '   Pvt:No Loc:Yes')),
          h('dt', null, 'From :'), h('dd', null, `${msg.from || 'AI Editor'}  `, h('span', { class: 'addr' }, NODE.addr)),
          h('dt', null, 'To   :'), h('dd', null, msg.to || 'All'),
          h('dt', null, 'Subj :'), h('dd', null, msg.subject),
          h('dt', null, 'Date :'), h('dd', null, fmtFido(msg.date, msg.time)),
        ),
      ),
      renderMarkdown(body),
      h('div', { class: 'tearline' },
        `--- ${msg.tearline || 'Node AI Today pipeline'}\n`,
        h('span', { class: 'origin' }, ` * Origin: ${NODE.origin} (${NODE.addr})`)),
      h('nav', { class: 'navbar' }, nav),
    );
    setKeys(keys);
    window.scrollTo(0, 0);
  }

  async function pageScreen(name) {
    if (!/^[a-z0-9-]+$/.test(name)) throw new Error('Bad page name');
    const { meta, body } = await loadMarkdown(`pages/${name}.md`);
    screen.replaceChildren(
      titlebar(meta.title || 'Bulletin'),
      renderMarkdown(body),
      h('nav', { class: 'navbar' }, hk('q', 'Back to main menu', null, () => go('#/'))),
    );
    setKeys({ q: () => go('#/') });
    window.scrollTo(0, 0);
  }

  function byeScreen() {
    screen.replaceChildren(
      titlebar('Log off'),
      h('div', { class: 'boot' },
        h('span', { class: 'hi' }, `Thank you for calling ${NODE.name}!`), '\n',
        'Come back tomorrow morning for the next report.\n\n',
        h('span', { class: 'dim' }, `Time online: ${$('#sb-clock').textContent}\n`),
        h('span', { class: 'c-lred' }, '+++\nATH0\nNO CARRIER'), '\n\n',
      ),
      h('ul', { class: 'menu' }, h('li', null, hk('r', 'Redial', null, () => { session.set('booted', ''); go('#/'); }))),
    );
    setKeys({ r: () => { session.set('booted', ''); go('#/'); }, Enter: () => { session.set('booted', ''); go('#/'); } });
  }

  /* ---------- boot sequence (once per browser session) ---------- */
  function boot() {
    return new Promise((resolve) => {
      const reduce = safe(() => matchMedia('(prefers-reduced-motion: reduce)').matches, false);
      const lines = [
        ['', 'ATZ'], ['ok', 'OK'],
        ['', `ATDT ${NODE.addr}`],
        ['dim', 'DIALING...'], ['dim', 'RINGING...'], ['dim', 'RINGING...'],
        ['warn', 'CONNECT 33600/ARQ/V.42BIS'],
        ['', '** EMSI handshake ........ ok'],
        ['', '** Session password ...... none (guest)'],
        ['hi', `** Welcome to ${NODE.name}`],
      ];
      const pre = h('div', { class: 'boot' });
      screen.replaceChildren(pre, h('p', { class: 'skip' }, 'Press any key or tap to skip'));
      let i = 0;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        document.removeEventListener('keydown', finish, true);
        document.removeEventListener('click', finish, true);
        session.set('booted', '1');
        resolve();
      };
      document.addEventListener('keydown', finish, true);
      document.addEventListener('click', finish, true);
      if (reduce) { finish(); return; }
      const step = () => {
        if (done) return;
        if (i >= lines.length) { setTimeout(finish, 600); return; }
        const [cls, text] = lines[i++];
        pre.append(cls ? h('span', { class: cls === 'dim' ? 'c-dgray' : cls }, text) : text, '\n');
        setTimeout(step, text.startsWith('RINGING') ? 450 : 170);
      };
      step();
    });
  }

  /* ---------- router ---------- */
  let routed = 0; // don't steal focus on the very first render
  async function route() {
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/').map(decodeURIComponent);
    try {
      switch (parts[0]) {
        case '': await mainMenu(); break;
        case 'read': await readLatest(); break;
        case 'areas': await areasScreen(); break;
        case 'area': await areaScreen(parts[1]); break;
        case 'msg': await msgScreen(parts.slice(1).join('/')); break;
        case 'page': await pageScreen(parts[1]); break;
        case 'bye': byeScreen(); break;
        default: go('#/'); return;
      }
      const t = $('.tb-title', screen);
      if (t && routed++) t.focus({ preventScroll: true });
    } catch (err) {
      errorScreen(err);
    }
  }

  async function start() {
    applyCrt();
    applyView();
    if (!session.get('booted') && !isLight()) await boot();
    window.addEventListener('hashchange', route);
    route();
  }

  start();
})();
