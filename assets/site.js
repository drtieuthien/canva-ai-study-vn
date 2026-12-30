(() => {
  'use strict';
  const root = document.body.dataset.root || './';
  const meta = window.STUDY_META || [];
  const storageKey = 'canva-ai-study-v2';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const fresh = () => ({ done: {}, last: '' });
  let state = fresh();
  try { state = Object.assign(fresh(), JSON.parse(localStorage.getItem(storageKey) || '{}')); }
  catch (_) {}
  if (!state.done || typeof state.done !== 'object') state.done = {};
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch (_) {} };
  const complete = c => c.tasks.every(id => !!state.done[id]);
  const completed = () => meta.filter(complete).length;
  const toast = message => {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message; el.hidden = false;
    clearTimeout(toast.timer); toast.timer = setTimeout(() => { el.hidden = true; }, 2300);
  };
  function refresh() {
    const count = completed(), pct = meta.length ? Math.round(count * 100 / meta.length) : 0;
    all('[data-count]').forEach(el => { el.textContent = count + '/' + meta.length + ' chương'; });
    all('[data-pct]').forEach(el => { el.textContent = pct + '%'; });
    all('.progress-ring').forEach(el => { el.style.setProperty('--pct', pct + '%'); });
    all('.bar-fill').forEach(el => { el.style.width = pct + '%'; });
    all('[data-task]').forEach(el => {
      const on = !!state.done[el.dataset.task];
      el.setAttribute('aria-pressed', String(on));
      el.querySelector('.check-label').textContent = on ? 'Đã làm' : 'Đánh dấu đã làm';
      el.closest('.task-card')?.classList.toggle('completed', on);
    });
    all('[data-chapter-status]').forEach(el => {
      const c = meta.find(x => x.id === el.dataset.chapterStatus);
      if (!c) return;
      const n = c.tasks.filter(id => !!state.done[id]).length;
      el.classList.toggle('done', complete(c));
      if (el.matches('[data-status-label]')) el.textContent = complete(c) ? 'Hoàn thành' : n ? n + '/' + c.tasks.length + ' hoạt động' : 'Chưa học';
    });
    all('[data-complete]').forEach(el => {
      const c = meta.find(x => x.id === el.dataset.complete);
      if (!c) return;
      el.setAttribute('aria-pressed', String(complete(c)));
      el.querySelector('.check-label').textContent = complete(c) ? 'Đã hoàn thành chương' : 'Hoàn thành chương';
    });
    const resume = meta.find(c => c.id === state.last && !complete(c)) ||
      meta.find(c => c.id === '2-2' && !complete(c)) || meta.find(c => !complete(c)) || meta[0];
    if (resume) all('[data-resume]').forEach(el => { el.href = root + resume.url; });
    all('[data-resume-title]').forEach(el => { if (resume) el.textContent = resume.title; });
  }
  const chapter = document.body.dataset.chapter;
  if (chapter && meta.some(c => c.id === chapter)) { state.last = chapter; save(); }
  document.addEventListener('click', async e => {
    const task = e.target.closest('[data-task]');
    if (task) {
      const id = task.dataset.task;
      state.done[id] = !state.done[id]; save(); refresh();
      if (state.done[id]) toast('Đã lưu hoạt động');
      return;
    }
    const finish = e.target.closest('[data-complete]');
    if (finish) {
      const c = meta.find(x => x.id === finish.dataset.complete);
      if (!c) return;
      const next = !complete(c);
      c.tasks.forEach(id => { state.done[id] = next; });
      save(); refresh(); toast(next ? 'Đã hoàn thành chương' : 'Đã mở lại chương'); return;
    }
    const copy = e.target.closest('[data-copy]');
    if (copy) {
      const el = document.getElementById(copy.dataset.copy);
      if (!el) return;
      const value = el.textContent;
      let ok = false;
      try { await navigator.clipboard.writeText(value); ok = true; } catch (_) {}
      if (!ok) {
        const t = document.createElement('textarea');
        t.value = value; t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select();
        try { ok = document.execCommand('copy'); } catch (_) {}
        t.remove();
      }
      toast(ok ? 'Đã sao chép mẫu lệnh' : 'Hãy chọn và sao chép văn bản trong ô mẫu');
    }
  });
  const dialog = $('#search-dialog'), input = $('#search-input'), results = $('#search-results');
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  function search() {
    if (!input || !results) return;
    const q = norm(input.value.trim());
    results.replaceChildren();
    const index = window.STUDY_INDEX || [];
    let matches = q.length < 2 ? index.filter(x => x.type === 'Chương').slice(0, 6) :
      index.filter(x => norm(x.title + ' ' + x.keywords).includes(q))
        .sort((a,b) => Number(norm(b.title).includes(q)) - Number(norm(a.title).includes(q)));
    const hint = document.createElement('p'); hint.className = 'muted';
    hint.textContent = q.length < 2 ? 'Gợi ý chương học' : matches.length + ' kết quả';
    results.appendChild(hint);
    if (q.length >= 2 && !matches.length) {
      const p = document.createElement('p'); p.textContent = 'Thử từ khóa ngắn hơn, ví dụ Canva, Excel hoặc trò chơi.';
      results.appendChild(p);
    }
    matches.slice(0, 30).forEach(x => {
      const a = document.createElement('a'); a.className = 'result'; a.href = root + x.url;
      const small = document.createElement('small'); small.textContent = x.type + ' · ' + x.group;
      a.append(small, document.createTextNode(x.title)); results.appendChild(a);
    });
  }
  function openSearch() {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') { if (!dialog.open) dialog.showModal(); }
    else dialog.setAttribute('open', '');
    search(); setTimeout(() => input?.focus(), 30);
  }
  all('[data-search]').forEach(el => el.addEventListener('click', openSearch));
  $('#close-search')?.addEventListener('click', () => {
    if (dialog.close) dialog.close(); else dialog.removeAttribute('open');
  });
  dialog?.addEventListener('click', e => { if (e.target === dialog && dialog.close) dialog.close(); });
  input?.addEventListener('input', search);
  document.addEventListener('keydown', e => {
    if ((e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) ||
        (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || ''))) {
      e.preventDefault(); openSearch();
    }
  });
  $('#reset-progress')?.addEventListener('click', () => {
    if (confirm('Xóa toàn bộ tiến độ trên trình duyệt này?')) {
      state = fresh(); save(); refresh(); toast('Đã xóa tiến độ');
    }
  });
  refresh();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(root + 'sw.js', { scope: root }).catch(() => {});
    });
  }
})();
