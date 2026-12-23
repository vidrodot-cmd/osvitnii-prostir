/* РЕДАКТОР ДЛЯ ВЛАСНИЦІ. На відкритому сайті зберігає зміни через store-github.js, на сторінці в Claude — у її базі.
   Відвідувачі цих кнопок не бачать. */
{
  const $ = s => document.querySelector(s), S = R.S, dlg = $('#editor');
  let db, assets, D = null, busy = 0, armed = null;
  const OPEN = S.mode === 'multi', MB = OPEN ? 25 : 32; // відкритий сайт на GitHub чи сторінка в Claude
  const clone = x => JSON.parse(JSON.stringify(x));
  const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const FIELDS = ['title', 'text', 'photos', 'items', 'hiddenSlots', 'touched', 'st'];
  const doc = key => db.doc('sections/' + key.replace('/', '--'));
  const apply = docs => {
    const site = clone(SITE);
    for (const d of docs) { const [p, s] = d.id.split('--'), sec = site.pages.find(x => x.id === p)?.sections.find(x => x.id === s); if (sec) { const v = clone(d.data()); for (const f of FIELDS) if (f in v) sec[f] = v[f]; } }
    S.site = site; draw();
  };
  const say = e => toast(e?.code === 'quota_exceeded' ? 'Сховище сайту заповнене. Видаліть зайві матеріали.' : e?.message && e.own ? e.message : 'Не вдалося зберегти. Перевірте інтернет і спробуйте ще раз.');
  const refs = o => new Set(JSON.stringify(o).match(/\/_blob\/[\w-]+|uploads\/[\w.]+/g) || []);

  // Читає свіжу версію розділу, змінює її та зберігає
  const change = async (key, fn) => {
    const snap = await doc(key).get();
    if (snap.metadata.fromCache) throw { own: 1, message: 'Немає зв’язку зі сховищем. Спробуйте за хвилину.' };
    const [p, s] = key.split('/'), base = SITE.pages.find(x => x.id === p).sections.find(x => x.id === s);
    const cur = Object.assign(clone(base), snap.exists ? clone(snap.data()) : {}), before = refs(cur);
    cur.items ||= []; cur.photos ||= [];
    fn(cur);
    const out = {}; for (const f of FIELDS) if (cur[f] !== undefined) out[f] = cur[f];
    await doc(key).set(out);
    Object.assign(R.section(key), clone(out)); draw();
    const used = refs(S.site);
    for (const id of before) if (!used.has(id)) assets.delete(id.replace('/_blob/', '')).catch(() => {});
  };

  const start = async () => {
    db = OPEN ? GitStore.db : await window.claude?.use?.('db');
    if (!db) return;
    const late = setTimeout(() => toast('Оновлення сайту ще завантажуються…'), 10000);
    db.collection('sections').onSnapshot(q => { if (!q.metadata.fromCache) clearTimeout(late); apply(q.docs); }, () => { clearTimeout(late); toast('Не вдалося завантажити останні зміни. Оновіть сторінку.'); });
    assets = OPEN ? GitStore.assets() : await claude.use('assets');
    if (!assets) return;
    $('#ownerbar').hidden = false;
    if (OPEN) { $('#signout').onclick = GitStore.signOut; if (sessionStorage.edit) setEdit(true); }
  };
  const setEdit = on => { S.edit = on; if (OPEN) on ? sessionStorage.edit = '1' : delete sessionStorage.edit; document.body.classList.toggle('editing', on); $('#edittoggle').innerHTML = on ? 'Завершити редагування' : R.icon('pencil') + 'Редагувати сайт'; $('#ownerhint').textContent = on ? 'Натисніть «Змінити», «Додати» або порожнє місце' : OPEN ? 'Ви увійшли як власниця' : 'Ви бачите це, бо сайт ваш'; draw(); };
  $('#edittoggle').onclick = () => setEdit(!S.edit);

  /* Форма */
  const row = (kind, i, inner) => `<li>${inner}<button type="button" class="rm" data-rm="${kind}|${i}" aria-label="Прибрати">${R.icon('x')}</button></li>`;
  const has = f => D.fields.includes(f);
  const COLORS = { '#4f1716': 'Бордовий', '#813b3d': 'Винний', '#653448': 'Шовковиця', '#493a36': 'Какао', '#443e26': 'Оливковий', '#656a32': 'Зелений', '#d5ada5': 'Рожевий', '#f8e3b4': 'Айворі', '#f5f0e8': 'Порцеляна', '#ffffff': 'Білий' };
  const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((a, c, i) => a + c * [.2126, .7152, .0722][i], 0);
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  // Фон, на якому стоятиме текст
  const ground = k => { const s = R.section(D.key); if (s.type === 'hero') return '#4f1716'; if (D.section) return { wine: '#4f1716', olive: '#443e26', sage: '#d9ddd2', rose: '#ecd6d0' }[s.tone] || '#f5f0e8'; if (s.type === 'chips') return '#d5ada5'; if (s.type === 'gallery' && s.tone === 'olive') return '#443e26'; return { wine: '#653448', olive: '#59522f' }[s.tone] || '#ffffff'; };
  const look = k => { const o = D.v.st?.[k] || {}, e = R.esc, opt = (v, l, cur) => `<option value="${v}"${String(cur || '') === v ? ' selected' : ''}>${l}</option>`;
    return `<details class="look" data-look="${k}"${D.looks?.[k] ? ' open' : ''}><summary>Колір, розмір, жирність, шрифт</summary><div class="swatches">${Object.entries(COLORS).map(([c, n]) => `<button type="button" data-color="${c}" aria-label="${n}" title="${n}" aria-pressed="${o.c === c}" style="background:${c}"></button>`).join('')}<label class="own">Свій колір<input type="color" data-st="c" value="${e(o.c || '#4f1716')}"></label></div>
    <div class="lookrow"><label>Розмір<select data-st="s">${opt('', 'Звичайний', o.s)}${[12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 40, 48, 56].map(n => opt(String(n), n, o.s)).join('')}</select></label><label>Жирність<select data-st="b">${opt('', 'Як у дизайні', o.b)}${opt('400', 'Звичайна', o.b)}${opt('700', 'Жирна', o.b)}</select></label><label>Шрифт<select data-st="f">${opt('', 'Як у дизайні', o.f)}${Object.entries(R.FONTS).map(([id, f]) => opt(id, e(f[0]), o.f)).join('')}</select></label></div>
    <div class="sample"></div><p class="tip warn" role="status"></p><button type="button" class="textbtn" data-reset>Скинути оформлення</button></details>`; };
  const preview = () => dlg.querySelectorAll('[data-look]').forEach(d => { const k = d.dataset.look, o = D.v.st?.[k] || {}, bg = ground(k), dark = lum(bg) < .2, big = k === 'title' && D.section, x = d.querySelector('.sample');
    const base = (dark ? 'color:#f5f0e8' : `color:${k === 'title' ? '#4f1716' : '#493a36'}`) + (big ? ';font:400 34px/1.1 Oranienbaum,serif' : k === 'title' ? ';font-weight:650;font-size:18px' : ';font-size:16px');
    x.style.cssText = `${base};${R.css(o)};background:${bg}`; x.textContent = ($('#e-' + k)?.value || 'Зразок тексту').replace(/\*\*/g, '').slice(0, 120);
    d.querySelector('.warn').textContent = o.c && contrast(o.c, bg) < (+o.s >= 24 ? 3 : 4.5) ? 'Цей колір погано читається на фоні. Краще вибрати контрастніший.' : '';
    d.querySelectorAll('[data-color]').forEach(b => b.setAttribute('aria-pressed', b.dataset.color === o.c)); });
  const setLook = (k, f, val) => { const st = D.v.st ||= {}, o = st[k] ||= {}; if (val) o[f] = val; else delete o[f]; preview(); };
  const form = () => {
    const v = D.v, e = R.esc;
    dlg.innerHTML = `<form method="dialog" id="edform"><header><h2>${e(D.head)}</h2><button type="button" data-close aria-label="Закрити">${R.icon('x')}</button></header><div class="edbody">
    ${has('title') ? `<label for="e-title">${e(D.titleLabel || 'Назва')}</label><input id="e-title" value="${e(v.title)}">${look('title')}` : ''}
    ${D.cats ? `<label for="e-cat">Категорія</label><select id="e-cat">${D.cats.map(c => `<option${c === v.category ? ' selected' : ''}>${e(c)}</option>`).join('')}</select>` : ''}
    ${has('date') ? `<label for="e-date">${e(D.dateLabel || 'Дата (за бажанням)')}</label><input id="e-date" value="${e(v.date)}">` : ''}
    ${has('text') ? `<label for="e-text">${e(D.textLabel || 'Опис')}</label><textarea id="e-text" rows="7">${e(v.text)}</textarea><p class="tip">Порожній рядок починає новий абзац. Рядок із «- » на початку стає пунктом списку. Щоб виділити жирним лише слово, поставте навколо нього по дві зірочки: **слово**.</p>${look('text')}` : ''}
    ${has('photos') ? `<h3>${D.one ? 'Фото розділу' : 'Фотографії'}</h3><ul class="edlist">${v.photos.map((p, i) => row('photos', i, `${R.img(p)}<input data-cap="${i}" value="${e(p.caption)}" placeholder="Підпис до фото" aria-label="Підпис до фото ${i + 1}">`)).join('')}</ul><label class="btn ghost up">${R.icon('image')}${D.one && v.photos.length ? 'Замінити фото' : D.one ? 'Вибрати фото' : 'Додати фото'}<input type="file" id="u-photos" accept="image/*"${D.one ? '' : ' multiple'}></label>` : ''}
    ${has('videos') ? `<h3>Відео</h3><ul class="edlist">${v.videos.map((x, i) => row('videos', i, `<span>${R.icon('play')} ${e(typeof x === 'string' ? x : x.name)}</span>`)).join('')}</ul><div class="addrow"><input id="e-video" placeholder="Посилання на YouTube чи інше відео" aria-label="Посилання на відео" inputmode="url"><button type="button" class="btn ghost" data-addvideo>Додати</button></div><label class="btn ghost up">${R.icon('play')}Завантажити відео з пристрою<input type="file" id="u-videos" accept="video/*"></label><p class="tip">З пристрою можна додати відео до ${MB} МБ. Довші краще розмістити на YouTube і вставити посилання.</p>` : ''}
    ${has('files') ? `<h3>Документи</h3><ul class="edlist">${v.files.map((x, i) => row('files', i, `<span>${R.icon('file-text')} ${e(x.name)}</span>`)).join('')}</ul><label class="btn ghost up">${R.icon('file-text')}${OPEN ? 'Додати документ' : 'Додати PDF'}<input type="file" id="u-files" accept=".pdf${OPEN ? ',.doc,.docx,.ppt,.pptx,.xls,.xlsx' : ''}" multiple></label><p class="tip">${OPEN ? 'PDF, Word, PowerPoint або Excel до 25 МБ.' : 'Word і PowerPoint поки додавайте посиланням на Google Drive нижче.'}</p>` : ''}
    ${has('links') ? `<h3>Посилання</h3><ul class="edlist">${v.links.map((x, i) => row('links', i, `<span>${R.icon('external-link')} ${e(x.label || x.url)}</span>`)).join('')}</ul><div class="addrow"><input id="e-url" placeholder="https://…" aria-label="Адреса посилання" inputmode="url"><input id="e-label" placeholder="Напис на кнопці" aria-label="Напис на кнопці"><button type="button" class="btn ghost" data-addlink>Додати</button></div>` : ''}
    </div><footer><p id="e-status" role="status"></p><button type="button" class="btn ghost" data-close>Скасувати</button><button type="submit" class="btn">Зберегти</button></footer></form>`;
    preview();
  };
  const sync = () => { const v = D.v, g = id => $('#' + id); if (g('e-title')) v.title = g('e-title').value.trim(); if (g('e-text')) v.text = g('e-text').value.trim(); if (g('e-date')) v.date = g('e-date').value.trim(); if (g('e-cat')) v.category = g('e-cat').value; dlg.querySelectorAll('[data-cap]').forEach(i => v.photos[+i.dataset.cap].caption = i.value.trim()); D.pend = ['e-video', 'e-url', 'e-label'].map(i => g(i)?.value || ''); };
  const redraw = () => { const y = $('.edbody')?.scrollTop || 0; form(); $('.edbody').scrollTop = y; ['e-video', 'e-url', 'e-label'].forEach((id, i) => { if ($('#' + id) && D.pend) $('#' + id).value = D.pend[i]; }); };
  const open = d => { D = d; for (const f of ['photos', 'videos', 'files', 'links']) D.v[f] ||= []; form(); if (!dlg.open) dlg.showModal(); };

  const editItem = (key, it, isNew) => {
    const s = R.section(key), all = ['title', 'date', 'text', 'photos', 'videos', 'files', 'links'];
    const disc = s.type === 'catalog' && !it.parent, contact = s.type === 'contacts';
    open({ key, isNew, v: clone(it), head: contact ? it.title : isNew ? 'Новий матеріал' : 'Змінити матеріал', cats: disc ? null : s.cats,
      fields: contact ? ['text'] : s.type === 'chips' ? ['title'] : s.type === 'reviews' ? ['text', 'title', 'date', 'photos'] : disc ? ['title', 'text', 'links'] : all,
      titleLabel: disc || s.type === 'chips' ? 'Назва дисципліни' : s.type === 'reviews' ? 'Ім’я автора (за згодою)' : 'Назва',
      dateLabel: s.type === 'timeline' ? 'Рік або період' : s.type === 'reviews' ? 'Курс або група (за бажанням)' : '',
      textLabel: contact ? it.title : s.type === 'reviews' ? 'Текст відгуку' : 'Опис' });
  };
  const editTile = (key, id) => { const o = (R.section(key).items || []).find(x => x.id === id); open({ key, head: 'Картка розділу', v: { id, text: '', ...clone(o || {}), title: o?.title || R.page(id).name }, fields: ['title', 'text'], textLabel: 'Короткий опис (за бажанням)' }); };
  const editSection = key => { const s = R.section(key); open({ key, section: 1, one: 1, head: s.title, titleLabel: 'Заголовок', v: { title: s.title, text: s.text || '', st: clone(s.st || {}), photos: clone(s.photos || []) }, fields: ['tiles', 'news', 'chips', 'contacts'].includes(s.type) ? ['title'] : ['hero', 'split', 'timeline'].includes(s.type) ? ['title', 'text', 'photos'] : ['title', 'text'], textLabel: 'Текст розділу' }); };

  // Зменшує фото з телефона до розумного розміру
  const shrink = async f => {
    if (/svg|gif/.test(f.type)) return f;
    let b; try { b = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { throw { own: 1, message: `Не вдалося прочитати «${f.name}». Збережіть фото як JPG або PNG.` }; }
    const k = Math.min(1, 1800 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
    return new Promise(ok => c.toBlob(ok, 'image/jpeg', .86));
  };
  dlg.addEventListener('change', async e => {
    const m = e.target.id.match(/^u-(\w+)$/); if (!m) return;
    const kind = m[1], files = [...e.target.files], st = () => $('#e-status'), mine = D; sync(); busy++;
    let err = '';
    for (const [i, f] of files.entries()) {
      if (st()) st().textContent = `Завантажую ${i + 1} з ${files.length}…`;
      try {
        if (kind !== 'photos' && f.size > MB * 1048576) throw { own: 1, message: `«${f.name}» більший за ${MB} МБ. ${kind === 'videos' ? 'Розмістіть його на YouTube і вставте посилання.' : 'Додайте його посиланням на Google Drive.'}` };
        const r = await assets.upload(kind === 'photos' ? await shrink(f) : f, f.name), src = OPEN ? r.url : '/_blob/' + r.id;
        if (D !== mine) { assets.delete(OPEN ? src : r.id).catch(() => {}); continue; }
        sync();
        if (kind === 'photos') { if (D.one) D.v.photos = []; D.v.photos.push({ src, caption: '' }); } else D.v[kind].push({ src, name: f.name });
      } catch (x) { err = x?.message || 'Не вдалося завантажити файл.'; }
    }
    busy--;
    if (D === mine) { sync(); redraw(); st().textContent = err || 'Завантажено. Натисніть «Зберегти».'; }
  });
  const https = u => { u = u.trim(); if (u && !/^\w+:/.test(u)) u = 'https://' + u; u = u.replace(/^http:/, 'https:'); return R.url(u) && /^https:/.test(u) ? u : ''; };
  const takePending = () => {
    const g = id => $('#' + id)?.value.trim() || ''; let bad = '';
    if (g('e-video')) { const u = https(g('e-video')); u ? D.v.videos.push(u) : bad = 'Перевірте посилання на відео.'; if (u) $('#e-video').value = ''; }
    if (g('e-url')) { const u = https(g('e-url')); u ? D.v.links.push({ url: u, label: g('e-label') }) : bad = 'Перевірте адресу посилання.'; if (u) $('#e-url').value = $('#e-label').value = ''; }
    return bad;
  };
  dlg.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    const k = t.closest('[data-look]')?.dataset.look;
    if (t.dataset.color) return setLook(k, 'c', t.dataset.color);
    if ('reset' in t.dataset) { sync(); delete D.v.st?.[k]; return redraw(); }
    if ('close' in t.dataset) dlg.close();
    else if (t.dataset.rm) { sync(); const [k, i] = t.dataset.rm.split('|'); D.v[k].splice(+i, 1); redraw(); }
    else if ('addvideo' in t.dataset || 'addlink' in t.dataset) { const bad = takePending(); sync(); redraw(); $('#e-status').textContent = bad; }
  });
  dlg.addEventListener('input', e => { const f = e.target.dataset.st; if (f) setLook(e.target.closest('[data-look]').dataset.look, f, e.target.value); else if (/^e-(title|text)$/.test(e.target.id)) preview(); });
  dlg.addEventListener('toggle', e => { if (D && e.target.dataset.look) (D.looks ||= {})[e.target.dataset.look] = e.target.open; }, true);
  dlg.addEventListener('close', () => { D = null; });
  dlg.addEventListener('submit', async e => {
    e.preventDefault();
    const st = $('#e-status');
    if (busy) return st.textContent = 'Зачекайте, файли ще завантажуються.';
    const bad = takePending(); sync(); if (bad) return st.textContent = bad;
    const { key, section, isNew, v } = D, type = R.section(key).type;
    if (!section && !v.title && !['gallery', 'reviews'].includes(type)) return st.textContent = 'Вкажіть назву.';
    if (type === 'contacts' && !section && v.id === 'email' && v.text && !/^\S+@\S+\.\S+$/.test(v.text)) return st.textContent = 'Перевірте адресу електронної пошти.';
    st.textContent = 'Зберігаю…'; const b = e.submitter || dlg.querySelector('[type=submit]'); b.disabled = true;
    try {
      await change(key, s => {
        if (section) { if (v.title) s.title = v.title; s.st = v.st; s.text = v.text; if (['hero', 'split', 'timeline'].includes(type)) s.photos = v.photos; s.touched = true; return; }
        const i = s.items.findIndex(x => x.id === v.id);
        i >= 0 ? s.items[i] = v : s.items.push(Object.assign(v, { added: Date.now() }));
      });
      dlg.close(); toast(OPEN ? 'Збережено. Відвідувачі побачать зміни за одну-дві хвилини.' : 'Збережено');
    } catch (x) { b.disabled = false; st.textContent = x?.own ? x.message : 'Не вдалося зберегти. Перевірте інтернет і спробуйте ще раз.'; }
  });

  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-ed]');
    if (armed && armed !== t) { armed.classList.remove('sure'); armed.lastChild.textContent = 'Видалити'; armed = null; }
    if (!t) return;
    const { ed, key, id } = t.dataset, s = R.section(key), it = id && (s.items || []).find(i => i.id === id);
    if (ed === 'edit') s.type === 'tiles' ? editTile(key, id) : editItem(key, it);
    else if (ed === 'section') editSection(key);
    else if (ed === 'add') { const v = { id: uid(), title: '', category: t.dataset.cat || (s.cats || [])[0] }; if (t.dataset.parent) v.parent = t.dataset.parent; else if (s.type === 'catalog') delete v.category; editItem(key, v, true); }
    else if (ed === 'slot') { const n = +t.dataset.slot, label = s.slots[n], v = { id: uid(), slot: n, title: ['timeline', 'gallery', 'reviews', 'docs'].includes(s.type) ? '' : label.split(':')[0] }; if (s.cats) v.category = s.cats.includes(label) ? label : s.cats[0]; editItem(key, v, true); }
    else {
      if (ed === 'del') {
        if (s.type === 'catalog' && s.items.some(i => i.parent === id)) return toast('Спочатку видаліть матеріали цієї дисципліни.');
        if (armed !== t) { armed = t; t.classList.add('sure'); t.lastChild.textContent = 'Точно видалити?'; return; }
        armed = null;
      }
      if (document.body.dataset.saving) return;
      document.body.dataset.saving = 1;
      try {
        await change(key, x => {
          if (ed === 'hideslot') return x.hiddenSlots = [...(x.hiddenSlots || []), +t.dataset.slot];
          const i = x.items.findIndex(y => y.id === id); if (i < 0) return;
          if (ed === 'del') return x.items.splice(i, 1);
          const mates = x.items.map((y, n) => n).filter(n => x.items[n].parent === x.items[i].parent && (!x.items[i].parent || x.items[n].category === x.items[i].category)), j = mates[mates.indexOf(i) + (ed === 'up' ? -1 : 1)];
          if (j === undefined) return;
          if (['events'].includes(s.type)) { [x.items[i].added, x.items[j].added] = [x.items[j].added, x.items[i].added]; }
          [x.items[i], x.items[j]] = [x.items[j], x.items[i]];
        });
      } catch (x) { say(x); } finally { delete document.body.dataset.saving; }
    }
  });

  // Оновлення версії сайту не стирає те, що вводиться
  const hot = window.claude?.hot;
  hot?.snapshot(() => { if (D && dlg.open) sync(); const f = {}; document.querySelectorAll('#contact [name]').forEach(i => f[i.id] = i.value); return { edit: S.edit, D: dlg.open ? D : null, f }; });
  hot?.ready?.(d => { if (!d) return; if (d.edit) setEdit(true); for (const k in d.f || {}) { const i = document.getElementById(k); if (i) i.value = d.f[k]; } if (d.D) { open(d.D); redraw(); } });
  start();
}
