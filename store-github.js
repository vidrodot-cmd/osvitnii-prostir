/* СХОВИЩЕ ДЛЯ ВІДКРИТОГО САЙТУ (GitHub Pages).
   Зміни зберігаються у data/edits.json, фото й документи — у папці uploads/ того самого репозиторію.
   Ключ доступу до репозиторію лежить у data/key.json лише в зашифрованому вигляді; відкриває його пароль власниці. */
{
  const REPO = SITE.repo || (location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] + '/' + (location.pathname.split('/').length > 2 ? location.pathname.split('/')[1] : location.hostname) : '');
  const api = 'https://api.github.com/repos/' + REPO, enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  const bytes = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));
  const own = message => ({ own: 1, message });
  const mem = { get() { try { return sessionStorage.token || localStorage.token || ''; } catch { return ''; } }, set(t, keep) { try { (keep ? localStorage : sessionStorage).token = t; } catch {} }, clear() { try { delete localStorage.token; delete sessionStorage.token; delete sessionStorage.edit; } catch {} } };
  let token = mem.get(), queue = Promise.resolve(), watch = [], edits = {};

  const call = async (path, opt = {}, t = token) => {
    let r;
    try { r = await fetch(api + path, { ...opt, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + t } }); } catch { throw own('Немає інтернету. Спробуйте ще раз.'); }
    if (r.status === 401) throw own('Ключ GitHub більше не діє. Вийдіть і створіть новий.');
    if (r.status === 403) throw own('GitHub не дозволив зберегти. Перевірте права ключа або спробуйте за кілька хвилин.');
    return r;
  };
  const read = async (path, t) => {
    const r = await call('/contents/' + path, {}, t);
    if (r.status === 404) return null;
    if (!r.ok) throw own('GitHub тимчасово не відповідає. Спробуйте ще раз.');
    const j = await r.json();
    if (!j.content && j.size) j.content = (await (await call('/git/blobs/' + j.sha, {}, t)).json()).content;
    return j;
  };
  const write = async (path, data, sha, message, t) => {
    const r = await call('/contents/' + path, { method: 'PUT', body: JSON.stringify({ message, content: b64(data), ...(sha ? { sha } : {}) }) }, t);
    if (!r.ok) throw Object.assign(own(r.status === 413 || r.status === 422 ? 'Файл завеликий або не прийнятий GitHub.' : 'Не вдалося зберегти. Спробуйте ще раз.'), { status: r.status });
  };
  // Записи йдуть по черзі, щоб одна зміна не затерла іншу
  const line = fn => queue = queue.catch(() => {}).then(fn);
  const load = async () => { const f = await read('data/edits.json'); return { sha: f && f.sha, all: f ? JSON.parse(dec.decode(bytes(f.content))) : {} }; };
  const snap = id => ({ id, exists: id in edits, data: () => edits[id], metadata: { fromCache: false } });
  const tell = () => watch.forEach(f => f({ docs: Object.keys(edits).map(snap), metadata: { fromCache: false } }));

  const db = {
    doc: p => { const id = p.split('/')[1]; return {
      get: async () => { edits = (await load()).all; return snap(id); },
      set: data => line(async () => {
        for (let n = 0; ; n++) {
          const { sha, all } = await load(); all[id] = data;
          try { await write('data/edits.json', enc.encode(JSON.stringify(all, null, 1)), sha, 'Оновлено: ' + id); edits = all; tell(); return; }
          catch (e) { if (n > 2 || ![409, 422].includes(e.status)) throw e; }
        }
      }) }; },
    collection: () => ({ onSnapshot: async (f, fail) => {
      watch.push(f);
      try {
        if (token) edits = (await load()).all;
        else { const r = await fetch('data/edits.json', { cache: 'no-cache' }); edits = r.ok ? await r.json() : {}; }
        tell();
      } catch (e) { fail(e); }
    } })
  };
  const assets = {
    upload: (blob, name) => line(async () => {
      const ext = (name.match(/\.(\w{1,5})$/) || [, 'bin'])[1].toLowerCase(), src = `uploads/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${blob.type === 'image/jpeg' ? 'jpg' : ext}`;
      await write(src, new Uint8Array(await blob.arrayBuffer()), null, 'Додано файл');
      return { url: src };
    }),
    delete: src => line(async () => { const f = await read(src); if (f) await call('/contents/' + src, { method: 'DELETE', body: JSON.stringify({ message: 'Видалено файл', sha: f.sha }) }); })
  };
  // Щойно додані файли з'являються на сайті за хвилину-дві; до того власниця бачить їх просто з репозиторію
  const fallback = doc => token && doc.addEventListener('error', e => { const s = e.target.getAttribute?.('src') || ''; if (/^uploads\//.test(s)) e.target.src = `https://raw.githubusercontent.com/${REPO}/HEAD/${s}`; }, true);
  fallback(document);

  /* Вхід */
  const box = document.querySelector('#login');
  const derive = async (pass, salt) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 1000000 }, await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const locked = async () => { const get = async u => { const r = await fetch(u, { cache: 'no-store' }); if (r.ok) return r.json(); if (r.status === 404) return null; throw 0; }; return await get('data/key.json') || (REPO ? await get(`https://raw.githubusercontent.com/${REPO}/HEAD/data/key.json`) : null); };
  const [user, repo] = REPO.split('/');
  const keep = '<label class="check"><input type="checkbox" id="l-keep"> Запам’ятати на цьому пристрої</label>';
  const frame = (title, inner, btn) => `<form id="loginform" method="dialog"><h2>${title}</h2>${inner}${keep}<p id="l-status" role="status"></p><div class="btns"><button class="btn" type="submit">${btn}</button><button class="btn ghost" type="button" data-l="close">Скасувати</button></div></form>`;
  const askPass = () => { box.innerHTML = frame('Вхід для власниці', '<label for="l-pass">Пароль</label><input id="l-pass" type="password" autocomplete="current-password" required>', 'Увійти') + '<button class="textbtn" data-l="setup">Забули пароль або ключ не діє?</button>'; };
  const askKey = () => { box.innerHTML = frame('Налаштувати вхід', `<p>Це потрібно зробити один раз.</p><ol><li><a href="https://github.com/settings/personal-access-tokens/new?name=${encodeURIComponent('Редагування сайту')}&target_name=${encodeURIComponent(user)}&expires_in=none&contents=write" target="_blank" rel="noopener">Відкрийте сторінку ключа на GitHub</a>.</li><li>У «Repository access» виберіть «Only select repositories» і <b>${R.esc(repo)}</b>. У «Permissions» має бути «Contents: Read and write».</li><li>Натисніть «Generate token», скопіюйте ключ і вставте його сюди.</li></ol><label for="l-key">Ключ GitHub</label><input id="l-key" type="password" autocomplete="off" required><label for="l-new">Придумайте пароль: щонайменше 14 символів, краще чотири випадкові слова</label><input id="l-new" type="password" autocomplete="new-password" minlength="14" required><label for="l-again">Повторіть пароль</label><input id="l-again" type="password" autocomplete="new-password" required>`, 'Зберегти і увійти'); };
  const signIn = async () => {
    if (!REPO) return toast('Вхід запрацює, коли сайт буде розміщено в інтернеті.');
    try { await locked() ? askPass() : askKey(); box.showModal(); } catch { toast('Не вдалося відкрити вхід. Перевірте інтернет.'); }
  };
  const enter = (t, k) => { mem.clear(); mem.set(t, k); try { sessionStorage.edit = '1'; } catch {} location.reload(); };
  document.addEventListener('click', e => { if (e.target.closest('#ownerlogin')) signIn(); });
  box.addEventListener('click', e => { const l = e.target.dataset.l; if (l === 'close') box.close(); if (l === 'setup') askKey(); });
  box.addEventListener('close', () => { box.innerHTML = ''; });
  box.addEventListener('submit', async e => {
    e.preventDefault();
    const v = id => box.querySelector(id)?.value || '', st = box.querySelector('#l-status'), b = box.querySelector('[type=submit]'), k = box.querySelector('#l-keep').checked;
    b.disabled = true; st.textContent = 'Зачекайте…';
    try {
      if (box.querySelector('#l-pass')) {
        const d = await locked(); let t;
        try { t = dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(d.iv) }, await derive(v('#l-pass'), bytes(d.salt)), bytes(d.data))); } catch { throw own('Неправильний пароль.'); }
        await call('', {}, t); enter(t, k);
      } else {
        const t = v('#l-key').trim(), p = v('#l-new');
        if (p.length < 14) throw own('Пароль має містити щонайменше 14 символів.');
        if (p !== v('#l-again')) throw own('Паролі не збігаються.');
        const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
        const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await derive(p, salt), enc.encode(t)));
        const old = await read('data/key.json', t);
        await write('data/key.json', enc.encode(JSON.stringify({ salt: b64(salt), iv: b64(iv), data: b64(data) })), old && old.sha, 'Налаштовано вхід', t).catch(x => { throw x.status === 404 ? own('Ключ не має доступу до цього сайту. Перевірте пункт 2.') : x; });
        enter(t, k);
      }
    } catch (x) { b.disabled = false; st.textContent = x.own ? x.message : 'Не вдалося увійти. Спробуйте ще раз.'; }
  });
  window.GitStore = { fallback, db, assets: () => token ? assets : null, signOut: () => { mem.clear(); location.reload(); } };
}
