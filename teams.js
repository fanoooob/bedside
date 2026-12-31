// Team mode: students see and optionally choose their team
(() => {
  const url = (pin, p) => `sessions/${encodeURIComponent(pin)}/${p}`;
  const teamsOf = () => TEAM_PRESETS.slice(0, hostState.teamCount);

  const opts = document.createElement('div');
  opts.style.cssText = 'padding:12px;border:2px solid #42D1FF;border-radius:16px;margin-bottom:12px;background:#0D1B2A;color:#fff';
  opts.innerHTML = '<label style="font-weight:900"><input type="checkbox" id="teamChoose"> ✋ الطلاب يختارون فريقهم</label> <label style="margin-inline-start:12px">الحد الأقصى <input id="teamMax" type="number" min="0" value="0" style="width:70px;color:#000;border-radius:8px;padding:2px 6px"> <small>(0 = تلقائي)</small></label>';

  const tabs = document.createElement('div');
  tabs.style.cssText = 'display:flex;gap:8px;margin-bottom:10px';
  tabs.innerHTML = ['👥 الفرق', '👤 الأفراد'].map((t, i) => `<button type="button" data-t="${i}" style="padding:8px 16px;border-radius:99px;font-weight:900;background:#fff;color:#0D1B2A">${t}</button>`).join('');
  const solo = document.createElement('div');
  solo.style.display = 'none';
  let tab = 0;
  tabs.onclick = e => { if (e.target.dataset.t) { tab = +e.target.dataset.t; board(); } };

  function board() {
    const list = document.getElementById('hostLeaderboardList');
    const on = hostState.mode === 'team';
    if (on && tabs.parentNode !== list.parentNode) list.before(tabs, solo);
    tabs.style.display = on ? 'flex' : 'none';
    list.style.display = on && tab ? 'none' : '';
    solo.style.display = on && tab ? 'block' : 'none';
    [...tabs.children].forEach((b, i) => b.style.opacity = i === tab ? '1' : '.5');
    if (on && tab) solo.innerHTML = [...hostState.players].sort((a, b) => b.score - a.score).slice(0, 10)
      .map((p, i) => `<div style="display:flex;justify-content:space-between;padding:8px 12px;border-bottom:1px solid #ffffff22"><span>${i + 1}. ${escapePbl(p.name)} ${teamsOf().find(t => t.id === p.teamId)?.emoji || ''}</span><b>${p.score}</b></div>`).join('');
  }

  let lastSent = '', session = '', started = false, busy = false;
  async function host() {
    if (currentView !== 'host' || !hostState.quiz) return;
    board();
    const lobby = document.getElementById('hostStageLobby');
    if (opts.parentNode !== lobby) lobby.prepend(opts);
    const on = hostState.mode === 'team';
    opts.style.display = on ? 'block' : 'none';
    if (!getFbUrl()) return;
    const pin = hostState.quiz.pin;
    if (hostState.stage === 'lobby' && started) { started = false; lastSent = ''; }
    if (session !== pin) { session = pin; lastSent = ''; started = false; }
    if (!on) { if (lastSent) { await fbRequest(url(pin, 'teams'), 'PUT', null); lastSent = ''; } return; }
    const choose = opts.querySelector('#teamChoose').checked;
    const max = +opts.querySelector('#teamMax').value || Math.ceil(hostState.players.length / hostState.teamCount) + 1;
    if (choose && hostState.stage === 'lobby') {
      const picks = (await fbRequest(url(pin, 'pick'), 'GET')) || {};
      let changed = false;
      hostState.players.forEach(p => {
        const want = picks[p.id];
        if (!teamsOf().some(t => t.id === want) || (p.chose && p.teamId === want)) return;
        if (hostState.players.filter(x => x.chose && x.teamId === want).length >= max) return;
        p.teamId = want; p.chose = true; changed = true;
      });
      if (changed) renderHostPlayers();
    } else if (choose && !started && hostState.stage !== 'pick') {
      // balance everyone who did not choose
      started = true;
      const rest = hostState.players.filter(p => !p.chose);
      rest.forEach(p => p.teamId = null);
      rest.forEach(p => p.teamId = getBalancedTeamId());
    }
    const state = {
      choose, max, locked: hostState.stage !== 'lobby',
      list: teamsOf().map(t => ({ id: t.id, name: t.name, emoji: t.emoji, count: hostState.players.filter(p => p.teamId === t.id && (!choose || started || p.chose)).length })),
      of: Object.fromEntries(hostState.players.map(p => [p.id, choose && !started && !p.chose ? '' : p.teamId || ''])),
      names: Object.fromEntries(hostState.players.map(p => [p.id, p.name]))
    };
    const json = JSON.stringify(state);
    if (json !== lastSent) { await fbRequest(url(pin, 'teams'), 'PUT', state); lastSent = json; }
  }

  const card = document.createElement('div');
  card.id = 'myTeam';
  const colors = { t1: '#e11d48', t2: '#4f46e5', t3: '#059669', t4: '#d97706', t5: '#0284c7', t6: '#9333ea' };
  let shown = '';
  card.onclick = e => {
    const b = e.target.closest('[data-team]');
    if (b) fbRequest(url(playState.quiz.pin, 'pick/' + playState.playerId), 'PUT', b.dataset.team).then(() => showToast('تم إرسال اختيارك', 'check-circle')).catch(() => showToast('تعذر الإرسال', 'alert-circle'));
  };

  async function student() {
    const live = currentView === 'play' && playState.isLiveHostControlled && getFbUrl();
    const s = live ? await fbRequest(url(playState.quiz.pin, 'teams'), 'GET') : null;
    if (!s || !s.list) { card.remove(); shown = ''; return; }
    const waiting = !!playState.waitingForHost;
    const mine = (s.of || {})[playState.playerId] || '';
    const key = JSON.stringify([s.list, mine, waiting, s.locked, s.of]);
    if (key === shown && card.isConnected) return;
    shown = key;
    const team = s.list.find(t => t.id === mine);
    const title = team ? `إنت في فريق ${escapePbl(team.name)} ${team.emoji}` : 'اختر فريقك';
    if (waiting) {
      card.style.cssText = `padding:18px;border-radius:24px;margin-bottom:14px;text-align:center;color:#fff;background:${colors[mine] || '#0D1B2A'}`;
      const mates = team ? Object.entries(s.of).filter(([id, t]) => t === mine && id !== playState.playerId).map(([id]) => escapePbl(s.names[id])) : [];
      card.innerHTML = `<div style="font-size:24px;font-weight:900">${title}</div>${mates.length ? `<div style="font-size:13px;margin-top:6px">زملاؤك: ${mates.join('، ')}</div>` : ''}`
        + (s.choose && !s.locked ? '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:12px">' + s.list.map(t => `<button type="button" data-team="${t.id}" ${t.count >= s.max && t.id !== mine ? 'disabled' : ''} style="padding:10px 14px;border-radius:14px;font-weight:900;color:#fff;background:${colors[t.id]};border:3px solid ${t.id === mine ? '#fff' : 'transparent'};opacity:${t.count >= s.max && t.id !== mine ? .4 : 1}">${t.emoji} ${escapePbl(t.name)} (${t.count}/${s.max})</button>`).join('') + '</div>' : '');
      document.getElementById('playWaitingStage').prepend(card);
    } else if (team) {
      card.style.cssText = `position:fixed;top:4px;left:0;right:0;margin:auto;width:max-content;z-index:55;pointer-events:none;padding:2px 14px;border-radius:99px;font-size:12px;font-weight:900;color:#fff;background:${colors[mine]}`;
      card.textContent = `${team.emoji} ${team.name}`;
      document.body.appendChild(card);
    } else card.remove();
  }

  setInterval(async () => {
    if (busy) return;
    busy = true;
    try { await host(); await student(); } catch (e) {} finally { busy = false; }
  }, 1300);
})();
