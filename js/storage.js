/**
 * 로컬 저장소(LocalStorage) 기반 학생 성장 · 학습 기록 · 오답노트 · 학부모 설정 관리
 */
window.CHO4_STORAGE = (function () {
  const KEY = "cho4_study_bank_v1";

  const AVATARS = [
    { id: "sprout", name: "새싹 탐험가", emoji: "🌱", minLevel: 1 },
    { id: "squirrel", name: "호기심 다람쥐", emoji: "🐿️", minLevel: 2 },
    { id: "owl", name: "지혜 부엉이", emoji: "🦉", minLevel: 4 },
    { id: "fox", name: "번개 여우", emoji: "🦊", minLevel: 6 },
    { id: "dragon", name: "수학 용사 드래곤", emoji: "🐲", minLevel: 8 },
    { id: "astronaut", name: "전과목 우주대장", emoji: "🧑‍🚀", minLevel: 10 }
  ];

  const BADGES = [
    { id: "first_step", title: "첫 발걸음", emoji: "👣", desc: "첫 문제를 풀었어요!" },
    { id: "streak_5", title: "5연속 정답왕", emoji: "🔥", desc: "5문제 연속 정답 달성!" },
    { id: "daily_done", title: "오늘의 미션 완료", emoji: "🎁", desc: "오늘의 5문제 미션 클리어!" },
    { id: "hard_hunter", title: "심화 문제 정복자", emoji: "🚀", desc: "상(심화) 문제 3개 이상 정답!" },
    { id: "all_rounder", title: "전과목 탐험가", emoji: "🌈", desc: "3개 이상 과목 학습 완료!" },
    { id: "boss_slayer", title: "보스전 승리자", emoji: "⚔️", desc: "단원 보스전 첫 승리!" },
    { id: "review_master", title: "오답 해결사", emoji: "🛠️", desc: "오답노트 문제를 다시 풀어 맞혔어요!" }
  ];

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function defaultState() {
    return {
      studentName: "초4 탐험가",
      xp: 0,
      stars: 0,
      bestCombo: 0,
      avatarId: "sprout",
      streakDays: 1,
      lastActiveDate: todayStr(),
      dailyCount: 0,
      dailyDate: todayStr(),
      dailyRewardClaimed: false,
      bossWins: 0,
      reviewFixed: 0,
      soundEnabled: true,
      geminiApiKey: "",
      badges: [],
      // questionId -> { attempts, correct, lastCorrect, lastTimeMs, subject, unitId, difficulty, lastDate }
      records: {},
      // recent attempts log (latest 100)
      history: [],
      // custom wrong-answer snapshot for generated questions too
      wrongBank: []
    };
  }

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const merged = Object.assign(defaultState(), parsed);
      // Roll over daily mission if date changed
      const today = todayStr();
      if (merged.dailyDate !== today) {
        // Check consecutive day streak
        const prev = new Date(merged.lastActiveDate);
        const now = new Date(today);
        const diffDays = Math.round((now - prev) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) merged.streakDays = (merged.streakDays || 1) + 1;
        else if (diffDays > 1) merged.streakDays = 1;
        merged.dailyDate = today;
        merged.dailyCount = 0;
        merged.dailyRewardClaimed = false;
        merged.lastActiveDate = today;
      }
      return merged;
    } catch (e) {
      return defaultState();
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Storage save failed:", e);
    }
  }

  function getLevelInfo(xp = state.xp) {
    // Level 1: 0-99, Level 2: 100-220, progressively scaling
    let level = 1;
    let remaining = xp;
    let need = 100;
    while (remaining >= need) {
      remaining -= need;
      level++;
      need = 100 + (level - 1) * 35;
    }
    return {
      level,
      currentXp: remaining,
      needXp: need,
      percent: Math.min(100, Math.round((remaining / need) * 100))
    };
  }

  function unlockBadge(badgeId) {
    if (!state.badges.includes(badgeId)) {
      state.badges.push(badgeId);
      return BADGES.find((b) => b.id === badgeId) || null;
    }
    return null;
  }

  function recordAttempt(question, isCorrect, combo, elapsedMs, isReviewMode) {
    const today = todayStr();
    state.lastActiveDate = today;
    state.dailyCount = (state.dailyCount || 0) + 1;

    const diffMeta = window.CHO4_CURRICULUM.difficultyMeta[question.difficulty] || window.CHO4_CURRICULUM.difficultyMeta.medium;
    const prevLevel = getLevelInfo().level;
    let gainedXp = 0;
    let gainedStars = 0;

    if (isCorrect) {
      const comboBonus = combo >= 3 ? Math.min(20, combo * 3) : 0;
      gainedXp = diffMeta.xp + comboBonus;
      gainedStars = diffMeta.stars;
      state.xp += gainedXp;
      state.stars += gainedStars;
      if (combo > state.bestCombo) state.bestCombo = combo;
      if (isReviewMode) state.reviewFixed = (state.reviewFixed || 0) + 1;
    } else {
      // Participation XP so kids aren't discouraged!
      gainedXp = 5;
      state.xp += gainedXp;
    }

    // Per-question record
    const rec = state.records[question.id] || {
      attempts: 0,
      correct: 0,
      lastCorrect: false,
      subject: question.subject,
      unitId: question.unitId,
      unitTitle: question.unitTitle,
      difficulty: question.difficulty
    };
    rec.attempts += 1;
    if (isCorrect) rec.correct += 1;
    rec.lastCorrect = isCorrect;
    rec.lastTimeMs = elapsedMs;
    rec.lastDate = today;
    state.records[question.id] = rec;

    // Manage wrongBank
    const wrongIdx = state.wrongBank.findIndex((q) => q.id === question.id);
    if (!isCorrect) {
      if (wrongIdx === -1) {
        state.wrongBank.unshift({
          id: question.id,
          subject: question.subject,
          semester: question.semester,
          unitId: question.unitId,
          unitTitle: question.unitTitle,
          difficulty: question.difficulty,
          question: question.question,
          snapshot: question,
          wrongAt: new Date().toLocaleDateString("ko-KR")
        });
        if (state.wrongBank.length > 60) state.wrongBank.pop();
      }
    } else if (wrongIdx !== -1) {
      // Mastered the wrong question! Remove from wrongBank
      state.wrongBank.splice(wrongIdx, 1);
    }

    // History log
    state.history.unshift({
      id: question.id,
      subject: question.subject,
      unitTitle: question.unitTitle,
      difficulty: question.difficulty,
      isCorrect,
      elapsedMs,
      timestamp: Date.now()
    });
    if (state.history.length > 120) state.history.pop();

    // Check badges
    const newBadges = [];
    const b1 = unlockBadge("first_step");
    if (b1) newBadges.push(b1);
    if (combo >= 5) {
      const b = unlockBadge("streak_5");
      if (b) newBadges.push(b);
    }
    if (state.dailyCount >= 5) {
      const b = unlockBadge("daily_done");
      if (b) newBadges.push(b);
    }
    const hardCorrect = Object.values(state.records).filter((r) => r.difficulty === "hard" && r.correct > 0).length;
    if (hardCorrect >= 3) {
      const b = unlockBadge("hard_hunter");
      if (b) newBadges.push(b);
    }
    const subjectsTried = new Set(Object.values(state.records).map((r) => r.subject));
    if (subjectsTried.size >= 3) {
      const b = unlockBadge("all_rounder");
      if (b) newBadges.push(b);
    }
    if (state.reviewFixed >= 1) {
      const b = unlockBadge("review_master");
      if (b) newBadges.push(b);
    }

    const newLevel = getLevelInfo().level;
    const leveledUp = newLevel > prevLevel;

    // Auto-evolve avatar when leveling up if using starter
    if (leveledUp) {
      const unlocked = AVATARS.filter((a) => a.minLevel <= newLevel);
      if (unlocked.length) state.avatarId = unlocked[unlocked.length - 1].id;
    }

    save();
    return { gainedXp, gainedStars, leveledUp, newLevel, newBadges };
  }

  function recordBossWin() {
    state.bossWins = (state.bossWins || 0) + 1;
    state.xp += 60;
    state.stars += 5;
    const badge = unlockBadge("boss_slayer");
    save();
    return badge;
  }

  function claimDailyReward() {
    if (state.dailyCount >= 5 && !state.dailyRewardClaimed) {
      state.dailyRewardClaimed = true;
      state.xp += 50;
      state.stars += 5;
      save();
      return true;
    }
    return false;
  }

  function getStats() {
    const history = state.history || [];
    const total = history.length;
    const correct = history.filter((h) => h.isCorrect).length;
    const accuracy = total ? Math.round((correct / total) * 100) : 0;

    const bySubject = {};
    for (const s of window.CHO4_CURRICULUM.subjects) {
      bySubject[s.id] = { id: s.id, name: s.name, emoji: s.emoji, color: s.color, total: 0, correct: 0, accuracy: 0 };
    }
    for (const h of history) {
      if (bySubject[h.subject]) {
        bySubject[h.subject].total += 1;
        if (h.isCorrect) bySubject[h.subject].correct += 1;
      }
    }
    Object.values(bySubject).forEach((s) => {
      s.accuracy = s.total ? Math.round((s.correct / s.total) * 100) : 0;
    });

    const byDifficulty = {
      easy: { total: 0, correct: 0 },
      medium: { total: 0, correct: 0 },
      hard: { total: 0, correct: 0 }
    };
    for (const h of history) {
      if (byDifficulty[h.difficulty]) {
        byDifficulty[h.difficulty].total += 1;
        if (h.isCorrect) byDifficulty[h.difficulty].correct += 1;
      }
    }

    // Weak units
    const unitMap = {};
    for (const h of history) {
      const key = `${h.subject}::${h.unitTitle}`;
      if (!unitMap[key]) unitMap[key] = { subject: h.subject, unitTitle: h.unitTitle, total: 0, wrong: 0 };
      unitMap[key].total += 1;
      if (!h.isCorrect) unitMap[key].wrong += 1;
    }
    const weakUnits = Object.values(unitMap)
      .filter((u) => u.wrong > 0)
      .sort((a, b) => b.wrong / b.total - a.wrong / a.total)
      .slice(0, 4);

    return { total, correct, accuracy, bySubject, byDifficulty, weakUnits };
  }

  return {
    AVATARS,
    BADGES,
    getState: () => state,
    update(patch) {
      Object.assign(state, patch);
      save();
    },
    resetAll() {
      state = defaultState();
      save();
    },
    getLevelInfo,
    recordAttempt,
    recordBossWin,
    claimDailyReward,
    getStats
  };
})();
