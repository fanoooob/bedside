// Teacher tool: add PBL cases from Excel, pasted text or a form
(() => {
  const KEY = 'bedside_pbl_custom_v1';
  const VOL = { liver: 'Vol 1 · Liver (Hepatology)', gi: 'Vol 2 · GI (Gastroenterology)' };
  const COLS = { 'التخصص': 'volume', 'القسم': 'section', 'العنوان': 'title', 'القصة': 'history', 'الفحص': 'exam', 'الفحوصات': 'labs', 'السؤال': 'q', 'الإجابة': 'a', 'ملاحظة': 'note', 'مجانية': 'free' };
  let custom = safeGet(KEY, []) || [], pending = [];
  custom.forEach(c => PBL_CASES.push(c));

  const blank = () => ({ volume: '', section: '', title: '', history: '', exam: '', labs: '', questions: [], answers: [], noteBullets: [], free: false });
  const volume = v => { const t = String(v || '').trim(); return /^(gi|git|gastro.*|الجهاز الهضمي|هضمي)$/i.test(t) ? 'gi' : /^(liver|hepatology|الكبد|كبد)$/i.test(t) ? 'liver' : t.replace(/[<>"'&]/g, '').replace(/\s+/g, ' '); };
  const volName = v => v === 'liver' ? 'Liver' : v === 'gi' ? 'GI' : v;
  window.pblVolName = volName;
  const yes = v => /^(نعم|yes|true|1)$/i.test(String(v).trim());

  function fromRows(rows) {
    const out = [];
    let cur = null;
    rows.forEach(row => {
      const r = {};
      Object.entries(row).forEach(([k, v]) => { const f = COLS[k.trim()]; if (f) r[f] = String(v ?? '').trim(); });
      if (r.title && (!cur || r.title !== cur.title || (r.volume && volume(r.volume) !== cur.volume))) out.push(cur = blank());
      if (!cur) return;
      ['section', 'title', 'history', 'exam', 'labs'].forEach(k => { if (r[k]) cur[k] = r[k]; });
      if (r.volume) cur.volume = volume(r.volume);
      if (r.free) cur.free = yes(r.free);
      if (r.q) { cur.questions.push(r.q); cur.answers.push(r.a || ''); }
      if (r.note) cur.noteBullets.push(r.note);
    });
    return out;
  }

  function fromText(text) {
    return text.split(/^\s*---+\s*$/m).filter(t => t.trim()).map(block => {
      const c = blank();
      let last = '';
      block.split('\n').forEach(line => {
        const m = line.match(/^\s*(التخصص|القسم|العنوان|القصة|الفحوصات|الفحص|ملاحظات|مجانية|س|ج)\s*[:：]\s*(.*)$/);
        const key = m ? m[1] : last, val = (m ? m[2] : line).trim();
        if (m) last = key;
        if (key === 'س') { if (m) c.questions.push(val); else if (val) c.questions[c.questions.length - 1] += '\n' + val; }
        else if (key === 'ج') { const i = c.questions.length - 1; if (i >= 0) c.answers[i] = [c.answers[i], val].filter(Boolean).join('\n'); }
        else if (key === 'ملاحظات') { if (val) c.noteBullets.push(val.replace(/^[-•]\s*/, '')); }
        else if (key === 'التخصص') { if (m) c.volume = volume(val); }
        else if (key === 'مجانية') { if (m) c.free = yes(val); }
        else if (COLS[key] && val) c[COLS[key]] = [c[COLS[key]], val].filter(Boolean).join('\n');
      });
      return c;
    });
  }

  function problems(c) {
    const p = [];
    if (!c.volume) p.push('التخصص');
    if (!c.title) p.push('العنوان');
    if (!c.history) p.push('القصة');
    if (!c.questions.length) p.push('سؤال واحد على الأقل');
    if (c.questions.some((q, i) => !c.answers[i])) p.push('إجابة لكل سؤال');
    return p;
  }

  const d = document.createElement('dialog');
  d.className = 'rounded-3xl p-5 w-[94%] max-w-2xl bg-white text-slate-900';
  const field = (label, tag = 'input') => `<label class="block text-xs font-bold">${label}<${tag} data-f="${label}" class="w-full border rounded-lg p-2" ${tag === 'textarea' ? 'rows="2"></textarea>' : '/>'}</label>`;
  d.innerHTML = `<div class="flex justify-between mb-3"><b>إضافة حالات PBL</b><button data-act="close">✕</button></div>
    <div class="border rounded-2xl p-3 mb-3"><b class="text-sm">1) ملف Excel (الأسرع للعدد الكبير)</b><div class="text-xs my-2">حمّل القالب، املأ سطرًا لكل سؤال، ثم ارفعه.</div>
      <a href="assets/pbl-template.xlsx" download class="underline text-sm font-bold">⬇️ تحميل القالب</a> <input type="file" id="pblXlsx" accept=".xlsx,.xls,.csv" class="text-xs mt-2 block"></div>
    <details class="border rounded-2xl p-3 mb-3"><summary class="font-bold text-sm">2) لصق نص</summary><textarea id="pblText" rows="8" class="w-full border rounded-lg p-2 mt-2" placeholder="التخصص: GI\nالقسم: ...\nالعنوان: ...\nالقصة: ...\nالفحص: ...\nالفحوصات: ...\nس: ...\nج: ...\nملاحظات:\n- ...\nمجانية: نعم"></textarea><button data-act="text" class="mt-2 px-4 py-2 rounded-xl bedside-grad-btn text-xs font-black">معاينة</button></details>
    <details class="border rounded-2xl p-3 mb-3"><summary class="font-bold text-sm">3) نموذج (حالة واحدة)</summary><div class="space-y-2 mt-2">${['التخصص', 'القسم', 'العنوان'].map(l => field(l)).join('')}${['القصة', 'الفحص', 'الفحوصات'].map(l => field(l, 'textarea')).join('')}
      <div id="pblQa" class="space-y-2"></div><button data-act="more" class="text-xs underline">+ سؤال آخر</button> <button data-act="form" class="px-4 py-2 rounded-xl bedside-grad-btn text-xs font-black">معاينة</button></div></details>
    <div id="pblPreview" class="space-y-2 text-sm"></div>
    <div id="pblMine" class="mt-3 text-sm"></div>`;
  document.body.appendChild(d);
  const $ = s => d.querySelector(s);
  const addQa = () => $('#pblQa').insertAdjacentHTML('beforeend', '<div class="qa space-y-1"><input class="w-full border rounded-lg p-2" placeholder="السؤال"><textarea class="w-full border rounded-lg p-2" rows="2" placeholder="الإجابة"></textarea></div>');
  addQa();
  $('[data-f="التخصص"]').setAttribute('list', 'pblVolList');
  $('[data-f="القسم"]').setAttribute('list', 'pblSecList');
  $('[data-f="التخصص"]').placeholder = 'اختر أو اكتب تخصصًا جديدًا';
  $('[data-f="القسم"]').placeholder = 'اختر أو اكتب قسمًا جديدًا';

  function preview(list) {
    pending = list;
    const bad = list.filter(c => problems(c).length).length;
    $('#pblPreview').innerHTML = (list.some(c => !c.volume) ? '<div class="border-2 border-amber-400 rounded-xl p-2"><b>بعض الحالات بلا تخصص. اكتبه مرة واحدة:</b><div class="flex gap-2 mt-1"><input id="pblAllVol" list="pblVolList" class="flex-1 border rounded-lg p-2" placeholder="مثال: Cardiology"><button data-act="allvol" class="px-4 rounded-lg bedside-grad-btn font-black">تطبيق</button></div></div>' : '') + list.map(c => `<details class="border rounded-xl p-2"><summary>${problems(c).length ? '⚠️' : '✅'} ${escapePbl(c.title || 'بدون عنوان')} (${c.questions.length} سؤال)${problems(c).length ? ' — ناقص: ' + problems(c).join('، ') : ''}</summary>
      <div class="whitespace-pre-wrap mt-2" dir="auto">${escapePbl([c.history, c.exam, c.labs, ...c.questions.map((q, i) => `س: ${q}\nج: ${c.answers[i] || ''}`)].filter(Boolean).join('\n\n'))}</div></details>`).join('')
      + (list.length > bad ? `<button data-act="publish" class="w-full py-3 rounded-xl bg-slate-900 text-white font-black">حفظ ${list.length - bad} حالة</button>` : '<div>لا توجد حالات مكتملة للحفظ.</div>');
  }
  function mine() {
    $('#pblMine').innerHTML = custom.length ? '<b>حالاتك المضافة</b>' + custom.map(c => `<div class="flex justify-between border-t py-1"><span>${c.synced ? '☁️' : '📱'} ${escapePbl(c.title)}</span><button data-del="${c.id}">🗑️</button></div>`).join('') + '<button data-act="backup" class="underline mt-2">تنزيل نسخة احتياطية</button>' : '';
  }
  function refreshFilters() {
    const names = [...new Set(PBL_CASES.map(c => c.volume))].filter(v => v !== 'liver' && v !== 'gi');
    ['pblVolumeFilter', 'pblAdminCaseList'].forEach(id => {
      const sel = id === 'pblVolumeFilter' ? document.getElementById(id) : document.querySelector('select:has(option[value="liver"]):not(#pblVolumeFilter)');
      if (!sel) return;
      sel.querySelectorAll('[data-custom]').forEach(o => o.remove());
      names.forEach(v => { const o = new Option(v, v); o.dataset.custom = '1'; sel.add(o); });
    });
    const list = (id, values) => { let l = document.getElementById(id); if (!l) { l = document.createElement('datalist'); l.id = id; d.appendChild(l); } l.replaceChildren(...[...new Set(values)].filter(Boolean).map(v => new Option(v))); };
    list('pblVolList', ['GI', 'Liver', ...names]);
    list('pblSecList', PBL_CASES.map(c => c.section));
  }
  // ---- Firebase: one node per case under pblCases ----
  const nodeKey = id => encodeURIComponent(String(id).replace(/[.#$\[\]\/]/g, '_'));
  const safe = v => Array.isArray(v) ? v.map(safe) : typeof v === 'string' ? v.replace(/<(?=[a-zA-Z\/!])/g, '‹') : v;
  async function upload() {
    if (!getFbUrl() || !isTeacherAuthed) return;
    let failed = 0;
    for (const c of custom.filter(x => !x.synced)) {
      try { await fbRequest('pblCases/' + nodeKey(c.id), 'PUT', { ...c, synced: true }); c.synced = true; }
      catch (e) { failed++; }
    }
    safeSet(KEY, custom);
    mine();
    if (failed) showToast(`لم تُرفع ${failed} حالة. تحقق من الإنترنت وقاعدة pblCases`, 'alert-circle');
  }
  async function download() {
    if (!getFbUrl()) return;
    let remote;
    try { remote = await fbRequest('pblCases', 'GET'); } catch (e) { return; }
    Object.values(remote || {}).forEach(r => {
      if (!r || !r.id) return;
      const id = String(r.id).replace(/['"<>&\\]/g, '');
      const ci = custom.findIndex(c => c.id === id), pi = PBL_CASES.findIndex(c => c.id === id);
      if (r.deleted) {
        if (ci >= 0) { custom.splice(ci, 1); if (pi >= 0) PBL_CASES.splice(pi, 1); }
        return;
      }
      if (ci >= 0 && !custom[ci].synced) return;
      if (ci < 0 && pi >= 0) return; // never replace a built-in case
      const item = blank();
      Object.entries(r).forEach(([k, v]) => item[k] = safe(v));
      item.id = id;
      if (ci >= 0) { custom[ci] = item; PBL_CASES[pi] = item; }
      else { custom.push(item); PBL_CASES.push(item); }
    });
    safeSet(KEY, custom);
    refreshFilters(); populatePblSections(); renderPblCases();
  }

  function persist() { safeSet(KEY, custom); mine(); refreshFilters(); populatePblSections(); renderPblCases(); }

  d.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'close') d.close();
    if (b.dataset.act === 'text') preview(fromText($('#pblText').value));
    if (b.dataset.act === 'more') addQa();
    if (b.dataset.act === 'allvol') {
      const v = volume($('#pblAllVol').value);
      if (v) preview(pending.map(c => ({ ...c, volume: c.volume || v })));
    }
    if (b.dataset.act === 'form') {
      const row = {};
      d.querySelectorAll('[data-f]').forEach(i => row[i.dataset.f] = i.value);
      const qa = [...d.querySelectorAll('.qa')].map(x => ({ 'السؤال': x.children[0].value, 'الإجابة': x.children[1].value }));
      preview(fromRows([{ ...row, ...qa[0] }, ...qa.slice(1)]));
    }
    if (b.dataset.act === 'publish') {
      let n = 0;
      pending.filter(c => !problems(c).length).forEach(c => {
        if (PBL_CASES.some(x => x.volume === c.volume && x.title === c.title)) return;
        const num = Math.max(0, ...PBL_CASES.filter(x => x.volume === c.volume).map(x => +x.num || 0)) + 1;
        const item = { ...c, num, id: `${c.volume}-u${Date.now().toString(36)}${n++}`, volLabel: VOL[c.volume] || c.volume };
        custom.push(item); PBL_CASES.push(item);
      });
      persist(); $('#pblPreview').innerHTML = `تم حفظ ${n} حالة. العناوين المكررة لم تُضف.`;
      upload();
    }
    if (b.dataset.act === 'backup') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(custom, null, 1)], { type: 'application/json' }));
      a.download = 'pbl-backup.json'; a.click();
    }
    if (b.dataset.del && confirm('حذف الحالة من جميع الأجهزة؟')) removeCase(b.dataset.del);
  };
  async function removeCase(id) {
      const found = custom.find(c => c.id === id);
      if (found && found.synced && getFbUrl()) {
        try { await fbRequest('pblCases/' + nodeKey(id), 'PUT', { id, deleted: true }); }
        catch (e) { return showToast('تعذر الحذف من Firebase', 'alert-circle'); }
      }
      custom = custom.filter(c => c.id !== id);
      const i = PBL_CASES.findIndex(c => c.id === id);
      if (i >= 0) PBL_CASES.splice(i, 1);
      persist();
    }
  };

  $('#pblXlsx').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      if (!window.XLSX) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
      const wb = XLSX.read(await file.arrayBuffer());
      preview(fromRows(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' })));
    } catch (err) { $('#pblPreview').textContent = 'تعذرت قراءة الملف. تأكد من الإنترنت ومن أنه ملف Excel.'; }
    e.target.value = '';
  };

  const open = document.createElement('button');
  open.id = 'pblAddBtn';
  open.type = 'button';
  open.className = 'px-4 py-2 rounded-xl bedside-grad-btn font-black text-sm';
  open.textContent = '➕ إضافة حالات PBL';
  open.onclick = () => { mine(); d.showModal(); upload(); };
  document.getElementById('view-pbl').prepend(open);
  document.head.insertAdjacentHTML('beforeend', '<style>body:not(.is-teacher) #pblAddBtn{display:none}</style>');
  refreshFilters();
  populatePblSections();
  renderPblCases();
  download();
  window.pblImport = { fromRows, fromText, problems };
})();

// Teacher chooses which units are free samples
(() => {
  const KEY = 'bedside_pbl_free_v1';
  let free = safeGet(KEY, null) || { on: false, units: [] };
  const original = window.isPblCaseUnlocked;
  const name = v => window.pblVolName ? window.pblVolName(v) : v;
  window.isPblCaseUnlocked = function (c) {
    if (!free.on || isTeacherAuthed) return original(c);
    if (pblAccessCfg.cases && pblAccessCfg.cases[c.id] === 'free') return true;
    const units = free.units || [];
    if (units.includes(c.volume) || units.includes(c.volume + '|' + c.section)) return true;
    const cfg = (pblAccessCfg.volumes && pblAccessCfg.volumes[c.volume]) || { courseId: 'any' };
    return studentHasCourseAccess(cfg.courseId);
  };

  const d = document.createElement('dialog');
  d.className = 'rounded-3xl p-5 w-[94%] max-w-lg bg-white text-slate-900';
  document.body.appendChild(d);
  const box = (value, label, cls) => `<label class="flex gap-2 py-1 ${cls}"><input type="checkbox" value="${escapePbl(value)}" ${free.on && free.units.includes(value) ? 'checked' : ''}> ${escapePbl(label)}</label>`;

  async function save(next) {
    free = next;
    safeSet(KEY, free);
    renderPblCases();
    d.close();
    if (!getFbUrl()) return showToast('حُفظ على جهازك فقط', 'alert-circle');
    try {
      await fbRequest('pblFree', 'PUT', free);
      showToast('تم حفظ العينات المجانية للطلاب', 'check-circle');
    } catch (e) {
      showToast('حُفظ على جهازك فقط: Firebase لم يقبل الكتابة في pblFree', 'alert-circle');
    }
  }

  const open = document.createElement('button');
  open.id = 'pblFreeBtn';
  open.type = 'button';
  open.className = 'px-4 py-2 rounded-xl border-2 border-slate-200 bg-white text-slate-900 font-black text-sm';
  open.textContent = '🎁 العينات المجانية';
  open.onclick = () => {
    d.innerHTML = '<div class="font-black mb-2">اختر الوحدات المتاحة مجانًا</div><div class="max-h-[55vh] overflow-y-auto text-sm">'
      + [...new Set(PBL_CASES.map(c => c.volume))].map(v => box(v, name(v) + ' (كل الوحدة)', 'font-black border-t mt-2')
        + [...new Set(PBL_CASES.filter(c => c.volume === v).map(c => c.section))].filter(Boolean).map(s => box(v + '|' + s, s, 'ps-6')).join('')).join('')
      + '</div><button data-a="save" class="w-full py-3 mt-3 rounded-xl bg-slate-900 text-white font-black">حفظ</button><button data-a="reset" class="w-full py-2 text-sm underline">الرجوع للوضع القديم</button><button data-a="close" class="w-full py-1 text-sm">إلغاء</button>';
    d.showModal();
  };
  d.onclick = e => {
    const a = e.target.dataset.a;
    if (a === 'close') d.close();
    if (a === 'reset') save({ on: false, units: [] });
    if (a === 'save') save({ on: true, units: [...d.querySelectorAll('input:checked')].map(i => i.value) });
  };
  document.getElementById('view-pbl').prepend(open);
  document.head.insertAdjacentHTML('beforeend', '<style>body:not(.is-teacher) #pblFreeBtn{display:none}</style>');

  if (getFbUrl()) fbRequest('pblFree', 'GET').then(r => {
    if (!r || r.error) return;
    free = { on: !!r.on, units: r.units || [] };
    safeSet(KEY, free);
    renderPblCases();
  }).catch(() => {});
})();
