/**
 * 하이브리드 AI 튜터 엔진 ("별이 AI 선생님")
 * 1) 기본 내장 스마트 AI 코치: API 키 없이 100% 무료·즉시 동작
 *    - 적응형 난이도 추천, 약점 단원 진단, 단계별 쉬운 설명, 엄마·아빠 코칭 대본 생성
 * 2) 선택형 Gemini API 연동: 설정에서 무료 API 키를 입력하면 실시간 대화형 AI로 업그레이드!
 */
window.CHO4_AI = (function () {
  function getSubjectName(subjectId) {
    const s = window.CHO4_CURRICULUM.subjects.find((x) => x.id === subjectId);
    return s ? s.name : subjectId;
  }

  /**
   * 1. 적응형 AI 맞춤 문제 세트 추천 (5문제)
   * 오답노트 + 약점 단원 + 아직 안 푼 문제 + 현재 실력에 맞는 난이도를 자동 조합
   */
  function buildRecommendedSet(count = 5) {
    const state = window.CHO4_STORAGE.getState();
    const stats = window.CHO4_STORAGE.getStats();
    const all = window.CHO4_QUESTIONS;
    const picked = [];
    const usedIds = new Set();

    // (1) 오답노트에서 최대 2문제 우선 포함
    for (const w of (state.wrongBank || []).slice(0, 2)) {
      if (w.snapshot && !usedIds.has(w.id)) {
        picked.push(w.snapshot);
        usedIds.add(w.id);
      }
    }

    // (2) 현재 정답률 기반 적정 난이도 결정
    let targetDiff = "medium";
    if (stats.total >= 5) {
      if (stats.accuracy >= 85) targetDiff = "hard";
      else if (stats.accuracy < 60) targetDiff = "easy";
    } else {
      targetDiff = "easy";
    }

    // (3) 아직 안 푼 문제 중 적정 난이도 우선 + 다양한 과목 섞기
    const unseen = all.filter((q) => !state.records[q.id] && !usedIds.has(q.id));
    const preferred = unseen.filter((q) => q.difficulty === targetDiff);
    const pool = preferred.concat(unseen.filter((q) => q.difficulty !== targetDiff), all.filter((q) => !usedIds.has(q.id)));

    const subjectCount = {};
    for (const q of pool) {
      if (picked.length >= count) break;
      if (usedIds.has(q.id)) continue;
      if ((subjectCount[q.subject] || 0) >= 2 && pool.length > count) continue;
      picked.push(q);
      usedIds.add(q.id);
      subjectCount[q.subject] = (subjectCount[q.subject] || 0) + 1;
    }

    return {
      questions: picked,
      targetDiff,
      reason:
        state.wrongBank.length > 0
          ? `틀렸던 문제 ${Math.min(2, state.wrongBank.length)}개 복습 + 현재 정답률(${stats.accuracy}%)에 딱 맞춘 '${window.CHO4_CURRICULUM.difficultyMeta[targetDiff].label}' 난이도 중심 구성`
          : `전과목 균형 탐색 + '${window.CHO4_CURRICULUM.difficultyMeta[targetDiff].label}(${window.CHO4_CURRICULUM.difficultyMeta[targetDiff].title})' 맞춤 추천`
    };
  }

  /**
   * 2. 학부모용 AI 학습 진단 리포트 생성 (오프라인 스마트 분석)
   */
  function generateParentReport() {
    const state = window.CHO4_STORAGE.getState();
    const stats = window.CHO4_STORAGE.getStats();
    const levelInfo = window.CHO4_STORAGE.getLevelInfo();

    if (stats.total === 0) {
      return {
        headline: `${state.studentName}의 첫 탐험을 기다리고 있어요!`,
        summary: "아직 풀이 기록이 없어요. 부담 없는 '🌱 하(개념 다지기)' 또는 '오늘의 3분 미션(5문제)'으로 가볍게 시작해 보세요.",
        strengths: ["첫 시작이 반! 전과목 중 아이가 가장 좋아하는 과목부터 골라 보세요."],
        focusAreas: ["매일 5문제씩 3분 루틴을 만들면 1주일 만에 공부 습관이 잡혀요."],
        praiseScript: `"우리 ${state.studentName}, 오늘은 게임처럼 재밌는 4학년 탐험 퀴즈 딱 5문제만 같이 풀어볼까?"`
      };
    }

    const attemptedSubjects = Object.values(stats.bySubject).filter((s) => s.total > 0);
    const bestSubj = attemptedSubjects.slice().sort((a, b) => b.accuracy - a.accuracy)[0];
    const weakSubj = attemptedSubjects.slice().sort((a, b) => a.accuracy - b.accuracy)[0];

    const strengths = [];
    if (bestSubj) {
      strengths.push(`${bestSubj.emoji} ${bestSubj.name} 영역 정답률이 ${bestSubj.accuracy}%로 가장 탄탄해요!`);
    }
    if (state.bestCombo >= 3) {
      strengths.push(`최고 ${state.bestCombo}연속 정답을 기록할 만큼 집중력이 뛰어나요.`);
    }
    if (stats.byDifficulty.hard.correct > 0) {
      strengths.push(`어려운 '🚀 상(심화)' 문제도 ${stats.byDifficulty.hard.correct}문제나 해결했어요!`);
    }

    const focusAreas = [];
    if (stats.weakUnits.length > 0) {
      stats.weakUnits.slice(0, 2).forEach((u) => {
        focusAreas.push(`[${getSubjectName(u.subject)}] ${u.unitTitle} 단원에서 오답이 ${u.wrong}건 있었어요. 오답노트에서 단계별 풀이를 함께 확인해 보세요.`);
      });
    } else {
      focusAreas.push("현재까지 틀린 단원이 거의 없어요! '🚀 상(심화)' 문제나 보스전에 도전해 사고력을 넓혀 보세요.");
    }
    const untouched = Object.values(stats.bySubject).filter((s) => s.total === 0);
    if (untouched.length > 0) {
      focusAreas.push(`아직 탐색하지 않은 과목(${untouched.map((u) => u.name).join(", ")})도 가볍게 체험해 보세요.`);
    }

    let diagnosis = "";
    if (stats.accuracy >= 85) {
      diagnosis = `전체 정답률 ${stats.accuracy}%로 4학년 핵심 개념을 아주 잘 이해하고 있어요! 이제 심화 유형에 도전할 준비가 되었습니다.`;
    } else if (stats.accuracy >= 65) {
      diagnosis = `전체 정답률 ${stats.accuracy}%로 꾸준히 성장 중이에요. 틀린 문제에서 '1단계 힌트 → 단계별 풀이'를 스스로 읽어보는 연습이 큰 도움이 됩니다.`;
    } else {
      diagnosis = `전체 정답률 ${stats.accuracy}%예요. 아직 낯선 단원이 많을 수 있으니 '🌱 하(개념 다지기)'로 성공 경험을 먼저 쌓아 주세요!`;
    }

    const praiseScript = bestSubj
      ? `"${state.studentName}, 벌써 레벨 ${levelInfo.level}이나 됐네! 특히 ${bestSubj.name} 문제를 정말 멋지게 풀었더라. 틀린 문제는 엄마·아빠랑 같이 보물 찾듯 해결해 보자!"`
      : `"${state.studentName}, 오늘도 스스로 문제를 풀어낸 게 정말 대견해!"`;

    return {
      headline: `${state.studentName} AI 맞춤 학습 진단 (Lv.${levelInfo.level} · 정답률 ${stats.accuracy}%)`,
      summary: diagnosis,
      strengths,
      focusAreas,
      praiseScript,
      weakSubjectId: weakSubj ? weakSubj.id : "math"
    };
  }

  /**
   * 3. 현재 문제에 대한 AI 튜터 응답 (오프라인 즉시 응답 + 선택형 Gemini API)
   */
  async function askTutor(question, userPrompt) {
    const apiKey = (window.CHO4_STORAGE.getState().geminiApiKey || "").trim();

    // Gemini API 키가 설정된 경우 실시간 AI 호출 시도
    if (apiKey) {
      try {
        const sys = `너는 대한민국 초등학교 4학년(2022 개정 교육과정) 전문 AI 선생님 '별이'야.
초등 4학년 아이와 학부모가 이해하기 쉽게 다정하고 명확한 한국어로 4~6줄 이내로 설명해줘.
현재 문제: ${question.question}
${question.passage ? "지문: " + question.passage : ""}
보기: ${question.choices.map((c, i) => `${i + 1}) ${c}`).join(" / ")}
정답: ${question.choices[question.answer]}
기본 풀이: ${question.steps.join(" ")}
사용자 질문: ${userPrompt}`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: sys }] }]
            })
          }
        );
        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return { source: "Gemini 실시간 AI", text };
        }
      } catch (e) {
        // Fallback to built-in coach seamlessly
      }
    }

    // 내장 스마트 AI 코치 (100% 무료·즉시 응답)
    const p = userPrompt.toLowerCase();
    if (p.includes("엄마") || p.includes("아빠") || p.includes("부모") || p.includes("지도")) {
      return {
        source: "별이 AI 코치",
        text: `👨‍👩‍👧‍👦 [엄마·아빠 설명 대본]\n\n1) 먼저 아이에게 이렇게 물어봐 주세요:\n"${question.hints[0]}"\n\n2) 아이가 막히면 다음 실마리를 슬쩍 건네 주세요:\n"${question.hints[1] || question.steps[0]}"\n\n💡 지도 핵심: ${question.parentTip}`
      };
    }
    if (p.includes("힌트") || p.includes("모르겠") || p.includes("어려")) {
      return {
        source: "별이 AI 코치",
        text: `🌟 걱정 마! 별이 선생님이 천천히 도와줄게.\n\n🔍 첫 번째 열쇠: ${question.hints[0]}\n🔑 두 번째 열쇠: ${question.hints[1] || "문제 속 중요한 숫자와 조건에 밑줄을 그어 보자!"}\n\n이 두 가지로 보기 4개 중 확실히 아닌 것부터 지워 볼까?`
      };
    }
    if (p.includes("쉽게") || p.includes("풀이") || p.includes("왜") || p.includes("설명")) {
      return {
        source: "별이 AI 코치",
        text: `✨ 아주 쉽게 차근차근 풀어볼게!\n\n${question.steps.join("\n")}\n\n🎯 정답은 [${question.answer + 1}번: ${question.choices[question.answer]}]이야! 이해가 쏙쏙 됐니?`
      };
    }
    return {
      source: "별이 AI 코치",
      text: `🤖 "${userPrompt}"에 대해 알려줄게!\n\n이 문제는 [${getSubjectName(question.subject)} · ${question.unitTitle}] 단원의 핵심 개념을 확인하는 문제야.\n\n• 핵심 실마리: ${question.hints[0]}\n• 풀이 포인트: ${question.steps[0]}\n\n더 자세한 실시간 대화를 원하면 [⚙️ AI 설정]에서 무료 Gemini API 키를 연결할 수도 있어!`
    };
  }

  return {
    buildRecommendedSet,
    generateParentReport,
    askTutor
  };
})();
