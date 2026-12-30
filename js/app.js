/**
 * 초4 학습 탐험대 메인 애플리케이션 컨트롤러
 */
window.APP = (function () {
  const CUR = window.CHO4_CURRICULUM;
  const ST = window.CHO4_STORAGE;
  const SND = window.CHO4_SOUND;
  const AI = window.CHO4_AI;

  let currentTab = "home";
  let curriculumSemester = 1;

  // Quiz state
  let quizQueue = [];
  let quizIndex = 0;
  let quizScore = 0;
  let quizCombo = 0;
  let quizAnswered = false;
  let quizHintStep = 0;
  let quizStartMs = 0;
  let quizIsReview = false;
  let quizModeTitle = "";
  let parentPreviewLimit = 12;

  // Boss state
  let bossSubject = null;
  let bossQueue = [];
  let bossIdx = 0;
  let bossHp = 100;
  let playerHearts = 3;
  let bossAnswered = false;

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function subjectOf(id) {
    return CUR.subjects.find((s) => s.id === id) || CUR.subjects[0];
  }

  function diffOf(code) {
    return CUR.difficultyMeta[code] || CUR.difficultyMeta.medium;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function spawnConfetti(count = 28) {
    const colors = ["#4F46E5", "#0EA5E9", "#16A34A", "#F59E0B", "#EC4899", "#8B5CF6"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "confetti-piece";
      el.style.left = Math.random() * 100 + "vw";
      el.style.background = colors[i % colors.length];
      el.style.animationDuration = 1.2 + Math.random() * 1.4 + "s";
      el.style.width = 7 + Math.random() * 6 + "px";
      el.style.height = 7 + Math.random() * 6 + "px";
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 2800);
    }
  }

  // ===== Header & Profile Sync =====
  function renderHeader() {
    const state = ST.getState();
    const lv = ST.getLevelInfo();
    const av = ST.AVATARS.find((a) => a.id === state.avatarId) || ST.AVATARS[0];

    document.getElementById("hdr-avatar").textContent = av.emoji;
    document.getElementById("hdr-name").textContent = state.studentName;
    document.getElementById("hdr-level").textContent = `Lv.${lv.level}`;
    document.getElementById("hdr-xp-bar").style.width = lv.percent + "%";
    document.getElementById("hdr-stars").textContent = state.stars;
    document.getElementById("hdr-streak").textContent = state.streakDays || 1;
    document.getElementById("sound-toggle").textContent = state.soundEnabled !== false ? "🔊" : "🔇";

    const greeting = document.getElementById("hero-greeting");
    if (greeting) {
      greeting.textContent = `${av.emoji} ${state.studentName}님, 오늘도 초4 탐험을 시작해 볼까요?`;
    }
  }

  // ===== Tab Routing =====
  function goTab(tab) {
    currentTab = tab;
    SND.click();
    document.querySelectorAll(".nav-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${tab}`);
    });

    if (tab === "home") renderHome();
    if (tab === "curriculum") renderCurriculum();
    if (tab === "quiz" && quizQueue.length === 0) applyQuizFilter();
    if (tab === "boss") renderBossSelect();
    if (tab === "parent") renderParentDashboard();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ===== 1. Home View =====
  function renderHome() {
    renderHeader();
    const state = ST.getState();
    const lv = ST.getLevelInfo();
    const stats = ST.getStats();

    // Daily quest
    const done = Math.min(5, state.dailyCount || 0);
    document.getElementById("quest-count").textContent = `${done} / 5 문제`;
    document.getElementById("quest-fill").style.width = `${(done / 5) * 100}%`;
    document.getElementById("home-wrong-count").textContent = (state.wrongBank || []).length;

    const claimBtn = document.getElementById("quest-claim-btn");
    if (state.dailyRewardClaimed) {
      claimBtn.disabled = true;
      claimBtn.textContent = "✅ 오늘 보상 수령 완료!";
    } else if (done >= 5) {
      claimBtn.disabled = false;
      claimBtn.textContent = "🎁 보물상자 열기 (+50 XP)";
    } else {
      claimBtn.disabled = true;
      claimBtn.textContent = `🔒 ${5 - done}문제 더 풀면 열려요`;
    }

    // Subject Cards
    const grid = document.getElementById("home-subject-grid");
    grid.innerHTML = CUR.subjects.map((s) => {
      const qCount = window.CHO4_QUESTIONS.filter((q) => q.subject === s.id).length;
      const st = stats.bySubject[s.id];
      const extraLabel = s.id === "math" ? `${qCount}문제 + ♾️` : `${qCount}문제`;
      return `
        <div class="subject-card" onclick="APP.openSubjectQuiz('${s.id}')">
          <div class="subject-top">
            <div class="subject-icon" style="background:${s.bg};color:${s.color};">${s.emoji}</div>
            <span class="subject-count" style="background:${s.bg};color:${s.color};">${extraLabel}</span>
          </div>
          <div class="subject-name" style="color:${s.color};">${s.name}</div>
          <div class="subject-desc">${s.description}</div>
          <div class="subject-footer">
            <span style="color:var(--text-muted);">${st.total > 0 ? `풀이 ${st.total}회 · 정답률 ${st.accuracy}%` : "아직 미탐험"}</span>
            <span style="color:${s.color};">풀기 →</span>
          </div>
        </div>
      `;
    }).join("");

    // Avatars & Badges
    const av = ST.AVATARS.find((a) => a.id === state.avatarId) || ST.AVATARS[0];
    document.getElementById("avatar-stage-label").textContent = `현재 등급: ${av.emoji} ${av.name} (Lv.${lv.level} · 다음 레벨까지 ${lv.needXp - lv.currentXp} XP)`;

    const badgesRow = document.getElementById("home-badges-row");
    badgesRow.innerHTML = ST.BADGES.map((b) => {
      const ok = state.badges.includes(b.id);
      return `
        <div class="badge-item ${ok ? "unlocked" : "locked"}" title="${esc(b.desc)}">
          <span style="font-size:20px;">${b.emoji}</span>
          <div>
            <div>${b.title}</div>
            <div style="font-size:11px;color:var(--text-muted);font-weight:400;">${b.desc}</div>
          </div>
        </div>
      `;
    }).join("");
  }

  function claimDailyQuest() {
    if (ST.claimDailyReward()) {
      SND.reward();
      spawnConfetti(40);
      toast("🎉 오늘의 미션 보물상자 오픈! +50 XP, ⭐5 획득!");
      renderHome();
    }
  }

  // ===== 2. Curriculum View =====
  function setCurriculumSemester(sem) {
    curriculumSemester = sem;
    document.getElementById("sem-btn-1").classList.toggle("active", sem === 1);
    document.getElementById("sem-btn-2").classList.toggle("active", sem === 2);
    renderCurriculum();
  }

  function renderCurriculum() {
    const grid = document.getElementById("curriculum-grid");
    grid.innerHTML = CUR.subjects.map((s) => {
      const units = s.semesters[curriculumSemester] || [];
      return `
        <div class="card">
          <div class="card-title" style="color:${s.color};">
            <span>${s.emoji}</span> ${s.name} (${curriculumSemester}학기)
          </div>
          ${units.map((u) => {
            const unitQs = window.CHO4_QUESTIONS.filter((q) => q.unitId === u.id);
            return `
              <div class="unit-item">
                <div class="unit-head">
                  <span class="unit-title">${esc(u.title)}</span>
                  <button class="btn btn-secondary btn-sm" onclick="APP.openUnitQuiz('${s.id}', '${u.id}', '${esc(u.title)}')">
                    ${unitQs.length > 0 ? `문제 풀기 (${unitQs.length})` : `${s.name} 풀기`}
                  </button>
                </div>
                <div class="unit-summary">${esc(u.summary)}</div>
                <div class="unit-tip">💡 <strong>엄마·아빠 팁:</strong> ${esc(u.parentTip)}</div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }).join("");
  }

  // ===== 3. Quiz Engine =====
  function populateSelects() {
    const opts = CUR.subjects.map((s) => `<option value="${s.id}">${s.emoji} ${s.name}</option>`).join("");
    document.getElementById("filter-subject").innerHTML = `<option value="all">🌈 전과목 전체</option>` + opts;
    document.getElementById("print-subject").innerHTML = `<option value="all">🌈 전과목 종합</option>` + opts;
    document.getElementById("preview-subject").innerHTML = `<option value="all">전과목</option>` + opts;
  }

  function startQuizSession(questions, modeTitle = "", isReview = false) {
    quizQueue = questions.slice();
    quizIndex = 0;
    quizScore = 0;
    quizCombo = 0;
    quizIsReview = isReview;
    quizModeTitle = modeTitle;
    const banner = document.getElementById("quiz-mode-banner");
    if (modeTitle) {
      banner.style.display = "block";
      banner.textContent = modeTitle;
    } else {
      banner.style.display = "none";
    }
    goTab("quiz");
    renderQuizQuestion();
  }

  function openSubjectQuiz(subjectId) {
    document.getElementById("filter-subject").value = subjectId;
    document.getElementById("filter-semester").value = "all";
    document.getElementById("filter-difficulty").value = "all";
    applyQuizFilter(true);
    goTab("quiz");
  }

  function openUnitQuiz(subjectId, unitId, unitTitle) {
    let qs = window.CHO4_QUESTIONS.filter((q) => q.unitId === unitId);
    if (qs.length === 0) {
      qs = window.CHO4_QUESTIONS.filter((q) => q.subject === subjectId);
    }
    startQuizSession(shuffle(qs), `🗺️ 단원 집중 학습: ${subjectOf(subjectId).name} — ${unitTitle}`);
  }

  function applyQuizFilter(reshuffle = true) {
    const subj = document.getElementById("filter-subject").value;
    const sem = document.getElementById("filter-semester").value;
    const diff = document.getElementById("filter-difficulty").value;
    const count = parseInt(document.getElementById("filter-count")?.value || "10", 10);

    let list = window.CHO4_QUESTIONS.filter((q) => {
      if (subj !== "all" && q.subject !== subj) return false;
      if (sem !== "all" && String(q.semester) !== sem) return false;
      if (diff !== "all" && q.difficulty !== diff) return false;
      return true;
    });

    if (list.length === 0) {
      toast("해당 조건의 문제가 없어 전체 난이도로 보여드려요!");
      list = window.CHO4_QUESTIONS.filter((q) => subj === "all" || q.subject === subj);
    }

    quizQueue = (reshuffle ? shuffle(list) : list).slice(0, count);
    quizIndex = 0;
    quizScore = 0;
    quizCombo = 0;
    quizIsReview = false;
    quizModeTitle = "";
    const banner = document.getElementById("quiz-mode-banner");
    banner.style.display = "block";
    banner.textContent = `📚 현재 조건 일치 문항 총 ${list.length}문제 중 ${quizQueue.length}문제를 뽑았습니다 (전체 문제은행 ${window.CHO4_QUESTIONS.length}문제 수록)`;
    renderQuizQuestion();
  }

  function startAIRecommended() {
    const rec = AI.buildRecommendedSet(5);
    startQuizSession(rec.questions, `🤖 별이 AI 맞춤 추천: ${rec.reason}`, false);
  }

  function startInfiniteMath() {
    const diff = document.getElementById("filter-difficulty")?.value;
    const d = diff && diff !== "all" ? diff : "medium";
    const generated = window.CHO4_MATH_GEN.generate(d, 5);
    startQuizSession(generated, `♾️ AI 수학 무한 연산 연습 (${diffOf(d).emoji} ${diffOf(d).label} 난이도 · 매번 새로운 문제!)`, false);
  }

  function startWrongReview() {
    const wrongs = (ST.getState().wrongBank || []).map((w) => w.snapshot).filter(Boolean);
    if (wrongs.length === 0) {
      toast("👏 현재 오답노트가 비어 있어요! 정말 대단해요!");
      return;
    }
    startQuizSession(wrongs.slice(0, 10), `🛠️ 오답노트 복습 모드 (맞히면 오답노트에서 졸업해요!)`, true);
  }

  function renderQuizQuestion() {
    const container = document.getElementById("quiz-card");
    if (quizIndex >= quizQueue.length) {
      renderQuizComplete(container);
      return;
    }

    const q = quizQueue[quizIndex];
    const subj = subjectOf(q.subject);
    const dm = diffOf(q.difficulty);
    quizAnswered = false;
    quizHintStep = 0;
    quizStartMs = Date.now();

    const pct = Math.round((quizIndex / quizQueue.length) * 100);

    container.innerHTML = `
      <div class="quiz-meta">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span class="pill" style="background:${subj.bg};color:${subj.color};">${subj.emoji} ${subj.name} ${q.semester}학기</span>
          <span class="pill" style="background:${dm.bg};color:${dm.color};">${dm.emoji} ${dm.label} (${dm.title})</span>
          <span class="pill" style="background:#F1F5F9;color:#475569;">${esc(q.unitTitle)} · ${esc(q.tag)}</span>
        </div>
        <div style="font-size:13px;font-weight:800;color:var(--text-muted);">
          ${quizIndex + 1} / ${quizQueue.length} ${quizCombo >= 2 ? `<span style="color:#EA580C;margin-left:6px;">🔥 ${quizCombo}콤보!</span>` : ""}
        </div>
      </div>

      <div class="quiz-progress"><div class="quiz-progress-fill" style="width:${pct}%"></div></div>

      ${q.passage ? `<div class="passage-box">${esc(q.passage)}</div>` : ""}
      ${q.visualSvg ? `<div class="visual-box">${q.visualSvg}</div>` : ""}

      <div class="question-text">${esc(q.question)}</div>

      <div class="choices-list" id="quiz-choices">
        ${q.choices.map((c, idx) => `
          <button class="choice-btn" id="choice-${idx}" onclick="APP.selectQuizAnswer(${idx})">
            <span class="choice-num">${idx + 1}</span>
            <span>${esc(c)}</span>
          </button>
        `).join("")}
      </div>

      <div id="quiz-hint-area"></div>

      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" id="hint-btn" onclick="APP.showNextHint()">💡 힌트 보기 (1/2)</button>
          <button class="btn btn-secondary btn-sm" onclick="APP.toggleAITutor()">🤖 별이 AI 선생님</button>
        </div>
        <button class="btn btn-primary" id="next-q-btn" style="display:none;" onclick="APP.nextQuizQuestion()">
          ${quizIndex + 1 === quizQueue.length ? "🏁 결과 확인하기" : "다음 문제 →"}
        </button>
      </div>

      <div id="quiz-exp-area"></div>

      <div id="ai-tutor-drawer" class="ai-tutor-box" style="display:none;">
        <div style="font-weight:800;font-size:14.5px;color:var(--primary-dark);">🤖 별이 AI 선생님 (초4 눈높이 튜터)</div>
        <div class="ai-quick-btns">
          <button class="ai-chip" onclick="APP.askAIQuick('힌트를 조금 더 쉽게 알려줘')">💡 쉬운 힌트</button>
          <button class="ai-chip" onclick="APP.askAIQuick('단계별로 쉽게 설명해줘')">✨ 쉬운 풀이</button>
          <button class="ai-chip" onclick="APP.askAIQuick('엄마 아빠 지도 대본 알려줘')">👨‍👩‍👧‍👦 엄마·아빠 설명 대본</button>
        </div>
        <div class="ai-input-row">
          <input id="ai-question-input" type="text" placeholder="궁금한 점을 물어보세요 (예: 왜 받아내림을 해야 해?)" onkeydown="if(event.key==='Enter') APP.askAICustom()" />
          <button class="btn btn-primary btn-sm" onclick="APP.askAICustom()">질문</button>
        </div>
        <div id="ai-reply-area"></div>
      </div>
    `;
  }

  function showNextHint() {
    const q = quizQueue[quizIndex];
    if (!q || !q.hints || quizHintStep >= q.hints.length) return;
    SND.click();
    quizHintStep++;
    const area = document.getElementById("quiz-hint-area");
    area.innerHTML = `<div class="hint-box"><strong>💡 힌트 ${quizHintStep}단계:</strong><br>${q.hints.slice(0, quizHintStep).map((h, i) => `${i + 1}) ${esc(h)}`).join("<br>")}</div>`;
    const btn = document.getElementById("hint-btn");
    if (quizHintStep >= q.hints.length) {
      btn.disabled = true;
      btn.textContent = "💡 힌트 모두 확인함";
    } else {
      btn.textContent = `💡 힌트 더 보기 (${quizHintStep + 1}/${q.hints.length})`;
    }
  }

  function selectQuizAnswer(idx) {
    if (quizAnswered) return;
    quizAnswered = true;
    const q = quizQueue[quizIndex];
    const isCorrect = idx === q.answer;
    const elapsedMs = Date.now() - quizStartMs;

    if (isCorrect) {
      quizScore++;
      quizCombo++;
      SND.correct();
      spawnConfetti(16);
    } else {
      quizCombo = 0;
      SND.wrong();
    }

    const res = ST.recordAttempt(q, isCorrect, quizCombo, elapsedMs, quizIsReview);
    renderHeader();

    if (res.leveledUp) {
      setTimeout(() => {
        SND.levelUp();
        spawnConfetti(45);
        toast(`🎊 레벨 업! Lv.${res.newLevel} 달성! 아바타가 성장했어요!`);
      }, 350);
    } else if (res.newBadges.length > 0) {
      toast(`🏆 새 배지 획득: ${res.newBadges[0].emoji} ${res.newBadges[0].title}!`);
    }

    // Style buttons
    q.choices.forEach((_, i) => {
      const btn = document.getElementById(`choice-${i}`);
      btn.disabled = true;
      if (i === q.answer) btn.classList.add("correct");
      else if (i === idx && !isCorrect) btn.classList.add("wrong");
    });

    // Render step-by-step explanation + parent tip
    const expArea = document.getElementById("quiz-exp-area");
    expArea.innerHTML = `
      <div class="explanation-box ${isCorrect ? "" : "wrong-exp"}">
        <div style="font-size:17px;font-weight:900;margin-bottom:8px;color:${isCorrect ? "#15803D" : "#C2410C"};">
          ${isCorrect ? `🎉 정답이에요! (+${res.gainedXp} XP, ⭐+${res.gainedStars})` : `😊 괜찮아요, 지금 배우면 돼요! (+${res.gainedXp} XP) · 정답: ${q.answer + 1}번`}
        </div>
        <div style="font-weight:800;font-size:13.5px;margin-bottom:4px;">📝 차근차근 쉬운 풀이 과정</div>
        ${q.steps.map((s) => `<div class="step-line">${esc(s)}</div>`).join("")}
        <div class="parent-tip-box">
          <strong>👨‍👩‍👧‍👦 엄마·아빠 지도 팁:</strong> ${esc(q.parentTip)}
        </div>
      </div>
    `;

    document.getElementById("next-q-btn").style.display = "inline-flex";
  }

  function nextQuizQuestion() {
    SND.click();
    quizIndex++;
    renderQuizQuestion();
  }

  function renderQuizComplete(container) {
    const pct = quizQueue.length ? Math.round((quizScore / quizQueue.length) * 100) : 0;
    if (pct >= 80) {
      SND.levelUp();
      spawnConfetti(40);
    }
    container.innerHTML = `
      <div style="text-align:center;padding:24px 10px;">
        <div style="font-size:68px;margin-bottom:10px;">${pct >= 80 ? "🏆" : pct >= 50 ? "🌟" : "💪"}</div>
        <h2 style="font-size:26px;font-weight:900;margin-bottom:6px;">
          ${pct >= 80 ? "대단해요! 완벽한 탐험이었어요!" : pct >= 50 ? "참 잘했어요! 실력이 쑥쑥 자라고 있어요!" : "끝까지 도전한 용기가 최고예요!"}
        </h2>
        <p style="color:var(--text-muted);margin-bottom:22px;">
          총 ${quizQueue.length}문제 중 <strong>${quizScore}문제 정답</strong> (정답률 ${pct}%)
        </p>
        <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-primary" onclick="APP.startAIRecommended()">🤖 AI 맞춤 문제 더 풀기</button>
          <button class="btn btn-secondary" onclick="APP.applyQuizFilter(true)">🔀 같은 조건으로 다시 풀기</button>
          <button class="btn btn-outline" onclick="APP.goTab('parent')">👨‍👩‍👧‍👦 엄마·아빠 확인실 보기</button>
        </div>
      </div>
    `;
  }

  // AI Tutor interaction
  function toggleAITutor() {
    SND.click();
    const drawer = document.getElementById("ai-tutor-drawer");
    drawer.style.display = drawer.style.display === "none" ? "block" : "none";
  }

  async function askAIQuick(promptText) {
    const q = quizQueue[quizIndex];
    if (!q) return;
    const area = document.getElementById("ai-reply-area");
    area.innerHTML = `<div class="ai-reply">🤖 별이 선생님이 생각 중이에요...</div>`;
    const reply = await AI.askTutor(q, promptText);
    area.innerHTML = `<div class="ai-reply"><div style="font-size:11px;font-weight:800;color:#4F46E5;margin-bottom:6px;">[${esc(reply.source)}]</div>${esc(reply.text)}</div>`;
  }

  function askAICustom() {
    const inp = document.getElementById("ai-question-input");
    const txt = (inp.value || "").trim();
    if (!txt) return;
    inp.value = "";
    askAIQuick(txt);
  }

  // ===== 4. Boss Battle =====
  function renderBossSelect() {
    document.getElementById("boss-select-view").style.display = "block";
    document.getElementById("boss-battle-view").style.display = "none";
    const grid = document.getElementById("boss-subject-grid");
    grid.innerHTML = CUR.subjects.map((s) => `
      <div class="subject-card" onclick="APP.startBoss('${s.id}')">
        <div class="subject-top">
          <div class="subject-icon" style="background:${s.bg};font-size:30px;">${s.bossEmoji}</div>
          <span class="pill" style="background:#FEE2E2;color:#DC2626;">HP 100</span>
        </div>
        <div class="subject-name">${s.bossName}</div>
        <div class="subject-desc">${s.emoji} ${s.name} 수호 보스! 5문제를 맞혀 보스를 물리치세요.</div>
        <div class="subject-footer">
          <span style="color:#EA580C;">보상: +60 XP · ⭐5</span>
          <span style="color:${s.color};">도전하기 ⚔️</span>
        </div>
      </div>
    `).join("");
  }

  function startBoss(subjectId) {
    SND.click();
    bossSubject = subjectOf(subjectId);
    let pool = window.CHO4_QUESTIONS.filter((q) => q.subject === subjectId);
    if (pool.length < 5 && subjectId === "math") {
      pool = pool.concat(window.CHO4_MATH_GEN.generate("medium", 5));
    }
    bossQueue = shuffle(pool).slice(0, 5);
    bossIdx = 0;
    bossHp = 100;
    playerHearts = 3;

    document.getElementById("boss-select-view").style.display = "none";
    document.getElementById("boss-battle-view").style.display = "block";
    document.getElementById("boss-emoji").textContent = bossSubject.bossEmoji;
    document.getElementById("boss-name").textContent = `${bossSubject.bossName} (${bossSubject.name})`;
    updateBossHud();
    renderBossQuestion();
  }

  function updateBossHud() {
    document.getElementById("boss-hp-bar").style.width = `${Math.max(0, bossHp)}%`;
    document.getElementById("boss-hp-text").textContent = `HP ${Math.max(0, bossHp)} / 100`;
    document.getElementById("player-hearts").textContent = "❤️".repeat(Math.max(0, playerHearts)) + "🖤".repeat(Math.max(0, 3 - playerHearts));
  }

  function renderBossQuestion() {
    const card = document.getElementById("boss-quiz-card");
    if (bossHp <= 0) {
      const badge = ST.recordBossWin();
      SND.levelUp();
      spawnConfetti(55);
      renderHeader();
      card.innerHTML = `
        <div style="text-align:center;padding:24px;">
          <div style="font-size:70px;">🏆</div>
          <h2 style="font-size:26px;font-weight:900;color:#15803D;margin:8px 0;">${bossSubject.bossName} 격파 성공!</h2>
          <p style="color:var(--text-muted);margin-bottom:18px;">보너스 +60 XP, ⭐5를 획득했어요! ${badge ? `(${badge.emoji} ${badge.title} 배지 달성!)` : ""}</p>
          <button class="btn btn-primary" onclick="APP.renderBossSelect()">⚔️ 다른 보스 도전하기</button>
        </div>
      `;
      return;
    }
    if (playerHearts <= 0 || bossIdx >= bossQueue.length) {
      card.innerHTML = `
        <div style="text-align:center;padding:24px;">
          <div style="font-size:64px;">🛡️</div>
          <h2 style="font-size:24px;font-weight:900;margin:8px 0;">아깝다! 조금만 더 힘내면 이길 수 있어요!</h2>
          <p style="color:var(--text-muted);margin-bottom:18px;">오답노트에서 틀린 문제를 확인하고 다시 도전해 볼까요?</p>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-primary" onclick="APP.startBoss('${bossSubject.id}')">🔁 다시 도전하기</button>
            <button class="btn btn-outline" onclick="APP.renderBossSelect()">보스 목록</button>
          </div>
        </div>
      `;
      return;
    }

    const q = bossQueue[bossIdx];
    const dm = diffOf(q.difficulty);
    bossAnswered = false;

    card.innerHTML = `
      <div class="quiz-meta">
        <span class="pill" style="background:${dm.bg};color:${dm.color};">${dm.emoji} ${dm.label} · ${esc(q.unitTitle)}</span>
        <span style="font-size:13px;font-weight:800;color:var(--text-muted);">공격 라운드 ${bossIdx + 1} / ${bossQueue.length}</span>
      </div>
      ${q.passage ? `<div class="passage-box">${esc(q.passage)}</div>` : ""}
      ${q.visualSvg ? `<div class="visual-box">${q.visualSvg}</div>` : ""}
      <div class="question-text">${esc(q.question)}</div>
      <div class="choices-list">
        ${q.choices.map((c, i) => `
          <button class="choice-btn" id="bchoice-${i}" onclick="APP.selectBossAnswer(${i})">
            <span class="choice-num">${i + 1}</span>
            <span>${esc(c)}</span>
          </button>
        `).join("")}
      </div>
      <div id="boss-exp"></div>
    `;
  }

  function selectBossAnswer(idx) {
    if (bossAnswered) return;
    bossAnswered = true;
    const q = bossQueue[bossIdx];
    const ok = idx === q.answer;
    ST.recordAttempt(q, ok, ok ? 2 : 0, 5000, false);
    renderHeader();

    q.choices.forEach((_, i) => {
      const b = document.getElementById(`bchoice-${i}`);
      b.disabled = true;
      if (i === q.answer) b.classList.add("correct");
      else if (i === idx && !ok) b.classList.add("wrong");
    });

    if (ok) {
      const dmg = Math.ceil(100 / Math.min(4, bossQueue.length)); // 4 hits defeats boss!
      bossHp = Math.max(0, bossHp - dmg);
      SND.correct();
      const av = document.getElementById("boss-emoji");
      av.classList.remove("hit");
      void av.offsetWidth;
      av.classList.add("hit");
    } else {
      playerHearts = Math.max(0, playerHearts - 1);
      SND.wrong();
    }
    updateBossHud();

    document.getElementById("boss-exp").innerHTML = `
      <div class="explanation-box ${ok ? "" : "wrong-exp"}">
        <div style="font-weight:900;margin-bottom:6px;">${ok ? "⚡ 명중! 보스에게 큰 피해를 입혔어요!" : `💥 보스의 반격! 정답은 ${q.answer + 1}번이에요.`}</div>
        ${q.steps.map((s) => `<div class="step-line">${esc(s)}</div>`).join("")}
        <div style="margin-top:10px;text-align:right;">
          <button class="btn btn-primary btn-sm" onclick="APP.nextBossTurn()">계속하기 →</button>
        </div>
      </div>
    `;
  }

  function nextBossTurn() {
    bossIdx++;
    renderBossQuestion();
  }

  function exitBoss() {
    renderBossSelect();
  }

  // ===== 5. Parent Dashboard =====
  function renderParentDashboard() {
    const state = ST.getState();
    const stats = ST.getStats();
    const report = AI.generateParentReport();

    // Settings values
    document.getElementById("setting-name").value = state.studentName || "";
    document.getElementById("setting-apikey").value = state.geminiApiKey || "";

    // AI Report Card
    document.getElementById("parent-ai-report").innerHTML = `
      <div class="card-title">🤖 별이 AI 학부모 진단 리포트</div>
      <div style="font-weight:800;font-size:15.5px;color:#0F766E;margin-bottom:8px;">${esc(report.headline)}</div>
      <p style="font-size:14px;margin-bottom:14px;">${esc(report.summary)}</p>
      <div style="margin-bottom:10px;">
        <div style="font-size:13px;font-weight:800;color:#15803D;margin-bottom:4px;">✅ 잘하고 있는 점</div>
        ${report.strengths.map((s) => `<div style="font-size:13px;padding:2px 0;">• ${esc(s)}</div>`).join("")}
      </div>
      <div style="margin-bottom:12px;">
        <div style="font-size:13px;font-weight:800;color:#C2410C;margin-bottom:4px;">🎯 함께 챙겨보면 좋은 포인트</div>
        ${report.focusAreas.map((s) => `<div style="font-size:13px;padding:2px 0;">• ${esc(s)}</div>`).join("")}
      </div>
      <div class="parent-tip-box">
        <strong>💬 오늘 아이에게 건네볼 칭찬 한마디:</strong><br>${esc(report.praiseScript)}
      </div>
    `;

    // Subject Accuracy Bars
    document.getElementById("parent-subject-bars").innerHTML = CUR.subjects.map((s) => {
      const st = stats.bySubject[s.id];
      return `
        <div class="bar-row">
          <div class="bar-label">${s.emoji} ${s.name}</div>
          <div class="bar-track"><div class="bar-fill" style="width:${st.accuracy}%;background:${s.color};"></div></div>
          <div class="bar-val">${st.total > 0 ? `${st.accuracy}% (${st.correct}/${st.total})` : "미풀이"}</div>
        </div>
      `;
    }).join("");

    // Difficulty Breakdown
    const d = stats.byDifficulty;
    document.getElementById("parent-diff-summary").innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;">
        ${["easy", "medium", "hard"].map((code) => {
          const dm = diffOf(code);
          const item = d[code];
          const acc = item.total ? Math.round((item.correct / item.total) * 100) : 0;
          return `
            <div style="background:${dm.bg};padding:10px;border-radius:12px;">
              <div style="font-size:12px;font-weight:800;color:${dm.color};">${dm.emoji} ${dm.label} (${dm.title})</div>
              <div style="font-size:18px;font-weight:900;color:${dm.color};margin-top:2px;">${item.total ? acc + "%" : "-"}</div>
              <div style="font-size:11px;color:#475569;">${item.correct}/${item.total}문제</div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    // Wrong Answer List
    const wrongs = state.wrongBank || [];
    const wrongEl = document.getElementById("parent-wrong-list");
    if (wrongs.length === 0) {
      wrongEl.innerHTML = `<p style="font-size:14px;color:var(--text-muted);">아직 틀린 문제가 없어요! 아이가 문제를 풀다 틀리면 이곳에 자동으로 정리되어 엄마·아빠와 함께 복습할 수 있어요.</p>`;
    } else {
      wrongEl.innerHTML = wrongs.slice(0, 8).map((w) => {
        const s = subjectOf(w.subject);
        const dm = diffOf(w.difficulty);
        return `
          <div class="unit-item">
            <div class="unit-head">
              <div>
                <span class="pill" style="background:${s.bg};color:${s.color};">${s.emoji} ${s.name}</span>
                <span class="pill" style="background:${dm.bg};color:${dm.color};">${dm.emoji} ${dm.label}</span>
                <span style="font-size:12px;color:var(--text-muted);margin-left:4px;">${esc(w.unitTitle)}</span>
              </div>
              <span style="font-size:12px;color:var(--text-muted);">${esc(w.wrongAt || "")}</span>
            </div>
            <div style="font-size:14px;font-weight:700;margin-top:6px;">${esc(w.question)}</div>
          </div>
        `;
      }).join("");
    }

    renderParentPreview();
  }

  function renderParentPreview(resetLimit = false) {
    if (resetLimit) parentPreviewLimit = 12;
    const subj = document.getElementById("preview-subject").value;
    const sem = document.getElementById("preview-semester")?.value || "all";
    const diff = document.getElementById("preview-diff").value;

    const list = window.CHO4_QUESTIONS.filter((q) => {
      if (subj !== "all" && q.subject !== subj) return false;
      if (sem !== "all" && String(q.semester) !== sem) return false;
      if (diff !== "all" && q.difficulty !== diff) return false;
      return true;
    });

    const el = document.getElementById("parent-preview-list");
    if (list.length === 0) {
      el.innerHTML = `<p style="color:var(--text-muted);font-size:14px;">해당 조건의 문제가 없습니다.</p>`;
      return;
    }

    const shown = list.slice(0, parentPreviewLimit);
    el.innerHTML = `<div style="font-size:13px;color:var(--text-muted);margin-bottom:10px;font-weight:700;">총 ${list.length}문제 중 ${shown.length}문제 표시 중</div>` + shown.map((q) => {
      const s = subjectOf(q.subject);
      const dm = diffOf(q.difficulty);
      return `
        <div class="preview-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
            <div>
              <span class="pill" style="background:${s.bg};color:${s.color};">${s.emoji} ${s.name} ${q.semester}학기</span>
              <span class="pill" style="background:${dm.bg};color:${dm.color};">${dm.emoji} ${dm.label} · ${esc(q.sourceStyle)}</span>
              <span style="font-size:12px;color:var(--text-muted);margin-left:4px;">${esc(q.unitTitle)}</span>
            </div>
          </div>
          ${q.passage ? `<div class="passage-box" style="font-size:13.5px;padding:10px 14px;">${esc(q.passage)}</div>` : ""}
          ${q.visualSvg ? `<div class="visual-box">${q.visualSvg}</div>` : ""}
          <div style="font-weight:800;font-size:15.5px;margin-bottom:8px;white-space:pre-line;">Q. ${esc(q.question)}</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:6px;font-size:13.5px;margin-bottom:10px;">
            ${q.choices.map((c, i) => `
              <div style="padding:7px 10px;border-radius:8px;border:1px solid ${i === q.answer ? "#86EFAC" : "var(--border)"};background:${i === q.answer ? "#F0FDF4" : "#F8FAFC"};font-weight:${i === q.answer ? "800" : "500"};">
                ${i + 1}) ${esc(c)} ${i === q.answer ? "✅" : ""}
              </div>
            `).join("")}
          </div>
          <details>
            <summary style="cursor:pointer;font-weight:800;font-size:13.5px;color:#0F766E;">📖 쉬운 단계별 풀이 & 엄마·아빠 지도 팁 펼치기</summary>
            <div style="margin-top:8px;padding:12px;background:#F8FAFC;border-radius:12px;">
              ${q.steps.map((st) => `<div class="step-line">${esc(st)}</div>`).join("")}
              <div class="parent-tip-box"><strong>👨‍👩‍👧‍👦 엄마·아빠 지도 팁:</strong> ${esc(q.parentTip)}</div>
            </div>
          </details>
        </div>
      `;
    }).join("") + (shown.length < list.length ? `
      <div style="text-align:center;margin-top:14px;">
        <button class="btn btn-secondary" onclick="APP.loadMoreParentPreview()">📂 문제 더 보기 (${list.length - shown.length}문제 남음)</button>
      </div>
    ` : "");
  }

  function loadMoreParentPreview() {
    parentPreviewLimit += 15;
    renderParentPreview(false);
  }

  // ===== Printable A4 Worksheet =====
  function printWorksheet() {
    const subj = document.getElementById("print-subject")?.value || "all";
    const diff = document.getElementById("print-diff")?.value || "all";
    const count = parseInt(document.getElementById("print-count")?.value || "10", 10);
    const includeAns = document.getElementById("print-include-answers")?.checked !== false;

    let pool = window.CHO4_QUESTIONS.filter((q) => {
      if (subj !== "all" && q.subject !== subj) return false;
      if (diff !== "all" && q.difficulty !== diff) return false;
      return true;
    });
    if (pool.length < count && subj === "math") {
      pool = pool.concat(window.CHO4_MATH_GEN.generate(diff === "all" ? "medium" : diff, count - pool.length));
    }
    const picked = shuffle(pool).slice(0, count);
    const state = ST.getState();
    const today = new Date().toLocaleDateString("ko-KR");

    const sheet = document.getElementById("print-sheet");
    sheet.innerHTML = `
      <div class="print-header">
        <div>
          <h1 style="font-size:18pt;margin-bottom:4px;">초4 학습 탐험대 — 맞춤 평가 시험지</h1>
          <div style="font-size:10pt;color:#475569;">2022 개정 교육과정 · 범위: ${subj === "all" ? "전과목" : subjectOf(subj).name} / 난이도: ${diff === "all" ? "상·중·하" : diffOf(diff).label}</div>
        </div>
        <div style="text-align:right;font-size:10.5pt;">
          <div>날짜: ${today}</div>
          <div>이름: ${esc(state.studentName)} &nbsp;&nbsp; 점수: _____ / ${picked.length}</div>
        </div>
      </div>

      ${picked.map((q, i) => `
        <div class="print-q">
          <div style="font-weight:800;margin-bottom:6px;">
            ${i + 1}. [${subjectOf(q.subject).name} · ${esc(q.unitTitle)} · 난이도 ${diffOf(q.difficulty).label}] ${esc(q.question)}
          </div>
          ${q.passage ? `<div style="border:1px solid #94A3B8;padding:8px 10px;margin:6px 0;white-space:pre-line;font-size:10.5pt;">${esc(q.passage)}</div>` : ""}
          ${q.visualSvg ? `<div style="margin:6px 0;">${q.visualSvg}</div>` : ""}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 16px;margin-top:6px;">
            ${q.choices.map((c, ci) => `<div>${"①②③④"[ci]} ${esc(c)}</div>`).join("")}
          </div>
        </div>
      `).join("")}

      ${includeAns ? `
        <div class="print-ans-section">
          <h2 style="font-size:15pt;border-bottom:2px solid #1E293B;padding-bottom:6px;margin-bottom:14px;">📝 정답 · 쉬운 풀이 · 엄마·아빠 지도 팁</h2>
          ${picked.map((q, i) => `
            <div style="margin-bottom:12px;page-break-inside:avoid;">
              <div style="font-weight:800;">${i + 1}번 정답: ${"①②③④"[q.answer]} ${esc(q.choices[q.answer])}</div>
              <div style="font-size:10pt;margin-top:2px;">${q.steps.map((s) => esc(s)).join(" / ")}</div>
              <div style="font-size:9.5pt;color:#0F766E;margin-top:2px;">💡 지도 팁: ${esc(q.parentTip)}</div>
            </div>
          `).join("")}
        </div>
      ` : ""}
    `;

    window.print();
  }

  // ===== Settings =====
  function toggleSound() {
    const cur = ST.getState().soundEnabled !== false;
    ST.update({ soundEnabled: !cur });
    renderHeader();
    toast(!cur ? "🔊 효과음을 켰어요" : "🔇 효과음을 껐어요");
  }

  function saveSettings() {
    const name = (document.getElementById("setting-name").value || "").trim() || "초4 탐험가";
    const key = (document.getElementById("setting-apikey").value || "").trim();
    ST.update({ studentName: name, geminiApiKey: key });
    renderHeader();
    renderParentDashboard();
    toast("✅ 설정이 안전하게 저장되었어요!");
  }

  function resetProgress() {
    if (!confirm("아이의 학습 기록과 XP, 오답노트를 모두 초기화할까요?")) return;
    ST.resetAll();
    renderHeader();
    renderParentDashboard();
    toast("🗑️ 학습 기록을 초기화했어요.");
  }

  // ===== Boot =====
  function init() {
    populateSelects();
    renderHeader();
    renderHome();
  }

  document.addEventListener("DOMContentLoaded", init);

  return {
    goTab,
    toggleSound,
    claimDailyQuest,
    setCurriculumSemester,
    openSubjectQuiz,
    openUnitQuiz,
    applyQuizFilter,
    startAIRecommended,
    startInfiniteMath,
    startWrongReview,
    showNextHint,
    selectQuizAnswer,
    nextQuizQuestion,
    toggleAITutor,
    askAIQuick,
    askAICustom,
    renderBossSelect,
    startBoss,
    selectBossAnswer,
    nextBossTurn,
    exitBoss,
    renderParentPreview,
    loadMoreParentPreview,
    printWorksheet,
    saveSettings,
    resetProgress
  };
})();
