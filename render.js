/* СПІЛЬНІ КОМПОНЕНТИ СТОРІНОК. Кожен тип розділу має свою функцію в T. */
(function (root) {
  const ICONS = root.ICONS || require('./icons.js');
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  // S — стан: сторінки, режим адрес (multi — окремі файли, single — #маршрути), режим редагування
  const S = { site: null, mode: 'multi', edit: false, filter: {}, page: 'home' };
  const link = (p, s) => S.mode === 'multi' ? (p === 'home' ? 'index' : p) + '.html' + (s ? '#' + s : '') : '#' + p + (s ? '--' + s : '');
  const page = id => S.site.pages.find(p => p.id === id);
  const section = key => { const [p, s] = key.split('/'); return page(p).sections.find(x => x.id === s); };
  // Дозволені адреси: https, завантажені файли та файли самого сайту
  const url = u => /^(https:\/\/|\/_blob\/[\w-]+$|(img|files|uploads)\/[^:]*$|[\w-]+\.(jpe?g|png|webp)$)/.test(u || '') ? esc(u) : '';
  const inline = t => esc(t).replace(/\*\*(.+?)\*\*/gs, '<strong>$1</strong>').replace(/__(.+?)__/gs, '<em>$1</em>');
  const rich = t => !t ? '' : String(t).split(/\n\s*\n/).map(b => {
    let out = '', list = [], par = [];
    const flush = () => { if (list.length) out += '<ul>' + list.map(x => `<li>${inline(x)}</li>`).join('') + '</ul>'; if (par.length) out += `<p>${par.map(inline).join('<br>')}</p>`; list = []; par = []; };
    for (const l of b.split('\n')) { if (/^\s*[-•]\s+/.test(l)) { if (par.length) flush(); list.push(l.replace(/^\s*[-•]\s+/, '')); } else if (l.trim()) { if (list.length) flush(); par.push(l); } }
    flush(); return out;
  }).join('');
  const plain = t => String(t || '').replace(/\*\*|__/g, '').replace(/^\s*[-•]\s+/gm, '').replace(/\s+/g, ' ').trim();
  const cut = (t, n) => { t = plain(t); return t.length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t; };
  // Оформлення тексту, яке вибирає власниця: колір, розмір, жирність, шрифт
  const FONTS = { golos: ['Golos Text', 'Golos,Arial,sans-serif'], oran: ['Oranienbaum', 'Oranienbaum,Georgia,serif'], mont: ['Montserrat', 'Montserrat,Arial,sans-serif', 1], roboto: ['Roboto', 'Roboto,Arial,sans-serif', 1], lora: ['Lora', 'Lora,Georgia,serif', 1], play: ['Playfair Display', '"Playfair Display",Georgia,serif', 1], comf: ['Comfortaa', 'Comfortaa,Arial,sans-serif', 1], caveat: ['Caveat (рукописний)', 'Caveat,cursive', 1], times: ['Times New Roman', '"Times New Roman",Times,serif'], arial: ['Arial', 'Arial,Helvetica,sans-serif'], georgia: ['Georgia', 'Georgia,serif'],
    marckscript: ['Marck Script', '"Marck Script",cursive', 1], badscript: ['Bad Script', '"Bad Script",cursive', 1], pacifico: ['Pacifico', '"Pacifico",cursive', 1], greatvibes: ['Great Vibes', '"Great Vibes",cursive', 1], comforter: ['Comforter', '"Comforter",cursive', 1], shantellsans: ['Shantell Sans', '"Shantell Sans",cursive', 1], pangolin: ['Pangolin', '"Pangolin",cursive', 1], neucha: ['Neucha', '"Neucha",cursive', 1], amaticsc: ['Amatic SC', '"Amatic SC",cursive', 1], balsamiqsans: ['Balsamiq Sans', '"Balsamiq Sans",cursive', 1], kurale: ['Kurale', '"Kurale",cursive', 1],
    lobster: ['Lobster', '"Lobster",fantasy', 1], pattaya: ['Pattaya', '"Pattaya",fantasy', 1], ruslandisplay: ['Ruslan Display', '"Ruslan Display",fantasy', 1], monomakh: ['Monomakh', '"Monomakh",fantasy', 1], oi: ['Oi', '"Oi",fantasy', 1], kablammo: ['Kablammo', '"Kablammo",fantasy', 1], rubikbubbles: ['Rubik Bubbles', '"Rubik Bubbles",fantasy', 1], rubikwetpaint: ['Rubik Wet Paint', '"Rubik Wet Paint",fantasy', 1], rubikpuddles: ['Rubik Puddles', '"Rubik Puddles",fantasy', 1], rubikgemstones: ['Rubik Gemstones', '"Rubik Gemstones",fantasy', 1], rubikvinyl: ['Rubik Vinyl', '"Rubik Vinyl",fantasy', 1], rubikmaze: ['Rubik Maze', '"Rubik Maze",fantasy', 1], pressstart2p: ['Press Start 2P', '"Press Start 2P",fantasy', 1], climatecrisis: ['Climate Crisis', '"Climate Crisis",fantasy', 1], underdog: ['Underdog', '"Underdog",fantasy', 1], kellyslab: ['Kelly Slab', '"Kelly Slab",fantasy', 1],
    unbounded: ['Unbounded', '"Unbounded",sans-serif', 1], delagothicone: ['Dela Gothic One', '"Dela Gothic One",sans-serif', 1], russoone: ['Russo One', '"Russo One",sans-serif', 1], yesevaone: ['Yeseva One', '"Yeseva One",sans-serif', 1], rubikmonoone: ['Rubik Mono One', '"Rubik Mono One",sans-serif', 1], stalinistone: ['Stalinist One', '"Stalinist One",sans-serif', 1], seymourone: ['Seymour One', '"Seymour One",sans-serif', 1], daysone: ['Days One', '"Days One",sans-serif', 1], tektur: ['Tektur', '"Tektur",sans-serif', 1], oswald: ['Oswald', '"Oswald",sans-serif', 1], yanonekaffeesatz: ['Yanone Kaffeesatz', '"Yanone Kaffeesatz",sans-serif', 1], poiretone: ['Poiret One', '"Poiret One",sans-serif', 1], handjet: ['Handjet', '"Handjet",sans-serif', 1],
    prata: ['Prata', '"Prata",serif', 1], forum: ['Forum', '"Forum",serif', 1], cormorantgaramond: ['Cormorant Garamond', '"Cormorant Garamond",serif', 1], cormorantunicase: ['Cormorant Unicase', '"Cormorant Unicase",serif', 1], philosopher: ['Philosopher', '"Philosopher",serif', 1], alice: ['Alice', '"Alice",serif', 1], merriweather: ['Merriweather', '"Merriweather",serif', 1], ptserif: ['PT Serif', '"PT Serif",serif', 1], oldstandardtt: ['Old Standard TT', '"Old Standard TT",serif', 1], vollkorn: ['Vollkorn', '"Vollkorn",serif', 1], gabriela: ['Gabriela', '"Gabriela",serif', 1], bonanova: ['Bona Nova', '"Bona Nova",serif', 1],
    montserratalternates: ['Montserrat Alternates', '"Montserrat Alternates",sans-serif', 1], opensans: ['Open Sans', '"Open Sans",sans-serif', 1], nunito: ['Nunito', '"Nunito",sans-serif', 1], raleway: ['Raleway', '"Raleway",sans-serif', 1], manrope: ['Manrope', '"Manrope",sans-serif', 1], jura: ['Jura', '"Jura",sans-serif', 1], exo2: ['Exo 2', '"Exo 2",sans-serif', 1], tenorsans: ['Tenor Sans', '"Tenor Sans",sans-serif', 1], marmelad: ['Marmelad', '"Marmelad",sans-serif', 1], geologica: ['Geologica', '"Geologica",sans-serif', 1], playsans: ['Play', '"Play",sans-serif', 1], ubuntu: ['Ubuntu', '"Ubuntu",sans-serif', 1] };
  const loaded = {};
  // Підкреслення u: [стиль, товщина, відступ]; маркер — товста лінія, що заходить під літери
  const LINES = { 1: ['solid', '1.5px'], 2: ['solid', '4px'], 3: ['double', '1.5px'], 4: ['dotted', '3px'], 5: ['dashed', '2px'], 6: ['wavy', '1.5px'], 7: ['solid', '.55em', '-.36em'] };
  const hex = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '';
  const css = o => {
    if (!o) return '';
    const f = Object.hasOwn(FONTS, o.f || '') && FONTS[o.f], n = Math.round(+o.s), out = [];
    if (f && f[2] && !loaded[o.f] && typeof document !== 'undefined') { loaded[o.f] = 1; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${f[1].split(',')[0].replace(/"/g, '').replace(/ /g, '+')}:wght@400;700&display=swap`; document.head.append(l); }
    if (/^#[0-9a-f]{6}$/i.test(o.c || '')) out.push('color:' + o.c);
    if (n >= 10 && n <= 80) out.push(`font-size:min(${n}px,10vw)`, `line-height:${n > 24 ? 1.2 : 1.5}`);
    if (o.b === '400' || o.b === '700') out.push('font-weight:' + o.b);
    if (o.i === '1' || o.i === '0') out.push('font-style:' + (o.i === '1' ? 'italic' : 'normal'));
    if (f) out.push('font-family:' + f[1]);
    const ln = LINES[o.u], uc = hex(o.uc), oc = hex(o.oc) || '#f8e3b4', w = +o.o;
    if (ln) out.push('text-decoration-line:underline', `text-decoration-style:${ln[0]}`, `text-decoration-color:${uc || (ln[2] ? 'color-mix(in srgb,currentColor 28%,transparent)' : 'currentColor')}`, `text-decoration-thickness:${ln[1]}`, `text-underline-offset:${ln[2] || '.22em'}`, ...(ln[2] ? ['text-decoration-skip-ink:none'] : []));
    if (o.o === '0') out.push('text-shadow:none');
    else if (w >= 1 && w <= 3) out.push('text-shadow:' + [w, ...(w > 1 ? [w / 2] : [])].flatMap(r => Array.from({ length: 12 }, (_, i) => `${+(r * Math.cos(i * Math.PI / 6)).toFixed(2)}px ${+(r * Math.sin(i * Math.PI / 6)).toFixed(2)}px 0 ${oc}`)).join(','));
    else if (o.o === 'sh') out.push(`text-shadow:.08em .08em 0 ${oc}`);
    else if (o.o === 'gl') out.push(`text-shadow:0 0 .2em ${oc},0 0 .45em ${oc},0 0 .7em ${oc}`);
    if (/^[0-3]$/.test(o.t || '')) out.push(`text-transform:${o.t === '1' || o.t === '3' ? 'uppercase' : 'none'}`, `letter-spacing:${o.t === '2' || o.t === '3' ? '.12em' : 'normal'}`);
    if (/^(left|center|right|justify)$/.test(o.a || '')) out.push('text-align:' + o.a);
    return out.join(';');
  };
  /* Оформлення окремих слів і рядків: it.rt[поле] = { r: [[від, до, { c, s, b, i, f }]], a: [вирівнювання кожного рядка] } */
  const runs = (t, a, z, list) => {
    let out = '', i = a;
    for (const [x, y, o] of list || []) { const m = Math.max(x, i), n = Math.min(y, z); if (n <= m) continue; const c = css({ ...o, a: '' }); out += esc(t.slice(i, m)) + (c ? `<span style="${esc(c)}">${esc(t.slice(m, n))}</span>` : esc(t.slice(m, n))); i = n; }
    return out + esc(t.slice(i, z));
  };
  // Рядок у d.a: вирівнювання і «in» — відступ першого слова, наприклад 'justify in'
  const lineAlign = (d, n) => { const w = String((d.a || [])[n] || '').split(' '), a = css({ a: w.find(x => x !== 'in') }); return [a, w.includes('in') && 'text-indent:2.2em'].filter(Boolean).join(';'); };
  // Короткий текст (назва, підзаголовок, цитата)
  const tx = (it, k, block) => { const d = it.rt && it.rt[k], t = String(it[k] == null ? '' : it[k]); if (!d) return esc(t); let at = 0;
    return t.split('\n').map((l, n) => { const h = runs(t, at, at + l.length, d.r), a = block && lineAlign({ a: d.a }, n); at += l.length + 1; return a ? `<span style="${a}">${h}</span>` : h; }).join(block ? '\n' : ' '); };
  // Довгий текст: абзаци, списки, власне вирівнювання рядків
  const full = (it, k) => {
    const t = String(it[k] == null ? '' : it[k]), d = (it.rt && it.rt[k]) || (/\*\*|__/.test(t) ? null : {}); if (!d) return rich(t);
    let out = '', list = [], kind = '', from = 1, par = [], pa = '', tight = 0, at = 0;
    const flush = () => { if (list.length) out += kind === 'ol' ? `<ol${from > 1 ? ` start="${from}"` : ''}>${list.join('')}</ol>` : `<ul>${list.join('')}</ul>`; if (par.length) out += `<p${tight ? ' class="tight"' : ''}${pa ? ` style="${pa}"` : ''}>${par.join('<br>')}</p>`; list = []; par = []; tight = 0; };
    t.split('\n').forEach((l, n) => {
      const m = l.match(/^\s*(?:[-•]|(\d{1,2})[.)])\s+/), a = lineAlign(d, n), z = at + l.length, type = m && (m[1] ? 'ol' : 'ul');
      if (!l.trim()) flush();
      else if (m) { if (par.length || (list.length && kind !== type)) flush(); if (!list.length) { kind = type; from = +m[1] || 1; } list.push(`<li${a ? ` style="${a}"` : ''}>${runs(t, at + m[0].length, z, d.r)}</li>`); }
      else { if (list.length) flush(); else if (par.length && (a !== pa || /indent/.test(a))) { flush(); tight = 1; } pa = a; par.push(runs(t, at, z, d.r)); }
      at = z + 1;
    });
    flush(); return out;
  };
  const sty = (it, k) => { const c = css(it.st && it.st[k]); return c ? ` style="${esc(c)}"` : ''; };
  const body = it => { const c = sty(it, 'text'), t = full(it, 'text'); return c && t ? `<div${c}>${t}</div>` : t; };
  // Текст із власним оформленням; k — ключ поля в st
  const span = (it, k, v) => { const c = css({ ...(it.st && it.st[k]), a: '' }); return c ? `<span style="${esc(c)}">${esc(v)}</span>` : esc(v); };
  const metaLine = it => { const m = [['category', it.category], ['date', it.date]].filter(x => x[1]).map(x => span(it, ...x)).join(' · '); const a = css({ a: ((it.st || {}).category || {}).a || ((it.st || {}).date || {}).a }); return m ? `<p class="meta"${a ? ` style="${a}"` : ''}>${m}</p>` : ''; };
  /* Кольори, які вибирає власниця: box = { bg: картка під текстом, line: рамка, m: поле навколо фото } */
  const HEX = /^#[0-9a-f]{6}$/i;
  const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((a, c, i) => a + c * [.2126, .7152, .0722][i], 0);
  const isDark = h => lum(h) < .22;
  const col = (it, k) => { const c = it && it.box && it.box[k]; return HEX.test(c || '') ? c : ''; };
  // Розмір вкладки: card = { w: ширина у відсотках ряду, h: найменша висота в пікселях, a: де стоїть }
  const cardOf = it => { const c = (it && it.card) || {}; return { w: +c.w >= 20 && +c.w <= 100 ? +c.w : 0, h: +c.h >= 40 && +c.h <= 1200 ? +c.h : 0, a: /^(left|center|right)$/.test(c.a || '') ? c.a : '', p: pad(c.p, 80) }; };
  const pad = (n, max) => typeof n === 'number' && n >= 0 && n <= max ? n : null; // null — звичайні поля
  /* Оздоблення вкладки: box.fr — вид рамки, box.or — візерунок (кути c*, смуги b*, тло), box.oc — його колір, box.os — помітність, box.rd — кути */
  const FRAMES = ['thin', 'solid', 'thick', 'double', 'inner', 'dashed', 'dotted', 'left', 'top', 'hard', 'soft'], ORNS = ['c1', 'c2', 'c3', 'c4', 'b1', 'b2', 'b3', 'b4', 'dots', 'peas', 'flowers', 'leaves', 'stars', 'waves', 'diag', 'grid', 'lines'], ROUND = { 0: '0px', 1: '20px', 2: '34px', 3: '34px 6px', 4: '6px 34px' };
  const decor = it => { const b = (it && it.box) || {}; return bare(it) ? {} : { fr: FRAMES.includes(b.fr) ? b.fr : '', or: ORNS.includes(b.or) ? b.or : '', rd: Object.hasOwn(ROUND, b.rd || '') ? ROUND[b.rd] : '' }; };
  const strength = b => b.os >= 5 && b.os <= 100 ? +b.os : 60;
  const decCls = it => { const d = decor(it); return (d.fr || d.or ? ' dec' : '') + (d.fr ? ` fr fr-${d.fr}` : '') + (d.or ? ` orn or-${d.or}${/^[cb]\d/.test(d.or) ? ` or${d.or[0]}` : ''}` : '') + (d.rd ? ' rd' : ''); };
  const decSty = it => { const d = decor(it), soft = col(it, 'bg') && isDark(col(it, 'bg')) ? '#f8e3b4' : '#813b3d'; return (d.fr ? `--fc:${col(it, 'line') || soft};` : '') + (d.or ? `--oc:${col(it, 'oc') || soft};--oo:${+(strength(it.box) / 100 * (/^[cb]\d/.test(d.or) ? 1 : .45)).toFixed(2)};` : '') + (d.rd ? `--rd:${d.rd};` : ''); };
  const boxCls = it => { const c = cardOf(it); return colorCls(it) + decCls(it) + (c.w ? ' cw' : '') + (c.h ? ' ch' : '') + (c.p !== null ? ' cp' : '') + (c.a ? ' ca-' + c.a : ''); };
  // Поля картки: look = card (звичайні) | thin (тонкі) | none (без полів) | photo (лише фото). Порожньо — як у розділі
  let curLook = '';
  const LOOKS = ['card', 'thin', 'none', 'photo'];
  const lookOf = it => { const l = it.type && it.type !== 'photo' ? '' : LOOKS.includes(it.look) ? it.look : it.type ? '' : curLook; return l === 'card' ? '' : l; };
  const bare = it => ['none', 'photo'].includes(lookOf(it));
  const one = it => medias(it).length === 1 && !beside(it);
  const lkCls = it => { const l = lookOf(it); return l ? ` lk lk-${l}` : ''; };
  const colorCls = it => bare(it) ? '' : (col(it, 'bg') ? ` bgd ${isDark(col(it, 'bg')) ? 'ondark' : 'onlight'}` : '') + (col(it, 'line') ? ' brd' : '');
  const boxSty = it => { const b = col(it, 'bg'), l = col(it, 'line'); const c = cardOf(it), m = it.type && it.type !== 'photo' ? [] : medias(it), x = m[0], dec = decSty(it); return m.length || b || l || dec || c.w || c.h || c.p !== null ? ` style="${dec}${b ? `--bg:${b};` : ''}${l ? `--bl:${l};` : ''}${c.w ? `--cw:${c.w};` : ''}${c.h ? `--ch:${c.h}px;` : ''}${c.p !== null ? `--cp:${c.p}px;` : ''}${x ? `--mr:${(ratioOf(x.x, x.video) || 1.4).toFixed(4)};--ms:${m.length === 1 ? sizeOf(x.x) : 100}` : ''}"` : ''; };
  const beside = it => it.pos === 'left' || it.pos === 'right';
  const isPdf = f => /\.pdf$/i.test(f.name || f.src || '');

  const go = (p, label, s) => `<a class="btn" href="${link(p, s)}">${esc(label)}${icon('chevron-right')}</a>`;
  const img = (ph, cls = '') => url(ph && ph.src) ? `<img class="${cls}" src="${url(ph.src)}" alt="${esc(ph.caption || '')}" loading="lazy">` : '';
  const slotBox = (label, ic = 'image', cls = '') => `<div class="slot ${cls}">${icon(ic)}<span>${esc(label)}</span></div>`;

  const embed = v => {
    const src = srcOf(v);
    if (!url(src)) return '';
    const yt = src.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/), vm = src.match(/vimeo\.com\/(\d+)/);
    if (!/^https:/.test(src)) return `<video controls playsinline preload="metadata" src="${url(src)}"></video>`;
    if (S.mode === 'multi' && (yt || vm)) return `<iframe class="embed" src="${yt ? 'https://www.youtube-nocookie.com/embed/' + yt[1] : 'https://player.vimeo.com/video/' + vm[1]}" title="Відео" allowfullscreen loading="lazy"></iframe>`;
    const where = yt ? 'на YouTube' : vm ? 'на Vimeo' : /drive\.google/.test(src) ? 'на Google Drive' : 'на сайті';
    return `<a class="videolink" href="${url(src)}" target="_blank" rel="noopener">${icon('play')}<span>Дивитися відео ${where}</span></a>`;
  };
  const GO = 'Перейти до матеріалів';
  const driveLinks = d => (d.links || []).filter(x => url(x.url));
  const linkLabel = l => l.label || (/drive\.google|docs\.google/.test(l.url) ? 'Відкрити на Google Drive' : /classroom\.google/.test(l.url) ? 'Перейти до Google Classroom' : 'Перейти на ресурс');
  const buttons = it => {
    const f = (it.files || []).filter(x => url(x.src)).map(x => isPdf(x)
      ? `<button class="btn" data-pdf="${url(x.src)}" data-name="${esc(x.name)}">${icon('file-text')}Переглянути ${esc(x.name)}</button><a class="btn ghost" href="${url(x.src)}" download="${esc(x.name)}" data-save="${esc(x.name)}">${icon('download')}Завантажити</a>`
      : `<a class="btn" href="${url(x.src)}" download="${esc(x.name)}" data-save="${esc(x.name)}">${icon('download')}Завантажити ${esc(x.name)}</a>`).join('');
    const l = (it.links || []).filter(x => url(x.url)).map(x => `<a class="btn ghost" href="${url(x.url)}" target="_blank" rel="noopener">${span(it, 'link', linkLabel(x))}${icon('external-link')}</a>`).join('');
    const a = ((it.st || {}).link || {}).a, j = { center: 'center', right: 'flex-end' }[a]; return f || l ? `<div class="btns"${j ? ` style="justify-content:${j}"` : ''}>${f}${l}</div>` : '';
  };
  /* Фото й відео на сторінці. size — ширина у відсотках рядка, fmt — формат (порожньо: без обрізання) */
  const RATIO = { '16:9': 16 / 9, '9:16': 9 / 16, '4:3': 4 / 3, '3:4': 3 / 4, '1:1': 1 };
  const sizeOf = x => Math.min(100, Math.max(10, +(x && x.size) || 50));
  const srcOf = x => typeof x === 'string' ? x : x.src;
  // Сталий формат: готовий або власний (hp — висота у відсотках ширини)
  const fixedOf = x => x.fmt === 'own' ? 100 / Math.min(300, Math.max(10, +x.hp || 60)) : RATIO[x.fmt];
  const ratioOf = (x, video) => fixedOf(x) || (x.w > 0 && x.h > 0 ? x.w / x.h : video && /^https:/.test(srcOf(x)) ? (/shorts\//.test(srcOf(x)) ? 9 / 16 : 16 / 9) : 0);
  const medias = it => [...(it.photos || []).map((x, i) => ({ x, i })), ...(it.videos || []).map(x => ({ x, video: 1 }))];
  const fig = (key, it, m, k = 1) => {
    const { x, i, video } = m, q = ratioOf(x, video), fixed = video ? q : fixedOf(x);
    const inner = video ? embed(x) : key ? `<button class="zoom" data-photo="${esc(key)}|${esc(it.id)}|${i}" aria-label="Збільшити фото${x.caption ? ': ' + esc(x.caption) : ''}">${img(x)}</button>` : img(x);
    return inner && `<figure class="m${fixed ? ' fixed' : ''}${fixed && x.fit === 'in' ? ' fit' : ''}${x.caption && /^(top|left|right)$/.test(it.capPos || '') ? ' cap-' + it.capPos : ''}" style="--w:${Math.min(100, sizeOf(x) * k)};--r:${(q || 9).toFixed(4)}">${inner}${x.caption ? `<figcaption${sty(it, 'cap')}>${esc(x.caption)}</figcaption>` : ''}</figure>`;
  };
  /* Макети кількох фото: grid = 2 | 3 | 4 | 5 (у ряд), chess (шахматка), lead (одне велике, решта в ряд), strip (стрічка), slider (по одному зі стрілками), one (одне під одним). mob — скільки в ряд на телефоні */
  const GRIDS = ['2', '3', '4', '5', '6', 'rows', 'side', 'mosaic', 'collage', 'chess', 'lead', 'strip', 'slider', 'one'];
  const gridOf = it => GRIDS.includes(it.grid) && medias(it).length > 1 ? it.grid : '';
  const mobOf = it => /^[123]$/.test(it.mob || '') ? +it.mob : gridOf(it) && gridOf(it) !== 'one' ? 2 : 1;
  const chunk = (a, n) => a.length ? [a.slice(0, n), ...chunk(a.slice(n), n)] : [];
  const layout = (key, it, kind) => {
    const all = medias(it), q = m => ratioOf(m.x, m.video) || (m.video ? 16 / 9 : 4 / 3), sum = a => a.reduce((n, m) => n + q(m), 0), plainCap = { ...it, capPos: it.capPos === 'top' ? 'top' : '' };
    const solo = mobOf(it) === 2 && (all.length - (kind === 'lead')) % 2 ? all[all.length - 1] : null;
    const cell = (m, cls = '') => fig(key, plainCap, m).replace('class="m', `class="m${cls}${m === solo ? ' solo' : ''}`).replace(/style="[^"]*"/, `style="--r:${q(m).toFixed(4)}"`);
    if (kind === 'strip') return `<div class="media strip" tabindex="0" role="group" aria-label="Стрічка фото, гортайте вбік">${all.map(m => cell(m)).join('')}</div>`;
    if (kind === 'slider') return roll(`<div class="media strip slide track" tabindex="0" role="group" aria-label="Фото по одному">${all.map(m => cell(m)).join('')}</div>`, all.length);
    if (kind === 'mosaic' || kind === 'collage' || kind === 'side') return `<div class="media ${kind}" style="--sr:${Math.max(1, Math.ceil((all.length - 1) / 2))}">${all.map(m => cell(m)).join('')}</div>`;
    if (kind === 'rows') { // Рівні за висотою ряди: у ряд стає стільки фото, скільки вміщується за шириною
      const rows = [[]]; for (const m of all) { const w = rows[rows.length - 1]; if (w.length && sum(w) + q(m) / 2 > 4.4) rows.push([m]); else w.push(m); }
      return rows.map((w, i) => { const gap = i === rows.length - 1 ? Math.max(0, 4 - sum(w)) / 2 : 0, pad = gap ? `<i class="pad" style="--r:${gap.toFixed(4)}"></i>` : ''; return `<div class="media row" style="--sum:${(sum(w) + gap * 2).toFixed(4)}">${pad}${w.map(m => cell(m)).join('')}${pad}</div>`; }).join('');
    }
    if (kind === 'chess') { // Фото через одне: однакові клітинки, порожні місця між ними
      const r = (all.reduce((n, m) => n + q(m), 0) / all.length).toFixed(4), pad = `<i class="pad" style="--r:${r}"></i>`, one = m => cell(m).replace(/style="[^"]*"/, `style="--r:${r}"`), few = all.length < 3, rows = [];
      for (let i = 0, odd = 1; i < all.length; odd ^= 1) { const a = all.slice(i, i += odd && !few ? 2 : 1).map(one); rows.push(few ? odd ? [a[0], pad] : [pad, a[0]] : odd ? [a[0], pad, a[1] || pad] : [pad, a[0], pad]); }
      return rows.map(w => `<div class="media row" style="--sum:${(w.length * r).toFixed(4)}">${w.join('')}</div>`).join('');
    }
    const n = kind === 'lead' ? Math.min(4, Math.max(2, all.length - 1)) : +kind || 1, rest = kind === 'lead' ? all.slice(1) : all, rows = chunk(rest, n);
    // Висота фото в ряду однакова; неповний ряд не розтягується, а стає посередині
    const full = rows[0].length === n ? sum(rows[0]) : sum(rest) / rest.length * n;
    return (kind === 'lead' ? `<div class="media row first" style="--sum:${q(all[0]).toFixed(4)}">${cell(all[0], ' big')}</div>` : '') + rows.map(w => { const gap = w.length < n ? Math.max(0, full - sum(w)) / 2 : 0, pad = gap ? `<i class="pad" style="--r:${gap.toFixed(4)}"></i>` : ''; return `<div class="media row" style="--sum:${(sum(w) + gap * 2).toFixed(4)}">${pad}${w.map(m => cell(m)).join('')}${pad}</div>`; }).join('');
  };
  // Звичайне розташування: у ряд стає стільки фото, скільки дозволяє їхня ширина у відсотках (до чотирьох).
  // У картці на пів рядка фото займає її ширину, тому відсотки подвоюються
  const gallery = (key, it, half) => {
    const all = medias(it), k = half && !roomy && !isWide(it) ? 2 : 1, kind = gridOf(it), rows = [];
    const wrap = h => kind || mobOf(it) > 1 ? `<div class="lay${kind ? ' g-' + kind : ''}" style="--mc:${mobOf(it)}">${h}</div>` : h;
    if (kind) return field(it, wrap(layout(key, it, kind)));
    for (const m of all) { const last = rows[rows.length - 1]; if (last && !beside(it) && last.length < 4 && last.reduce((n, q) => n + sizeOf(q.x), 0) + sizeOf(m.x) <= 100) last.push(m); else rows.push([m]); }
    const h = rows.map(q => `<div class="media">${q.map(m => fig(key, it, beside(it) ? { ...m, x: { ...m.x, size: 100 } } : m, k)).join('')}</div>`).join('');
    return field(it, all.length ? wrap(h) : h);
  };
  // Поле навколо фото з вибраним кольором
  const field = (it, html) => { const c = col(it, 'm'), p = pad((it.box || {}).mp, 100); return html && (c || p !== null) ? `<div class="mb${c ? isDark(c) ? ' ondark' : ' onlight' : ' clear'}" style="${c ? `--bg:${c};` : ''}${p !== null ? `--mp:${p}px` : ''}">${html}</div>` : html; };
  // Розташування тексту відносно фото: pos = top | bottom | left | right, порожньо — звичайне для цього розділу
  const lay = (key, it, half, text, first) => {
    const g = gallery(key, it, half);
    if (!g) return text;
    if (lookOf(it) === 'photo' && !it.type) return g;
    if (beside(it)) return `<div class="beside ${it.pos}" style="--w:${gridOf(it) ? 60 : Math.min(70, Math.max(30, ...medias(it).map(m => sizeOf(m.x))))}%"><div class="btext">${text}</div><div class="bmedia">${g}</div></div>`;
    return (it.pos ? it.pos === 'bottom' : first) ? g + text : text + g;
  };
  // Стрічка або слайдер зі стрілками
  const roll = (track, n) => `<div class="roll">${track}${n > 1 ? `<div class="snav"><button type="button" data-slide="-1" aria-label="Попереднє">${icon('chevron-left')}</button><span data-count>1 / ${n}</span><button type="button" data-slide="1" aria-label="Наступне">${icon('chevron-right')}</button></div>` : ''}</div>`;
  /* Вікно розділу: view — grid (сітка) | tabs (вкладки) | strip (стрічка) | slider (по одному зі стрілками) | one (одне під одним).
     win = { w: ширина вікна у %, h: висота фото, p: поля всередині карток, g: відстань між ними }, tabs — власні назви вкладок */
  const VIEWS = ['grid', 'tabs', 'strip', 'slider', 'one'];
  const viewOf = s => VIEWS.includes(s.view) ? s.view : s.type === 'events' ? 'tabs' : 'grid';
  const catsOf = s => Array.isArray(s.tabs) ? s.tabs : s.cats || [];
  const winOf = s => { const w = s.win || {}; return { w: w.w >= 30 && w.w < 100 ? +w.w : null, h: w.h >= 80 && w.h <= 900 ? +w.h : null, p: pad(w.p, 80), g: pad(w.g, 80) }; };
  let roomy = false; // картка займає всю ширину вікна
  const wall = (s, key, cls, fn, slotCls = '') => {
    const v = viewOf(s), all = (s.items || []).slice(), cats = catsOf(s), w = winOf(s), e = S.edit, box = ['w', 'h', 'p', 'g'].filter(k => w[k] !== null);
    if (s.type === 'events') all.sort((a, b) => (b.added || 0) - (a.added || 0));
    let f = S.filter[key] || '', list = all, bar = '', single = false;
    const pill = (c, name, n) => `<button data-filter="${key}" data-cat="${esc(c)}" aria-pressed="${f === c}"><span>${esc(name)}</span>${n === undefined ? '' : `<i>${n}</i>`}</button>`;
    if (v !== 'tabs') f = '';
    else if (cats.length) {
      if (!cats.includes(f)) f = '';
      list = f ? all.filter(i => i.category === f) : all;
      bar = [pill('', 'Усі матеріали', all.length), ...cats.map(c => pill(c, c, all.filter(i => i.category === c).length))].join('');
    } else { // Без назв вкладок кожен матеріал є окремою вкладкою
      single = all.length > 0; f = (all.find(i => i.id === f) || all[0] || {}).id || ''; list = all.filter(i => i.id === f);
      if (all.length > 1) bar = all.map((i, n) => pill(i.id, i.title || i.category || `Матеріал ${n + 1}`)).join('');
    }
    const cat = cats.length ? f : '', holes = f && !single ? '' : slots(key, s, slotCls), per = +perOf(s) || 3, zig = perOf(s) === 'zig' && !single && (v === 'grid' || v === 'tabs'), big = single || zig || v === 'one' || v === 'slider', res = cls === 'resources' ? 'resources ' : '';
    roomy = big; curLook = s.look || ''; const cards = list.map((i, k) => fn(zig && medias(i).length ? { ...i, pos: k % 2 ? 'left' : 'right' } : i)).join(''); roomy = false; curLook = '';
    const none = !cards && !holes && (s.type === 'events' || cat) ? `<div class="slot wide">${icon('image')}<span>${cat ? `У вкладці «${esc(cat)}» ще немає матеріалів` : 'Тут з’являться матеріали з описом, датою, фотографіями, відео та документами'}</span>${e ? `<button class="btn" data-ed="add" data-key="${key}" data-cat="${esc(cat)}">${icon('plus')}Додати матеріал</button>` : ''}</div>` : '';
    const body = cards + holes + none, add = e && all.length && list.length ? addTile(key, cat) : '', n = list.length + (holes ? openSlots(s).length : 0);
    const inner = v === 'strip' || v === 'slider' ? roll(`<div class="${res}track cards ${v}${perMob(s) > 1 ? ' two' : ''}" style="--n:${per}" data-roll="${key}" tabindex="0" role="group" aria-label="${v === 'strip' ? 'Стрічка матеріалів' : 'Матеріали по одному'}, гортайте вбік">${body}</div>`, n)
      : big ? `<div class="${res}col1${zig ? ' zig' : ''}">${body}</div>` : `${grid(s, cls)}${body}</div>`;
    return `${bar ? `<div class="filters${single ? ' names' : ''}" role="group" aria-label="Вкладки">${bar}</div>` : ''}${s.type === 'events' ? add : ''}${box.length ? `<div class="wall${box.map(k => ' w' + k).join('')}" style="${box.map(k => `--w${k}:${w[k]}${k === 'w' ? '' : 'px'}`).join(';')}">${inner}</div>` : inner}${add}`;
  };
  // Скільки матеріалів розділу стоїть у ряд: per = 2 | 3 | 4 | 5 | chess, perMob — на телефоні
  const PER = ['cards', 'docs', 'events', 'gallery', 'reviews', 'links'];
  const perOf = s => PER.includes(s.type) && /^([2-6]|chess|rows|side|mosaic|collage|zig)$/.test(s.per || '') ? s.per : '';
  const perMob = s => /^[12]$/.test(s.perMob || '') ? +s.perMob : 1;
  const grid = (s, cls) => { const p = perOf(s), m = perMob(s); return p || m > 1 && PER.includes(s.type) ? `<div class="${cls}${p ? ` per per-${p}` : ''}${m > 1 ? ' pm' : ''}" style="--pn:${+p || 3};--sr:${Math.max(1, Math.ceil(((s.items || []).length - 1) / 2))}">` : `<div class="${cls}">`; };
  const isWide = it => { const m = medias(it); return m.length && beside(it) || m.length > 1 || m.some(q => sizeOf(q.x) > 50); };
  const mcls = it => (medias(it).length ? isWide(it) ? ' mcard wide' : ' mcard' : '') + (one(it) ? ' m1' : '') + lkCls(it);

  /* Кнопки редагування: видно лише власниці в режимі редагування */
  const itemTools = (key, it) => S.edit ? `<div class="tools"><button data-ed="edit" data-key="${key}" data-id="${esc(it.id)}">${icon('pencil')}Змінити</button><button data-ed="up" data-key="${key}" data-id="${esc(it.id)}" aria-label="Перемістити вище">${icon('arrow-up')}</button><button data-ed="down" data-key="${key}" data-id="${esc(it.id)}" aria-label="Перемістити нижче">${icon('arrow-down')}</button><button data-ed="del" data-key="${key}" data-id="${esc(it.id)}">${icon('trash-2')}Видалити</button></div>` : '';
  const ADD = { catalog: 'Додати дисципліну', timeline: 'Додати подію', reviews: 'Додати відгук', docs: 'Додати документ', links: 'Додати посилання', gallery: 'Додати фото або відео', chips: 'Додати дисципліну' };
  const secTools = (key, s) => !S.edit ? '' : `<div class="tools sec"><button data-ed="section" data-key="${key}">${icon('pencil')}${s.type === 'photo' ? 'Змінити картинку' : ['hero', 'split', 'timeline'].includes(s.type) ? 'Текст і фото розділу' : ['tiles', 'news', 'chips', 'contacts'].includes(s.type) ? 'Заголовок' : PER.includes(s.type) ? 'Текст і шаблон розділу' : 'Текст розділу'}</button>${['hero', 'text', 'contacts', 'tiles', 'news', 'photo'].includes(s.type) ? '' : `<button data-ed="add" data-key="${key}">${icon('plus')}${ADD[s.type] || 'Додати матеріал'}</button>`}</div>`;

  const openSlots = s => {
    const items = s.items || [], used = items.map(i => i.slot), hid = s.hiddenSlots || [];
    const keep = s.keepSlots || ['cards', 'split'].includes(s.type);
    if (!keep && items.length) return [];
    return (s.slots || []).map((label, i) => ({ label, i })).filter(x => !used.includes(x.i) && !hid.includes(x.i));
  };
  const addTile = (key, cat) => `<button class="addtile" data-ed="add" data-key="${key}" data-cat="${esc(cat)}">${icon('plus')}<span>Додати ще один матеріал${cat ? `<small>у вкладку «${esc(cat)}»</small>` : ''}</span></button>`;
  const slotIcon = { docs: 'file-text', gallery: 'image', links: 'external-link', reviews: 'message-circle', timeline: 'calendar-days' };
  const slots = (key, s, cls = '') => openSlots(s).map(x => S.edit
    ? `<div class="slot ${cls}"><button class="fill" data-ed="slot" data-key="${key}" data-slot="${x.i}">${icon('plus')}<span>${esc(x.label)}</span><small>Натисніть, щоб заповнити</small></button><button class="hide" data-ed="hideslot" data-key="${key}" data-slot="${x.i}" aria-label="Прибрати це місце">${icon('x')}</button></div>`
    : `<div class="slot ${cls}">${icon(slotIcon[s.type] || 'pen-line')}<span>${esc(x.label)}</span><small>Матеріал буде додано</small></div>`).join('');

  const card = (key, it) => `<article class="card${mcls(it)}${boxCls(it)}"${boxSty(it)}>${lay(key, it, 1, `${it.title ? `<h3${sty(it, 'title')}>${tx(it, 'title')}</h3>` : ''}${body(it)}`)}${buttons(it)}${itemTools(key, it)}</article>`;
  const eventCard = (key, it) => `<article class="card event${mcls(it)}${boxCls(it)}"${boxSty(it)}>${lay(key, it, 1, `${metaLine(it)}<h3${sty(it, 'title')}>${tx(it, 'title')}</h3>${body(it)}`, 1)}${buttons(it)}${itemTools(key, it)}</article>`;
  const head = s => (s.h1 ? `<h1${sty(s, 'title')}>${tx(s, 'title')}</h1>` : `<h2${sty(s, 'title')}>${tx(s, 'title')}</h2>`);
  const quote = s => s.quote ? `<blockquote${sty(s, 'quote')}>${tx(s, 'quote', 1)}</blockquote>` : '';
  const intro = s => s.text ? `<div class="lead${boxCls(s)}"${boxSty(s)}>${body(s)}</div>` : '';

  const T = {
    hero: (s, key) => { const ph = (s.photos || [])[0]; return `<div class="wrap herogrid${s.side === 'right' ? ' swap' : ''}"><div class="herotext">${s.home ? '' : crumb()}<h1${s.home ? ' class="caps"' : ''}${sty(s, 'title')}>${tx(s, 'title')}</h1><p class="owner${s.home ? ' caps' : ''}"${sty(s, 'sub')}>${tx(s, 'sub')}</p><div class="herobody${boxCls(s)}"${boxSty(s)}>${body(s)}</div>${s.hint && (!s.touched) ? `<p class="hint">${esc(s.hint)}</p>` : ''}${s.cta ? go(...s.cta) : ''}${secTools(key, s)}</div><div class="arch"${col(s, 'm') ? ` style="--arch:${col(s, 'm')}"` : ''}>${ph ? img(ph) : slotBox('Місце для портретного фото')}</div></div>`; },
    tiles: (s, key) => `<nav class="tiles" aria-label="Основні розділи">${S.site.pages.slice(1).map(p => { const o = (s.items || []).find(x => x.id === p.id) || {}, a = `<a class="${boxCls(o).trim()}"${boxSty(o)} href="${link(p.id)}">${icon(p.icon)}<span${sty(o, 'title')}>${o.title ? tx(o, 'title') : esc(p.name)}</span>${o.text ? `<small${sty(o, 'text')}>${esc(o.text)}</small>` : ''}</a>`; return S.edit ? `<div class="tile">${a}<div class="tools"><button data-ed="edit" data-key="${key}" data-id="${p.id}">${icon('pencil')}Змінити</button></div></div>` : a; }).join('')}</nav>`,
    news: s => `<div class="news">${s.columns.map(c => {
      const list = c.from.flatMap(k => { const x = section(k); return (x.items || []).filter(i => x.type !== 'catalog' || !i.parent && driveLinks(i).length).map(i => ({ i, k })); }).sort((a, b) => (b.i.added || 0) - (a.i.added || 0)).slice(0, 3);
      return `<section><h3>${esc(c.title)}</h3>${list.length ? `<ul>${list.map(({ i, k }) => `<li><a href="${link(...k.split('/'))}">${img((i.photos || [])[0])}<span>${esc(i.title)}${i.date ? `<small>${esc(i.date)}</small>` : ''}</span></a></li>`).join('')}</ul>` : `<p class="empty">${esc(c.empty)}</p>`}<a class="more" href="${link(c.page)}">Перейти до розділу${icon('chevron-right')}</a></section>`;
    }).join('')}</div>`,
    text: s => `<div class="article"><div>${s.quote ? quote(s) : ''}</div><div class="${boxCls(s).trim()}"${boxSty(s)}>${body(s)}${s.cta ? go(...s.cta) : ''}</div></div>`,
    cards: (s, key) => `${intro(s)}${wall(s, key, `grid c${s.cols}`, i => card(key, i))}${s.after ? `<div class="lead${boxCls(s)}"${boxSty(s)}><div${sty(s, 'after')}>${full(s, 'after')}</div></div>` : ''}${quote(s)}`,
    chips: (s, key) => `<ul class="chips">${(s.items || []).map(i => `<li><a class="${boxCls(i).trim()}"${boxSty(i)} href="${link('materials', 'catalog')}"><span${sty(i, 'title')}>${tx(i, 'title')}</span></a>${itemTools(key, i)}</li>`).join('')}</ul>`,
    split: (s, key) => { const ph = (s.photos || [])[0]; const own = ph && (ph.size || ph.fmt || /^(uploads|\/_blob)\//.test(ph.src)); return `${intro(s)}<div class="split${(s.side ? s.side === 'right' : s.flip) ? ' flip' : ''}${own ? ' sized' : ''}"${own ? ` style="--w:${Math.min(75, sizeOf(ph))}%"` : ''}><div class="stackcards">${(s.items || []).map(i => card(key, i)).join('')}${slots(key, s)}</div><div class="splitphoto">${ph ? field(s, own ? fig('', s, { x: { ...ph, size: 100 } }) : `<figure>${img(ph)}</figure>`) : slotBox(s.photoSlot || 'Місце для фото')}</div></div>`; },
    docs: (s, key) => `${intro(s)}${wall(s, key, 'grid docs', i => `<article class="card doc${mcls(i)}${boxCls(i)}"${boxSty(i)}>${medias(i).length ? '' : slotBox('Фото документа', 'file-text')}${lay(key, i, 1, `${metaLine(i)}<h3${sty(i, 'title')}>${tx(i, 'title')}</h3>${body(i)}`, 1)}${buttons(i)}${itemTools(key, i)}</article>`, 'tall')}`,
    photo: (s, key) => { const ph = (s.photos || [])[0];
      if (!ph && !s.text) return S.edit ? `<div class="slot tall"><button class="fill" data-ed="section" data-key="${key}">${icon('plus')}<span>Вставити картинку</span><small>Поки картинки немає, відвідувачі цього місця не бачать</small></button></div>` : '';
      const many = (s.photos || []).length > 1, text = s.text ? `<div class="pictext">${body(s)}</div>` : '';
      return `<div class="card pic${ph && !many ? ' m1' : ''}${lkCls(s)}${boxCls(s)}"${boxSty(s)}>${many ? lay(key, { ...s, id: '' }, 0, text, 1) : (ph ? field(s, `<div class="media">${fig(key, { ...s, id: '' }, { x: { ...ph, size: ph.size || 100 }, i: 0 })}</div>`) : '') + text}</div>`; },
    timeline: (s, key) => { const y = i => +(String(i.date || i.title).match(/\d{4}/) || [9999])[0]; const ph = (s.photos || [])[0];
      return `<div class="banner">${ph ? field(s, `<div class="media">${fig('', s, { x: { ...ph, size: ph.size || 100 } })}</div>`) : slotBox('Місце для широкої горизонтальної ілюстрації')}</div>${intro(s)}<ol class="timeline">${(s.items || []).slice().sort((a, b) => y(a) - y(b)).map(i => `<li><b${sty(i, 'date')}>${esc(i.date)}</b><div class="tl${boxCls(i)}"${boxSty(i)}>${lay(key, i, 0, `<h3${sty(i, 'title')}>${tx(i, 'title')}</h3>${body(i)}`)}${buttons(i)}${itemTools(key, i)}</div></li>`).join('')}${openSlots(s).length ? `<li class="blank"><b>Рік</b><div class="grid c3">${slots(key, s)}</div></li>` : ''}</ol>`; },
    catalog: (s, key) => `${intro(s)}<div class="catalog">${(s.items || []).filter(i => !i.parent).map((d, n) => {
      // Матеріали дисципліни лежать на Google Диску: одна помітна кнопка-посилання
      const go = driveLinks(d), edit = `data-ed="edit" data-key="${key}" data-id="${esc(d.id)}"`;
      return `<details class="${boxCls(d).trim()}"${boxSty(d)} data-keep="${esc(d.id)}"${n === 0 ? ' open' : ''}><summary><h3${sty(d, 'title')}>${tx(d, 'title')}</h3><span>${go.length ? 'Матеріали на Google Диску' : 'Посилання буде додано'}</span></summary><div class="disc">${lay(key, d, 0, body(d))}${buttons({ ...d, links: [] })}${go.map(x => `<a class="drive" href="${url(x.url)}" target="_blank" rel="noopener">${icon('library')}<span><b>${span(d, 'link', x.label || GO)}</b><small>Відкриється Google Диск у новій вкладці</small></span>${icon('external-link')}</a>`).join('') || (S.edit ? `<button class="drive empty" ${edit}>${icon('plus')}<span><b>Додати посилання на Google Диск</b><small>Тут буде кнопка «${GO}»</small></span></button>` : '<p class="empty">Посилання на матеріали буде додано</p>')}${itemTools(key, d)}</div></details>`;
    }).join('')}</div>`,
    links: (s, key) => `${intro(s)}${wall(s, key, 'resources', i => { const t = `<h3${sty(i, 'title')}>${tx(i, 'title')}</h3>${body(i)}`, own = i.pos && medias(i).length; return `<article class="${(mcls(i) + boxCls(i)).replace(/ mcard| wide/g, '').trim()}"${boxSty(i)}><div class="rtext${own ? ' all' : ''}">${own ? lay(key, i, 0, t) : t}</div><div>${buttons(i)}${itemTools(key, i)}</div>${own ? '' : gallery(key, i)}</article>`; }, 'row')}`,
    events: (s, key) => `${intro(s)}${wall(s, key, 'grid c3', i => eventCard(key, i))}`,
    gallery: (s, key) => `${intro(s)}${wall(s, key, 'grid c3', i => `<article class="gal${mcls(i)}${boxCls(i)}"${boxSty(i)}>${lay(key, i, 1, `${metaLine(i)}${i.title ? `<h3${sty(i, 'title')}>${tx(i, 'title')}</h3>` : ''}${body(i)}`, 1)}${buttons(i)}${itemTools(key, i)}</article>`, 'tall')}`,
    reviews: (s, key) => `${intro(s)}${wall(s, key, 'grid c2', i => `<article class="card review${lkCls(i)}${boxCls(i)}"${boxSty(i)}>${body(i)}<footer>${img((i.photos || [])[0])}<div><b${sty(i, 'title')}>${tx(i, 'title')}</b>${i.date ? `<small${sty(i, 'date')}>${esc(i.date)}</small>` : ''}</div></footer>${itemTools(key, i)}</article>`, 'tall')}`,
    contacts: (s, key) => { const ic = { phone: 'phone', email: 'mail', work: 'building-2', address: 'map-pin', hours: 'clock' }, em = contactEmail(), on = em || S.site.formEndpoint;
      return `<div class="contacts"><div class="contactlist">${s.items.map(i => { const v = i.text || ''; const val = !v ? `<span class="empty">${esc(i.hint)}</span>` : i.id === 'email' && em ? `<a href="mailto:${esc(em)}"${sty(i, 'text')}>${esc(em)}</a>` : i.id === 'phone' ? `<a href="tel:${esc(v.replace(/[^\d+]/g, ''))}"${sty(i, 'text')}>${esc(v)}</a>` : body(i); return `<div class="${boxCls(i).trim()}"${boxSty(i)}>${icon(ic[i.id] || 'mail')}<div><h3${sty(i, 'title')}>${tx(i, 'title')}</h3>${val}${S.edit ? `<div class="tools"><button data-ed="edit" data-key="${key}" data-id="${esc(i.id)}">${icon('pencil')}Змінити</button></div>` : ''}</div></div>`; }).join('')}</div>
      <form id="contact"><h2>Форма зворотного зв’язку</h2><fieldset${on ? '' : ' disabled'}><label for="f-name">Ім’я</label><input id="f-name" name="name" autocomplete="name" required><label for="f-mail">Електронна пошта</label><input id="f-mail" name="email" type="email" autocomplete="email" required><label for="f-text">Повідомлення</label><textarea id="f-text" name="message" rows="5" required></textarea><button class="btn" type="submit">Надіслати</button></fieldset><p id="f-status" role="status">${on ? '' : 'Форма запрацює, щойно в контактах буде вказано електронну пошту.'}</p></form></div>`; }
  };
  const contactEmail = () => { const e = (section('contacts/info').items.find(i => i.id === 'email') || {}).text || ''; return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(e.trim()) ? e.trim() : ''; };
  const crumb = () => `<nav class="crumb" aria-label="Шлях"><a href="${link('home')}">Головна</a><span>/</span>${esc(page(S.page).name)}</nav>`;

  const main = () => page(S.page).sections.map((s, n) => oneSection(s, S.page + '/' + s.id, n)).join('');
  const oneSection = (s, key, n) => {
    if (s.type === 'hero') return `<section class="hero" id="${s.id}">${T.hero(s, key)}</section>`;
    const bare = s.type === 'photo' && !s.title; if (s.type === 'photo' && !S.edit && !(s.photos || []).length && !s.text) return '';
    return `<section class="sec ${s.tone ? 'tone-' + s.tone : ''} t-${s.type}" id="${s.id}"><div class="wrap">${n === 0 ? crumb() : ''}${bare && !S.edit ? '' : `<div class="sechead">${bare ? '<span></span>' : head(s)}${secTools(key, s)}</div>`}${T[s.type](s, key)}</div></section>`;
  };
  const brand = tag => `<a class="brand" href="${link('home')}">${icon('graduation-cap')}<span><b>${esc(S.site.title)}</b><small>${esc(S.site.owner)}</small></span></a>`;
  const header = () => `<div class="wrap top">${brand()}<div class="searchbox" role="search"><label class="vh" for="q">Пошук по сайту</label>${icon('search')}<input id="q" type="search" placeholder="Пошук по сайту…" autocomplete="off"><div id="found" hidden></div></div><a class="btn" href="${link('contacts')}">Зв’язатися</a><button id="burger" aria-expanded="false" aria-controls="nav">${icon('menu')}Меню</button></div><nav id="nav" aria-label="Головне меню"><div class="wrap">${S.site.pages.map(p => `<a href="${link(p.id)}"${p.id === S.page ? ' aria-current="page"' : ''}>${esc(p.name)}</a>`).join('')}</div></nav>`;
  const footer = () => `<div class="wrap">${brand()}<nav aria-label="Нижнє меню">${S.site.pages.map(p => `<a href="${link(p.id)}">${esc(p.name)}</a>`).join('')}${S.mode === 'multi' ? '<button id="ownerlogin" class="textbtn">Вхід для власниці</button>' : ''}</nav></div>`;

  const search = q => {
    const w = q.toLocaleLowerCase('uk').replace(/['’ʼ]/g, '’').split(/\s+/).filter(Boolean), out = [];
    if (!w.length) return out;
    const hit = (p, s, title, text) => { const h = (title + ' ' + plain(text)).toLocaleLowerCase('uk').replace(/['’ʼ]/g, '’'); if (w.every(x => h.includes(x))) { const t = plain(text), at = Math.max(0, t.toLocaleLowerCase('uk').indexOf(w[0]) - 30); out.push({ href: link(p.id, s), page: p.name, title, text: (at ? '…' : '') + cut(t.slice(at), 90) }); } };
    for (const p of S.site.pages) { hit(p, '', p.name, ''); for (const s of p.sections) { if (s.title && (s.title !== p.name || s.text)) hit(p, s.id, s.title, [s.text, s.after, s.quote, ...catsOf(s)].join(' ')); for (const i of s.items || []) if (!i.parent) hit(p, s.id, i.title || s.title, [i.text, i.category, i.date, ...(i.files || []).map(f => f.name), ...(i.photos || []).map(f => f.caption)].join(' ')); } }
    const seen = {}; return out.filter(o => { const k = o.href + o.title; return seen[k] ? 0 : seen[k] = 1; }).slice(0, 12);
  };
  const api = { plain, boxCls, boxSty, FRAMES, ORNS, strength, S, esc, icon, url, main, header, footer, search, section, page, link, contactEmail, img, isPdf, FONTS, RATIO, css, sizeOf, srcOf, PER, perOf, perMob, GRIDS, ratioOf, fixedOf, cardOf, gallery, gridOf, mobOf, lum, isDark, col, GO, LOOKS, lookOf, catsOf, viewOf, winOf, oneSection };
  if (typeof module !== 'undefined') module.exports = api; else root.R = api;
})(typeof window !== 'undefined' ? window : globalThis);
