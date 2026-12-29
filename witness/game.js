{
  const $ = id => document.getElementById(id), body = $('body'), KEY = 'silent-witness-1';
  const EVID = [['exc', 'ratio', 'sfra'], ['sfra', 'imp', 'pf'], ['res'], ['bpf'], ['bct'], ['demag', 'exc']];
  const fresh = () => ({ log: [], used: 0, wrong: 0, mag: false, done: false, proof: false });
  let S = { cur: -1, stars: {}, c: fresh() }, tab = 'brief', busy = false, pick = {}, note = '', timer;
  const boot = d => { try { d = d && d.c ? d : JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; } if (d && d.c && d.stars) S = d; start(); };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장소가 막힌 곳 */ } };
  const C = () => CASES[S.cur], total = () => Object.values(S.stars).reduce((a, b) => a + b, 0);
  const hm = m => (m >= 60 ? Math.floor(m / 60) + '시간 ' : '') + (m % 60 || m < 60 ? m % 60 + '분' : '');
  const star = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.6l-6.4 3.7 1.6-7.1L1.8 9.4 9 8.6z" fill="${on ? '#e8a33d' : '#2c3d45'}"/></svg>`;
  const stars = n => `<div class="stars" role="img" aria-label="별 셋 중 ${n}개">${[1, 2, 3].map(i => star(i <= n)).join('')}</div>`;

  // ---- 소리 ----
  let ac, hum, on = false;
  function tone(f, t = 0, d = .12, g = .07, type = 'sine') { if (!on) return; const o = ac.createOscillator(), a = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, s); a.gain.linearRampToValueAtTime(g, s + .01); a.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(a).connect(ac.destination); o.start(s); o.stop(s + d + .05); }
  $('snd').onclick = () => {
    on = !on; $('snd').textContent = on ? '소리 끄기' : '소리 켜기'; $('snd').setAttribute('aria-pressed', on);
    if (on && !ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); hum = ac.createGain(); hum.gain.value = 0; hum.connect(ac.destination); for (const [f, g] of [[120, 1], [240, .45], [360, .2], [480, .08]]) { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = f; a.gain.value = g; o.connect(a).connect(hum); o.start(); } }
    if (ac) { ac.resume(); hum.gain.linearRampToValueAtTime(on ? .012 : 0, ac.currentTime + .6); }
  };

  const speak = t => { $('line').textContent = t; };
  function head() { $('now').innerHTML = S.cur < 0 ? `별 <b>${total()}</b> / 18` : `<span class="no-s">사건 ${S.cur + 1} · </span>쓴 시간 <b>${hm(S.c.used)}</b>`; }
  const TABS = { brief: '의뢰', test: '시험', log: '기록', acc: '지목' };
  function show(t) { tab = t; note = ''; draw(); body.scrollTop = 0; }

  function draw() {
    head(); const live = S.cur >= 0 && !S.c.done; $('tabs').hidden = !live;
    if (live) { $('tabs').innerHTML = Object.entries(TABS).map(([k, n]) => `<button role="tab" data-tab="${k}" aria-selected="${k === tab}">${n}${k === 'log' && S.c.log.length ? ' ' + S.c.log.length : ''}</button>`).join(''); }
    body.innerHTML = S.cur < 0 ? list() : S.c.done ? verdict() : { brief, test, log, acc }[tab]();
  }

  function list() {
    const n = Object.keys(S.stars).length, all = n === CASES.length, r = total();
    const rank = r >= 17 ? '변압기가 먼저 말을 거는 수사관' : r >= 13 ? '현장이 믿고 부르는 수사관' : r >= 9 ? '감이 좋은 수사관' : '끈기 있는 수사관';
    return (all ? `<h2>${rank}</h2><p>여섯 사건을 모두 풀었습니다. 별은 18개 가운데 ${r}개입니다.</p><p class="gap">여기서 쓴 시험은 모두 실제 현장에서 하는 시험입니다. 진짜 변압기의 이야기가 궁금하시면 <a href="../">미래전력연구소</a>에서 들어 드립니다.</p><a class="go ask" href="../견적요청서.html">실제 진단 · 견적 요청 →</a>`
      : `<h2>변압기는 모든 것을 보았지만 말을 하지 못합니다</h2><p>시험으로 물어보면 대답합니다. 필요한 시험만 골라 단서를 모으고, 범인을 지목하세요.</p>`)
      + `<div class="list">${CASES.map((c, i) => `<button class="row" data-case="${i}"><b>${i + 1}. ${c.t}</b><i>${S.stars[i] ? '별 ' + S.stars[i] : '미해결'}</i></button>`).join('')}</div>
      <p class="dim gap">이야기와 숫자는 모두 지어낸 것입니다. 실제 진단은 여러 시험과 이력을 함께 보고 합니다.</p><p class="dim gap"><a href="../">미래전력연구소 홈으로</a> · <a href="../견적요청서.html">실제 진단 · 견적 요청 →</a> · <a href="LICENSES.txt">쓰인 외부 코드의 라이선스</a></p>`;
  }
  function brief() { const c = C(); return `<h2>${c.t}</h2><p class="dim">${SPEC}${c.isNew ? ' · 신품' : ' · 운전 중이던 변압기'}</p><p class="quote">“${c.say}”</p><p class="dim">의뢰인: ${c.who}</p>
      <p class="gap">${hm(c.par)} 안에 한 번에 맞히면 별 셋입니다. 잘못 지목하면 1시간을 잃습니다.</p><button class="go" data-tab="test">시험 고르기</button>`; }
  function test() { return `<h2>무엇을 물어볼까요?</h2><p class="dim">전원은 끊고 접지까지 확인했습니다. 시간은 준비와 결선을 포함한 게임 속 시간입니다.</p><div class="list">${Object.entries(TESTS).map(([k, t]) => { const n = S.c.log.filter(l => l.k === k).length;
      return `<button class="row" data-test="${k}" ${busy ? 'disabled' : ''}><b>${t.n}</b><i>${n ? n + '번 함 · ' : ''}${t.min}분</i></button>`; }).join('')}</div>`; }
  function log() {
    if (!S.c.log.length) return `<h2>아직 단서가 없습니다</h2><p>시험을 하면 결과가 여기에 쌓입니다.</p><button class="go" data-tab="test">시험 고르기</button>`;
    return S.c.log.map((l, i) => card(l, i)).reverse().join('') + `<button class="go sub" data-tab="test">다른 시험 하기</button><button class="go" data-tab="acc">범인 지목하기</button>`;
  }
  function card(l, i) {
    const m = measure(C(), l.k, l.mag); let h = `<article class="card"><h3>${TESTS[l.k].n}<span>${i + 1}번째 · ${hm(l.at)}</span></h3><p class="crit">${m.cols}</p>`;
    if (m.sfra) { const p = l.p ?? 0; h += `<div class="ph">${PH.map((n, j) => `<button data-ph="${i},${j}" aria-pressed="${j === p}">${n}</button>`).join('')}</div>${chart(m.sfra[p], l.z)}<div class="ph"><button data-z="${i},0" aria-pressed="${!l.z}">전체 대역</button><button data-z="${i},1" aria-pressed="${!!l.z}">권선 대역 확대</button></div>`; }
    else h += `<div class="rd">${m.rows.map(r => `<span class="l">${r.l}</span>${r.bar != null ? `<span class="bar"><u style="width:${Math.max(3, r.bar * 100)}%"></u></span><span class="s" style="color:var(--ink)">${r.v}</span>` : `<span class="v">${r.v}</span><span class="s ${r.out ? 'out' : ''}">${r.sub || ''}</span>`}`).join('')}</div>`;
    return h + `<p class="crit">${m.crit}${m.rows && m.rows.some(r => r.out) ? ' <b style="color:var(--hot)">벗어남</b>' : ''}</p></article>`;
  }
  function chart([a, b], zoom) {
    const W = 380, H = 230, L = 34, B = 40, lo = zoom ? 5e4 : 20, span = Math.log10(2e6 / lo), top = zoom ? -18 : -10, bot = zoom ? -50 : -85;
    const xf = f => L + Math.log10(f / lo) / span * (W - L - 6), Y = v => 10 + (top - v) / (top - bot) * (H - B - 10), I = FQ.map((_, i) => i).filter(i => FQ[i] >= lo * .999);
    const P = v => 'M' + I.map(i => xf(FQ[i]).toFixed(1) + ' ' + Y(v[i]).toFixed(1)).join('L');
    const bands = [[1e3, 1e5, '철심', .05, 'middle'], [1e5, 6e5, '권선 전체', .1, zoom ? 'middle' : 'end'], [6e5, 1e6, zoom ? '권선 내부' : '내부', .05, zoom ? 'middle' : 'start']];
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="SFRA 파형. 초록 점선은 기준, 주황 실선은 오늘">${bands.map(([p, q, n, o, an]) => { const l = Math.max(L, xf(Math.max(p, lo))), e = xf(q); return `<rect x="${l}" y="10" width="${e - l}" height="${H - B - 10}" fill="#e6efec" opacity="${o}"/>` + (zoom && p < lo ? '' : `<text x="${an === 'middle' ? (l + e) / 2 : an === 'end' ? e - 4 : l + 4}" y="${H - 5}" text-anchor="${an}">${n}</text>`); }).join('')}
      ${(zoom ? [-20, -30, -40, -50] : [-20, -40, -60, -80]).map(v => `<path d="M${L} ${Y(v)}H${W - 6}" stroke="#2c3d45"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}${(zoom ? [[1e5, '100k'], [3e5, '300k'], [1e6, '1M']] : [[100, '100'], [1e3, '1k'], [1e4, '10k'], [1e5, '100k'], [1e6, '1M']]).map(([q, n]) => `<text x="${xf(q)}" y="${H - 24}" text-anchor="middle">${n}</text>`).join('')}
      <path d="${P(b)}" fill="none" stroke="#e8a33d" stroke-width="2.4"/><path d="${P(a)}" fill="none" stroke="#5fd0ae" stroke-width="1.7" stroke-dasharray="5 3"/><text x="${zoom ? W - 90 : L + 6}" y="${H - B - 26}" style="fill:#5fd0ae">기준 (점선)</text><text x="${zoom ? W - 90 : L + 6}" y="${H - B - 9}" style="fill:#e8a33d">오늘</text></svg>`;
  }
  function acc() {
    const q = CULPRITS[pick.k], at = q && q.at === 'ph' ? PH : q && q.at === 'bct' ? ['1', '2', '3', '4'] : null, ready = q && (!at || pick.at != null) && S.c.log.length;
    return `<h2>범인은 누구입니까?</h2>${note ? `<div class="err" role="alert">${note}</div>` : ''}<div class="list two">${Object.entries(CULPRITS).map(([k, v]) => `<button class="row" style="display:block" data-pick="${k}" aria-pressed="${pick.k === k}">${v.n}</button>`).join('')}</div>
      ${at ? `<p class="gap">${q.at === 'bct' ? '몇 번 BCT입니까?' : '어느 상입니까?'}</p><div class="list ${at.length > 3 ? 'four' : 'three'}">${at.map((n, i) => `<button class="row" data-at="${i}" aria-pressed="${pick.at === i}">${q.at === 'bct' ? 'BCT' + n : n}</button>`).join('')}</div>` : ''}
      <button class="go" id="accuse" ${ready ? '' : 'disabled'}>${S.c.log.length ? '이 범인을 지목합니다' : '시험을 하나 이상 해야 합니다'}</button>`;
  }
  function verdict() {
    const c = C(), s = S.c, ev = EVID[S.cur], did = k => s.log.some(l => l.k === k), next = CASES.findIndex((_, i) => !S.stars[i]);
    const why = s.stars === 3 ? '단서를 찾아 한 번에 맞혔습니다.' : !s.proof ? (c.ans === 'mag' ? '맞혔지만, 소자한 뒤 다시 재서 증명하지는 않았습니다.' : '맞혔지만, 결정적인 단서 없이 짚었습니다.') : s.wrong ? `잘못 지목한 횟수: ${s.wrong}번` : `별 셋은 ${hm(c.par)} 안에 풀어야 합니다.`;
    const own = c.ans !== 'mag' && s.log.some(l => l.mag && (l.k === 'exc' || l.k === 'sfra'));
    return `<h2>${CULPRITS[c.ans].n}${c.at != null ? ` (${CULPRITS[c.ans].at === 'bct' ? 'BCT' + (c.at + 1) : PH[c.at]})` : ''}</h2>${stars(s.stars)}<p class="dim">쓴 시간 ${hm(s.used)}. ${why}</p><p class="quote">${c.end}</p>
      ${own ? '<div class="err">기록에 수사관의 흔적이 있습니다. 권선저항 뒤에 소자를 하지 않고 재서, 여자전류나 SFRA 저주파가 고장과 상관없이 흐트러졌습니다. 현장에서도 순서가 중요한 이유입니다.</div>' : ''}
      <div class="gap">${ev.map(k => `<p class="ev ${did(k) ? 'hit' : ''}"><span>${c.ans === 'mag' && k === 'exc' ? '소자 전후의 여자전류' : TESTS[k].n}</span><span>${did(k) ? '찾은 단서' : '안 해 본 시험'}</span></p>`).join('')}</div>
      ${next >= 0 ? `<button class="go" data-case="${next}">다음 사건: ${CASES[next].t}</button>` : '<button class="go" id="fin">수사 결과 보기</button>'}<button class="go sub" data-case="${S.cur}">이 사건 다시 풀기</button>`;
  }

  // ---- 진행 ----
  function open(i) { S.cur = i; S.c = fresh(); S.c.mag = !!CASES[i].mag; pick = {}; stop(); Stage.reset(); speak('한미래입니다. 의뢰부터 들어 보고, 물어볼 시험을 골라 주세요.'); save(); show('brief'); }
  function home() { S.cur = -1; stop(); Stage.reset(); speak('한미래입니다. 화면을 끌면 변압기를 둘러볼 수 있습니다.'); save(); show('brief'); }
  function stop() { clearTimeout(timer); busy = false; $('busy').hidden = true; }
  function run(k) {
    if (busy) return; busy = true; const t = TESTS[k]; $('busy').textContent = t.n + (k === 'demag' ? '하는 중' : ' 측정 중'); $('busy').hidden = false; Stage.run(k); draw();
    for (let i = 0; i < 5; i++) tone(k === 'sfra' ? 260 * Math.pow(1.6, i) : 880, i * .36, k === 'sfra' ? .34 : .07, .05);
    timer = setTimeout(() => {
      busy = false; $('busy').hidden = true; Stage.done(); S.c.used += t.min; S.c.log.push({ k, mag: S.c.mag, at: S.c.used });
      const L = S.c.log, was = L.some(l => l.k === 'exc' && l.mag); if (k === 'demag') S.c.mag = false; if (k === 'res') S.c.mag = true;
      speak(k === 'exc' && was && !L[L.length - 1].mag ? '소자하기 전과 모양이 달라졌습니다. 두 기록을 나란히 비교해 보세요.' : t.how);
      tone(1320, 0, .1); tone(1760, .11, .2); save(); show('log');
    }, 2100);
  }
  function accuse() {
    const c = C(), s = S.c;
    if (pick.k === c.ans && (c.at == null || pick.at === c.at)) {
      const L = s.log;
      s.proof = c.ans === 'mag' ? L.some((l, i) => (l.k === 'exc' || l.k === 'sfra') && l.mag && L.slice(i).some(q => q.k === l.k && !q.mag)) : EVID[S.cur].some(k => L.some(l => l.k === k));
      s.stars = !s.wrong && s.proof && s.used <= c.par ? 3 : s.wrong < 2 && (!s.wrong || s.used <= c.par + 60) ? 2 : 1;
      s.done = true; S.stars[S.cur] = Math.max(S.stars[S.cur] || 0, s.stars); Stage.reveal(c.ans, c.at ?? 0);
      speak(c.ans === 'mag' ? '철심에 남은 자기가 보입니다. 소자하면 이렇게 사라집니다.' : '변압기 속을 들여다보겠습니다. 저기입니다.');
      [262, 330, 392, 523, 659].forEach((f, i) => tone(f, i * .13, 1.2, .05, 'triangle')); save(); draw(); body.scrollTop = 0;
    } else {
      s.wrong++; s.used += 60; note = pick.k === c.ans ? `<b>범인은 맞지만 자리가 다릅니다.</b> 기록에서 혼자 다른 것을 다시 찾아보세요. 1시간이 지났습니다.` : `<b>그 범인은 아닙니다.</b> ${CULPRITS[pick.k].need} 1시간이 지났습니다.`;
      tone(180, 0, .4, .09, 'sawtooth'); tone(140, .18, .5, .09, 'sawtooth'); save(); draw(); body.scrollTop = 0;
    }
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.tab) show(d.tab); else if (d.case) open(+d.case); else if (d.test) run(d.test);
    else if (d.ph) { const [i, p] = d.ph.split(',').map(Number), y = body.scrollTop; S.c.log[i].p = p; draw(); body.scrollTop = y; }
    else if (d.z) { const [i, z] = d.z.split(',').map(Number), y = body.scrollTop; S.c.log[i].z = z; draw(); body.scrollTop = y; }
    else if (d.pick) { pick = { k: d.pick }; note = ''; const y = body.scrollTop; draw(); body.scrollTop = y; } else if (d.at) { pick.at = +d.at; const y = body.scrollTop; draw(); body.scrollTop = y; }
    else if (b.id === 'accuse') accuse(); else if (b.id === 'files' || b.id === 'fin') home();
  });
  function start() {
    Stage.init($('stage')); window.claude?.hot?.snapshot?.(() => S);
    if (S.cur < 0) home(); else { speak('하던 수사를 이어서 하겠습니다.'); show(S.c.log.length ? 'log' : 'brief'); if (S.c.done) Stage.reveal(C().ans, C().at ?? 0); }
  }
  const hot = window.claude?.hot; hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
