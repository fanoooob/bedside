// Live: the teacher sends each student their own rank and points
(() => {
  const btn = document.createElement('button');
  btn.id = 'sendRankBtn';
  btn.type = 'button';
  btn.style.cssText = 'display:none;margin:0 auto 16px;padding:12px 22px;border-radius:99px;background:linear-gradient(90deg,#7EE8A3,#42D1FF);color:#0D1B2A;font-weight:900';
  const card = document.createElement('div');
  card.id = 'myRankCard';
  card.style.cssText = 'position:fixed;top:70px;left:0;right:0;margin:auto;width:min(92vw,340px);max-height:70vh;overflow:auto;z-index:65;display:none;padding:18px;border-radius:24px;background:#0D1B2A;color:#fff;text-align:center;border:2px solid #42D1FF';
  document.body.append(btn, card);

  let sent = false, ranks = {}, before = {}, rankedFor = '', busy = false, dismissed = 0, data = null;
  const path = pin => `sessions/${encodeURIComponent(pin)}/standings`;
  const atBoard = () => currentView === 'host' && hostState.quiz && (hostState.stage === 'board' || hostState.stage === 'podium');

  function build() {
    const list = [...hostState.players].sort((a, b) => b.score - a.score);
    const teams = hostState.mode === 'team' ? getTeamRankings().filter(x => x.members) : null;
    const t = Date.now(), out = {};
    list.forEach((p, i) => {
      const team = teams ? teams.findIndex(x => x.id === p.teamId) + 1 : 0;
      out[p.id] = { t, rank: i + 1, total: list.length, score: p.score, up: before[p.id] ? before[p.id] - (i + 1) : 0,
        gap: i ? list[i - 1].score - p.score : 0,
        top: list.slice(0, 5).map(x => ({ n: x.name, s: x.score })),
        teams: teams ? teams.filter(x => x.members).map(x => ({ n: `${x.emoji} ${x.name}`, s: x.score })) : null,
        inTeam: teams ? list.filter(x => x.teamId === p.teamId).indexOf(p) + 1 : 0, teamSize: teams ? list.filter(x => x.teamId === p.teamId).length : 0, streak: p.streak || 0, team, final: hostState.stage === 'podium' };
    });
    return out;
  }

  function hostTick() {
    if (atBoard()) {
      const key = `${hostState.quiz.pin}:${hostState.qIndex}`;
      if (key !== rankedFor) {
        rankedFor = key;
        before = ranks;
        ranks = Object.fromEntries([...hostState.players].sort((a, b) => b.score - a.score).map((p, i) => [p.id, i + 1]));
      }
    } else if (sent && hostState.quiz) {
      sent = false;
      fbRequest(path(hostState.quiz.pin), 'PUT', null).catch(() => {});
    }
    const stage = atBoard() && document.getElementById(hostState.stage === 'podium' ? 'hostStagePodium' : 'hostStageBoard');
    if (stage && btn.parentNode !== stage) stage.prepend(btn);
    btn.style.display = stage ? 'block' : 'none';
    btn.textContent = sent ? 'إخفاء الترتيب' : '📊 إرسال الترتيب للطلاب';
  }

  btn.onclick = async () => {
    if (!getFbUrl()) return showToast('يحتاج ربط Firebase', 'alert-circle');
    btn.disabled = true;
    try {
      await fbRequest(path(hostState.quiz.pin), 'PUT', sent ? null : build());
      sent = !sent;
    } catch (e) { showToast('تعذر إرسال الترتيب، حاول مرة أخرى', 'alert-circle'); }
    btn.disabled = false;
    hostTick();
  };

  function show(r) {
    const move = r.up > 0 ? `▲ طلعت ${r.up} مراكز 🔥` : r.up < 0 ? 'السؤال الجاي فرصتك، ركّز 💪' : '';
    const answered = (playState.history || []).length;
    card.innerHTML = `<button data-x aria-label="إغلاق" style="float:left">✕</button>
      <div>${r.final ? 'نتيجتك النهائية' : 'ترتيبك الحالي'}</div>
      <div style="font-size:52px;font-weight:900;color:#7EE8A3">${+r.rank}</div><div>من ${+r.total}</div>
      <div style="font-size:24px;font-weight:900;color:#42D1FF;margin:8px 0">${Number(r.score).toLocaleString()} نقطة</div>
      ${move ? `<div>${move}</div>` : ''}${r.streak >= 3 ? `<div>${+r.streak} إجابات صحيحة متتالية ⚡</div>` : ''}
      ${r.gap > 0 ? `<div style="font-size:13px">باقي ${+r.gap} نقطة للمركز القدامك</div>` : ''}
      ${r.team ? `<div>ترتيب فريقك: ${+r.team} • ترتيبك داخله: ${+r.inTeam} من ${+r.teamSize}</div>` : ''}
      ${[['ترتيب الفرق (متوسط النقاط)', r.teams], ['أول 5', r.top]].map(([h, l]) => l && l.length ? `<div style="margin-top:10px;text-align:start;font-size:13px"><b>${h}</b>${l.map((x, i) => `<div style="display:flex;justify-content:space-between"><span>${i + 1}. ${escapePbl(x.n)}</span><span>${+x.s}</span></div>`).join('')}</div>` : '').join('')}
      ${answered ? `<div style="font-size:13px">أجبت صح ${+playState.correctCount} من ${answered}</div>` : ''}
      ${r.final ? '<button data-save style="margin-top:12px;padding:10px 18px;border-radius:14px;background:#7EE8A3;color:#0D1B2A;font-weight:900">تحميل بطاقة النتيجة</button>' : ''}`;
  }

  card.onclick = async e => {
    if (e.target.closest('[data-x]')) { dismissed = data.t; card.style.display = 'none'; }
    if (!e.target.closest('[data-save]')) return;
    await document.fonts.ready;
    const cv = document.createElement('canvas'); cv.width = cv.height = 1080;
    const g = cv.getContext('2d');
    g.fillStyle = '#04152a'; g.fillRect(0, 0, 1080, 1080);
    const logo = new Image(); logo.src = OFFICIAL_LOGO_LOCKUP; await logo.decode();
    g.drawImage(logo, 340, 40, 400, 400 * logo.height / logo.width);
    g.textAlign = 'center'; g.direction = 'rtl';
    const put = (t, y, size, color) => { g.fillStyle = color; g.font = `900 ${size}px Cairo, Poppins, sans-serif`; g.fillText(t, 540, y, 960); };
    put(playState.studentName, 560, 64, '#fff');
    put(playState.quiz.title, 650, 40, '#7EE8A3');
    put(`المركز ${data.rank} من ${data.total}`, 810, 80, '#42D1FF');
    put(`${data.score.toLocaleString()} نقطة`, 920, 60, '#fff');
    const a = document.createElement('a'); a.download = 'bedside-result.png'; a.href = cv.toDataURL('image/png'); a.click();
  };

  async function studentTick() {
    const live = currentView === 'play' && playState.isLiveHostControlled && getFbUrl();
    if (!live) { card.style.display = 'none'; return; }
    if (busy) return;
    busy = true;
    try {
      const r = await fbRequest(`${path(playState.quiz.pin)}/${playState.playerId}`, 'GET');
      if (!r || r.error) card.style.display = 'none';
      else if (r.t !== dismissed) {
        if (!data || data.t !== r.t || card.style.display === 'none') { data = r; show(r); card.style.display = 'block'; }
      }
    } catch (e) {} finally { busy = false; }
  }

  setInterval(() => { hostTick(); studentTick(); }, 1500);
})();
