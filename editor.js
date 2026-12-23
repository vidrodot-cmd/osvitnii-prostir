/* РЕДАКТОР ДЛЯ ВЛАСНИЦІ. На відкритому сайті зберігає зміни через store-github.js, на сторінці в Claude — у її базі.
   Відвідувачі цих кнопок не бачать. */
{
  const $ = s => document.querySelector(s), S = R.S, dlg = $('#editor');
  let db, assets, D = null, busy = 0, armed = null;
  const OPEN = S.mode === 'multi', MB = OPEN ? 25 : 32; // відкритий сайт на GitHub чи сторінка в Claude
  const clone = x => JSON.parse(JSON.stringify(x));
  const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const FIELDS = ['title', 'sub', 'text', 'quote', 'after', 'photos', 'items', 'hiddenSlots', 'touched', 'st', 'box', 'side'];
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
  const setEdit = on => { S.edit = on; if (OPEN) on ? sessionStorage.edit = '1' : delete sessionStorage.edit; document.body.classList.toggle('editing', on); $('#edittoggle').innerHTML = on ? 'Завершити редагування' : R.icon('pencil') + 'Редагувати сайт'; $('#ownerhint').textContent = on ? 'Редактор 4. Натисніть «Змінити», «Додати» або порожнє місце' : OPEN ? 'Ви увійшли як власниця' : 'Ви бачите це, бо сайт ваш'; draw(); };
  $('#edittoggle').onclick = () => setEdit(!S.edit);

  /* Форма */
  const row = (kind, i, inner) => `<li>${inner}<button type="button" class="rm" data-rm="${kind}|${i}" aria-label="Прибрати">${R.icon('x')}</button></li>`;
  const has = f => D.fields.includes(f);
  const COLORS = { '#4f1716': 'Бордовий', '#813b3d': 'Винний', '#653448': 'Шовковиця', '#493a36': 'Какао', '#443e26': 'Оливковий', '#656a32': 'Зелений', '#d5ada5': 'Рожевий', '#f8e3b4': 'Айворі', '#f5f0e8': 'Порцеляна', '#ffffff': 'Білий' };
  const lum = R.lum;
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  // Фон, на якому стоятиме текст
  const ground = k => { const s = R.section(D.key), own = k === 'cap' && R.col(D.v, 'm') || R.col(D.v, 'bg'); if (own && k !== 'link' && !(D.section && !['text', 'after'].includes(k)) && !(s.type === 'timeline' && k === 'date')) return own; if (s.type === 'hero') return '#4f1716'; if (k === 'link') return s.tone === 'olive' ? '#f8e3b4' : '#ffffff'; if (D.section) return { wine: '#4f1716', olive: '#443e26', sage: '#d9ddd2', rose: '#ecd6d0' }[s.tone] || '#f5f0e8'; if (s.type === 'chips') return '#d5ada5'; if (s.type === 'gallery' && s.tone === 'olive') return '#443e26'; return { wine: '#653448', olive: '#59522f' }[s.tone] || '#ffffff'; };
  const ALIGN = { left: ['Ліворуч', 'M3 5h18M3 10h11M3 15h18M3 20h11'], center: ['Посередині', 'M3 5h18M6.5 10h11M3 15h18M6.5 20h11'], right: ['Праворуч', 'M3 5h18M10 10h11M3 15h18M10 20h11'], justify: ['По ширині', 'M3 5h18M3 10h18M3 15h18M3 20h18'] };
  const aligns = k => R.section(D.key).type === 'chips' && !D.section ? '' : `<span class="aligns" role="group" aria-label="Вирівнювання">${Object.entries(ALIGN).filter(([a]) => a !== 'justify' || ['text', 'quote', 'after'].includes(k)).map(([a, [n, p]]) => `<button type="button" data-align="${a}" aria-label="${n}" title="${n}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg></button>`).join('')}</span>`;
  // Вибір кольору картки, рамки чи поля навколо фото
  const BOXC = { ...COLORS, '#ecd6d0': 'Світло-рожевий', '#d9ddd2': 'Шавлія' };
  const colorRow = (f, label) => `<div class="look crow" data-box="${f}"><button type="button" class="pick" data-pal aria-expanded="false"><span class="dot"></span>${label}<small></small></button><div class="swatches" hidden>${Object.entries(BOXC).map(([c, n]) => `<button type="button" data-color="${c}" aria-label="${n}" title="${n}" style="background:${c}"></button>`).join('')}<label class="own">Свій колір<input type="color" data-own value="${R.col(D.v, f) || '#f5f0e8'}"></label><button type="button" class="textbtn" data-reset>Як було</button></div></div>`;
  const setBox = (f, c) => { const b = D.v.box ||= {}; if (c) b[f] = c; else delete b[f]; preview(); };
  const choose = (k, label, opts) => `<label class="pos">${label}<select data-v="${k}">${opts.map(([v, l]) => `<option value="${v}"${(D.v[k] || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
  // Панель оформлення: одна й та сама для кожного текстового поля
  const bar = (k, name) => { const o = D.v.st?.[k] || {}, e = R.esc, opt = (v, l, cur) => `<option value="${v}"${String(cur || '') === v ? ' selected' : ''}>${l}</option>`;
    return `<div class="look" data-look="${k}" role="group" aria-label="Оформлення: ${e(name)}"><div class="lookbar"><select data-st="f" aria-label="Шрифт">${opt('', 'Шрифт', o.f)}${Object.entries(R.FONTS).map(([id, f]) => opt(id, e(f[0]), o.f)).join('')}</select><select data-st="s" aria-label="Розмір">${opt('', 'Розмір', o.s)}${[12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 40, 48, 56].map(n => opt(String(n), n, o.s)).join('')}</select><button type="button" data-tog="b" aria-label="Жирний"><b>Ж</b></button><button type="button" data-tog="i" aria-label="Курсив"><i>К</i></button>${aligns(k)}<button type="button" data-pal aria-label="Колір" aria-expanded="false"><span class="dot"></span>Колір</button></div>
    <div class="swatches" hidden>${Object.entries(COLORS).map(([c, n]) => `<button type="button" data-color="${c}" aria-label="${n}" title="${n}" style="background:${c}"></button>`).join('')}<label class="own">Свій колір<input type="color" data-st="c" value="${e(o.c || '#4f1716')}"></label><button type="button" class="textbtn" data-reset>Скинути все</button></div><p class="tip warn" role="status"></p></div>`; };
  const targets = k => k === 'cap' ? [...dlg.querySelectorAll('[data-cap]')] : k === 'link' ? [...dlg.querySelectorAll('[data-lab],#e-label')] : [$('#e-' + { category: 'cat' }[k]) || $('#e-' + k)].filter(Boolean);
  // Поле виглядає так, як текст буде на сторінці
  const preview = () => { paint(); looks(); };
  const looks = () => dlg.querySelectorAll('[data-look]').forEach(d => { const k = d.dataset.look, o = D.v.st?.[k] || {}, bg = ground(k), dark = R.isDark(bg);
    const base = dark ? 'color:#f5f0e8' : `color:${k === 'title' ? '#4f1716' : '#493a36'}`, strong = k === 'title' && !D.section || k === 'link';
    for (const x of targets(k)) x.style.cssText = `${base};${strong ? 'font-weight:600;' : ''}${k === 'title' && D.section || k === 'quote' || k === 'sub' ? 'font-family:Oranienbaum,serif;font-size:24px;' : ''}${R.css(o)};background-color:${bg}`;
    d.querySelector('.warn').textContent = o.c && contrast(o.c, bg) < (+o.s >= 24 ? 3 : 4.5) ? 'Цей колір погано читається на фоні. Краще вибрати контрастніший.' : '';
    d.querySelector('.dot').style.background = o.c || (dark ? '#f5f0e8' : '#4f1716');
    d.querySelector('[data-tog=b]').setAttribute('aria-pressed', o.b === '700'); d.querySelector('[data-tog=i]').setAttribute('aria-pressed', o.i === '1');
    d.querySelectorAll('[data-color]').forEach(b => b.setAttribute('aria-pressed', b.dataset.color === o.c)); d.querySelectorAll('[data-align]').forEach(b => b.setAttribute('aria-pressed', b.dataset.align === o.a)); });
  const paint = () => { dlg.querySelectorAll('[data-box]').forEach(d => { const c = R.col(D.v, d.dataset.box); d.querySelector('.dot').style.background = c || 'linear-gradient(135deg,#fff 46%,#813b3d 47% 53%,#fff 54%)'; d.querySelector('small').textContent = c ? BOXC[c] || c : 'як було'; d.querySelectorAll('[data-color]').forEach(b => b.setAttribute('aria-pressed', b.dataset.color === c)); });
    dlg.querySelectorAll('.stage').forEach(x => x.style.background = R.col(D.v, 'm') || R.col(D.v, 'bg') || '#fff'); };
  const setLook = (k, f, val) => { const st = D.v.st ||= {}, o = st[k] ||= {}; if (val) o[f] = val; else delete o[f]; if (f === 'a' && D.cats && (k === 'category' || k === 'date')) { const z = st[k === 'date' ? 'category' : 'date'] ||= {}; if (val) z.a = val; else delete z.a; } preview(); };
  // «Ж» і «К»: якщо виділено частину опису — лише її, інакше весь текст поля
  const toggle = (k, f) => {
    const x = targets(k)[0], a = x?.selectionStart, z = x?.selectionEnd;
    if (x?.tagName === 'TEXTAREA' && k !== 'quote' && a < z) { const m = f === 'b' ? '**' : '__', t = x.value, sel = t.slice(a, z), on = t.slice(a - 2, a) === m && t.slice(z, z + 2) === m;
      x.value = on ? t.slice(0, a - 2) + sel + t.slice(z + 2) : t.slice(0, a) + m + sel + m + t.slice(z); x.focus(); x.setSelectionRange(on ? a - 2 : a + 2, on ? z - 2 : z + 2); return; }
    const o = D.v.st?.[k] || {}; setLook(k, f, f === 'b' ? (o.b === '700' ? '400' : '700') : o.i === '1' ? '' : '1');
  };
  const FMT = { '': 'Як є, без обрізання', '16:9': '16:9, горизонтальне', '9:16': '9:16, вертикальне', '4:3': '4:3', '3:4': '3:4', '1:1': '1:1, квадрат' };
  const sizeText = n => n === 100 ? 'на всю ширину' : n > 50 ? `${n}% ширини, окремим рядком` : `${n}% ширини`;
  // Один рядок списку фото чи відео: зразок на «сторінці», формат, повзунець, підпис
  const mediaRow = (kind, x, i) => { const e = R.esc, n = R.sizeOf(x), video = kind === 'videos', hero = R.section(D.key).type === 'hero';
    return `<li class="mrow" data-media="${kind}|${i}">${hero ? R.img(x) : `<div class="stage"><div class="mock">${video ? `<div class="vid">${R.icon('play')}<span>${e(x.name || R.srcOf(x))}</span></div>` : R.img(x)}</div></div>
      <label>Формат<select data-m="fmt">${Object.entries(FMT).map(([v, l]) => `<option value="${v}"${(x.fmt || '') === v ? ' selected' : ''}>${video && !v ? 'Автоматично' : l}</option>`).join('')}</select></label>
      <label class="fit"${x.fmt ? '' : ' hidden'}><input type="checkbox" data-fit${x.fit === 'in' ? ' checked' : ''}>Показати ${video ? 'відео' : 'фото'} цілим, з полями по краях</label>
      <label>Розмір на комп’ютері: <output>${sizeText(n)}</output><input type="range" data-m="size" min="25" max="100" step="5" value="${n}"></label>`}
      ${D.one ? '' : `<input data-cap value="${e(x.caption)}" placeholder="Підпис до ${video ? 'відео' : 'фото'}" aria-label="Підпис">`}
      <button type="button" class="textbtn" data-rm="${kind}|${i}">Прибрати ${video ? 'відео' : 'фото'}</button></li>`; };
  const mock = () => dlg.querySelectorAll('[data-media]').forEach(li => { const [k, i] = li.dataset.media.split('|'), x = D.v[k][+i], m = li.querySelector('.mock'); if (!m) return;
    const q = R.ratioOf(x, k === 'videos') || (k === 'videos' ? 16 / 9 : 0); m.style.width = R.sizeOf(x) + '%'; m.style.aspectRatio = R.RATIO[x.fmt] || (k === 'videos' ? q : 'auto'); { const im = m.querySelector('img'); if (im) im.style.objectFit = x.fmt && x.fit === 'in' ? 'contain' : 'cover'; } li.querySelector('.fit').hidden = !x.fmt; li.querySelector('output').textContent = sizeText(R.sizeOf(x)); });
  const form = () => {
    const v = D.v, e = R.esc, type = R.section(D.key).type;
    D.framed = !D.section || ['text', 'after'].some(k => has(k) && (k === 'text' || v[k])); D.placed = has('photos') && type !== 'reviews'; D.sided = ['hero', 'split'].includes(type);
    const input = (k, label, id = k) => `<label for="e-${id}">${e(label)}</label><input id="e-${id}" value="${e(v[k])}">${bar(k, label)}`;
    const area = (k, label, rows) => `<label for="e-${k}">${e(label)}</label><textarea id="e-${k}" rows="${rows}">${e(v[k])}</textarea>${bar(k, label)}`;
    dlg.innerHTML = `<form method="dialog" id="edform"><header><h2>${e(D.head)}</h2><button type="button" data-close aria-label="Закрити">${R.icon('x')}</button></header><div class="edbody">
    ${has('title') ? input('title', D.titleLabel || 'Назва') : ''}
    ${has('sub') ? input('sub', 'Підзаголовок') : ''}
    ${D.cats ? `<label for="e-cat">Категорія</label><select id="e-cat">${D.cats.map(c => `<option${c === v.category ? ' selected' : ''}>${e(c)}</option>`).join('')}</select>${bar('category', 'Категорія')}` : ''}
    ${has('date') ? input('date', D.dateLabel || 'Дата (за бажанням)') : ''}
    ${has('text') ? area('text', D.textLabel || 'Опис', 7) + '<p class="tip">Щоб змінити лише кілька слів, виділіть їх і натисніть «Ж» або «К». Порожній рядок починає новий абзац, а «- » на початку рядка робить пункт списку.</p>' : ''}
    ${has('quote') ? area('quote', 'Цитата', 3) : ''}
    ${has('after') ? area('after', 'Текст під картками', 4) : ''}
    ${D.framed ? `<h3>Рамка, на якій стоїть текст</h3>${colorRow('bg', 'Колір картки')}${colorRow('line', 'Колір рамки')}` : ''}
    ${has('photos') ? `<h3>${D.one ? 'Фото розділу' : 'Фотографії'}</h3><ul class="edlist">${v.photos.map((p, i) => mediaRow('photos', p, i)).join('')}</ul><label class="btn ghost up">${R.icon('image')}${D.one && v.photos.length ? 'Замінити фото' : D.one ? 'Вибрати фото' : 'Додати фото'}<input type="file" id="u-photos" accept="image/*"${D.one ? '' : ' multiple'}></label>${D.one ? '' : '<p class="tip">На комп’ютері в рядку буде не більше двох фото або відео, на телефоні одне на всю ширину.</p>'}` : ''}
    ${has('videos') ? `<h3>Відео</h3><ul class="edlist">${v.videos.map((x, i) => mediaRow('videos', x, i)).join('')}</ul><div class="addrow"><input id="e-video" placeholder="Посилання на YouTube чи інше відео" aria-label="Посилання на відео" inputmode="url"><button type="button" class="btn ghost" data-addvideo>Додати</button></div><label class="btn ghost up">${R.icon('play')}Завантажити відео з пристрою<input type="file" id="u-videos" accept="video/*"></label><p class="tip">З пристрою можна додати відео до ${MB} МБ. Довші краще розмістити на YouTube і вставити посилання.</p>` : ''}
    ${D.placed && (v.photos.length || v.videos.length) ? `<h3>Розташування та поле навколо фото</h3>${D.one ? D.sided ? choose('side', 'Де стоїть текст', [['', 'Звичайне розташування'], ['left', 'Текст ліворуч, фото праворуч'], ['right', 'Текст праворуч, фото ліворуч']]) : '' : choose('pos', 'Де стоїть текст', [['', 'Звичайне розташування'], ['top', 'Над фото'], ['bottom', 'Під фото'], ['left', 'Збоку, ліворуч від фото'], ['right', 'Збоку, праворуч від фото']])}${colorRow('m', type === 'hero' ? 'Колір арки за фото' : 'Колір поля навколо фото')}` : ''}
    ${!D.one && D.placed && (v.photos.length || v.videos.length) ? `<h3>Підписи до фото й відео</h3>${bar('cap', 'Підписи')}${choose('capPos', 'Де стоїть підпис', [['', 'Під фото'], ['top', 'Над фото'], ['left', 'Збоку, ліворуч'], ['right', 'Збоку, праворуч']])}` : ''}
    ${has('files') ? `<h3>Документи</h3><ul class="edlist">${v.files.map((x, i) => row('files', i, `<span>${R.icon('file-text')} ${e(x.name)}</span>`)).join('')}</ul><label class="btn ghost up">${R.icon('file-text')}${OPEN ? 'Додати документ' : 'Додати PDF'}<input type="file" id="u-files" accept=".pdf${OPEN ? ',.doc,.docx,.ppt,.pptx,.xls,.xlsx' : ''}" multiple></label><p class="tip">${OPEN ? 'PDF, Word, PowerPoint або Excel до 25 МБ.' : 'Word і PowerPoint поки додавайте посиланням на Google Drive нижче.'}</p>` : ''}
    ${has('links') ? `<h3>Посилання</h3><ul class="edlist">${v.links.map((x, i) => row('links', i, `<div class="lnk"><small>${e(x.url)}</small><input data-lab="${i}" value="${e(x.label)}" placeholder="Напис на кнопці" aria-label="Напис на кнопці"></div>`)).join('')}</ul><div class="addrow"><input id="e-url" placeholder="https://…" aria-label="Адреса посилання" inputmode="url"><input id="e-label" placeholder="Напис на кнопці" aria-label="Напис на кнопці"><button type="button" class="btn ghost" data-addlink>Додати</button></div>${bar('link', 'Написи на кнопках')}` : ''}
    </div><footer><p id="e-status" role="status"></p><button type="button" class="btn ghost" data-close>Скасувати</button><button type="submit" class="btn">Зберегти</button></footer></form>`;
    preview(); mock();
  };
  const sync = () => { const v = D.v, g = id => $('#' + id); if (g('e-title')) v.title = g('e-title').value.trim(); for (const k of ['text', 'date', 'sub', 'quote', 'after']) if (g('e-' + k)) v[k] = g('e-' + k).value.trim(); if (g('e-cat')) v.category = g('e-cat').value; dlg.querySelectorAll('[data-cap]').forEach(i => { const [k, n] = i.closest('[data-media]').dataset.media.split('|'); v[k][+n].caption = i.value.trim(); }); dlg.querySelectorAll('[data-lab]').forEach(i => v.links[+i.dataset.lab].label = i.value.trim()); D.pend = ['e-video', 'e-url', 'e-label'].map(i => g(i)?.value || ''); };
  const redraw = () => { const y = $('.edbody')?.scrollTop || 0; form(); $('.edbody').scrollTop = y; ['e-video', 'e-url', 'e-label'].forEach((id, i) => { if ($('#' + id) && D.pend) $('#' + id).value = D.pend[i]; }); };
  const open = d => { D = d; for (const f of ['photos', 'videos', 'files', 'links']) D.v[f] ||= []; D.v.videos = D.v.videos.map(x => typeof x === 'string' ? { src: x } : x); form(); if (!dlg.open) dlg.showModal(); };

  const editItem = (key, it, isNew) => {
    const s = R.section(key), all = ['title', 'date', 'text', 'photos', 'videos', 'files', 'links'];
    const disc = s.type === 'catalog' && !it.parent, contact = s.type === 'contacts';
    open({ key, isNew, v: clone(it), head: contact ? it.title : isNew ? 'Новий матеріал' : 'Змінити матеріал', cats: disc ? null : s.cats,
      fields: contact ? ['title', 'text'] : s.type === 'chips' ? ['title'] : s.type === 'reviews' ? ['text', 'title', 'date', 'photos'] : disc ? ['title', 'text', 'links'] : all,
      titleLabel: disc || s.type === 'chips' ? 'Назва дисципліни' : s.type === 'reviews' ? 'Ім’я автора (за згодою)' : 'Назва',
      dateLabel: s.type === 'timeline' ? 'Рік або період' : s.type === 'reviews' ? 'Курс або група (за бажанням)' : '',
      textLabel: contact ? it.title : s.type === 'reviews' ? 'Текст відгуку' : 'Опис' });
  };
  const editTile = (key, id) => { const o = (R.section(key).items || []).find(x => x.id === id); open({ key, head: 'Картка розділу', v: { id, text: '', ...clone(o || {}), title: o?.title || R.page(id).name }, fields: ['title', 'text'], textLabel: 'Короткий опис (за бажанням)' }); };
  const editSection = key => { const s = R.section(key); open({ key, section: 1, one: 1, head: s.title, titleLabel: 'Заголовок', v: { title: s.title, sub: s.sub, quote: s.quote, after: s.after, text: s.text || '', st: clone(s.st || {}), box: clone(s.box || {}), side: s.side || '', photos: clone(s.photos || []) }, fields: ['tiles', 'news', 'chips', 'contacts'].includes(s.type) ? ['title'] : ['title', 'text', ...['sub', 'quote', 'after'].filter(k => k in s), ...(['hero', 'split', 'timeline'].includes(s.type) ? ['photos'] : [])], textLabel: 'Текст розділу' }); };

  // Зменшує фото з телефона до розумного розміру
  const shrink = async f => {
    if (/svg|gif/.test(f.type)) return f;
    let b; try { b = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { throw { own: 1, message: `Не вдалося прочитати «${f.name}». Збережіть фото як JPG або PNG.` }; }
    const k = Math.min(1, 1800 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .86)); return Object.assign(blob, { w: c.width, h: c.height });
  };
  dlg.addEventListener('change', async e => {
    const m = e.target.id.match(/^u-(\w+)$/); if (!m) return;
    const kind = m[1], files = [...e.target.files], st = () => $('#e-status'), mine = D; sync(); busy++;
    let err = '';
    for (const [i, f] of files.entries()) {
      if (st()) st().textContent = `Завантажую ${i + 1} з ${files.length}…`;
      try {
        if (kind !== 'photos' && f.size > MB * 1048576) throw { own: 1, message: `«${f.name}» більший за ${MB} МБ. ${kind === 'videos' ? 'Розмістіть його на YouTube і вставте посилання.' : 'Додайте його посиланням на Google Drive.'}` };
        const data = kind === 'photos' ? await shrink(f) : f, r = await assets.upload(data, f.name), src = OPEN ? r.url : '/_blob/' + r.id;
        if (D !== mine) { assets.delete(OPEN ? src : r.id).catch(() => {}); continue; }
        sync();
        if (kind === 'photos') { if (D.one) D.v.photos = []; D.v.photos.push({ src, caption: '', ...(data.w ? { w: data.w, h: data.h } : {}), ...(D.one ? {} : { size: 50 }) }); } else D.v[kind].push({ src, name: f.name });
      } catch (x) { err = x?.message || 'Не вдалося завантажити файл.'; }
    }
    busy--;
    if (D === mine) { sync(); redraw(); st().textContent = err || 'Завантажено. Натисніть «Зберегти».'; }
  });
  const https = u => { u = u.trim(); if (u && !/^\w+:/.test(u)) u = 'https://' + u; u = u.replace(/^http:/, 'https:'); return R.url(u) && /^https:/.test(u) ? u : ''; };
  const takePending = () => {
    const g = id => $('#' + id)?.value.trim() || ''; let bad = '';
    if (g('e-video')) { const u = https(g('e-video')); u ? D.v.videos.push({ src: u, size: 50 }) : bad = 'Перевірте посилання на відео.'; if (u) $('#e-video').value = ''; }
    if (g('e-url')) { const u = https(g('e-url')); u ? D.v.links.push({ url: u, label: g('e-label') }) : bad = 'Перевірте адресу посилання.'; if (u) $('#e-url').value = $('#e-label').value = ''; }
    return bad;
  };
  dlg.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    const k = t.closest('[data-look]')?.dataset.look;
    const f = t.closest('[data-box]')?.dataset.box;
    if (f && t.dataset.color) return setBox(f, t.dataset.color);
    if (f && 'reset' in t.dataset) return setBox(f, '');
    if (t.dataset.align) return setLook(k, 'a', D.v.st?.[k]?.a === t.dataset.align ? '' : t.dataset.align);
    if (t.dataset.color) return setLook(k, 'c', t.dataset.color);
    if (t.dataset.tog) return toggle(k, t.dataset.tog);
    if ('pal' in t.dataset) { const p = t.closest('.look').querySelector('.swatches'); p.hidden = !p.hidden; return t.setAttribute('aria-expanded', !p.hidden); }
    if ('reset' in t.dataset) { sync(); delete D.v.st?.[k]; return redraw(); }
    if ('close' in t.dataset) dlg.close();
    else if (t.dataset.rm) { sync(); const [k, i] = t.dataset.rm.split('|'); D.v[k].splice(+i, 1); redraw(); }
    else if ('addvideo' in t.dataset || 'addlink' in t.dataset) { const bad = takePending(); sync(); redraw(); $('#e-status').textContent = bad; }
  });
  dlg.addEventListener('input', e => { const { st, m, v: opt } = e.target.dataset; if (opt) D.v[opt] = e.target.value; if ('own' in e.target.dataset) setBox(e.target.closest('[data-box]').dataset.box, e.target.value); if ('fit' in e.target.dataset) { const [k, i] = e.target.closest('[data-media]').dataset.media.split('|'); D.v[k][+i].fit = e.target.checked ? 'in' : ''; mock(); } if (st) setLook(e.target.closest('[data-look]').dataset.look, st, e.target.value); if (m) { const [k, i] = e.target.closest('[data-media]').dataset.media.split('|'); D.v[k][+i][m] = m === 'size' ? +e.target.value : e.target.value; mock(); } });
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
        if (section) { if (v.title) s.title = v.title; s.st = v.st; s.box = v.box; s.side = v.side; for (const k of D.fields) if (['text', 'sub', 'quote', 'after'].includes(k)) s[k] = v[k]; if (['hero', 'split', 'timeline'].includes(type)) s.photos = v.photos; s.touched = true; return; }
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
