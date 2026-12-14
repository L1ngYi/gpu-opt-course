(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  };

  /* theme: follows the system until the reader picks one; shared by every page on the site */
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const effective = () => root.getAttribute('data-theme') || (mq.matches ? 'dark' : 'light');
  const labelTheme = () => {
    const dark = effective() === 'dark';
    $$('[data-theme-toggle]').forEach(b => {
      b.setAttribute('aria-label', dark ? '切换到浅色' : '切换到深色');
      b.title = dark ? '浅色' : '深色';
      const l = b.querySelector('.lbl'); if (l) l.textContent = dark ? '浅色' : '深色';
    });
  };
  $$('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => {
    const next = effective() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    store.set('reports-theme', next);
    labelTheme();
  }));
  if (mq.addEventListener) mq.addEventListener('change', labelTheme);
  labelTheme();

  /* index: filter by title, summary and file name */
  const q = $('#q');
  if (q) {
    const list = $('.reports'), items = $$('.report'), empty = $('#empty');
    const norm = s => s.toLowerCase().replace(/\s+/g, '');
    const run = () => {
      const v = norm(q.value); let n = 0;
      items.forEach(li => { const hit = !v || norm(li.dataset.search).includes(v); li.hidden = !hit; n += hit; });
      list.classList.toggle('filtering', !!v);
      empty.hidden = n > 0;
    };
    q.addEventListener('input', run);
    document.addEventListener('keydown', e => {
      if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
      if (e.key === 'Escape' && document.activeElement === q) { q.value = ''; run(); q.blur(); }
    });
  }

  const doc = $('.doc');
  if (!doc) return;

  /* tables: right-align numeric columns, keep short cells on one line, fade the edge while there is more to scroll */
  const numRe = /^[\s(（]*[-+−~≈≥≤<>×]?\s*[\d.,]+\s*(%|×|x|µs|us|ms|s|GB\/s|TB\/s|TFLOPS|GFLOPS|MiB|KiB|MB|KB|B)?[)）]?\s*$/i;
  $$('.tscroll').forEach(box => {
    const t = $('table', box);
    const rows = $$('tbody tr', t);
    const cols = rows.length ? rows[0].children.length : 0;
    for (let c = 1; c < cols; c++) {
      let num = 0, tot = 0;
      rows.forEach(r => { const cell = r.children[c]; if (!cell) return; const s = cell.textContent.trim(); if (!s || s === '—' || s === '-') return; tot++; if (numRe.test(s)) num++; });
      if (tot && num / tot >= 0.8) {
        rows.forEach(r => r.children[c] && !r.children[c].style.textAlign && r.children[c].classList.add('num'));
        const th = $$('thead tr', t)[0]?.children[c]; if (th && !th.style.textAlign) th.classList.add('num');
      }
    }
    $$('td', t).forEach(td => { const s = td.textContent.trim(); if (s.length <= 14 && !/[㐀-鿿]{5,}/.test(s)) td.classList.add('nw'); });
    if (cols >= 6) box.classList.add('wide');
    const edge = () => {
      const more = box.scrollWidth > box.clientWidth + 2;
      box.classList.toggle('scrollable', more);
      box.classList.toggle('at-end', more && box.scrollLeft + box.clientWidth >= box.scrollWidth - 2);
    };
    box.addEventListener('scroll', edge, { passive: true });
    window.addEventListener('resize', edge);
    edge();
  });

  /* code: copy button */
  $$('.codeblock').forEach(cb => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'copy'; b.textContent = '复制';
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText($('pre', cb).innerText); b.textContent = '已复制'; }
      catch (e) { b.textContent = '复制失败'; }
      setTimeout(() => (b.textContent = '复制'), 1400);
    });
    cb.appendChild(b);
  });

  /* contents: highlight the current section */
  const heads = $$('.doc-body h2[id], .doc-body h3[id]');
  const links = new Map($$('.toc a[href^="#"]').map(a => [decodeURIComponent(a.getAttribute('href').slice(1)), a]));
  const rail = $('#rail');
  let current;
  const highlight = cur => {
    if (cur === current) return;
    current = cur;
    $$('.toc a.active').forEach(a => a.classList.remove('active'));
    $$('.toc li.open').forEach(li => li.classList.remove('open'));
    if (!cur) return;
    let h2 = cur;
    for (let i = heads.indexOf(cur); i >= 0 && h2.tagName !== 'H2'; i--) h2 = heads[i];
    const a2 = links.get(h2.id), a = links.get(cur.id);
    if (a2) { a2.classList.add('active'); a2.parentElement.classList.add('open'); }
    if (a) a.classList.add('active');
    const t = a || a2;
    if (t && rail) {
      const r = t.getBoundingClientRect(), rr = rail.getBoundingClientRect();
      if (r.top < rr.top + 80 || r.bottom > rr.bottom - 80) rail.scrollTop += r.top - rr.top - rr.height / 3;
    }
  };
  const scrollCurrent = () => {
    const line = (window.innerWidth < 1024 ? 64 : 0) + Math.min(140, window.innerHeight * 0.2);
    let cur = null;
    for (const h of heads) { if (h.getBoundingClientRect().top <= line) cur = h; else break; }
    return cur;
  };

  /* contents drawer (phones) */
  const openers = $$('#toc-open, [data-toc-open]'), scrim = $('#scrim');
  const drawerOpen = () => document.body.classList.contains('toc-open');
  const closeToc = () => { document.body.classList.remove('toc-open'); scrim.hidden = true; openers.forEach(b => b.setAttribute('aria-expanded', 'false')); };
  const openToc = () => { document.body.classList.add('toc-open'); scrim.hidden = false; openers.forEach(b => b.setAttribute('aria-expanded', 'true')); current = undefined; highlight(scrollCurrent()); };
  openers.forEach(b => b.addEventListener('click', () => (drawerOpen() ? closeToc() : openToc())));
  scrim.addEventListener('click', closeToc);
  $$('.toc a').forEach(a => a.addEventListener('click', () => { if (window.innerWidth < 1024) closeToc(); }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawerOpen()) closeToc(); });

  /* progress, contents, back-to-top */
  const bar = $('#progress-bar'), up = $('.totop');
  const onScroll = () => {
    highlight(scrollCurrent());
    const max = root.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? Math.min(100, window.scrollY / max * 100) : 0) + '%';
    up.classList.toggle('show', window.scrollY > 900);
  };
  let ticking = false;
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); } }, { passive: true });

  /* reading width (≥1440px): standard 45rem or wide 58rem */
  const labelMeasure = () => {
    const wide = root.getAttribute('data-measure') === 'wide';
    $$('[data-measure-toggle]').forEach(b => {
      b.setAttribute('aria-pressed', String(wide));
      b.setAttribute('aria-label', wide ? '切换到标准版心' : '切换到宽版心');
      const l = b.querySelector('.lbl'); if (l) l.textContent = wide ? '标准' : '宽版';
    });
  };
  $$('[data-measure-toggle]').forEach(b => b.addEventListener('click', () => {
    const wide = root.getAttribute('data-measure') !== 'wide';
    if (wide) root.setAttribute('data-measure', 'wide'); else root.removeAttribute('data-measure');
    store.set('reports-measure', wide ? 'wide' : 'standard');
    labelMeasure();
    window.dispatchEvent(new Event('resize'));
  }));
  labelMeasure();

  onScroll();
})();
