/* ПОВЕДІНКА САЙТУ: меню, пошук, галереї, перегляд PDF, форма */
{
  const $ = s => document.querySelector(s), S = R.S;
  S.site = JSON.parse(JSON.stringify(SITE));
  S.mode = document.documentElement.dataset.mode;
  const main = $('main'), view = $('#view'), body = $('#viewbody');
  const route = () => {
    if (S.mode === 'multi') return [document.documentElement.dataset.page, location.hash.slice(1)];
    const [p, s] = location.hash.slice(1).split('--');
    return [R.page(p) ? p : 'home', s || ''];
  };
  const closeMenu = () => { $('header').classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false'); };

  // Оновлення сторінки зі збереженням відкритих блоків і введеного тексту
  window.draw = () => {
    const open = [...main.querySelectorAll('details')].map(d => [d.dataset.keep, d.open]), form = {};
    main.querySelectorAll('#contact [name]').forEach(e => form[e.id] = e.value);
    const rolls = [...main.querySelectorAll('[data-roll]')].map(e => [e.dataset.roll, e.scrollLeft]);
    main.innerHTML = R.main();
    for (const [k, x] of rolls) { const e = main.querySelector(`[data-roll="${k}"]`); if (e && x) { e.style.scrollBehavior = 'auto'; e.scrollLeft = x; e.style.scrollBehavior = ''; } }
    for (const [k, o] of open) { const d = [...main.querySelectorAll('details')].find(x => x.dataset.keep === k); if (d) d.open = o; }
    for (const k in form) { const e = document.getElementById(k); if (e) e.value = form[k]; }
  };
  const show = first => {
    const [p, s] = route(), changed = p !== S.page || first;
    S.page = p;
    if (changed) {
      main.innerHTML = '';
      draw();
      $('header').innerHTML = R.header(); $('footer').innerHTML = R.footer();
      document.title = (p === 'home' ? '' : R.page(p).name + ' — ') + SITE.title;
    }
    closeMenu();
    const t = s && document.getElementById(s);
    if (t) t.scrollIntoView(); else if (changed && !first) scrollTo(0, 0);
  };
  addEventListener('hashchange', () => show());
  show(true);

  /* Вікно перегляду */
  const openView = (html, cls = '') => { body.innerHTML = html; view.className = cls; if (!view.open) view.showModal(); body.scrollTop = 0; };
  view.addEventListener('close', () => { body.innerHTML = ''; });
  const lightbox = (key, id, at) => {
    const it = key === '' ? null : id ? (R.section(key).items || []).find(i => i.id === id) : R.section(key);
    if (!it) return;
    const n = it.photos.length;
    openView(`<div class="lb" tabindex="0" aria-label="Фотографії">${it.photos.map(p => `<figure>${R.img(p)}${p.caption ? `<figcaption>${R.esc(p.caption)}</figcaption>` : ''}</figure>`).join('')}</div>${n > 1 ? `<div class="lbnav"><button data-lb="-1" aria-label="Попереднє фото">${R.icon('chevron-left')}</button><span id="lbn"></span><button data-lb="1" aria-label="Наступне фото">${R.icon('chevron-right')}</button></div>` : ''}`, 'dark');
    const lb = $('.lb'), num = () => { if ($('#lbn')) $('#lbn').textContent = `${Math.round(lb.scrollLeft / lb.clientWidth) + 1} з ${n}`; };
    lb.scrollLeft = at * lb.clientWidth; num(); lb.addEventListener('scroll', num); lb.focus();
  };
  const slide = d => { const lb = $('.lb'); if (lb) lb.scrollTo({ left: (Math.round(lb.scrollLeft / lb.clientWidth) + d) * lb.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
  view.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); slide(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); slide(1); } });

  let pdfReady;
  const loadPdf = () => pdfReady ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'pdf.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const openPdf = async (src, name) => {
    openView(`<h2>${R.esc(name)}</h2><p id="pdfs" role="status">Відкриваю документ…</p><div id="pdfp"></div>`, 'wide');
    const box = $('#pdfp'), st = $('#pdfs');
    try {
      await loadPdf();
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js';
      const doc = await pdfjsLib.getDocument({ url: src, isEvalSupported: false }).promise;
      for (let n = 1; n <= doc.numPages && box.isConnected; n++) {
        st.textContent = `Сторінка ${n} з ${doc.numPages}…`;
        const p = await doc.getPage(n), w = box.clientWidth, k = w / p.getViewport({ scale: 1 }).width, v = p.getViewport({ scale: k * Math.min(2, devicePixelRatio || 1) });
        const c = document.createElement('canvas'); c.width = v.width; c.height = v.height; c.setAttribute('aria-label', `Сторінка ${n}`); box.append(c);
        await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
      }
      st.textContent = 'Сторінок: ' + doc.numPages;
    } catch (e) { st.innerHTML = `Не вдалося показати документ тут. <a href="${R.url(src)}" target="_blank" rel="noopener">Відкрити файл окремо</a>`; }
  };

  let timer;
  document.addEventListener('input', e => {
    if (e.target.id !== 'q') return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const q = e.target.value.trim(), box = $('#found'), r = q.length > 1 ? R.search(q) : [];
      box.hidden = q.length < 2;
      box.innerHTML = r.length ? r.map(x => `<a href="${x.href}"><b>${R.esc(x.title)}</b><small>${R.esc(x.page)}</small>${x.text ? `<span>${R.esc(x.text)}</span>` : ''}</a>`).join('') : '<p>Нічого не знайдено</p>';
    }, 120);
  });
  // Де починається матеріал n у стрічці; у слайдері кожен займає всю ширину
  const offset = (x, n) => x.matches('.slider,.slide') ? n * (x.clientWidth + (parseFloat(getComputedStyle(x).columnGap) || 0)) : x.children[n].offsetLeft - x.children[0].offsetLeft;
  const nearest = x => { let k = 0; for (let n = 1; n < x.children.length; n++) if (Math.abs(offset(x, n) - x.scrollLeft) < Math.abs(offset(x, k) - x.scrollLeft)) k = n; return k; };
  document.addEventListener('scroll', e => {
    const x = e.target; if (!x.classList?.contains('track')) return;
    const c = x.parentNode.querySelector(':scope>.snav [data-count]'), n = x.children.length, end = x.scrollWidth - x.clientWidth;
    if (c) c.textContent = `${x.scrollLeft >= end - 4 ? n : nearest(x) + 1} / ${n}`;
  }, true);
  document.addEventListener('keydown', e => {
    if (e.target.id === 'q' && e.key === 'Enter') { const a = $('#found a'); if (a) a.click(); }
    if (e.key === 'Escape' && $('#found')) { $('#found').hidden = true; closeMenu(); }
  });
  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-photo],[data-pdf],[data-lb],[data-filter],[data-slide],[data-save],#burger,#viewclose,a');
    if (!e.target.closest('.searchbox') || (t && t.matches('#found a'))) { $('#found').hidden = true; }
    if (!t) { if (e.target === view) view.close(); return; }
    const d = t.dataset;
    if (t.id === 'burger') { const o = $('header').classList.toggle('open'); t.setAttribute('aria-expanded', o); }
    else if (t.id === 'viewclose') view.close();
    else if (d.photo) { const [k, id, i] = d.photo.split('|'); lightbox(k, id, +i); }
    else if (d.pdf) openPdf(d.pdf, d.name);
    else if (d.lb) slide(+d.lb);
    else if (d.slide) { // Гортання стрічки чи слайдера; після останнього знову перше
      const x = t.closest('.roll').querySelector('.track'), end = x.scrollWidth - x.clientWidth, n = x.children.length, at = nearest(x) + +d.slide;
      x.scrollTo({ left: d.slide > 0 && x.scrollLeft >= end - 4 ? 0 : d.slide < 0 && x.scrollLeft <= 4 ? end : offset(x, Math.max(0, Math.min(n - 1, at))), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    }
    else if (d.filter) { S.filter[d.filter] = d.cat; draw(); [...document.querySelectorAll('[data-filter]')].find(b => b.dataset.filter === d.filter && b.dataset.cat === d.cat)?.focus({ preventScroll: true }); }
    else if (d.save && S.mode === 'single') {
      e.preventDefault();
      const dl = await window.claude?.use('downloads');
      if (!dl) return toast('Завантаження тут недоступне. Скористайтеся переглядом документа.');
      try { await dl.save({ filename: d.save, data: await (await fetch(t.getAttribute('href'))).blob() }); } catch { toast('Файл не збережено.'); }
    }
    else if (t.getAttribute('href') === location.hash && location.hash) show();
    else if (S.mode === 'single' && t.getAttribute('href') === '#home' && !location.hash) scrollTo(0, 0);
  });
  window.toast = m => { const x = $('#toast'); x.textContent = m; x.hidden = false; clearTimeout(x.t); x.t = setTimeout(() => x.hidden = true, 5000); };

  document.addEventListener('submit', async e => {
    if (e.target.id !== 'contact') return;
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target)), st = $('#f-status'), em = R.contactEmail();
    if (S.site.formEndpoint) {
      st.textContent = 'Надсилаю…';
      try { const r = await fetch(S.site.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(v) }); if (!r.ok) throw 0; e.target.reset(); st.textContent = 'Повідомлення надіслано. Дякую!'; }
      catch { st.textContent = 'Не вдалося надіслати. Спробуйте ще раз або напишіть на електронну пошту.'; }
    } else if (em) {
      const a = document.createElement('a');
      a.href = `mailto:${em}?subject=${encodeURIComponent('Повідомлення з сайту від ' + v.name)}&body=${encodeURIComponent(v.message + '\n\n' + v.name + '\n' + v.email)}`;
      a.click();
      st.textContent = `Лист підготовлено у вашій поштовій програмі, надішліть його там. Якщо вона не відкрилася, напишіть на ${em}.`;
    }
  });
}
