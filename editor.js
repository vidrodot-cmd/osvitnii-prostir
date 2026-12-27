/* РЕДАКТОР ДЛЯ ВЛАСНИЦІ. На відкритому сайті зберігає зміни через store-github.js, на сторінці в Claude — у її базі.
   Відвідувачі цих кнопок не бачать. */
{
  const $ = s => document.querySelector(s), S = R.S, dlg = $('#editor');
  let db, assets, D = null, busy = 0, armed = null;
  const OPEN = S.mode === 'multi', MB = OPEN ? 25 : 32; // відкритий сайт на GitHub чи сторінка в Claude
  const clone = x => JSON.parse(JSON.stringify(x));
  const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const FIELDS = ['title', 'sub', 'text', 'quote', 'after', 'photos', 'items', 'hiddenSlots', 'touched', 'st', 'box', 'side', 'rt', 'card', 'per', 'perMob', 'view', 'win', 'tabs', 'look', 'grid', 'mob', 'capPos'];
  const doc = key => db.doc('sections/' + key.replace('/', '--'));
  const apply = docs => {
    // Картинка, яку вже додано до розділу, що змінив місце, переходить у новий
    for (const p of SITE.pages) for (const x of p.sections) if (x.photosFrom && !x.photos?.length) { const old = docs.find(d => d.id === `${p.id}--${x.photosFrom}`)?.data().photos; if (old?.length) x.photos = clone(old).map(({ fmt, ...q }) => q); }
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
  const setEdit = on => { S.edit = on; if (OPEN) on ? sessionStorage.edit = '1' : delete sessionStorage.edit; document.body.classList.toggle('editing', on); $('#edittoggle').innerHTML = on ? 'Завершити редагування' : R.icon('pencil') + 'Редагувати сайт'; $('#ownerhint').textContent = on ? 'Редактор 18. Натисніть «Змінити», «Додати» або порожнє місце' : OPEN ? 'Ви увійшли як власниця' : 'Ви бачите це, бо сайт ваш'; draw(); };
  $('#edittoggle').onclick = () => setEdit(!S.edit);

  /* Форма */
  const row = (kind, i, inner) => `<li>${inner}<button type="button" class="rm" data-rm="${kind}|${i}" aria-label="Прибрати">${R.icon('x')}</button></li>`;
  const has = f => D.fields.includes(f);
  const COLORS = { '#4f1716': 'Бордовий', '#813b3d': 'Винний', '#653448': 'Шовковиця', '#493a36': 'Какао', '#443e26': 'Оливковий', '#656a32': 'Зелений', '#d5ada5': 'Рожевий', '#f8e3b4': 'Айворі', '#f5f0e8': 'Порцеляна', '#ffffff': 'Білий' };
  const lum = R.lum;
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  // Фон, на якому стоятиме текст
  const secBg = s => s.type === 'hero' ? '#4f1716' : { wine: '#4f1716', olive: '#443e26', sage: '#d9ddd2', rose: '#ecd6d0' }[s.tone] || '#f5f0e8';
  const ground = k => {
    const s = R.section(D.key), clear = !D.section && ['none', 'photo'].includes(D.v.look || (R.PER.includes(s.type) ? s.look : '')), own = k === 'cap' && R.col(D.v, 'm') || !clear && R.col(D.v, 'bg');
    if (k === 'link' && D.disc) return own && R.isDark(own) ? '#f8e3b4' : '#813b3d';
    if (own && k !== 'link' && !(D.section && !['text', 'after'].includes(k)) && !(s.type === 'timeline' && k === 'date')) return own;
    if (s.type === 'hero') return '#4f1716'; if (k === 'link') return s.tone === 'olive' ? '#f8e3b4' : '#ffffff'; if (D.section || clear) return secBg(s);
    if (s.type === 'chips') return '#d5ada5'; if (s.type === 'gallery' && s.tone === 'olive') return '#443e26'; return { wine: '#653448', olive: '#59522f' }[s.tone] || '#ffffff'; };
  const ALIGN = { left: ['Ліворуч', 'M3 5h18M3 10h11M3 15h18M3 20h11'], center: ['Посередині', 'M3 5h18M6.5 10h11M3 15h18M6.5 20h11'], right: ['Праворуч', 'M3 5h18M10 10h11M3 15h18M10 20h11'], justify: ['По ширині', 'M3 5h18M3 10h18M3 15h18M3 20h18'] };
  const aligns = k => R.section(D.key).type === 'chips' && !D.section ? '' : `<span class="aligns" role="group" aria-label="Вирівнювання">${Object.entries(ALIGN).filter(([a]) => a !== 'justify' || ['text', 'quote', 'after'].includes(k)).map(([a, [n, p]]) => `<button type="button" data-align="${a}" aria-label="${n}" title="${n}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg></button>`).join('')}</span>`;
  // Вибір кольору картки, рамки чи поля навколо фото
  const BOXC = { ...COLORS, '#ecd6d0': 'Світло-рожевий', '#d9ddd2': 'Шавлія' };
  /* «Найкращий вибір»: до п'яти кольорів, що читаються на цьому фоні й пасують до сайту.
     Читабельність рахується за контрастом WCAG: від 4.5 для звичайного тексту, від 7 — чудово */
  const POOL = { ...COLORS, '#ecd6d0': 'Світло-рожевий', '#d9ddd2': 'Шавлія', '#2e0d0c': 'Темне вино', '#5c2a2c': 'Гранат', '#a3482f': 'Теракота', '#8a4b16': 'Карамель', '#6b4a12': 'Темна гірчиця', '#d99a2b': 'Бурштин', '#f2c66d': 'Мед', '#fbe9c6': 'Вершки', '#f3d9d3': 'Пудра', '#fbeeea': 'Ніжно-рожевий', '#4a2440': 'Слива', '#e4d3e0': 'Бузковий', '#2b2a1a': 'Темна олива', '#2f4a2f': 'Лісовий', '#dfe6c8': 'Липовий', '#1f4a4d': 'Морська глибина', '#cfe3e0': 'М’ятний', '#22304f': 'Нічне небо', '#d3deec': 'Ранкове небо', '#2a211f': 'Чорна кава', '#e6d8c5': 'Пісок', '#fffdf9': 'Папір' };
  const far = (a, b) => { const [p, q] = [a, b].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))), m = (p[0] + q[0]) / 2; return Math.sqrt((2 + m / 256) * (p[0] - q[0]) ** 2 + 4 * (p[1] - q[1]) ** 2 + (2 + (255 - m) / 256) * (p[2] - q[2]) ** 2); };
  const harmony = (a, b) => { const [p, q] = [toHsv(a), toHsv(b)]; if (p.s < .12 || q.s < .12) return .2; const d = Math.abs((p.h - q.h + 540) % 360 - 180); return d < 35 ? .4 : d > 145 ? .25 : d > 55 ? -.15 : .1; };
  const rate = n => n >= 7 ? 'читається чудово' : n >= 4.5 ? 'читається добре' : n >= 3 ? 'лише для великого тексту' : 'читається погано';
  // Кольори, які власниця вже вибрала для тексту матеріалу: фон має пасувати до них усіх
  const textColors = () => { const v = D.v; return [...new Set([...['title', 'text', 'category', 'date', ...(D.section ? ['after'] : [])].map(k => v.st?.[k]?.c), ...Object.values(v.rt || {}).flatMap(x => (x.r || []).map(y => y[2]?.c))].filter(Boolean))]; };
  const autoText = bg => R.isDark(bg) ? '#f5f0e8' : '#493a36';
  const best = (kind, bg) => {
    const custom = kind === 'bg' ? textColors() : kind === 'm' && D.v.st?.cap?.c ? [D.v.st.cap.c] : [], read = c => kind === 'text' ? contrast(c, bg) : kind === 'line' ? contrast(c, bg) : Math.min(...(custom.length ? custom : [autoText(c)]).map(t => contrast(t, c)));
    const all = Object.entries(POOL).map(([c, name]) => { const n = read(c); return { c, name, n, score: (kind === 'line' ? (n >= 3 ? 1 : n / 3) : Math.min(n, 9) / 9 + (n >= 7 ? .3 : 0)) + harmony(c, bg) + (c in COLORS ? .3 : 0) }; }).filter(x => far(x.c, bg) > 25).sort((a, b) => b.score - a.score);
    const out = [], take = (min, gap) => { for (const x of all) if (out.length < 5 && x.n >= min && !out.includes(x) && out.every(y => far(x.c, y.c) > gap)) out.push(x); };
    if (kind === 'line') { take(1.5, 110); take(1.2, 50); } else { take(4.5, 130); take(4.5, 60); if (out.length < 3) take(4.5, 15); if (out.length < 3) for (const c of ['#000000', '#ffffff']) if (!out.some(x => x.c === c) && read(c) >= 4.5) out.push({ c, name: c === '#000000' ? 'Чорний' : 'Білий', n: read(c) }); if (out.length < 3) take(3, 15); }
    return { list: out.slice(0, 5), custom }; };
  const showBest = d => { const x = d.querySelector('[data-best]'); if (!x) return; const f = d.dataset.box, k = d.dataset.look, slot = !f && d.dataset.slot || 'c', kind = f === 'oc' || slot !== 'c' ? 'line' : f || 'text', bg = slot === 'oc' ? textOn(k) : f ? f === 'bg' ? secBg(R.section(D.key)) : R.col(D.v, 'bg') || ground('text') : ground(k), now = f ? R.col(D.v, f) : current(k)[slot], sig = [kind, slot, f, bg, now, ...(f ? textColors() : []), D.v.st?.cap?.c].join(); if (x.sig === sig) return; x.sig = sig;
    const { list, custom } = best(kind, bg), n = now && (f === 'bg' || f === 'm' ? Math.min(...(custom.length ? custom : [autoText(now)]).map(t => contrast(t, now))) : contrast(now, bg));
    const why = slot === 'oc' ? 'Кольори, на тлі яких добре видно краї літер.' : slot === 'uc' ? 'Лінії, помітні на цьому фоні.' : f === 'oc' ? 'Візерунки, помітні на цій вкладці.' : { text: `Фон під текстом ${R.isDark(bg) ? 'темний' : lum(bg) > .6 ? 'світлий' : 'середній'}. Ці кольори на ньому добре видно, і вони пасують до сайту.`, bg: custom.length ? 'Фони, на яких добре видно вибраний вами колір тексту.' : 'Фони, що пасують до сайту. Колір тексту на них підлаштується сам.', line: 'Рамки, які помітні на цій картці й пасують до сайту.', m: 'Кольори навколо фото, що пасують до картки й сайту.' }[kind];
    const look = c => kind === 'text' ? `background:${bg};color:${c}` : kind === 'line' ? `background:${bg};color:${autoText(bg)};box-shadow:inset 0 0 0 4px ${c}` : `background:${c};color:${custom[0] || autoText(c)}`;
    x.innerHTML = `<h4>Найкращий вибір</h4><p class="tip">${why}</p>${list.length ? `<div class="bests">${list.map(({ c, name, n }, i) => `<button type="button" data-take-best="${c}" aria-pressed="${c === now}" aria-label="${name}${kind === 'line' ? '' : ', ' + rate(n)}"><b style="${look(c)}">Абв</b><span>${name}<small>${kind === 'line' ? '' : rate(n)}</small></span></button>`).join('')}</div>` : '<p class="tip">Для вибраних кольорів тексту немає спільного фону. Змініть колір одного з текстів.</p>'}${now && kind !== 'line' ? `<p class="verdict ${n >= 4.5 ? 'ok' : 'no'}"><i style="background:${now}"></i>Зараз: ${rate(n)}</p>` : ''}`; };
  // Готові палітри за відтінками та за темами, по 16 і по 8 кольорів
  const SETS = {
    'Яскраві': 'e53935 ff4081 d500f9 7c4dff 3d5afe 1e88e5 00b8d4 00bfa5 43a047 76ff03 c6ff00 ffea00 ffc400 ff9100 ff5722 ff1744',
    'Теплі': '5c0011 8b0000 b71c1c d32f2f e64a19 f4511e fb8c00 ffa726 ffca28 f2b705 d4a017 b8860b a47551 c0573a ffbf69 ffe0b2',
    'Сині та бірюзові': '071a52 0d47a1 1565c0 1976d2 42a5f5 64b5f6 90caf9 e3f2fd 00363a 006064 00838f 00acc1 26c6da 80deea b2ebf2 e0f7fa',
    'Зелені': '0b3d1e 1b5e20 2e7d32 388e3c 66bb6a 9ccc65 c5e1a5 e8f5e9 00332c 004d40 00796b 26a69a 606c38 808000 a3b18a dfe8c9',
    'Рожеві та фіолетові': '880e4f ad1457 d81b60 ec407a ff80ab f8bbd0 fce4ec 9b1d54 2a0a4a 4a148c 6a1b9a 8e24aa ab47bc ce93d8 c3b1e1 f3e5f5',
    'Пастельні': 'ffadad ffcad4 ffd6a5 ffe8b8 fdffb6 e2f0cb caffbf b5ead7 9bf6ff bde0fe a0c4ff c7ceea bdb2ff e0bbe4 ffc6ff f7ede2',
    'Темні й нейтральні': '000000 212121 424242 616161 8d8d8d bdbdbd e0e0e0 fafafa 0b1f3a 263238 455a64 90a4ae 2e1a12 4e342e 8d6e63 d7ccc8' };
  const THEMES = {
    'Осінь': '5a1e0e 9c3d10 c8641b e39b2d f3cf7a 7a6a1f 4b4a20 f6e7cf',
    'Зима': '14263f 2f4f75 5f86ab a9c6dc dcebf4 f7fbfd 6e7f8d 8c1f2f',
    'Весна': '3f6b35 7fae5a c6dd9b f7d6df ee9fb5 c95f83 fff3c4 fbfaf2',
    'Літо': '0f6e78 22a6a1 8fd8cf ffe27a ffb347 f2705a c43d4b fff7e3',
    'Море': '0a2a3c 0f4c5c 2c7a8c 6fb3bf bfe0e2 f4ead5 e0c08f d9694a',
    'Ліс': '1d2b1a 34492b 58713f 8ea36a cbd6ad efe9d6 7a5230 3d2817',
    'Захід сонця': '2b1b3d 5b2a56 97345c d5505a f0835b f9b875 fde3b0 fff4e4',
    'Кава й шоколад': '21120d 3f241a 6a4029 97663f c49a6c e3c9a6 f4e8d8 fffaf2',
    'Квітник': '5b1236 a22c5e dd6f98 f5bfd0 fdeaf0 57713f a8bd84 f6cf65',
    'Лаванда': '2d2147 54407d 8670b0 b7a6d6 e2d9f0 f8f5fc 7d8f69 d7c49a',
    'Ягоди': '2f0a1c 6a1235 a11d47 cf4468 eb9aab fbe1e4 3b2a5a 5f7a3e',
    'Вінтаж': '4a3b32 7b5e4b a88467 cdb193 eadcc6 6c7a6b 9b4a3f d2a24c',
    'Класика та ділові': '101828 1f3354 3d5a80 7c93ab cbd5e0 f3f5f7 8a6d3b 7a1f2b',
    'Шкільна дошка': '16302a 23493f 3f6f61 f5f3ea f6df7e f2a7a0 9fd0c7 5a4632',
    'Україна': '003d82 0057b7 4a90d9 cfe3f7 ffd700 ffe768 b3202a 1f1f1f',
    'Космос': '0b0d21 1b1f4b 3a2f7d 6b4fc0 b08cf0 e8dcff 2fb8c9 ffcf5c' };
  for (const n in SETS) SETS[n] = Object.fromEntries(SETS[n].split(' ').map((c, i) => ['#' + c, `${n}, ${i + 1}`]));
  for (const n in THEMES) THEMES[n] = Object.fromEntries(THEMES[n].split(' ').map((c, i) => ['#' + c, `${n}, ${i + 1}`]));
  const sets = box => { const own = box ? BOXC : COLORS, known = new Set([own, POOL, ...Object.values(SETS), ...Object.values(THEMES)].flatMap(Object.keys)), mine = [...new Set([...JSON.stringify(S.site).matchAll(/"(?:c|bg|line|m|oc|uc)":"(#[0-9a-f]{6})"/g)].map(m => m[1]))].filter(c => !known.has(c)).slice(-15);
    return { ...(mine.length ? { 'Мої кольори': Object.fromEntries(mine.map(c => [c, c])) } : {}), 'Палітра сайту': own, ...THEMES, ...SETS }; };
  // Панель вибору кольору: палітри, колірне коло, яскравість, код і піпетка
  const picker = p => { const box = !!p.closest('[data-box]'), all = sets(box), names = Object.keys(all);
    p.innerHTML = `<div class="best" data-best></div><div class="picks"><button type="button" data-page>${R.icon('image')}Піпетка зі сторінки</button><label class="shot">З іншого фото<input type="file" accept="image/*" data-shot></label></div>
      <div class="shotbox" hidden><p class="tip">Торкніться місця на фото, щоб узяти його колір.</p><canvas data-shotc></canvas></div>
      <div class="kinds" role="group" aria-label="Які палітри показати">${[['', 'Усі палітри'], ['t', 'За темою'], ['h', 'За відтінком']].map(([k, l], i) => `<button type="button" data-kind="${k}" aria-pressed="${!i}">${l}</button>`).join('')}</div>
      <div class="sets" tabindex="0" role="group" aria-label="Готові палітри">${names.map(n => `<section data-of="${n in THEMES ? 't' : n in SETS ? 'h' : ''}"><h4>${n}</h4><div class="set">${Object.entries(all[n]).map(([c, l]) => `<button type="button" data-color="${c}" aria-label="${l}" title="${l}" style="background:${c}"></button>`).join('')}</div></section>`).join('')}</div>
      <div class="wheelrow"><div class="wheel" data-wheel><i class="dark"></i><i class="knob"></i></div><div class="wheelside"><label>Яскравість<input type="range" min="0" max="100" value="90" data-val aria-label="Яскравість"></label><label>Насиченість: <output data-o="sat"></output><input type="range" min="0" max="100" value="80" data-sat aria-label="Насиченість"></label><label>Код кольору<input data-hex maxlength="7" placeholder="#e53935" autocomplete="off" spellcheck="false"></label></div></div>
      <p class="tintlab">Від блідого до насиченого</p><div class="tints" role="group" aria-label="Від блідого до насиченого">${[0, 15, 30, 50, 70, 85, 100].map(n => `<button type="button" data-tint="${n}" data-color="" aria-label="Насиченість ${n}%" title="Насиченість ${n}%"></button>`).join('')}</div>
      <button type="button" class="textbtn" data-reset>${box ? 'Як було' : 'Скинути все'}</button>`; p.hsv = { h: 0, s: .8, v: .9 }; };
  const toHex = ({ h, s: q, v }) => '#' + [5, 3, 1].map(n => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * q * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
  const toHsv = c => { const [x, y, z] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), v = Math.max(x, y, z), d = v - Math.min(x, y, z), h = !d ? 0 : v === x ? ((y - z) / d + 6) % 6 : v === y ? (z - x) / d + 2 : (x - y) / d + 4; return { h: h * 60, s: v ? d / v : 0, v }; };
  // Насиченість змінюється так, щоб світлість кольору лишалася тією самою (модель HSL)
  const satOf = ({ s: q, v }) => { const l = v * (1 - q / 2), m = Math.min(l, 1 - l); return m < .001 ? 0 : Math.min(1, (v - l) / m); };
  const withSat = (c, n) => { const l = Math.min(.95, Math.max(.05, c.v * (1 - c.s / 2))), v = l + n * Math.min(l, 1 - l); return { h: c.h, s: v ? 2 * (1 - l / v) : 0, v }; };
  const showWheel = p => { const { h, s: q, v } = p.hsv, a = h * Math.PI / 180, w = p.querySelector('[data-wheel]'); w.querySelector('.dark').style.opacity = (1 - v) * .6; const kn = w.querySelector('.knob'); kn.style.left = 50 + 50 * q * Math.sin(a) + '%'; kn.style.top = 50 - 50 * q * Math.cos(a) + '%'; kn.style.background = toHex(p.hsv);
    const r = p.querySelector('[data-val]'); if (document.activeElement !== r) r.value = Math.round(v * 100); const x = p.querySelector('[data-hex]'); if (document.activeElement !== x) x.value = p.shown || '';
    const n = Math.round(satOf(p.hsv) * 100), sr = p.querySelector('[data-sat]'); if (document.activeElement !== sr) sr.value = n; p.querySelector('[data-o=sat]').textContent = `${n}%`; p.querySelectorAll('[data-tint]').forEach(b => { const c = toHex(withSat(p.hsv, b.dataset.tint / 100)); b.dataset.color = c; b.style.background = c; }); };
  const syncWheel = (d, c, start) => { const p = d.querySelector('.swatches'); if (!p?.hsv) return; c = /^#[0-9a-f]{6}$/i.test(c || '') ? c.toLowerCase() : ''; p.shown = c; if (c && toHex(p.hsv) !== c) { const n = toHsv(c); if (!n.s || !n.v) n.h = p.hsv.h; p.hsv = n; p.lit = false; } else if (!c && start && p.start !== start) { p.start = start; const n = toHsv(start); if (!n.s) n.h = 5; p.hsv = n; p.lit = false; } if (c) p.start = ''; showWheel(p); };
  // Список шрифтів: кожен показано ним самим, файл шрифту вантажиться, коли рядок видно
  const FGROUPS = {'Рукописні': ['caveat', 'marckscript', 'badscript', 'pacifico', 'greatvibes', 'comforter', 'shantellsans', 'pangolin', 'neucha', 'amaticsc', 'balsamiqsans', 'kurale'], 'Незвичайні': ['lobster', 'pattaya', 'ruslandisplay', 'monomakh', 'oi', 'kablammo', 'rubikbubbles', 'rubikwetpaint', 'rubikpuddles', 'rubikgemstones', 'rubikvinyl', 'rubikmaze', 'pressstart2p', 'climatecrisis', 'underdog', 'kellyslab'], 'Для заголовків': ['unbounded', 'delagothicone', 'russoone', 'yesevaone', 'rubikmonoone', 'stalinistone', 'seymourone', 'daysone', 'tektur', 'oswald', 'yanonekaffeesatz', 'poiretone', 'handjet'], 'Класичні': ['oran', 'play', 'lora', 'times', 'georgia', 'prata', 'forum', 'cormorantgaramond', 'cormorantunicase', 'philosopher', 'alice', 'merriweather', 'ptserif', 'oldstandardtt', 'vollkorn', 'gabriela', 'bonanova'], 'Сучасні': ['golos', 'mont', 'roboto', 'comf', 'arial', 'montserratalternates', 'opensans', 'nunito', 'raleway', 'manrope', 'jura', 'exo2', 'tenorsans', 'marmelad', 'geologica', 'playsans', 'ubuntu']};
  const fillFonts = x => { x.innerHTML = `<button type="button" data-font="">Звичайний шрифт сайту</button>` + Object.entries(FGROUPS).map(([g, ids]) => `<h4>${g}</h4>${ids.map(id => `<button type="button" data-font="${id}"><span>Освітній простір, їжак і ґанок</span><small>${R.esc(R.FONTS[id][0])}</small></button>`).join('')}`).join('');
    const io = new IntersectionObserver(q => q.forEach(e => { if (e.isIntersecting) { e.target.querySelector('span').style.cssText = R.css({ f: e.target.dataset.font }); io.unobserve(e.target); } }), { root: x, rootMargin: '120px' }); x.querySelectorAll('[data-font]:not([data-font=""])').forEach(b => io.observe(b)); };

  /* Піпетка зі сторінки: вікно редагування ховається, власниця торкається фото чи фону, бере колір і повертається */
  let picking = null;
  const pixels = async el => { // малюнок елемента такий, як на екрані
    const b = el.getBoundingClientRect(), video = el.tagName === 'VIDEO', src = video ? el : await fetch(el.currentSrc || el.src, { cache: 'reload' }).then(x => x.blob()).then(createImageBitmap).catch(() => el);
    const w = video ? el.videoWidth : src.width || el.naturalWidth, h = video ? el.videoHeight : src.height || el.naturalHeight, st = getComputedStyle(el), c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1);
    c.width = Math.max(1, Math.round(b.width * d)); c.height = Math.max(1, Math.round(b.height * d));
    const fit = st.objectFit === 'cover' ? Math.max(c.width / w, c.height / h) : st.objectFit === 'contain' || video ? Math.min(c.width / w, c.height / h) : 0, dw = fit ? w * fit : c.width, dh = fit ? h * fit : c.height, pos = st.objectPosition.split(' ').map(x => /%/.test(x) ? parseFloat(x) / 100 : .5);
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, (c.width - dw) * pos[0], (c.height - dh) * (pos[1] ?? .5), dw, dh); return { x, c, d }; };
  const rgb = v => { const m = (v || '').match(/rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?/); return m && +(m[4] ?? 1) > .5 ? '#' + [1, 2, 3].map(i => Math.round(m[i]).toString(16).padStart(2, '0')).join('') : ''; };
  const pickOnPage = btn => {
    live(); const scroll = $('.edbody').scrollTop, bar = document.createElement('div'), y = window.scrollY; bar.id = 'pickbar';
    bar.innerHTML = '<p role="status">Прокрутіть сторінку й торкніться фото, відео або будь-якого місця</p><div class="found"></div><button type="button" class="btn ghost" data-stop>Скасувати</button>';
    const done = c => { removeEventListener('click', tap, true); document.body.classList.remove('picking'); bar.remove(); window.scrollTo({ top: y, behavior: 'instant' }); dlg.showModal(); picking = null; $('.edbody').scrollTop = scroll; if (c && btn.isConnected) useColor(btn, c); preview(); glow(); };
    const show = (list, loupe) => { const f = bar.querySelector('.found'); f.replaceChildren(); if (loupe) f.append(loupe); for (const [c, l] of list) { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn take'; x.dataset.take = c; x.innerHTML = `<span class="dot" style="background:${c}"></span>${l}`; f.append(x); } bar.querySelector('p').textContent = loupe ? 'Можна уточнити: торкніться точки на збільшеному фото' : 'Візьміть колір або торкніться іншого місця'; };
    const at = (p, px, py) => { const q = p.x.getImageData(Math.min(p.c.width - 1, Math.max(0, px)), Math.min(p.c.height - 1, Math.max(0, py)), 1, 1).data; return '#' + [q[0], q[1], q[2]].map(v => v.toString(16).padStart(2, '0')).join(''); };
    const tap = async e => {
      e.preventDefault(); e.stopImmediatePropagation(); const t = e.target;
      if (bar.contains(t)) { if (t.closest('[data-stop]')) return done(); const k = t.closest('[data-take]'); if (k) return done(k.dataset.take); if (t.tagName === 'CANVAS') t.refine(e); return; }
      const under = document.elementsFromPoint(e.clientX, e.clientY).filter(x => !bar.contains(x)), pic = under.find(x => /^(IMG|VIDEO)$/.test(x.tagName));
      if (pic) try { const p = await pixels(pic); if (!picking) return; const b = pic.getBoundingClientRect(); let px = Math.round((e.clientX - b.left) * p.d), py = Math.round((e.clientY - b.top) * p.d);
        const N = 21, z = document.createElement('canvas'); z.width = z.height = N * 6; const draw = () => { const x = z.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#fff'; x.fillRect(0, 0, z.width, z.height); x.drawImage(p.c, px - 10, py - 10, N, N, 0, 0, z.width, z.height); x.lineWidth = 2; x.strokeStyle = '#000'; x.strokeRect(59, 59, 8, 8); x.strokeStyle = '#fff'; x.strokeRect(57, 57, 12, 12); show([[at(p, px, py), 'Взяти цей колір']], z); };
        z.refine = v => { const q = z.getBoundingClientRect(); px += Math.floor((v.clientX - q.left) / q.width * N) - 10; py += Math.floor((v.clientY - q.top) / q.height * N) - 10; draw(); }; return draw(); } catch { return void (bar.querySelector('p').textContent = 'З цього фото не вдалося взяти колір. Спробуйте «З іншого фото».'); }
      const list = []; for (const x of under) { const s = getComputedStyle(x), c = rgb(s.backgroundColor) || (/gradient/.test(s.backgroundImage) ? rgb(s.backgroundImage) : ''); if (c) { list.push([c, 'Колір фону']); break; } }
      if (under[0] && [...under[0].childNodes].some(x => x.nodeType === 3 && x.data.trim())) { const c = rgb(getComputedStyle(under[0]).color); if (c) list.push([c, 'Колір тексту']); }
      if (list.length) show(list); };
    picking = bar; dlg.close(); document.body.classList.add('picking'); document.body.append(bar); addEventListener('click', tap, true); };
  document.addEventListener('keydown', e => { if (picking && e.key === 'Escape') { e.preventDefault(); setTimeout(() => picking?.querySelector('[data-stop]').click(), 30); } });
  // Застосовує колір до виділеного тексту, поля або рамки
  const useColor = (el, c) => { const d = el.closest('.look'); if (d.dataset.box) return setBox(d.dataset.box, c); const k = d.dataset.look, f = d.dataset.slot || 'c'; if (f !== 'c' && !on(current(k)[f[1] === 'c' ? f[0] : f])) setLook(k, f[0], '1'); setLook(k, f, c); };
  // Підкреслення (u, колір uc), окантовка (o, колір oc) і вигляд літер (t)
  const on = v => v && v !== '0' ? v : '';
  const textOn = k => current(k).c || (R.isDark(ground(k)) ? '#f5f0e8' : k === 'title' ? '#4f1716' : '#493a36');
  const setFx = (k, f, val) => { const base = D.v.st?.[k] || {}; if (f === 'o' && on(val) && !current(k).oc) setLook(k, 'oc', R.isDark(textOn(k)) ? '#f2c66d' : '#4f1716'); live(); setLook(k, f, !val && f !== 'u' && sels[k] && base[f] ? '0' : val); };
  const colorRow = (f, label) => `<div class="look crow" data-box="${f}"><button type="button" class="pick" data-pal aria-expanded="false"><span class="dot"></span>${label}<small></small></button><div class="swatches" hidden></div></div>`;
  const FRN = { '': 'Як було', thin: 'Тонка', solid: 'Звичайна', thick: 'Товста', double: 'Подвійна', inner: 'Лінія всередині', dashed: 'Штрихи', dotted: 'Крапочки', left: 'Смуга зліва', top: 'Смуга зверху', hard: 'Чітка тінь', soft: 'М’яка тінь' };
  const ORN = { '': 'Без візерунка', c1: 'Вензелі в кутах', c2: 'Гілочки в кутах', c3: 'Ар-деко', c4: 'Крапочки в кутах', b1: 'Вензель зверху й знизу', b2: 'Намистинки', b3: 'Мереживо', b4: 'Вишивка', dots: 'Крапочки', peas: 'Горошок', flowers: 'Квіти', leaves: 'Листочки', stars: 'Зірочки', waves: 'Хвильки', diag: 'Навскоси', grid: 'Клітинка', lines: 'Лінійка' };
  const RDS = [['', 'Звичайні'], ['0', 'Прямі'], ['1', 'Округлі'], ['2', 'Дуже округлі'], ['3', 'Листок'], ['4', 'Листок навпаки']];
  const decorUI = () => { const b = D.v.box || {}, btn = (a, list, now, cls) => `<div class="lays" role="group" aria-label="${a === 'fr' ? 'Вид рамки' : 'Візерунок'}">${Object.entries(list).map(([k, n]) => `<button type="button" data-${a}="${k}" aria-pressed="${(now || '') === k}"><span class="mdec ${k ? cls(k) : ''}"></span>${n}</button>`).join('')}</div>`;
    const fold = (id, name, inner) => `<details class="fold" data-fold="${id}"${D.folds?.[id] ? ' open' : ''}><summary>${name}<small></small></summary>${inner}</details>`;
    return `${colorRow('line', 'Колір рамки')}<label class="pos">Кути вкладки<select data-rd>${RDS.map(([v, l]) => `<option value="${v}"${(b.rd || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      ${fold('fr', 'Вид рамки', btn('fr', FRN, b.fr, k => `dec fr fr-${k}`))}
      ${fold('or', 'Вензелі та візерунки', `${btn('or', ORN, b.or, k => `dec orn or-${k}${/^[cb]\d/.test(k) ? ` or${k[0]}` : ''}`)}${colorRow('oc', 'Колір візерунка')}<div class="cardsize"><label>Помітність візерунка: <output data-o="os"></output><input type="range" data-os min="5" max="100" step="5" value="${R.strength(b)}"></label></div>`)}
      <p class="tip">Так виглядатиме вкладка:</p><div class="decpre"></div>${cleared() ? '<p class="tip warn">Зараз для цієї вкладки вибрано «Без полів», тому рамки й візерунка на сторінці не видно. Виберіть нижче «Звичайні» поля.</p>' : ''}`; };
  const cleared = () => { const s = R.section(D.key); return !D.section && ['none', 'photo'].includes(D.v.look || (R.PER.includes(s.type) ? s.look : '')); };
  // Зразок вкладки зі справжніми назвою та текстом
  const sample = (box, st, n) => { const v = D.v, t = R.plain(v.text || v.after || '').slice(0, n), x = { box, look: 'card' }, own = D.section ? '' : R.plain(ed('title') ? readRich(ed('title')).text : v.title || ''); return `<span class="card${R.boxCls(x)}"${R.boxSty(x)}>${D.section ? '' : `<b style="${R.esc(R.css({ ...st?.title, s: '' }))}">${R.esc(own || 'Назва матеріалу')}</b>`}<span style="${R.esc(R.css({ ...st?.text, s: '' }))}">${R.esc(t ? t + (t.length === n ? '…' : '') : 'Тут буде ваш текст.')}</span></span>`; };
  const showDecor = () => { const x = dlg.querySelector('.decpre'); if (!x) return; const b = D.v.box || {}; x.style.background = secBg(R.section(D.key)); x.innerHTML = sample(b, D.v.st, 160); dlg.querySelector('[data-o=os]').textContent = `${R.strength(b)}%`;
    for (const a of ['fr', 'or']) dlg.querySelectorAll(`[data-${a}]`).forEach(q => q.setAttribute('aria-pressed', q.dataset[a] === (b[a] || ''))); dlg.querySelectorAll('[data-fold]').forEach(f => f.querySelector('small').textContent = f.dataset.fold === 'fr' ? FRN[b.fr || ''].toLowerCase() : ORN[b.or || ''].toLowerCase()); };
  /* «Підібрати оформлення»: правила замість зовнішнього сервісу. Враховує фон розділу, кольори цієї сторінки, тему й довжину тексту та колір фото */
  const photoHue = async () => { const el = dlg.querySelector('[data-media^="photos"] img'); if (!el) return null;
    try { const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 40; x.drawImage(await fetch(el.currentSrc || el.src).then(r => r.blob()).then(createImageBitmap), 0, 0, 40, 40); const q = x.getImageData(0, 0, 40, 40).data, bins = Array(24).fill(0);
      for (let i = 0; i < q.length; i += 4) { const h = toHsv('#' + [q[i], q[i + 1], q[i + 2]].map(n => n.toString(16).padStart(2, '0')).join('')); if (h.s > .2 && h.v > .2) bins[Math.floor(h.h / 15) % 24] += h.s * h.v; }
      const m = Math.max(...bins); return m > 12 ? bins.indexOf(m) * 15 + 7 : null; } catch { return null; } };
  const TOPICS = [[/сертиф|диплом|нагород|грамот|перемо|олімпіад|конкурс|відзнак|подяк/i, ['c3', 'stars'], 'Тут ідеться про відзнаки, тож оформлення святкове'], [/студент|вихов|свят|волонт|захід|заход|зустріч/i, ['flowers', 'c2', 'leaves'], 'Тут ідеться про студентів і події, тож оформлення легке'], [/дисциплін|матеріал|методич|підручник|посібник|лекц|практич|наук|публікац|статт|освіт/i, ['grid', 'b2', 'lines'], 'Тут ідеться про навчання, тож візерунок як у зошиті']];
  const makeIdeas = (seed, hue) => { const s = R.section(D.key), sec = secBg(s), v = D.v, words = [v.title, v.text, s.title].map(R.plain).join(' '), long = R.plain(v.text || v.after || '').length > 350, page = D.key.split('--')[0].split('/')[0];
    const used = [...new Set([...JSON.stringify(R.page(page) || {}).matchAll(/"(?:bg|line)":"(#[0-9a-f]{6})"/g)].map(m => m[1]))];
    const fit = c => harmony(c, sec) + (used.length ? used.reduce((a, u) => a + harmony(c, u), 0) / used.length : 0) + (c in COLORS ? .25 : 0) + Math.min(far(c, sec), 150) / 400;
    const all = Object.keys(POOL).filter(c => far(c, sec) > 25).sort((a, b) => fit(b) - fit(a)), light = all.filter(c => lum(c) > .62), dark = all.filter(c => lum(c) < .09), at = (l, i) => l[i % l.length];
    const accent = (bg, i = 0) => at(Object.keys(POOL).filter(c => contrast(c, bg) >= 5).sort((a, b) => fit(b) + harmony(b, bg) - fit(a) - harmony(a, bg)).slice(0, 6), i);
    const topic = TOPICS.find(t => t[0].test(words)), tone = used.length ? 'кольори поєднуються з іншими вкладками сторінки' : 'кольори взято під фон сторінки';
    const mk = (n, why, bg, a, box, title = {}) => { const text = autoText(bg), o = { n, why, box: { bg, line: a, oc: a, ...box }, title: { c: a, ...title }, text: { c: text } }; if (long && box.or && !/^[cb]\d/.test(box.or)) o.box.os = 25; return o; };
    const L = i => at(light, i + seed * 3), out = [], A = i => accent(L(i), i + seed);
    const pal = at(topic ? topic[1] : ['c1', 'dots', 'leaves'], seed);
    out.push(mk('Під тему', `${topic ? topic[2] : 'Стримане оформлення для будь-якої теми'}, ${tone}.`, L(0), A(0), { fr: 'thin', or: pal, rd: '1', os: 45 }));
    out.push(mk('Вишукане', 'Подвійна рамка й прикрашені кути, назва класичним шрифтом.', L(1), A(1), { fr: 'double', or: at(['c1', 'c2', 'c3'], seed), rd: '0', os: 80 }, { f: 'play' }));
    out.push(mk('Легке', long ? 'Текст довгий, тому візерунок ледь помітний і не заважає читати.' : 'Дрібний візерунок і округлі кути.', L(2), A(2), { or: at(['dots', 'peas', 'waves', 'diag'], seed), rd: '2', os: 35 }, { u: '4' }));
    { const bg = at(dark, seed), a = at(Object.keys(POOL).filter(c => lum(c) > .5 && contrast(c, bg) >= 7).sort((x, y) => harmony(y, bg) - harmony(x, bg)), seed); out.push(mk('Темний акцент', 'Світлий текст на темному: таку вкладку помітять першою.', bg, a, { or: at(['b1', 'c3', 'c1'], seed), rd: '1', os: 80 })); }
    out.push(mk('Конспект', 'Смуга збоку та виділена маркером назва, без зайвих прикрас.', L(3), A(3), { fr: 'left' }, { u: '7', uc: at(['#f2c66d', '#d5ada5', '#cfe3e0', '#dfe6c8'], seed) }));
    if (hue !== null) { const h = (hue + [0, 25, 335][seed % 3]) % 360, bg = toHex({ h, s: .11, v: .97 }); let a = { h, s: .62, v: .4 }; while (contrast(toHex(a), bg) < 6 && a.v > .1) a.v -= .03; out.push(mk('У тон фото', 'Колір узято з вашого фото, тому картинка й текст виглядають разом.', bg, toHex(a), { fr: 'inner', or: at(['c2', 'c4', 'c1'], seed), os: 70 })); }
    else out.push(mk('Вишивка', `Орнамент зверху й знизу, ${tone}.`, L(4), A(4), { fr: 'thin', or: at(['b4', 'b3', 'b2'], seed), os: 80 }));
    return out; };
  const showIdeas = async seed => { sync(); const mine = D, box = dlg.querySelector('.ideabox'); if (D.hue === undefined) { box.innerHTML = '<p class="tip" role="status">Підбираю…</p>'; D.hue = await photoHue(); } if (D !== mine) return; D.ideas = { seed, list: makeIdeas(seed, D.hue), on: -1 }; paintIdeas(); };
  // Окантовка, яку власниця вже вибрала, не має зливатися з новим кольором назви
  const withTitle = (old, t) => { const o = { ...old, ...t }; if (on(o.o) && (!o.oc || contrast(o.oc, o.c) < 2.5)) o.oc = R.isDark(o.c) ? '#f2c66d' : '#4f1716'; return o; };
  const paintIdeas = () => { const box = dlg.querySelector('.ideabox'), q = D.ideas; if (!box || !q) return; const st = i => ({ ...D.v.st, title: withTitle(D.v.st?.title, i.title), text: { ...D.v.st?.text, ...i.text } });
    box.innerHTML = `<div class="idealist">${q.list.map((i, n) => `<button type="button" class="idea" data-idea="${n}" aria-pressed="${q.on === n}" style="background:${secBg(R.section(D.key))}">${sample(i.box, st(i), 90)}<span><strong>${i.n}</strong>${i.why}</span></button>`).join('')}</div><div class="ideaact"><button type="button" class="textbtn" data-more>Показати інші варіанти</button>${D.before ? '<button type="button" class="textbtn" data-back>Повернути як було</button>' : ''}</div><p class="tip" role="status">${q.on >= 0 ? 'Застосовано. Нижче можна змінити будь-який колір чи прикрасу, а потім натиснути «Зберегти».' : 'Торкніться варіанта, щоб застосувати. Ваш текст не зміниться.'}</p>`; };
  const takeIdea = n => { sync(); const v = D.v, pick = () => clone({ st: v.st || {}, rt: v.rt || {}, box: v.box || {}, look: v.look || '' }); D.before ||= pick(); const was = clone(D.before), i = D.ideas.list[n]; v.st = was.st; v.rt = was.rt; v.box = was.box; if ('look' in v || was.look) v.look = was.look; D.ideas.on = n;
    if (!i) D.before = null; else { const keepM = { ...(v.box.m ? { m: v.box.m } : {}), ...(v.box.mp !== undefined ? { mp: v.box.mp } : {}) }; v.box = { ...i.box, ...keepM }; if (cleared()) v.look = 'card';
      const put = (k, o) => { if (has(k) || k === 'category' && D.cats) v.st[k] = { ...v.st[k], ...o }; for (const r of v.rt[k]?.r || []) if (r[2].c && contrast(r[2].c, i.box.bg) < 4.5) delete r[2].c; };
      if (!D.section) { put('title', withTitle(v.st.title, i.title)); put('category', { c: i.title.c }); if (R.section(D.key).type !== 'timeline') put('date', { c: i.title.c }); } put('text', i.text); if (D.section) put('after', i.text); }
    redraw(); };
  const setBox = (f, c) => { const b = D.v.box ||= {}; if (c) b[f] = c; else delete b[f]; preview(); };
  const choose = (k, label, opts) => `<label class="pos">${label}<select data-v="${k}">${opts.map(([v, l]) => `<option value="${v}"${(D.v[k] || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
  /* Поле, у якому можна оформити окремі слова. Стан кожного символу: st[i] — об’єкт стилю, al[n] — вирівнювання рядка */
  const RICH = ['title', 'sub', 'text', 'quote', 'after'], LONG = ['text', 'after'], sels = {}, carets = {}, hist = {};
  const ed = k => RICH.includes(k) ? dlg.querySelector(`[data-rich="${k}"]`) : null;
  const fromMarks = t => { let cs = t.split('').map(ch => ({ ch, o: {} }));
    for (const [re, p, v] of [[/\*\*(.+?)\*\*/gs, 'b', '700'], [/__(.+?)__/gs, 'i', '1']]) for (const m of [...cs.map(x => x.ch).join('').matchAll(re)].reverse()) { const a = m.index, z = a + m[0].length; for (let i = a + 2; i < z - 2; i++) cs[i].o[p] = v; cs.splice(z - 2, 2); cs.splice(a, 2); }
    return { text: cs.map(x => x.ch).join(''), st: cs.map(x => x.o), al: [] }; };
  const load = k => { const t = String(D.v[k] || ''), d = D.v.rt?.[k]; if (!d) return fromMarks(t); const st = t.split('').map(() => ({})); for (const [a, z, o] of d.r || []) for (let i = a; i < z && i < st.length; i++) st[i] = { ...o }; return { text: t, st, al: [...(d.a || [])] }; };
  const pack = (st, text) => { const r = []; st.forEach((o, i) => { if (text[i] === '\n' || !Object.keys(o).length) return; const l = r[r.length - 1]; l && l[1] === i && JSON.stringify(l[2]) === JSON.stringify(o) ? l[1]++ : r.push([i, i + 1, o]); }); return r; };
  const paintRich = (el, m) => { let at = 0; const r = pack(m.st, m.text);
    el.innerHTML = m.text.split('\n').map((l, n) => { let h = '', i = at; const z = at + l.length; for (const [a, b, o] of r) { if (a < at || b > z) continue; h += R.esc(m.text.slice(i, a)) + `<span data-s="${R.esc(JSON.stringify(o))}" style="${R.esc(R.css(o))}">${R.esc(m.text.slice(a, b))}</span>`; i = b; } h += R.esc(m.text.slice(i, z)); at = z + 1; const a = m.al[n] || ''; return `<div${a ? ` data-a="${a}" style="${alignOf(a) ? `text-align:${alignOf(a)};` : ''}${hasIn(a) && !MARK.test(l) ? 'text-indent:2.2em' : ''}"` : ''}>${h || '<br>'}</div>`; }).join(''); };
  // Читає поле: текст, стиль кожного символу й місце кожного вузла
  const readRich = el => {
    let text = ''; const st = [], al = [], from = new Map(), to = new Map(), block = n => n.nodeType === 1 && /^(DIV|P|LI|UL|OL)$/.test(n.tagName);
    const put = (t, o, a) => { for (const ch of t.split('')) { text += ch; st.push(ch === '\n' ? {} : { ...o }); if (ch === '\n') al.push(a); } };
    const walk = (n, o, a) => { from.set(n, text.length);
      if (n.nodeType === 3) put(n.data.replace(/\u00a0/g, ' ').replace(/\r/g, ''), o, a);
      else if (n.tagName === 'BR') { if (n.nextSibling) put('\n', {}, a); }
      else { if (n.dataset?.s) try { o = JSON.parse(n.dataset.s); } catch { /* чужий вузол */ } [...n.childNodes].forEach((c, i) => { if (block(c) && i) put('\n', {}, c.dataset.a || a); walk(c, o, a); }); }
      to.set(n, text.length); };
    let prev = null; from.set(el, 0);
    for (const c of el.childNodes) { const b = block(c), a = b ? c.dataset.a || '' : ''; if (!prev) al.push(a); else if (b || prev === 'b') put('\n', {}, a); walk(c, {}, a); prev = b ? 'b' : 'i'; }
    to.set(el, text.length); return { text, st, al, from, to };
  };
  const offset = (m, n, i) => n.nodeType === 3 ? m.from.get(n) + i : i < n.childNodes.length ? m.from.get(n.childNodes[i]) : m.to.get(n);
  const rangeOf = (el, a, z) => { const m = readRich(el), at = (p, end) => { const w = document.createTreeWalker(el, 4); let n, last; while (n = w.nextNode()) { const x = m.from.get(n), y = m.to.get(n); if (end ? p > x && p <= y : p >= x && p < y) return [n, p - x]; last = n; } return last ? [last, last.length] : [el, 0]; }, r = document.createRange(); r.setStart(...at(a)); r.setEnd(...at(z, 1)); return r; };
  const glow = () => { if (!window.Highlight || !CSS.highlights) return; const list = Object.entries(sels).map(([k, [a, z]]) => ed(k) && ed(k) !== document.activeElement && rangeOf(ed(k), a, z)).filter(Boolean); list.length ? CSS.highlights.set('edsel', new Highlight(...list)) : CSS.highlights.delete('edsel'); };
  // Поточне виділення або місце курсора в полі
  const live = () => { const el = document.activeElement?.closest?.('[data-rich]'), s = getSelection(); if (!el || !D || !s.rangeCount || !el.contains(s.anchorNode) || !el.contains(s.focusNode)) return false;
    const m = readRich(el), q = [offset(m, s.anchorNode, s.anchorOffset), offset(m, s.focusNode, s.focusOffset)].sort((x, y) => x - y), k = el.dataset.rich;
    for (const x in sels) if (x !== k) delete sels[x];
    if (q[0] < q[1]) sels[k] = q; else delete sels[k]; carets[k] = q[1]; return true; };
  document.addEventListener('selectionchange', () => { if (live()) { looks(); glow(); } });
  // Змінює лише виділене; повертає false, якщо нічого не виділено
  const onSel = (k, fn) => { live(); const el = ed(k), q = sels[k]; if (!el || !q) return false; const m = readRich(el), y = el.scrollTop, focus = document.activeElement === el; if (!quiet) keep(k); fn(m, ...q); paintRich(el, m); el.scrollTop = y;
    if (focus) { const s = getSelection(), r = rangeOf(el, ...q); s.removeAllRanges(); s.addRange(r); } sels[k] = q; preview(); glow(); return true; };
  /* Абзаци, списки, вставлення: робота з рядками { t, st, a } */
  // Рядок зберігає вирівнювання і, за потреби, «in» — відступ першого слова
  const alignOf = v => (v || '').split(' ').filter(x => x && x !== 'in').join(' '), hasIn = v => (v || '').split(' ').includes('in'), withIn = (v, on) => [alignOf(v), on && 'in'].filter(Boolean).join(' ');
  const toLines = m => { let at = 0; return m.text.split('\n').map((t, n) => { const l = { t, st: m.st.slice(at, at + t.length), a: m.al[n] || '' }; at += t.length + 1; return l; }); };
  const fromLines = ls => ({ text: ls.map(l => l.t).join('\n'), st: ls.flatMap((l, n) => n ? [{}, ...l.st] : l.st), al: ls.map(l => l.a) });
  const sub = (l, a, z = l.t.length) => ({ t: l.t.slice(a, z), st: l.st.slice(a, z), a: l.a });
  const trimL = l => { const a = l.t.length - l.t.trimStart().length; return sub(l, a, Math.max(a, l.t.trimEnd().length)); };
  const MARK = /^\s*(?:[-•]|(\d{1,2})[.)])\s+/;
  const unmark = l => { const m = l.t.match(MARK); return m ? sub(l, m[0].length) : l; };
  const mark = (l, p) => ({ t: p + l.t, st: [...p].map(() => ({})).concat(l.st), a: l.a });
  const locate = (ls, p) => { let n = 0; while (n < ls.length - 1 && p > ls[n].t.length) p -= ls[n++].t.length + 1; return [n, Math.min(p, ls[n].t.length)]; };
  const startOf = (ls, n) => ls.slice(0, n).reduce((s, l) => s + l.t.length + 1, 0);
  // Історія поля для кнопки «Скасувати»
  const keep = k => { const m = readRich(ed(k)), h = hist[k] ||= [], x = JSON.stringify([m.text, m.st, m.al]); if (h[h.length - 1] !== x) h.push(x); if (h.length > 60) h.shift(); };
  const place = (el, p) => { const m = readRich(el), ls = toLines(m), [n, i] = locate(ls, p), r = document.createRange(); if (i) { const q = rangeOf(el, p - 1, p); r.setStart(q.endContainer, q.endOffset); } else { const d = el.children[n]; const w = document.createTreeWalker(d, 4).nextNode(); r.setStart(w || d, 0); } const s = getSelection(); s.removeAllRanges(); s.addRange(r); d_scroll(el, r); };
  const d_scroll = (el, r) => { const b = r.getBoundingClientRect(), q = b.height ? b : (r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement).getBoundingClientRect(), e = el.getBoundingClientRect(); if (q.bottom > e.bottom - 8) el.scrollTop += q.bottom - e.bottom + 16; else if (q.top < e.top + 8) el.scrollTop -= e.top - q.top + 16; };
  // Записує нові рядки в поле; caret — місце курсора або [від, до] для виділення
  const commit = (k, ls, caret) => { const el = ed(k), y = el.scrollTop, focus = document.activeElement === el; paintRich(el, fromLines(ls)); el.scrollTop = y; delete sels[k];
    if (Array.isArray(caret)) { if (caret[0] < caret[1]) { sels[k] = caret; if (focus) { const s = getSelection(), r = rangeOf(el, ...caret); s.removeAllRanges(); s.addRange(r); } } } else if (focus) { carets[k] = caret; place(el, caret); }
    preview(); glow(); };
  const undo = k => { const h = hist[k] || [], m = readRich(ed(k)), now = JSON.stringify([m.text, m.st, m.al]); let x = h.pop(); while (x === now) x = h.pop(); if (!x) return; const [text, st, al] = JSON.parse(x), p = Math.min(carets[k] ?? text.length, text.length); commit(k, toLines({ text, st, al }), p); };
  // Рядки, на які діє кнопка. Виділена частина рядка стає окремим рядком
  const picked = (k, ls) => { const q = sels[k]; if (!q) { if (carets[k] === undefined) return [0, ls.length - 1]; const n = locate(ls, carets[k])[0]; return [n, n]; }
    let [n1, i] = locate(ls, q[0]), [n2, j] = locate(ls, q[1]); if (j === 0 && n2 > n1) { n2--; j = ls[n2].t.length; }
    if (ls[n2].t.slice(j).trim()) ls.splice(n2, 1, sub(ls[n2], 0, j), trimL(sub(ls[n2], j)));
    if (ls[n1].t.slice(0, i).trim() && ls[n1].t.slice(0, i).replace(MARK, '').trim()) { ls.splice(n1, 1, sub(ls[n1], 0, i), sub(ls[n1], i)); n1++; n2++; }
    for (let n = n1; n <= n2; n++) ls[n] = trimL(ls[n]);
    return [n1, n2]; };
  const blank = a => ({ t: '', st: [], a });
  const paragraph = k => { live(); keep(k); const ls = toLines(readRich(ed(k)));
    if (!sels[k] && carets[k] !== undefined) return enter(k, true);
    const [a, z] = picked(k, ls), mid = ls.slice(a, z + 1).filter(l => l.t.trim()).map(l => ({ ...l, a: withIn(l.a, !MARK.test(l.t)) })).flatMap((l, n) => n && !(MARK.test(l.t)) ? [blank(alignOf(l.a)), l] : [l]);
    const pre = a > 0 && ls[a - 1].t.trim() ? [blank('')] : [], post = z < ls.length - 1 && ls[z + 1].t.trim() ? [blank('')] : [];
    ls.splice(a, z - a + 1, ...pre, ...mid, ...post); const s = startOf(ls, a + pre.length); commit(k, ls, [s, startOf(ls, a + pre.length + mid.length) - 1]); };
  // Відступ першого слова: вмикає або прибирає для рядків, на яких стоїть курсор чи виділення
  const rowsAt = (k, ls) => { const q = sels[k] || (carets[k] === undefined ? [0, Infinity] : [carets[k], carets[k]]), a = locate(ls, q[0])[0]; let [z, j] = locate(ls, Math.min(q[1], startOf(ls, ls.length) - 1)); if (j === 0 && z > a) z--; return ls.slice(a, z + 1).filter(l => l.t.trim() ? !MARK.test(l.t) : a === z); };
  const indented = k => { const x = rowsAt(k, toLines(readRich(ed(k)))); return x.length > 0 && x.every(l => hasIn(l.a)); };
  const indent = k => { live(); keep(k); const ls = toLines(readRich(ed(k))), x = rowsAt(k, ls), on = !x.every(l => hasIn(l.a)), q = sels[k]; for (const l of x) l.a = withIn(l.a, on); commit(k, ls, q || (carets[k] ?? [0, 0])); };
  const renumber = (ls, n) => { while (n > 0 && /^\s*\d{1,2}[.)]\s/.test(ls[n - 1].t)) n--; let i = +(ls[n]?.t.match(/^\s*(\d+)/) || [0, 1])[1]; for (; n < ls.length && /^\s*\d{1,2}[.)]\s/.test(ls[n].t); n++) ls[n] = mark(unmark(ls[n]), `${i++}. `); };
  const makeList = (k, type) => { live(); keep(k); const ls = toLines(readRich(ed(k))), had = !!sels[k]; const [a, z] = picked(k, ls); let mid = ls.slice(a, z + 1).filter(l => l.t.trim());
    if (!mid.length) mid = [blank('')];
    // Суцільний виділений текст ділиться на пункти за реченнями
    if (had && mid.length === 1 && !MARK.test(mid[0].t)) { const l = mid[0], cut = [0]; for (const m of l.t.matchAll(/[.!?…;][»")]?\s+(?=[«"(]?[\p{L}\d])/gu)) if (m[0][0] === ';' || /^[«"(]?[\p{Lu}\d]/u.test(l.t.slice(m.index + m[0].length)) && !/(^|[\s.(])\p{L}{1,2}$/u.test(l.t.slice(0, m.index))) cut.push(m.index + m[0].length); mid = cut.map((c, n) => trimL(sub(l, c, cut[n + 1]))); }
    const is = l => { const m = l.t.match(MARK); return m && (type === 'ol') === !!m[1]; }, off = mid.every(is);
    mid = mid.map((l, n) => off ? unmark(l) : mark(unmark(l), type === 'ol' ? `${n + 1}. ` : '- '));
    ls.splice(a, z - a + 1, ...mid); const s = startOf(ls, a), e = startOf(ls, a + mid.length) - 1; commit(k, ls, had ? [s, e] : e); };
  // Enter: новий абзац або наступний пункт списку; Shift+Enter: новий рядок без відступу
  const enter = (k, par) => { live(); const ls = toLines(readRich(ed(k))); let [a, z] = sels[k] || [carets[k] ?? 0, carets[k] ?? 0]; const [n1, i] = locate(ls, a), [n2, j] = locate(ls, z), L = sub(ls[n1], 0, i), Rr = sub(ls[n2], j), m = ls[n1].t.match(MARK);
    if (m && par && i >= m[0].length) { if (!ls[n1].t.slice(m[0].length).trim()) { ls.splice(n1, n2 - n1 + 1, blank(withIn(ls[n1].a, true))); return commit(k, ls, startOf(ls, n1)); }
      ls.splice(n1, n2 - n1 + 1, L, mark(trimL(Rr), m[1] ? `${+m[1] + 1}. ` : '- ')); if (m[1]) renumber(ls, n1); return commit(k, ls, startOf(ls, n1 + 1) + ls[n1 + 1].t.match(MARK)[0].length); }
    if (par && !i && n1 === n2 && ls[n1].t.trim() && !m) { const pre = n1 && ls[n1 - 1].t.trim() ? [blank('')] : hasIn(ls[n1].a) ? [blank('')] : []; ls[n1].a = withIn(ls[n1].a, true); ls.splice(n1, 0, ...pre); return commit(k, ls, startOf(ls, n1 + pre.length)); }
    if (L.t) Rr.a = alignOf(Rr.a);
    const gap = par && L.t.trim() ? [blank(alignOf(L.a))] : []; const next = Rr.t && /^\s/.test(Rr.t) ? sub(Rr, Rr.t.length - Rr.t.trimStart().length) : Rr;
    if (gap.length && !next.t && ls[n2 + 1] && !ls[n2 + 1].t.trim() && ls[n2 + 2]) gap.length = 0;
    if (par) next.a = withIn(next.a, !MARK.test(next.t));
    ls.splice(n1, n2 - n1 + 1, L, ...gap, next); commit(k, ls, startOf(ls, n1 + 1 + gap.length)); };
  // Скопійований текст: абзаци, списки, вирівнювання, жирність, курсив, розмір, шрифт і колір
  const pen = document.createElement('canvas').getContext('2d');
  const hex = c => { if (!c) return ''; pen.fillStyle = '#010203'; pen.fillStyle = c; return /^#[0-9a-f]{6}$/.test(pen.fillStyle) && pen.fillStyle !== '#010203' ? pen.fillStyle : ''; };
  const SIZES = [12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 40, 48, 56];
  const fromHtml = (html, k) => {
    const doc = new DOMParser().parseFromString(html, 'text/html'), bg = ground(k), ls = []; let cur = null, gap = 0;
    const BLOCK = /^(P|DIV|H[1-6]|LI|UL|OL|BLOCKQUOTE|PRE|TR|TABLE|TBODY|THEAD|SECTION|ARTICLE|HEADER|FOOTER|MAIN|DL|DT|DD|FIGURE|FIGCAPTION|HR|BODY)$/, SKIP = /^(STYLE|SCRIPT|HEAD|META|TITLE|LINK|IMG|SVG|BUTTON|NOSCRIPT|TEMPLATE|INPUT|SELECT|TEXTAREA|IFRAME|VIDEO|AUDIO)$/i;
    const end = () => { if (cur) { ls.push(cur); cur = null; } };
    const open_ = a => { if (!cur) { if (gap && ls.length && ls[ls.length - 1].t) ls.push(blank('')); gap = 0; cur = blank(a); } };
    const put = (t, o, a) => { open_(a); if (!cur.t || /\s$/.test(cur.t)) t = t.replace(/^ +/, ''); for (const ch of t.split('')) { cur.t += ch; cur.st.push({ ...o }); } };
    const styled = (n, o) => { o = { ...o }; const s = n.style || {}, tag = n.tagName;
      if (/^(B|STRONG|TH|H[1-6])$/.test(tag)) o.b = '700'; if (/^(I|EM|CITE)$/.test(tag)) o.i = '1'; if (/^H[1-3]$/.test(tag)) o.s = { H1: '28', H2: '24', H3: '20' }[tag];
      if (s.fontWeight) { if (s.fontWeight === 'bold' || s.fontWeight === 'bolder' || +s.fontWeight >= 600) o.b = '700'; else delete o.b; }
      if (s.fontStyle) { if (/italic|oblique/.test(s.fontStyle)) o.i = '1'; else delete o.i; }
      const c = s.color || n.getAttribute('color'); if (c) { const h = hex(c); delete o.c; if (h) { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), grey = Math.max(...v) - Math.min(...v) < 24; if (!grey && contrast(h, bg) >= 3) o.c = h; } }
      const z = (s.fontSize || '').match(/^([\d.]+)(px|pt)$/); if (z) { const px = z[1] * (z[2] === 'pt' ? 4 / 3 : 1); delete o.s; if (px < 15 || px >= 17) o.s = String(SIZES.reduce((x, y) => Math.abs(y - px) < Math.abs(x - px) ? y : x)); }
      const f = (s.fontFamily || n.getAttribute('face') || '').split(',')[0].replace(/["']/g, '').trim().toLowerCase(); if (f) { delete o.f; const hit = Object.entries(R.FONTS).find(([, x]) => x[0].toLowerCase().replace(/ \(.*/, '') === f); if (hit) o.f = hit[0]; }
      return o; };
    const walk = (n, o, a, list, pre) => {
      if (n.nodeType === 3) { const t = n.data.replace(/\u00a0/g, ' ').replace(/[\u200b\ufeff]/g, ''); if (pre) return t.split('\n').forEach((x, i) => { if (i) { open_(a); end(); } if (x) put(x, o, a); }); const c = t.replace(/\s+/g, ' '); if (c.trim() || (cur && cur.t)) put(c, o, a); return; }
      const up = a; if (n.nodeType !== 1 || SKIP.test(n.tagName) || n.hidden || n.style?.display === 'none') return;
      const raw = n.getAttribute('style') || '', tag = n.tagName;
      if (/mso-list:\s*ignore/i.test(raw)) { const d = n.textContent.match(/(\d{1,2})[.)]/); open_(a); cur = mark(cur, d ? `${d[1]}. ` : '- '); return; }
      if (tag === 'BR') { if (/Apple-interchange/.test(n.className)) return; open_(a); return end(); }
      o = styled(n, o); const al = n.style?.textAlign || n.getAttribute('align') || ''; if (/^(center|right|justify)$/.test(al)) a = al; else if (/^(left|start)$/.test(al)) a = '';
      if (BLOCK.test(tag) && n.style?.textIndent) a = withIn(a, parseFloat(n.style.textIndent) > 0); if (/^(center|right|justify)$/.test(al) && hasIn(up)) a = withIn(a, !n.style?.textIndent || parseFloat(n.style.textIndent) > 0);
      pre = pre || tag === 'PRE' || /^pre/.test(n.style?.whiteSpace || '');
      if (!BLOCK.test(tag)) { for (const c of n.childNodes) walk(c, o, a, list, pre); if (/^T[DH]$/.test(tag) && n.nextElementSibling) put(' ', {}, a); return; }
      end();
      const zero = v => v !== '' && parseFloat(v) === 0, spaced = /^H[1-6]$/.test(tag) || (tag === 'P' && !(zero(n.style.marginTop) && zero(n.style.marginBottom)) && !n.closest('li') && !/MsoListParagraph/.test(n.className)) || (/^(UL|OL|BLOCKQUOTE|TABLE|PRE)$/.test(tag) && !n.closest('li'));
      if (spaced) gap = 1;
      if (tag === 'UL' || tag === 'OL') list = { ol: tag === 'OL', n: +n.getAttribute('start') || 1 };
      if (tag === 'LI') { open_(a); cur = mark(cur, list?.ol ? `${list.n++}. ` : '- '); const w = [...n.childNodes].filter(c => c.nodeType !== 3 || c.data.trim()); const first = w[0]; if (first && /^(P|DIV)$/.test(first.tagName)) { o = styled(first, o); for (const c of first.childNodes) walk(c, o, a, list, pre); for (const c of w.slice(1)) walk(c, o, a, list, pre); } else for (const c of n.childNodes) walk(c, o, a, list, pre); return end(); }
      for (const c of n.childNodes) walk(c, o, a, list, pre);
      if (tag === 'P' && !cur && !n.textContent.trim() && !n.querySelector('br')) ls.push(blank(''));
      end(); if (spaced) gap = 1;
    };
    walk(doc.body, {}, '', null, false); end();
    const out = ls.map(l => { const e = l.t.trimEnd().length; return sub(l, 0, MARK.test(l.t + 'x') ? Math.max(e, l.t.match(/^\S+\s/)?.[0].length || 0) : e); }).filter((l, n, x) => l.t || (n && x[n - 1].t));
    while (out.length && !out[0].t) out.shift(); while (out.length && !out[out.length - 1].t) out.pop();
    return out;
  };
  const insertLines = (k, add) => { keep(k); const el = ed(k), m = readRich(el), s = getSelection(); let a = m.text.length, z = a; if (s.rangeCount && el.contains(s.anchorNode) && el.contains(s.focusNode)) [a, z] = [offset(m, s.anchorNode, s.anchorOffset), offset(m, s.focusNode, s.focusOffset)].sort((x, y) => x - y);
    const ls = toLines(m), [n1, i] = locate(ls, a), [n2, j] = locate(ls, z), L = sub(ls[n1], 0, i), Rr = sub(ls[n2], j), join = (x, y, al) => ({ t: x.t + y.t, st: [...x.st, ...y.st], a: al }), new_ = add.map(l => ({ ...l }));
    if (L.t && MARK.test(new_[0].t) && new_.length > 1) { new_.unshift(blank(L.a)); }
    new_[0] = join(L, new_[0], L.t ? L.a : new_[0].a); const e = new_.length - 1, p = new_[e].t.length; new_[e] = join(new_[e], Rr, new_[e].t ? new_[e].a : Rr.a);
    ls.splice(n1, n2 - n1 + 1, ...new_); commit(k, ls, startOf(ls, n1 + e) + p); };
  // Спільні властивості виділеного поверх оформлення всього поля
  const current = k => { const base = D.v.st?.[k] || {}, el = ed(k), q = sels[k]; if (!el || !q) return base; const m = readRich(el), cs = m.st.slice(...q).filter((_, i) => /\S/.test(m.text[q[0] + i])), out = { ...base };
    for (const f of ['c', 's', 'f', 'b', 'i', 'u', 'uc', 'o', 'oc', 't']) { const v = new Set(cs.map(o => o[f] ?? base[f] ?? '')); out[f] = v.size === 1 ? [...v][0] : ''; }
    const n = p => m.text.slice(0, p).split('\n').length - 1, ls = new Set(m.al.slice(n(q[0]), n(q[1] - 1) + 1).map(a => alignOf(a) || base.a || '')); out.a = ls.size === 1 ? [...ls][0] : ''; return out; };
  const FX = [['u', 'Підкреслення', ['Без підкреслення', 'Тонка лінія', 'Товста лінія', 'Подвійна лінія', 'Крапочки', 'Штрихи', 'Хвилька', 'Маркер']], ['o', 'Окантовка', ['Без окантовки', 'Окантовка тонка', 'Окантовка середня', 'Окантовка товста', 'Тінь літер', 'Сяйво навколо літер']], ['t', 'Літери', ['Літери звичайні', 'ВЕЛИКІ ЛІТЕРИ', 'Розріджені літери', 'ВЕЛИКІ РОЗРІДЖЕНІ']]];
  // Панель оформлення: одна й та сама для кожного текстового поля
  const bar = (k, name) => { const o = D.v.st?.[k] || {}, e = R.esc, opt = (v, l, cur) => `<option value="${v}"${String(cur || '') === v ? ' selected' : ''}>${l}</option>`;
    return `<div class="look" data-look="${k}" role="group" aria-label="Оформлення: ${e(name)}">${RICH.includes(k) ? '<p class="scope" role="status"></p>' : ''}<div class="lookbar"><button type="button" class="fontbtn" data-fonts aria-expanded="false"><span>Шрифт</span></button><select data-st="s" aria-label="Розмір">${opt('', 'Розмір', o.s)}${SIZES.map(n => opt(String(n), n, o.s)).join('')}</select><button type="button" data-tog="b" aria-label="Жирний"><b>Ж</b></button><button type="button" data-tog="i" aria-label="Курсив"><i>К</i></button>${aligns(k)}<button type="button" data-pal aria-label="Колір" aria-expanded="false"><span class="dot"></span>Колір</button>${FX.map(([f, name, list]) => `<span class="fxrow"><select data-st="${f}" aria-label="${name}">${list.map((l, i) => opt(!i ? '' : f === 'o' && i > 3 ? ['sh', 'gl'][i - 4] : String(i), l, on(o[f]))).join('')}</select>${f === 't' ? '' : `<button type="button" data-pal2="${f}c" aria-expanded="false" aria-label="${name}: колір" title="${name}: колір"><span class="dot"></span></button>`}</span>`).join('')}${LONG.includes(k) ? '<button type="button" data-par>¶ Абзац</button><button type="button" data-ind title="Відступ першого слова">⇥ Відступ</button><button type="button" data-list="ul">• Список</button><button type="button" data-list="ol">1. Список</button>' : ''}${RICH.includes(k) ? `<button type="button" data-undo aria-label="Скасувати останню дію" title="Скасувати останню дію"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/></svg></button>` : ''}</div>
    <div class="fontlist" hidden></div><div class="swatches" hidden></div><p class="tip warn" role="status"></p></div>`; };
  const targets = k => ed(k) ? [ed(k)] : k === 'cap' ? [...dlg.querySelectorAll('[data-cap]')] : k === 'link' ? [...dlg.querySelectorAll('[data-lab],#e-label,#e-golabel')] : [$('#e-' + { category: 'cat' }[k]) || $('#e-' + k)].filter(Boolean);
  // Поле виглядає так, як текст буде на сторінці
  const preview = () => { paint(); looks(); };
  const looks = () => dlg.querySelectorAll('[data-look]').forEach(d => { const k = d.dataset.look, whole = D.v.st?.[k] || {}, o = current(k), bg = ground(k), dark = R.isDark(bg);
    const base = dark ? 'color:#f5f0e8' : `color:${k === 'title' ? '#4f1716' : '#493a36'}`, strong = k === 'title' && !D.section || k === 'link';
    for (const x of targets(k)) x.style.cssText = `${base};${strong ? 'font-weight:600;' : ''}${k === 'title' && D.section || k === 'quote' || k === 'sub' ? 'font-family:Oranienbaum,serif;font-size:24px;' : ''}${R.css(whole)};background-color:${bg}`;
    const sc = d.querySelector('.scope'); if (sc) { sc.textContent = sels[k] ? 'Зміниться лише виділене' : 'Зміниться весь текст поля. Щоб змінити частину, виділіть її'; sc.classList.toggle('on', !!sels[k]); }
    const fb = d.querySelector('[data-fonts] span'); fb.textContent = R.FONTS[o.f]?.[0] || 'Шрифт'; fb.style.fontFamily = R.FONTS[o.f]?.[1] || ''; d.querySelectorAll('[data-font]').forEach(b => b.setAttribute('aria-pressed', b.dataset.font === (o.f || ''))); if (document.activeElement?.dataset.st !== 's') d.querySelector('[data-st=s]').value = o.s || ''; for (const [f] of FX) { const x = d.querySelector(`[data-st=${f}]`); if (document.activeElement !== x) x.value = on(o[f]); const b = d.querySelector(`[data-pal2=${f}c] .dot`); if (b) b.style.background = on(o[f]) && o[f + 'c'] || 'linear-gradient(135deg,#fff 46%,#813b3d 47% 53%,#fff 54%)'; } const slot = d.dataset.slot || 'c', now = o[slot];
    d.querySelector('.warn').textContent = [whole, ...(ed(k) ? pack(...(m => [m.st, m.text])(readRich(ed(k)))).map(x => ({ ...whole, ...x[2] })) : [])].some(q => q.c && contrast(q.c, bg) < (+q.s >= 24 ? 3 : 4.5)) ? 'Цей колір погано читається на фоні. Краще вибрати контрастніший.' : on(o.o) && o.oc && contrast(o.oc, textOn(k)) < 2 ? 'Окантовка зливається з літерами. Виберіть для неї інший колір.' : '';
    d.querySelector('.dot').style.background = o.c || (dark ? '#f5f0e8' : '#4f1716');
    d.querySelector('[data-tog=b]').setAttribute('aria-pressed', o.b === '700'); d.querySelector('[data-tog=i]').setAttribute('aria-pressed', o.i === '1');
    d.querySelectorAll('[data-color]').forEach(b => b.setAttribute('aria-pressed', b.dataset.color === now)); d.querySelectorAll('[data-align]').forEach(b => b.setAttribute('aria-pressed', b.dataset.align === o.a)); if (LONG.includes(k) && ed(k)) d.querySelector('[data-ind]').setAttribute('aria-pressed', indented(k)); syncWheel(d, now, slot === 'c' ? textOn(k) : ''); showBest(d); });
  const paint = () => { dlg.querySelectorAll('[data-box]').forEach(d => { const c = R.col(D.v, d.dataset.box); d.querySelector('.dot').style.background = c || 'linear-gradient(135deg,#fff 46%,#813b3d 47% 53%,#fff 54%)'; d.querySelector('small').textContent = c ? BOXC[c] || Object.assign({}, POOL, ...Object.values(SETS), ...Object.values(THEMES))[c] || c : 'як було'; syncWheel(d, c); showBest(d); d.querySelectorAll('[data-color]').forEach(b => b.setAttribute('aria-pressed', b.dataset.color === c)); });
    showCard(); showWin(); showDecor();
    dlg.querySelectorAll('.stage').forEach(x => x.style.background = R.col(D.v, 'm') || R.col(D.v, 'bg') || '#fff'); };
  const setLook = (k, f, val) => {
    // Підкреслення всього поля не можна зняти з частини тексту, тому спершу переносимо його на кожну літеру
    const spread = m => { const w = D.v.st?.[k]; if (f[0] !== 'u' || !w?.u) return; const { u, uc } = w; m.st.forEach((o, i) => { if (m.text[i] !== '\n' && !o.u) { o.u = u; if (uc && !o.uc) o.uc = uc; } }); delete w.u; delete w.uc; };
    if (onSel(k, (m, a, z) => { spread(m); if (f === 'a') { const n = p => m.text.slice(0, p).split('\n').length - 1; for (let i = n(a); i <= n(z - 1); i++) m.al[i] = withIn(val, hasIn(m.al[i])); } else for (let i = a; i < z; i++) if (m.text[i] !== '\n') val ? m.st[i][f] = val : delete m.st[i][f]; })) return;
    const st = D.v.st ||= {}, o = st[k] ||= {}; if (val) o[f] = val; else delete o[f]; if (f === 'a' && D.cats && (k === 'category' || k === 'date')) { const z = st[k === 'date' ? 'category' : 'date'] ||= {}; if (val) z.a = val; else delete z.a; } preview(); };
  // «Ж» і «К» діють на виділене, а без виділення на весь текст поля
  const toggle = (k, f) => { live(); const o = current(k), base = D.v.st?.[k] || {}, heavy = k === 'title' && !D.section;
    if (f === 'b') return setLook(k, 'b', (o.b || (heavy ? '700' : '400')) === '700' ? (sels[k] && !heavy && base.b !== '700' ? '' : '400') : '700');
    setLook(k, 'i', o.i === '1' ? (sels[k] && base.i === '1' ? '0' : '') : '1'); };
  const FMT = { '': 'Як є, без обрізання', 'own': 'Своя ширина й висота', '16:9': '16:9, горизонтальне', '9:16': '9:16, вертикальне', '4:3': '4:3', '3:4': '3:4', '1:1': '1:1, квадрат' };
  const sizeText = n => n === 100 ? 'на всю ширину' : `${n}% ширини`;
  const hpOf = (x, video) => Math.round(100 / (R.ratioOf(x, video) || (video ? 16 / 9 : 4 / 3)));
  // Один рядок списку фото чи відео: зразок на «сторінці», формат, повзунець, підпис
  const mediaRow = (kind, x, i) => { const e = R.esc, n = R.sizeOf(x), video = kind === 'videos', hero = R.section(D.key).type === 'hero';
    return `<li class="mrow" data-media="${kind}|${i}">${hero ? R.img(x) : `<div class="stage"><div class="mock">${video ? `<div class="vid">${R.icon('play')}<span>${e(x.name || R.srcOf(x))}</span></div>` : R.img(x)}</div></div>
      <label>Формат<select data-m="fmt">${Object.entries(FMT).map(([v, l]) => `<option value="${v}"${(x.fmt || '') === v ? ' selected' : ''}>${video && !v ? 'Автоматично' : l}</option>`).join('')}</select></label>
      <label class="fit"${x.fmt ? '' : ' hidden'}><input type="checkbox" data-fit${x.fit === 'in' ? ' checked' : ''}>Показати ${video ? 'відео' : 'фото'} цілим, з полями по краях</label>
      <label${R.gridOf(D.v) ? ' hidden' : ''}>Ширина на комп’ютері: <output data-o="size"></output><input type="range" data-m="size" min="10" max="100" step="5" value="${n}"></label>
      <label>Висота: <output data-o="hp"></output><input type="range" data-m="hp" min="10" max="200" step="5" value="${hpOf(x, video)}"></label>`}
      ${D.one ? '' : `<input data-cap value="${e(x.caption)}" placeholder="Підпис до ${video ? 'відео' : 'фото'}" aria-label="Підпис">`}
      <div class="mtools"><button type="button" class="textbtn" data-rm="${kind}|${i}">Прибрати ${video ? 'відео' : 'фото'}</button>${D.one || D.v[kind].length < 2 ? '' : `<span><button type="button" data-mv="${kind}|${i}|-1" aria-label="Поставити раніше"${i ? '' : ' disabled'}>${R.icon('arrow-up')}</button><button type="button" data-mv="${kind}|${i}|1" aria-label="Поставити пізніше"${i < D.v[kind].length - 1 ? '' : ' disabled'}>${R.icon('arrow-down')}</button></span>`}</div></li>`; };
  // Ширина, висота й місце самої вкладки
  const cardSize = () => { const c = R.cardOf(D.v); return `<div class="cardsize"><label>Ширина вкладки: <output data-c="w"></output><input type="range" data-card="w" min="20" max="100" step="5" value="${c.w || 100}"></label><label>Висота вкладки: <output data-c="h"></output><input type="range" data-card="h" min="0" max="1000" step="20" value="${c.h}"></label><label>Поля всередині вкладки: <output data-c="p"></output><input type="range" data-card="p" min="0" max="80" step="2" value="${c.p ?? 20}"></label>
      <label>Де стоїть вкладка<select data-card="a">${[['', 'Звичайне місце'], ['left', 'Ліворуч'], ['center', 'Посередині'], ['right', 'Праворуч']].map(([v, l]) => `<option value="${v}"${c.a === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="cardpre" aria-hidden="true"><div></div></div><p class="tip">Розмір діє на комп’ютері та планшеті. На телефоні вкладка займає всю ширину. Нижчою за свій вміст вона не стане.</p><button type="button" class="textbtn" data-cardreset>Звичайний розмір</button></div>`; };
  const showCard = () => { const x = dlg.querySelector('.cardpre>div'); if (!x) return; const c = R.cardOf(D.v); dlg.querySelector('[data-c=w]').textContent = c.w ? `${c.w}%` : 'звичайна'; dlg.querySelector('[data-c=p]').textContent = px(c.p); dlg.querySelector('[data-c=h]').textContent = c.h ? `від ${c.h} пікселів` : 'за вмістом';
    x.style.cssText = `width:${c.w || 100}%;height:${Math.max(26, c.h / 5)}px;background:${R.col(D.v, 'bg') || '#fff'};border-color:${R.col(D.v, 'line') || '#b9a99c'};margin-left:${{ center: 'auto', right: 'auto' }[c.a || (D.section ? 'center' : '')] || 0};margin-right:${(c.a || (D.section ? 'center' : '')) === 'center' ? 'auto' : 0}`; };
  // Вибір макета для кількох фото та його зразок
  const LAYS = [['', 'За розміром фото', [[5, 5], [7, 3]]], ['2', '2 в ряд', [[1, 1], [1, 1]]], ['3', '3 в ряд', [[1, 1, 1], [1, 1, 1]]], ['4', '4 в ряд', [[1, 1, 1, 1], [1, 1, 1, 1]]], ['5', '5 в ряд', [[1, 1, 1, 1, 1], [1, 1, 1, 1, 1]]], ['6', '6 в ряд', [[1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1]]], ['rows', 'Рівні ряди, впритул', [[3, 5, 2], [2, 3, 5]]], ['side', 'Велике зліва, решта поруч', 'side'], ['mosaic', 'Мозаїка', 'mosaic'], ['collage', 'Колаж', 'collage'], ['chess', 'Шахматка', [[1, 0, 1], [0, 1, 0]]], ['lead', 'Одне велике, решта в ряд', [[1], [1, 1, 1]]], ['strip', 'Стрічка, гортати вбік', [[3, 3, 3, 1]]], ['slider', 'Слайдер, по одному', [[1, 6, 1]]], ['one', 'Одне під одним', [[1], [1]]]];
  const layBtns = (attr, list, now) => list.map(([id, n, rows]) => `<button type="button" data-${attr}="${id}" aria-pressed="${now === id}"><span class="mini m-${id || 'own'}">${typeof rows === 'string' ? '<b></b>'.repeat(5) : ''}${(typeof rows === 'string' ? [] : rows).map(w => `<i>${w.map(g => `<b style="${g ? `flex:${g}` : 'flex:1;visibility:hidden'}"></b>`).join('')}</i>`).join('')}</span>${n}</button>`).join('');
  // Поля навколо картинок: звичайна картка, тонка рамка або сама картинка
  const LOOK = [['card', 'Звичайні'], ['thin', 'Тонкі'], ['none', 'Без полів'], ['photo', 'Лише фото, без тексту']];
  const edges = () => { const v = D.v, item = !D.section, one = item || R.section(D.key).type === 'photo', now = R.LOOKS.includes(v.look) ? v.look : item ? '' : 'card';
    return `<h3>Поля навколо картинок</h3><div class="lays" role="group" aria-label="Поля навколо картинок">${[...(item ? [['', 'Як у розділі']] : []), ...LOOK.filter(x => x[0] !== 'photo' || item || !one)].map(([k, n]) => `<button type="button" data-look2="${k}" aria-pressed="${now === k}"><span class="mlook l-${k || 'auto'}"><b></b></span>${n}</button>`).join('')}</div><p class="tip">«Тонкі» лишають вузьку рамку, її товщину змінює повзунок полів. «Без полів» прибирає білу картку зовсім, і повзунок ширини фото змінює саму картинку.</p>`; };
  // Розмір вікна розділу та поля
  const px = n => n === null || n === undefined ? 'звичайні' : `${n} пікселів`;
  const WIN = [['w', 'Ширина вікна', 30, 100, 5, 100], ['h', 'Висота місця для фото', 60, 900, 20, 60], ['p', 'Поля всередині карток', 0, 80, 2, 22], ['g', 'Відстань між матеріалами', 0, 80, 2, 18]];
  const winSize = () => { const w = R.winOf(D.v); return `<div class="cardsize">${WIN.map(([k, l, a, b, st, def]) => `<label>${l}: <output data-w="${k}"></output><input type="range" data-win="${k}" min="${a}" max="${b}" step="${st}" value="${w[k] ?? def}"></label>`).join('')}<p class="tip">Крайнє ліве положення висоти повертає звичайну висоту фото. На телефоні вікно займає всю ширину.</p><button type="button" class="textbtn" data-winreset>Звичайні розміри вікна</button></div>`; };
  let preT;
  const showWin = () => { const f = dlg.querySelector('.winpre iframe'); if (!f) return; const w = R.winOf(D.v), o = k => dlg.querySelector(`[data-w=${k}]`); o('w').textContent = w.w ? `${w.w}%` : 'на всю ширину'; o('h').textContent = w.h ? px(w.h) : 'звичайна'; o('p').textContent = px(w.p); o('g').textContent = w.g === null ? 'звичайна' : px(w.g);
    clearTimeout(preT); preT = setTimeout(() => {
      const doc = f.contentDocument; if (!doc || !D || !f.isConnected) return;
      if (!doc.querySelector('main')) { doc.open(); doc.write(`<!DOCTYPE html><html lang="uk"><head><base href="${R.esc(document.baseURI)}">${[...document.querySelectorAll('link[rel=stylesheet],head style')].map(x => x.outerHTML).join('')}<style>html,body{overflow:hidden;margin:0}main .sec{padding-block:36px}main .track{scroll-behavior:auto}</style></head><body><main></main></body></html>`); doc.close(); window.GitStore?.fallback?.(doc); doc.addEventListener('load', size, true); }
      const real = R.section(D.key), draft = { ...real, ...Object.fromEntries(FIELDS.filter(k => k in D.v && !['items', 'photos'].includes(k)).map(k => [k, D.v[k]])), items: real.items, h1: false }, was = S.edit; if (!draft.tabs) delete draft.tabs;
      S.edit = false; try { doc.querySelector('main').innerHTML = R.oneSection(draft, D.key, 1); } finally { S.edit = was; }
      size();
      function size() { const k = f.parentNode.clientWidth / 1240, m = doc.querySelector('main'); if (!m) return; const h = Math.min(1500, m.scrollHeight); f.style.cssText = `width:1240px;height:${h}px;transform:scale(${k})`; f.parentNode.style.height = `${Math.min(420, h * k)}px`; }
    }, 120); };
  // Скільки окремих матеріалів розділу стоїть у ряд
  const VIEW = [['grid', 'Сітка', [[1, 1, 1], [1, 1, 1]]], ['tabs', 'Вкладки', [[2, 2, 2], [1]]], ['strip', 'Стрічка, гортати вбік', [[3, 3, 3, 1]]], ['slider', 'Слайдер, по одному', [[1, 6, 1]]], ['one', 'Одне під одним', [[1], [1]]]];
  const perRow = () => { const v = D.v, s = { type: R.section(D.key).type, per: v.per, perMob: v.perMob, view: v.view }, m = R.perMob(s), view = R.viewOf(s), cats = R.catsOf(D.v.tabs ? D.v : R.section(D.key)), rows = view === 'grid' || view === 'strip' || view === 'tabs' && cats.length;
    return `<div class="layouts"><h3>Шаблон вікна з матеріалами</h3><div class="lays" role="group" aria-label="Вигляд вікна">${layBtns('view', VIEW, view)}</div>
      ${view === 'tabs' ? `<label for="e-tabs">Назви вкладок, кожна з нового рядка</label><textarea id="e-tabs" data-tabs rows="${Math.min(8, Math.max(3, cats.length + 1))}">${R.esc(cats.join('\n'))}</textarea><p class="tip">Матеріал потрапляє у вкладку за своєю категорією. Якщо назв немає, окремою вкладкою стає кожен матеріал.</p>` : ''}
      <p class="tip">Так буде на комп’ютері:</p><div class="winpre"><iframe title="Попередній перегляд розділу" tabindex="-1"></iframe></div>${edges()}${winSize()}
      ${rows ? '' : '</div>'}` + (!rows ? '' : `<h3>${view === 'strip' ? 'Скільки матеріалів видно одразу' : 'Скільки матеріалів у ряд'}</h3><div class="lays" role="group" aria-label="Шаблон розділу">${layBtns('per', LAYS.filter(x => !['lead', 'strip', 'slider', 'one', ...(view === 'strip' ? ['', 'chess', 'rows', 'side', 'mosaic', 'collage'] : [])].includes(x[0])).map(x => x[0] ? x : ['', 'Звичайний', x[2]]).concat(view === 'strip' ? [] : [['zig', 'Зигзаг: фото й текст', [[2, 3], [3, 2]]]]), view === 'strip' ? String(+R.perOf(s) || 3) : R.perOf(s))}</div>
      <p class="lab">На телефоні</p><div class="lays mobs" role="group" aria-label="На телефоні">${[1, 2].map(n => `<button type="button" data-perm="${n}" aria-pressed="${m === n}">${n} в ряд</button>`).join('')}</div>
      <p class="tip">У «Колажі» краї великих фото обрізаються, ціле фото відкривається натисканням. Шаблон діє на всі матеріали цього розділу: картки стають однаковими, а єдине фото займає всю ширину своєї картки. На планшеті в ряд стає по два.</p></div>`); };
  const layouts = () => { const v = D.v, now = R.GRIDS.includes(v.grid) ? v.grid : '', mob = String(R.mobOf(v));
    return `<div class="layouts"><h3>Шаблон: як стоять фото</h3><div class="lays" role="group" aria-label="Макет">${layBtns('lay', LAYS, now)}</div>
      ${v.photos.length + v.videos.length > 1 ? '<p class="tip">Так буде на комп’ютері:</p><div class="laypre"></div>' : '<p class="tip">Шаблон запрацює, щойно в цьому матеріалі буде два фото або більше.</p>'}
      ${['strip', 'slider', 'one'].includes(now) ? '' : `<p class="lab">На телефоні</p><div class="lays mobs" role="group" aria-label="На телефоні">${[1, 2, 3].map(n => `<button type="button" data-mob="${n}" aria-pressed="${mob === String(n)}">${n} в ряд</button>`).join('')}</div>`}</div>`; };
  const showLayout = () => { const x = dlg.querySelector('.laypre'); if (!x) return; x.innerHTML = R.gallery('', { ...D.v, pos: '', box: { m: D.v.box?.m, mp: D.v.box?.mp } }); x.querySelectorAll('video,iframe,.videolink').forEach(n => { const d = document.createElement('div'); d.className = 'vid'; d.innerHTML = R.icon('play'); n.replaceWith(d); }); };
  const mock = () => { dlg.querySelectorAll('[data-media]').forEach(li => { const [k, i] = li.dataset.media.split('|'), x = D.v[k][+i], m = li.querySelector('.mock'); if (!m) return;
    const q = R.ratioOf(x, k === 'videos') || (k === 'videos' ? 16 / 9 : 0); m.style.width = R.sizeOf(x) + '%'; m.style.aspectRatio = R.fixedOf(x) || (k === 'videos' ? q : 'auto'); { const im = m.querySelector('img'); if (im) im.style.objectFit = x.fmt && x.fit === 'in' ? 'contain' : 'cover'; } li.querySelector('.fit').hidden = !x.fmt; li.querySelector('[data-o=size]').textContent = sizeText(R.sizeOf(x)); li.querySelector('[data-o=hp]').textContent = x.fmt === 'own' ? `${x.hp || 60}% від ширини` : 'як у вибраному форматі'; li.querySelector('[data-m=fmt]').value = x.fmt || ''; const hr = li.querySelector('[data-m=hp]'); if (document.activeElement !== hr) hr.value = hpOf(x, k === 'videos'); }); showLayout(); };
  const form = () => {
    const v = D.v, e = R.esc, type = R.section(D.key).type;
    D.framed = !D.section || ['text', 'after'].some(k => has(k) && (k === 'text' || v[k])); if (type === 'photo') D.framed = true; D.sizable = D.section ? type === 'photo' : !['tiles', 'chips', 'contacts'].includes(type); D.placed = has('photos') && type !== 'reviews'; D.sided = ['hero', 'split'].includes(type);
    const ed_ = (k, label, rows) => RICH.includes(k) ? `<div class="rich" id="e-${k}" data-rich="${k}" contenteditable="true" role="textbox" aria-multiline="${rows > 1}" aria-label="${e(label)}" spellcheck="true" style="--rows:${rows}"></div>` : '';
    const input = (k, label, id = k) => `<label for="e-${id}">${e(label)}</label>${ed_(k, label, 1) || `<input id="e-${id}" value="${e(v[k])}">`}${bar(k, label)}`;
    const area = (k, label, rows) => `<label for="e-${k}">${e(label)}</label>${ed_(k, label, rows)}${bar(k, label)}`;
    dlg.innerHTML = `<form method="dialog" id="edform"><header><h2>${e(D.head)}</h2><button type="button" data-close aria-label="Закрити">${R.icon('x')}</button></header><div class="edbody">
    ${D.framed && (D.sizable || D.section) ? `<div class="ideas"><button type="button" class="btn" data-ideas>Підібрати оформлення</button><p class="tip">Редактор запропонує шість варіантів за кольорами сторінки, темою й довжиною тексту та вашим фото.</p><div class="ideabox"></div></div>` : ''}
    ${has('title') ? input('title', D.titleLabel || 'Назва') : ''}
    ${D.disc ? `<h3>Матеріали на Google Диску</h3><label for="e-drive">Посилання на папку або файл</label><input id="e-drive" value="${e(v.links[0]?.url || '')}" placeholder="https://drive.google.com/…" inputmode="url"><label for="e-golabel">Напис на кнопці</label><input id="e-golabel" value="${e(v.links[0]?.label || R.GO)}" placeholder="${R.GO}">${bar('link', 'Напис на кнопці')}<p class="tip">На Google Диску відкрийте доступ «Усі, хто має посилання», інакше студенти не побачать матеріалів.</p>` : ''}
    ${has('sub') ? input('sub', 'Підзаголовок') : ''}
    ${D.cats ? `<label for="e-cat">Категорія</label><select id="e-cat">${D.cats.map(c => `<option${c === v.category ? ' selected' : ''}>${e(c)}</option>`).join('')}</select>${bar('category', 'Категорія')}` : ''}
    ${has('date') ? input('date', D.dateLabel || 'Дата (за бажанням)') : ''}
    ${has('text') ? area('text', D.textLabel || 'Опис', 7) + '<p class="tip">Виділіть слова або рядок, і шрифт, розмір, «Ж», «К», колір та вирівнювання змінять лише їх. Enter або «¶ Абзац» починає новий абзац із відступом першого слова, «⇥ Відступ» додає або прибирає сам відступ. Shift+Enter переносить рядок без відступу. «Список» ділить виділене на пункти.</p>' : ''}
    ${has('quote') ? area('quote', 'Цитата', 3) : ''}
    ${has('after') ? area('after', 'Текст під картками', 4) : ''}
    ${D.framed ? `<h3>${D.sizable ? 'Вкладка: колір і розмір' : 'Рамка, на якій стоїть текст'}</h3>${colorRow('bg', D.sizable ? 'Колір вкладки' : 'Колір картки')}${D.sizable || D.section ? decorUI() : colorRow('line', 'Колір рамки')}${D.sizable ? '<h3>Розмір вкладки</h3>' + cardSize() : ''}` : ''}${D.sizable && has('photos') && type !== 'reviews' ? edges() : ''}
    ${D.section && R.PER.includes(type) ? perRow() : ''}${!D.one && D.placed ? layouts() : ''}
    ${has('photos') ? `<h3>${D.one ? 'Фото розділу' : 'Фотографії'}</h3><ul class="edlist">${v.photos.map((p, i) => mediaRow('photos', p, i)).join('')}</ul><label class="btn ghost up">${R.icon('image')}${D.one && v.photos.length ? 'Замінити фото' : D.one ? 'Вибрати фото' : 'Додати фото'}<input type="file" id="u-photos" accept="image/*"${D.one ? '' : ' multiple'}></label>${D.one ? '' : '<p class="tip">Можна вибрати кілька фото одразу. Як вони стоятимуть, виберіть вище, у шаблонах.</p>'}` : ''}
    ${has('videos') ? `<h3>Відео</h3><ul class="edlist">${v.videos.map((x, i) => mediaRow('videos', x, i)).join('')}</ul><div class="addrow"><input id="e-video" placeholder="Посилання на YouTube чи інше відео" aria-label="Посилання на відео" inputmode="url"><button type="button" class="btn ghost" data-addvideo>Додати</button></div><label class="btn ghost up">${R.icon('play')}Завантажити відео з пристрою<input type="file" id="u-videos" accept="video/*"></label><p class="tip">З пристрою можна додати відео до ${MB} МБ. Довші краще розмістити на YouTube і вставити посилання.</p>` : ''}
    ${D.placed && (v.photos.length || v.videos.length) ? `<h3>Розташування та поле навколо фото</h3>${D.one ? D.sided ? choose('side', 'Де стоїть текст', [['', 'Звичайне розташування'], ['left', 'Текст ліворуч, фото праворуч'], ['right', 'Текст праворуч, фото ліворуч']]) : '' : type === 'photo' ? '' : choose('pos', 'Де стоїть текст', [['', 'Звичайне розташування'], ['top', 'Над фото'], ['bottom', 'Під фото'], ['left', 'Збоку, ліворуч від фото'], ['right', 'Збоку, праворуч від фото']])}${colorRow('m', type === 'hero' ? 'Колір арки за фото' : 'Колір поля навколо фото')}${type === 'hero' ? '' : `<div class="cardsize"><label>Поля навколо фото: <output data-o="mp">${px(v.box?.mp)}</output><input type="range" data-mp min="0" max="100" step="2" value="${v.box?.mp ?? 14}"></label></div>`}` : ''}
    ${!D.one && D.placed && (v.photos.length || v.videos.length) ? `<h3>Підписи до фото й відео</h3>${bar('cap', 'Підписи')}${choose('capPos', 'Де стоїть підпис', [['', 'Під фото'], ['top', 'Над фото'], ['left', 'Збоку, ліворуч'], ['right', 'Збоку, праворуч']])}` : ''}
    ${has('files') ? `<h3>Документи</h3><ul class="edlist">${v.files.map((x, i) => row('files', i, `<span>${R.icon('file-text')} ${e(x.name)}</span>`)).join('')}</ul><label class="btn ghost up">${R.icon('file-text')}${OPEN ? 'Додати документ' : 'Додати PDF'}<input type="file" id="u-files" accept=".pdf${OPEN ? ',.doc,.docx,.ppt,.pptx,.xls,.xlsx' : ''}" multiple></label><p class="tip">${OPEN ? 'PDF, Word, PowerPoint або Excel до 25 МБ.' : 'Word і PowerPoint поки додавайте посиланням на Google Drive нижче.'}</p>` : ''}
    ${!D.disc && has('links') ? `<h3>Посилання</h3><ul class="edlist">${v.links.map((x, i) => row('links', i, `<div class="lnk"><small>${e(x.url)}</small><input data-lab="${i}" value="${e(x.label)}" placeholder="Напис на кнопці" aria-label="Напис на кнопці"></div>`)).join('')}</ul><div class="addrow"><input id="e-url" placeholder="https://…" aria-label="Адреса посилання" inputmode="url"><input id="e-label" placeholder="Напис на кнопці" aria-label="Напис на кнопці"><button type="button" class="btn ghost" data-addlink>Додати</button></div>${bar('link', 'Написи на кнопках')}` : ''}
    </div><footer><p id="e-status" role="status"></p><button type="button" class="btn ghost" data-close>Скасувати</button><button type="submit" class="btn">Зберегти</button></footer></form>`;
    for (const o of [sels, carets, hist]) for (const k in o) delete o[k];
    dlg.querySelectorAll('[data-rich]').forEach(x => paintRich(x, load(x.dataset.rich)));
    dlg.querySelectorAll('.edlist img').forEach(x => x.loading = 'eager');
    preview(); mock(); glow();
  };
  const sync = () => { const v = D.v, g = id => $('#' + id); if (g('e-date')) v.date = g('e-date').value.trim();
    dlg.querySelectorAll('[data-rich]').forEach(el => { const k = el.dataset.rich, m = readRich(el), lead = m.text.length - m.text.trimStart().length, t = m.text.trim(), r = pack(m.st.slice(lead, lead + t.length), t), a = m.al.slice(m.text.slice(0, lead).split('\n').length - 1).slice(0, t.split('\n').length).map(x => x || '');
      v[k] = t; const rt = v.rt ||= {}; if (r.length || a.some(Boolean) || /\*\*|__/.test(t)) rt[k] = { r, ...(a.some(Boolean) ? { a } : {}) }; else delete rt[k]; }); if (g('e-cat')) v.category = g('e-cat').value; dlg.querySelectorAll('[data-cap]').forEach(i => { const [k, n] = i.closest('[data-media]').dataset.media.split('|'); v[k][+n].caption = i.value.trim(); }); dlg.querySelectorAll('[data-media^="photos"] img').forEach(m => { const x = v.photos[+m.closest('[data-media]').dataset.media.split('|')[1]]; if (x && !x.w && m.naturalWidth) { x.w = m.naturalWidth; x.h = m.naturalHeight; } }); dlg.querySelectorAll('[data-lab]').forEach(i => v.links[+i.dataset.lab].label = i.value.trim()); D.pend = ['e-video', 'e-url', 'e-label', 'e-drive', 'e-golabel'].map(i => g(i)?.value || ''); };
  const redraw = () => { const y = $('.edbody')?.scrollTop || 0; form(); $('.edbody').scrollTop = y; ['e-video', 'e-url', 'e-label', 'e-drive', 'e-golabel'].forEach((id, i) => { if ($('#' + id) && D.pend) $('#' + id).value = D.pend[i]; }); paintIdeas(); };
  const open = d => { D = d; for (const f of ['photos', 'videos', 'files', 'links']) D.v[f] ||= []; D.v.videos = D.v.videos.map(x => typeof x === 'string' ? { src: x } : x); form(); if (!dlg.open) dlg.showModal(); };

  const editItem = (key, it, isNew) => {
    const s = R.section(key), all = ['title', 'date', 'text', 'photos', 'videos', 'files', 'links'];
    const disc = s.type === 'catalog' && !it.parent, contact = s.type === 'contacts';
    open({ key, isNew, disc, v: clone(it), head: disc ? isNew ? 'Нова дисципліна' : 'Змінити дисципліну' : contact ? it.title : isNew ? 'Новий матеріал' : 'Змінити матеріал', cats: disc ? null : R.catsOf(s).length ? R.catsOf(s) : null,
      fields: contact ? ['title', 'text'] : s.type === 'chips' ? ['title'] : s.type === 'reviews' ? ['text', 'title', 'date', 'photos'] : disc ? ['title', 'text', 'links'] : all,
      titleLabel: disc || s.type === 'chips' ? 'Назва дисципліни' : s.type === 'reviews' ? 'Ім’я автора (за згодою)' : 'Назва',
      dateLabel: s.type === 'timeline' ? 'Рік або період' : s.type === 'reviews' ? 'Курс або група (за бажанням)' : '',
      textLabel: contact ? it.title : s.type === 'reviews' ? 'Текст відгуку' : 'Опис' });
  };
  const editTile = (key, id) => { const o = (R.section(key).items || []).find(x => x.id === id); open({ key, head: 'Картка розділу', v: { id, text: '', ...clone(o || {}), title: o?.title || R.page(id).name }, fields: ['title', 'text'], textLabel: 'Короткий опис (за бажанням)' }); };
  const editSection = key => { const s = R.section(key); open({ key, section: 1, one: s.type !== 'photo', head: s.title || 'Картинка', titleLabel: s.type === 'photo' ? 'Заголовок (за бажанням)' : 'Заголовок', v: { look: s.look || '', grid: s.grid || '', mob: s.mob || '', capPos: s.capPos || '', card: clone(s.card || {}), per: s.per || '', view: s.view || '', win: clone(s.win || {}), tabs: s.tabs && [...s.tabs], perMob: s.perMob || '', title: s.title, sub: s.sub, quote: s.quote, after: s.after, text: s.text || '', st: clone(s.st || {}), rt: clone(s.rt || {}), box: clone(s.box || {}), side: s.side || '', photos: clone(s.photos || []) }, fields: ['tiles', 'news', 'chips', 'contacts'].includes(s.type) ? ['title'] : ['title', 'text', ...['sub', 'quote', 'after'].filter(k => k in s), ...(['hero', 'split', 'timeline', 'photo'].includes(s.type) ? ['photos'] : [])], textLabel: s.type === 'photo' ? 'Текст під картинкою (за бажанням)' : 'Текст розділу' }); };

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
        if (kind === 'photos') { if (D.one) D.v.photos = []; D.v.photos.push({ src, caption: '', ...(data.w ? { w: data.w, h: data.h } : {}), ...(R.section(D.key).type === 'photo' ? { size: 100 } : D.one ? {} : { size: 50 }) }); } else D.v[kind].push({ src, name: f.name });
      } catch (x) { err = x?.message || 'Не вдалося завантажити файл.'; }
    }
    if (kind === 'photos' && D === mine && R.section(D.key).type === 'photo' && D.v.photos.length > 1 && !D.v.grid) D.v.grid = 'rows';
    busy--;
    if (D === mine) { sync(); redraw(); st().textContent = err || 'Завантажено. Натисніть «Зберегти».'; }
  });
  const https = u => { u = u.trim(); if (u && !/^\w+:/.test(u)) u = 'https://' + u; u = u.replace(/^http:/, 'https:'); return R.url(u) && /^https:/.test(u) ? u : ''; };
  const takePending = () => {
    const g = id => $('#' + id)?.value.trim() || ''; let bad = '';
    if (g('e-video')) { const u = https(g('e-video')); u ? D.v.videos.push({ src: u, size: 50 }) : bad = 'Перевірте посилання на відео.'; if (u) $('#e-video').value = ''; }
    if ($('#e-drive')) { const w = https(g('e-drive')), u = /^https:\/\/[^\s\/]+\.[^\s\/.]{2,}(\/\S*)?$/.test(w) ? w : '', rest = D.v.links.slice(1); if (g('e-drive') && !u) bad = 'Перевірте посилання на Google Диск.'; else { if (u && u !== D.v.links[0]?.url) D.v.added = Date.now(); D.v.links = u ? [{ url: u, label: g('e-golabel') || R.GO }, ...rest] : rest; } }
    if (g('e-url')) { const u = https(g('e-url')); u ? D.v.links.push({ url: u, label: g('e-label') }) : bad = 'Перевірте адресу посилання.'; if (u) $('#e-url').value = $('#e-label').value = ''; }
    return bad;
  };
  dlg.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    const k = t.closest('[data-look]')?.dataset.look;
    const f = t.closest('[data-box]')?.dataset.box, pal = t.closest('.swatches');
    if ('page' in t.dataset) return pickOnPage(t);
    if ('fonts' in t.dataset) { const x = t.closest('.look').querySelector('.fontlist'); if (!x.children.length) fillFonts(x); x.hidden = !x.hidden; t.setAttribute('aria-expanded', !x.hidden); if (!x.hidden) { const l = t.closest('.look'); l.querySelector('.swatches').hidden = true; l.querySelectorAll('[data-pal],[data-pal2]').forEach(x => x.setAttribute('aria-expanded', false)); } if (!x.hidden) x.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }); return preview(); }
    if ('font' in t.dataset) return setLook(k, 'f', t.dataset.font);
    if ('kind' in t.dataset) { const p = t.closest('.swatches'), k = t.dataset.kind; p.querySelectorAll('[data-kind]').forEach(x => x.setAttribute('aria-pressed', x === t)); p.querySelectorAll('[data-of]').forEach(x => x.hidden = !!k && x.dataset.of !== k); p.querySelector('.sets').scrollTop = 0; return; }
    if (t.dataset.takeBest) { const c = t.dataset.takeBest, p = t.closest('.swatches'); useColor(t, c); return p.querySelector(`[data-take-best="${c}"]`)?.focus({ preventScroll: true }); }
    if (f && t.dataset.color) return setBox(f, t.dataset.color);
    if (t.dataset.or !== undefined || t.dataset.fr !== undefined) { const w = 'or' in t.dataset ? 'or' : 'fr'; return setBox(w, t.dataset[w]); }
    if ('ideas' in t.dataset) return showIdeas(0);
    if ('more' in t.dataset) return showIdeas((D.ideas?.seed || 0) + 1);
    if (t.dataset.idea) return takeIdea(+t.dataset.idea);
    if ('back' in t.dataset) return takeIdea(-1);
    if (f && 'reset' in t.dataset) return setBox(f, '');
    if (t.dataset.align) return setLook(k, 'a', current(k).a === t.dataset.align ? '' : t.dataset.align);
    if (t.dataset.color) return useColor(t, t.dataset.color);
    if ('par' in t.dataset) return paragraph(k);
    if ('ind' in t.dataset) return indent(k);
    if (t.dataset.list) return makeList(k, t.dataset.list);
    if ('undo' in t.dataset) return undo(k);
    if (t.dataset.tog) return toggle(k, t.dataset.tog);
    if ('pal' in t.dataset || t.dataset.pal2) { const l = t.closest('.look'), p = l.querySelector('.swatches'), slot = t.dataset.pal2 || 'c', other = !f && (l.dataset.slot || 'c') !== slot; if (!f) l.dataset.slot = slot; if (!p.hsv) picker(p); if (!f) p.querySelector('[data-reset]').textContent = { c: 'Скинути все', uc: 'Прибрати підкреслення', oc: 'Прибрати окантовку' }[slot]; p.hidden = other ? false : !p.hidden; preview(); l.querySelectorAll('[data-pal],[data-pal2]').forEach(x => x.setAttribute('aria-expanded', false)); const fl = t.closest('.look').querySelector('.fontlist'); if (fl && !p.hidden) { fl.hidden = true; t.closest('.look').querySelector('[data-fonts]').setAttribute('aria-expanded', false); } return t.setAttribute('aria-expanded', !p.hidden); }
    if ('reset' in t.dataset && ['uc', 'oc'].includes(t.closest('.look').dataset.slot)) { const c = t.closest('.look').dataset.slot; setLook(k, c, ''); return setFx(k, c[0], ''); }
    if ('reset' in t.dataset) { if (onSel(k, (m, a, z) => { for (let i = a; i < z; i++) m.st[i] = {}; const n = p => m.text.slice(0, p).split('\n').length - 1; for (let i = n(a); i <= n(z - 1); i++) m.al[i] = ''; })) return; sync(); if (D.v.rt) delete D.v.rt[k]; delete D.v.st?.[k]; return redraw(); }
    if ('close' in t.dataset) dlg.close();
    else if ('cardreset' in t.dataset) { sync(); D.v.card = {}; redraw(); }
    else if ('lay' in t.dataset) { sync(); D.v.grid = t.dataset.lay; redraw(); dlg.querySelector(`[data-lay="${t.dataset.lay}"]`)?.focus({ preventScroll: true }); }
    else if (t.dataset.view) { sync(); D.v.view = t.dataset.view; redraw(); dlg.querySelector(`[data-view="${t.dataset.view}"]`)?.focus({ preventScroll: true }); }
    else if ('look2' in t.dataset) { sync(); const k = t.dataset.look2, area = D.section && R.section(D.key).type !== 'photo' ? D.v.win ||= {} : D.v.card ||= {}; D.v.look = k; if (k === 'thin') area.p = 3; else delete area.p; redraw(); dlg.querySelector(`[data-look2="${k}"]`)?.focus({ preventScroll: true }); }
    else if ('winreset' in t.dataset) { sync(); D.v.win = {}; redraw(); }
    else if ('per' in t.dataset) { sync(); D.v.per = t.dataset.per; redraw(); dlg.querySelector(`[data-per="${t.dataset.per}"]`)?.focus({ preventScroll: true }); }
    else if (t.dataset.perm) { sync(); D.v.perMob = t.dataset.perm; redraw(); dlg.querySelector(`[data-perm="${t.dataset.perm}"]`)?.focus({ preventScroll: true }); }
    else if (t.dataset.mob) { sync(); D.v.mob = t.dataset.mob; redraw(); dlg.querySelector(`[data-mob="${t.dataset.mob}"]`)?.focus({ preventScroll: true }); }
    else if (t.dataset.mv) { sync(); const [k, i, n] = t.dataset.mv.split('|'), a = D.v[k]; a.splice(+i + +n, 0, a.splice(+i, 1)[0]); redraw(); }
    else if (t.dataset.rm) { sync(); const [k, i] = t.dataset.rm.split('|'); D.v[k].splice(+i, 1); redraw(); }
    else if ('addvideo' in t.dataset || 'addlink' in t.dataset) { const bad = takePending(); sync(); redraw(); $('#e-status').textContent = bad; }
  });
  // Кнопки панелі не знімають виділення в тексті
  dlg.addEventListener('mousedown', e => { if (e.target.closest('.look button,.wheel,[data-shotc],.sets')) e.preventDefault(); });
  // Колірне коло: можна вести пальцем або мишею
  let drag = null;
  const onWheel = e => { const w = drag, p = w.closest('.swatches'), b = w.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 2 - 1, y = (e.clientY - b.top) / b.height * 2 - 1; p.hsv = { h: (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, s: Math.min(1, Math.hypot(x, y)), v: p.lit ? Math.max(p.hsv.v, .05) : Math.max(p.hsv.v, .9) }; p.lit = true; paintColor(w, p); };
  let wait = 0, quiet = false;
  const paintColor = (el, p) => { showWheel(p); if (wait) return; wait = requestAnimationFrame(() => { wait = 0; if (!el.isConnected) return; useColor(el, toHex(p.hsv)); quiet = true; }); };
  const calm = () => { drag = null; setTimeout(() => { quiet = false; }, 60); };
  dlg.addEventListener('pointerdown', e => { const w = e.target.closest('.wheel'); if (w) { drag = w; w.setPointerCapture(e.pointerId); onWheel(e); return; }
    if ('shotc' in e.target.dataset) { const c = e.target, b = c.getBoundingClientRect(), d = c.getContext('2d').getImageData(Math.min(c.width - 1, Math.max(0, Math.round((e.clientX - b.left) / b.width * c.width))), Math.min(c.height - 1, Math.max(0, Math.round((e.clientY - b.top) / b.height * c.height))), 1, 1).data; useColor(c, '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('')); } });
  dlg.addEventListener('pointermove', e => { if (drag) onWheel(e); });
  dlg.addEventListener('pointerup', calm); dlg.addEventListener('pointercancel', calm);
  dlg.addEventListener('change', async e => { if ('val' in e.target.dataset || 'sat' in e.target.dataset) calm(); if (!('shot' in e.target.dataset) || !e.target.files[0]) return; const box = e.target.closest('.swatches').querySelector('.shotbox');
    try { const b = await createImageBitmap(e.target.files[0], { imageOrientation: 'from-image' }), k = Math.min(1, 900 / Math.max(b.width, b.height)), c = box.querySelector('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); c.getContext('2d', { willReadFrequently: true }).drawImage(b, 0, 0, c.width, c.height); box.hidden = false; box.scrollIntoView({ block: 'nearest' }); } catch { $('#e-status').textContent = 'Не вдалося прочитати це фото. Збережіть його як JPG або PNG.'; } });
  dlg.addEventListener('toggle', e => { if (e.target.dataset.fold && D) (D.folds ||= {})[e.target.dataset.fold] = e.target.open; }, true);
  dlg.addEventListener('focusin', glow); dlg.addEventListener('focusout', () => setTimeout(glow));
  dlg.addEventListener('paste', e => { const el = e.target.closest?.('[data-rich]'); if (!el) return; e.preventDefault(); const k = el.dataset.rich, c = e.clipboardData, html = c.getData('text/html'), text = c.getData('text/plain').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');
    let ls = html && LONG.includes(k) ? fromHtml(html, k) : [];
    if (!ls.length) { const m = readRich(el), s = getSelection(), p = s.rangeCount && el.contains(s.anchorNode) ? offset(m, s.anchorNode, s.anchorOffset) : 0, o = m.text[p - 1] && m.text[p - 1] !== '\n' ? m.st[p - 1] : {}; ls = (['title', 'sub'].includes(k) ? text.replace(/\s*\n\s*/g, ' ').trim() : text).split('\n').map(x => { const t = LONG.includes(k) ? x.replace(/^(\t| {3,})\s*/, '') : x; return { t, st: t.split('').map(() => ({ ...o })), a: t !== x ? 'in' : '' }; }); }
    if (ls.length) insertLines(k, ls); });
  dlg.addEventListener('drop', e => { if (e.target.closest?.('[data-rich]')) e.preventDefault(); });
  dlg.addEventListener('beforeinput', e => { const el = e.target.closest?.('[data-rich]'); if (!el) return; if (/^format/.test(e.inputType)) { e.preventDefault(); const f = { formatBold: 'b', formatItalic: 'i', formatUnderline: 'u' }[e.inputType]; if (f === 'u') setFx(el.dataset.rich, 'u', on(current(el.dataset.rich).u) ? '' : '1'); else if (f) toggle(el.dataset.rich, f); } else if (/^insert(Paragraph|LineBreak)$/.test(e.inputType)) { const k = el.dataset.rich; if (['title', 'sub'].includes(k)) return e.preventDefault(); if (LONG.includes(k) && e.cancelable) { e.preventDefault(); keep(k); enter(k, e.inputType === 'insertParagraph'); } }
    else if (e.inputType === 'deleteContentBackward' && LONG.includes(el.dataset.rich) && e.cancelable && live() && !sels[el.dataset.rich] && (() => { const k = el.dataset.rich, ls = toLines(readRich(el)), [n, i] = locate(ls, carets[k]); if (i || !hasIn(ls[n].a)) return false; keep(k); ls[n].a = alignOf(ls[n].a); commit(k, ls, carets[k]); return true; })()) e.preventDefault();
    else if (e.inputType === 'historyUndo') { e.preventDefault(); undo(el.dataset.rich); }
    else { const k = el.dataset.rich, now = Date.now(); if (now - (el.kept || 0) > 1200 || /^delete/.test(e.inputType) && sels[k]) keep(k); el.kept = now; } });
  dlg.addEventListener('keydown', e => { if (e.key === 'Enter' && 'hex' in e.target.dataset) return e.preventDefault(); const el = e.target.closest?.('[data-rich]'); if (el && (e.ctrlKey || e.metaKey) && !e.shiftKey && e.code === 'KeyZ') { e.preventDefault(); undo(el.dataset.rich); } });
  dlg.addEventListener('input', e => { const { st, m, v: opt } = e.target.dataset; if (opt) D.v[opt] = e.target.value; const cs = e.target.dataset.card; if (cs) { const c = D.v.card ||= {}; if (cs === 'p') c.p = +e.target.value; else if (e.target.value && e.target.value !== '0') c[cs] = cs === 'a' ? e.target.value : +e.target.value; else delete c[cs]; showCard(); } const wk = e.target.dataset.win; if (wk) { const w = D.v.win ||= {}, n = +e.target.value; if (wk === 'h' && n < 80 || wk === 'w' && n > 99) delete w[wk]; else w[wk] = n; showWin(); } if ('tabs' in e.target.dataset) { D.v.tabs = [...new Set(e.target.value.split('\n').map(x => x.trim()).filter(Boolean))]; showWin(); } if ('mp' in e.target.dataset) { (D.v.box ||= {}).mp = +e.target.value; dlg.querySelector('[data-o=mp]').textContent = px(D.v.box.mp); showLayout(); } if ('val' in e.target.dataset) { const p = e.target.closest('.swatches'); p.hsv.v = e.target.value / 100; p.lit = true; paintColor(e.target, p); } if ('sat' in e.target.dataset) { const p = e.target.closest('.swatches'); p.hsv = withSat(p.hsv, e.target.value / 100); p.lit = true; paintColor(e.target, p); } if ('os' in e.target.dataset) { (D.v.box ||= {}).os = +e.target.value; preview(); } if ('rd' in e.target.dataset) setBox('rd', e.target.value); if ('hex' in e.target.dataset) { const x = e.target.value.trim().replace(/^#?/, '#').toLowerCase(); if (/^#[0-9a-f]{6}$/.test(x)) useColor(e.target, x); } if ('fit' in e.target.dataset) { const [k, i] = e.target.closest('[data-media]').dataset.media.split('|'); D.v[k][+i].fit = e.target.checked ? 'in' : ''; mock(); } if (st) (['u', 'o', 't'].includes(st) ? setFx : setLook)(e.target.closest('[data-look]').dataset.look, st, e.target.value); if (m) { const [k, i] = e.target.closest('[data-media]').dataset.media.split('|'); const x = D.v[k][+i]; if (m === 'hp') { x.fmt = 'own'; x.hp = +e.target.value; } else if (m === 'fmt' && e.target.value === 'own') { x.hp = hpOf(x, k === 'videos'); x.fmt = 'own'; } else x[m] = m === 'size' ? +e.target.value : e.target.value; mock(); } });
  dlg.addEventListener('close', () => { if (!picking) D = null; });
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
        if (section) { if (v.title || type === 'photo') s.title = v.title; if (type === 'photo') for (const k of ['card', 'look', 'grid', 'mob', 'capPos']) s[k] = v[k]; if (R.PER.includes(type)) { s.per = v.per; s.perMob = v.perMob; s.view = v.view; s.win = v.win; s.look = v.look;
          if (v.tabs) { const was = R.catsOf(s); if (was.length === v.tabs.length) for (const x of s.items) { const n = was.indexOf(x.category); if (n >= 0 && !v.tabs.includes(x.category)) x.category = v.tabs[n]; } s.tabs = v.tabs; } } s.st = v.st; s.rt = v.rt; s.box = v.box; s.side = v.side; for (const k of D.fields) if (['text', 'sub', 'quote', 'after'].includes(k)) s[k] = v[k]; if (['hero', 'split', 'timeline', 'photo'].includes(type)) s.photos = v.photos; s.touched = true; return; }
        const i = s.items.findIndex(x => x.id === v.id);
        i >= 0 ? s.items[i] = v : s.items.push(Object.assign(v, { added: Date.now() }));
      });
      { const now = R.section(key); // Показати щойно збережений матеріал: відкрити його вкладку або догортати до нього
        if (!section && R.viewOf(now) === 'tabs') { const c = R.catsOf(now), f = c.length ? S.filter[key] && v.category : v.id; if (f !== S.filter[key]) { S.filter[key] = f; draw(); } }
        if (!section) { const el = document.querySelector(`main .track [data-id="${v.id}"]`); el?.closest('.cards>*')?.scrollIntoView({ block: 'nearest', inline: 'center' }); } }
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
    else if (ed === 'add') { const v = { id: uid(), title: '', category: t.dataset.cat || (R.catsOf(s).includes(S.filter[key]) ? S.filter[key] : R.catsOf(s)[0]) }; if (t.dataset.parent) v.parent = t.dataset.parent; else if (s.type === 'catalog') delete v.category; editItem(key, v, true); }
    else if (ed === 'slot') { const n = +t.dataset.slot, label = s.slots[n], v = { id: uid(), slot: n, title: ['timeline', 'gallery', 'reviews', 'docs'].includes(s.type) ? '' : label.split(':')[0] }; { const c = R.catsOf(s); if (c.length) v.category = c.includes(label) ? label : c[0]; } editItem(key, v, true); }
    else {
      if (ed === 'del') {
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
          if (s.type === 'events') { // порядок на сторінці: новіші вище, у вкладці лише її матеріали
            const f = S.filter[key], shown = x.items.filter(y => !f || y.category === f).sort((p, q) => (q.added || 0) - (p.added || 0)), n = shown.findIndex(y => y.id === id), o = shown[n + (ed === 'up' ? -1 : 1)], me = shown[n];
            if (o) { const [p, q] = [me.added || 0, o.added || 0]; me.added = p === q ? q + (ed === 'up' ? 1 : -1) : q; if (p !== q) o.added = p; } return; }
          const mates = x.items.map((y, n) => n).filter(n => x.items[n].parent === x.items[i].parent && (!x.items[i].parent || x.items[n].category === x.items[i].category)), j = mates[mates.indexOf(i) + (ed === 'up' ? -1 : 1)];
          if (j === undefined) return;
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
