/**
 * 초4 맞춤형 무한 수학 문제 생성기 (2022 개정 4학년 전 단원 연산/사고력)
 * 기본 문제은행 외에도 무한대로 새로운 문제를 연습할 수 있게 해줍니다.
 */
window.CHO4_MATH_GEN = (function () {
  function rand(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildChoices(correctStr, distractors) {
    const set = new Set([correctStr]);
    for (const d of distractors) {
      if (set.size >= 4) break;
      if (d !== correctStr) set.add(d);
    }
    const list = shuffle(Array.from(set));
    return { choices: list, answer: list.indexOf(correctStr) };
  }

  // 1) 큰 수 덧셈/비교 (하)
  function genBigNumber(diff) {
    if (diff === "easy") {
      const a = rand(12, 85);
      const b = rand(10, 89);
      const sum = a + b;
      const ans = `${sum}만`;
      const { choices, answer } = buildChoices(ans, [
        `${sum + 10}만`,
        `${Math.max(1, sum - 10)}만`,
        `${sum + 1}만`
      ]);
      return {
        id: "gen-big-" + Date.now() + rand(1, 999),
        subject: "math",
        semester: 1,
        unitId: "m1-1",
        unitTitle: "1. 큰 수",
        difficulty: "easy",
        tag: "AI무한연습",
        sourceStyle: "AI 생성 문제",
        question: `${a}만 + ${b}만 을 계산하면 얼마인가요?`,
        choices,
        answer,
        hints: [
          "두 수 모두 '만' 단위예요! 숫자 부분만 먼저 더해 보세요.",
          `${a} + ${b}를 계산한 뒤 뒤에 '만'을 붙이면 돼요.`
        ],
        steps: [
          `① 단위가 같으므로 숫자끼리 더합니다: ${a} + ${b} = ${sum}`,
          `② 뒤에 '만'을 붙이면 ${ans}입니다.`
        ],
        parentTip: "큰 수 연산은 단위를 잠시 떼고 자연수 계산을 한 뒤 단위를 다시 붙이는 연습이 효과적이에요."
      };
    }
    // 중/상: 뛰어서 세기
    const start = rand(2, 7) * 10000 + rand(1, 8) * 1000;
    const step = diff === "medium" ? rand(2, 5) * 1000 : rand(12, 25) * 100;
    const n4 = start + step * 3;
    const ans = n4.toLocaleString("ko-KR");
    const { choices, answer } = buildChoices(ans, [
      (n4 + step).toLocaleString("ko-KR"),
      (n4 - step).toLocaleString("ko-KR"),
      (n4 + 1000).toLocaleString("ko-KR")
    ]);
    return {
      id: "gen-seq-" + Date.now() + rand(1, 999),
      subject: "math",
      semester: 1,
      unitId: "m1-1",
      unitTitle: "1. 큰 수",
      difficulty: diff,
      tag: "AI무한연습",
      sourceStyle: "AI 생성 문제",
      question: `규칙에 따라 뛰어 센 수입니다. 빈칸에 알맞은 수는?\n${start.toLocaleString("ko-KR")} → ${(start + step).toLocaleString("ko-KR")} → ${(start + step * 2).toLocaleString("ko-KR")} → [ ? ]`,
      choices,
      answer,
      hints: [
        "앞의 두 수의 차이를 구해 얼마씩 커지는지 찾아보세요.",
        `매번 ${step.toLocaleString("ko-KR")}씩 커지고 있어요!`
      ],
      steps: [
        `① ${(start + step).toLocaleString("ko-KR")} - ${start.toLocaleString("ko-KR")} = ${step.toLocaleString("ko-KR")}씩 커지는 규칙입니다.`,
        `② 세 번째 수 ${(start + step * 2).toLocaleString("ko-KR")}에 ${step.toLocaleString("ko-KR")}을 더하면 ${ans}입니다.`
      ],
      parentTip: "어느 자릿수의 숫자가 변하는지(천의 자리? 백의 자리?) 동그라미 치며 규칙을 찾게 해 주세요."
    };
  }

  // 2) 삼각형/사각형 각도 (하/중/상)
  function genAngle(diff) {
    if (diff === "easy" || diff === "medium") {
      const a = rand(35, 75);
      const b = rand(35, 75);
      const c = 180 - a - b;
      const ans = `${c}°`;
      const { choices, answer } = buildChoices(ans, [
        `${c + 10}°`,
        `${Math.max(10, c - 10)}°`,
        `${c + 5}°`
      ]);
      return {
        id: "gen-ang-" + Date.now() + rand(1, 999),
        subject: "math",
        semester: 1,
        unitId: "m1-2",
        unitTitle: "2. 각도",
        difficulty: diff,
        tag: "AI무한연습",
        sourceStyle: "AI 생성 문제",
        question: `삼각형의 두 각이 각각 ${a}°, ${b}°일 때, 나머지 한 각의 크기는 몇 도인가요?`,
        choices,
        answer,
        hints: [
          "삼각형 세 각의 합은 언제나 180°예요.",
          `먼저 ${a}° + ${b}° = ${a + b}°를 구한 뒤 180°에서 빼 보세요.`
        ],
        steps: [
          `① 두 각의 합: ${a}° + ${b}° = ${a + b}°`,
          `② 나머지 한 각: 180° - ${a + b}° = ${c}°`
        ],
        parentTip: "세 각을 다시 더해 180°가 되는지 검산하는 습관을 칭찬해 주세요."
      };
    }
    const a = rand(70, 115);
    const b = rand(70, 115);
    const c = rand(65, 100);
    const d = 360 - (a + b + c);
    const ans = `${d}°`;
    const { choices, answer } = buildChoices(ans, [
      `${d + 10}°`,
      `${Math.max(15, d - 10)}°`,
      `${d + 20}°`
    ]);
    return {
      id: "gen-ang4-" + Date.now() + rand(1, 999),
      subject: "math",
      semester: 1,
      unitId: "m1-2",
      unitTitle: "2. 각도",
      difficulty: "hard",
      tag: "AI무한연습",
      sourceStyle: "AI 생성 문제",
      question: `사각형의 세 각이 각각 ${a}°, ${b}°, ${c}°일 때, 나머지 한 각의 크기는 몇 도인가요?`,
      choices,
      answer,
      hints: [
        "사각형의 네 각의 합은 360°예요.",
        `세 각의 합(${a + b + c}°)을 360°에서 빼 보세요.`
      ],
      steps: [
        `① 세 각의 합: ${a}° + ${b}° + ${c}° = ${a + b + c}°`,
        `② 나머지 한 각: 360° - ${a + b + c}° = ${d}°`
      ],
      parentTip: "사각형은 삼각형 2개가 합쳐진 모양이라 180°×2=360°가 된다는 원리를 함께 떠올려 보세요."
    };
  }

  // 3) 곱셈과 나눗셈 (하/중/상)
  function genMulDiv(diff) {
    if (diff === "easy") {
      const a = rand(12, 48) * 10;
      const b = rand(2, 9);
      const prod = a * b;
      const ans = prod.toLocaleString("ko-KR");
      const { choices, answer } = buildChoices(ans, [
        (prod + 100).toLocaleString("ko-KR"),
        (prod - 100).toLocaleString("ko-KR"),
        (prod + a).toLocaleString("ko-KR")
      ]);
      return {
        id: "gen-mul-" + Date.now() + rand(1, 999),
        subject: "math",
        semester: 1,
        unitId: "m1-3",
        unitTitle: "3. 곱셈과 나눗셈",
        difficulty: "easy",
        tag: "AI무한연습",
        sourceStyle: "AI 생성 문제",
        question: `${a} × ${b} 의 계산 결과는 얼마인가요?`,
        choices,
        answer,
        hints: [
          `${a / 10} × ${b}를 먼저 계산한 뒤 뒤에 0을 하나 붙이면 쉬워요!`,
          `${a / 10} × ${b} = ${prod / 10}`
        ],
        steps: [
          `① ${a / 10} × ${b} = ${prod / 10}`,
          `② 0을 하나 붙여주면 정답은 ${ans}입니다.`
        ],
        parentTip: "큰 수 곱셈은 십의 자리와 일의 자리를 나누어 계산하는 분배 감각을 키워주면 암산력이 좋아져요."
      };
    }
    const divisor = diff === "medium" ? rand(12, 25) : rand(24, 48);
    const quotient = diff === "medium" ? rand(11, 24) : rand(15, 32);
    const rem = rand(1, divisor - 1);
    const dividend = divisor * quotient + rem;
    const ans = `몫 ${quotient}, 나머지 ${rem}`;
    const { choices, answer } = buildChoices(ans, [
      `몫 ${quotient - 1}, 나머지 ${rem + 2}`,
      `몫 ${quotient + 1}, 나머지 ${Math.max(1, rem - 1)}`,
      `몫 ${quotient}, 나머지 ${rem + 1}`
    ]);
    return {
      id: "gen-div-" + Date.now() + rand(1, 999),
      subject: "math",
      semester: 1,
      unitId: "m1-3",
      unitTitle: "3. 곱셈과 나눗셈",
      difficulty: diff,
      tag: "AI무한연습",
      sourceStyle: "AI 생성 문제",
      question: `나눗셈 ${dividend} ÷ ${divisor} 의 몫과 나머지를 바르게 구한 것은?`,
      choices,
      answer,
      hints: [
        `나누는 수 ${divisor}에 몫을 곱하고 나머지를 더했을 때 ${dividend}가 되어야 해요.`,
        `${divisor} × ${quotient} = ${divisor * quotient}이에요! ${dividend}에서 빼면 나머지가 나와요.`
      ],
      steps: [
        `① ${divisor} × ${quotient} = ${divisor * quotient}`,
        `② 나머지 = ${dividend} - ${divisor * quotient} = ${rem} (${rem} < ${divisor} 확인!)`,
        `③ 따라서 ${ans}입니다.`
      ],
      parentTip: "나눗셈 후 '나누는 수 × 몫 + 나머지 = 나누어지는 수' 검산 식을 꼭 한 번 써보게 하세요."
    };
  }

  // 4) 분수·소수 연산 (하/중/상)
  function genDecimal(diff) {
    if (diff === "easy") {
      const a = rand(12, 48);
      const b = rand(11, 45);
      const sum = ((a + b) / 100).toFixed(2);
      const { choices, answer } = buildChoices(sum, [
        ((a + b + 10) / 100).toFixed(2),
        ((a + b - 10) / 100).toFixed(2),
        ((a + b + 1) / 100).toFixed(2)
      ]);
      return {
        id: "gen-dec-" + Date.now() + rand(1, 999),
        subject: "math",
        semester: 2,
        unitId: "m2-1",
        unitTitle: "1. 소수의 덧셈과 뺄셈",
        difficulty: "easy",
        tag: "AI무한연습",
        sourceStyle: "AI 생성 문제",
        question: `소수의 덧셈 ${(a / 100).toFixed(2)} + ${(b / 100).toFixed(2)} 의 값은?`,
        choices,
        answer,
        hints: [
          "소수점을 세로로 나란히 맞추어 더해 보세요.",
          `0.01이 ${a}개와 ${b}개를 합치면 총 ${a + b}개예요.`
        ],
        steps: [
          `① 소수점 자리를 맞추어 세로로 계산합니다.`,
          `② ${a} + ${b} = ${a + b}이므로 소수점을 찍으면 ${sum}입니다.`
        ],
        parentTip: "0.01의 개수로 생각하면 소수 덧셈도 자연수 덧셈처럼 쉬워져요."
      };
    }
    const big = rand(41, 89) * 10; // e.g. 5.20 -> 520
    const small = rand(125, big - 105);
    const res = ((big - small) / 100).toFixed(2);
    const { choices, answer } = buildChoices(res, [
      ((big - small + 10) / 100).toFixed(2),
      ((big - small + 100) / 100).toFixed(2),
      ((big - small - 10) / 100).toFixed(2)
    ]);
    return {
      id: "gen-decsub-" + Date.now() + rand(1, 999),
      subject: "math",
      semester: 2,
      unitId: "m2-1",
      unitTitle: "1. 소수의 덧셈과 뺄셈",
      difficulty: diff,
      tag: "AI무한연습",
      sourceStyle: "AI 생성 문제",
      question: `소수의 뺄셈 ${(big / 100).toFixed(1)} - ${(small / 100).toFixed(2)} 를 계산하면?`,
      choices,
      answer,
      hints: [
        `${(big / 100).toFixed(1)} 뒤에 0을 채워 ${(big / 100).toFixed(2)}로 만들어 계산하세요!`,
        `(${big} - ${small})을 계산한 뒤 소수점 두 자리를 찍어 주세요.`
      ],
      steps: [
        `① 자릿수를 맞추면 ${(big / 100).toFixed(2)} - ${(small / 100).toFixed(2)}입니다.`,
        `② 받아내림하여 계산하면 ${res}입니다.`,
        `③ 검산: ${res} + ${(small / 100).toFixed(2)} = ${(big / 100).toFixed(2)}`
      ],
      parentTip: "소수 첫째 자리 수에서 소수 둘째 자리 수를 뺄 때는 끝에 '0'을 꼭 적게 지도해 주세요."
    };
  }

  function generate(difficulty = "medium", count = 5) {
    const generators = [genBigNumber, genAngle, genMulDiv, genDecimal];
    const results = [];
    for (let i = 0; i < count; i++) {
      const fn = generators[i % generators.length];
      results.push(fn(difficulty));
    }
    return shuffle(results);
  }

  return { generate };
})();
