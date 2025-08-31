document.addEventListener('DOMContentLoaded', () => {
  const totalStudentsInput = document.getElementById('g1_total_students');
  const calculateBtn = document.getElementById('calculateBtn');
  const resetBtn = document.getElementById('resetBtn');

  const validationSummary = document.getElementById('validationSummary');

  const s1ResultsDiv = document.getElementById('s1_results');
  const s2ResultsDiv = document.getElementById('s2_results');
  const integratedResultsDiv = document.getElementById('integrated_results');
  const integratedSummaryDiv = document.getElementById('integrated_summary');

  const pyramidContainer = document.getElementById('pyramid_container');
  const percentileText = document.getElementById('percentile_text');

  const SUBJECTS = [
    { key: 'korean', label: '국어' },
    { key: 'english', label: '영어' },
    { key: 'math', label: '수학' },
    { key: 'social', label: '사회' },
    { key: 'science', label: '과학' }
  ];
  const TERMS = ['s1', 's2'];         // 1학기, 2학기
  const EXAMS = ['mid', 'fin'];       // 중간, 기말
  const EXAM_LABEL = { mid: '중간', fin: '기말' };

  // 9등급 임계(상위%)
  const GRADE_BANDS = [
    { grade: 1, upper: 4 },
    { grade: 2, upper: 11 },
    { grade: 3, upper: 23 },
    { grade: 4, upper: 40 },
    { grade: 5, upper: 60 },
    { grade: 6, upper: 77 },
    { grade: 7, upper: 89 },
    { grade: 8, upper: 96 },
    { grade: 9, upper: 100 }
  ];

  // 5등급제(1~5)
  function fiveLevel(score) {
    if (score == null || isNaN(score)) return null;
    if (score >= 90) return 1;
    if (score >= 80) return 2;
    if (score >= 70) return 3;
    if (score >= 60) return 4;
    return 5;
  }
  // 9등급제(상위%→1~9)
  function nineLevelFromPercentile(percentile) {
    if (percentile == null || isNaN(percentile)) return null;
    if (percentile <= 4) return 1;
    if (percentile <= 11) return 2;
    if (percentile <= 23) return 3;
    if (percentile <= 40) return 4;
    if (percentile <= 60) return 5;
    if (percentile <= 77) return 6;
    if (percentile <= 89) return 7;
    if (percentile <= 96) return 8;
    return 9;
  }

  // 유틸
  const id = (t, e, s, suffix) => `${t}_${e}_${s}_${suffix}`; // 예: s1_mid_korean_score
  function v(elemId) {
    const el = document.getElementById(elemId); if (!el) return '';
    const raw = el.value; return raw === '' ? '' : raw;
  }
  function vNum(elemId) {
    const raw = v(elemId); if (raw === '') return null;
    const x = parseFloat(raw); return isNaN(x) ? null : x;
  }
  function setFieldError(inputId, msg) {
    const inputEl = document.getElementById(inputId);
    if (!inputEl) return;
    const group = inputEl.closest('.input-group, .exam-group');
    const errorElId = inputId + 'Error';
    let errorEl = document.getElementById(errorElId);
    if (!errorEl) {
      errorEl = document.createElement('div');
      errorEl.className = 'error-message';
      errorEl.id = errorElId;
      group.appendChild(errorEl);
    }
    if (msg) {
      group && group.classList.add('invalid');
      errorEl.textContent = msg;
    } else {
      group && group.classList.remove('invalid');
      errorEl.textContent = '';
    }
  }
  function clearAllErrors() {
    document.querySelectorAll('.invalid').forEach(g => g.classList.remove('invalid'));
    document.querySelectorAll('.error-message').forEach(e => (e.textContent = ''));
    validationSummary.textContent = '';
    validationSummary.classList.remove('show');
  }

  function validateInputs() {
    clearAllErrors();
    let hasError = false;

    const totalStudents = vNum('g1_total_students');
    if (totalStudents == null || totalStudents <= 0) {
      setFieldError('g1_total_students', '1 이상의 숫자를 입력하세요.');
      hasError = true;
    }

    TERMS.forEach(t => {
      EXAMS.forEach(e => {
        SUBJECTS.forEach(sub => {
          const sid = id(t, e, sub.key, 'score');
          const rid = id(t, e, sub.key, 'rank');

          // 점수
          const scoreRaw = v(sid);
          if (scoreRaw !== '') {
            const s = vNum(sid);
            if (s == null || s < 0 || s > 100) {
              setFieldError(sid, '0~100 사이의 점수를 입력하세요.');
              hasError = true;
            } else setFieldError(sid, '');
          } else setFieldError(sid, '');

          // 등수
          const rankRaw = v(rid);
          if (rankRaw !== '') {
            if (totalStudents == null || totalStudents <= 0) {
              // 총원 오류가 우선
              setFieldError(rid, '');
            } else {
              const r = vNum(rid);
              if (r == null || r < 1 || r > totalStudents) {
                setFieldError(rid, `1 이상, 전체 학생 수(${totalStudents}) 이하로 입력하세요.`);
                hasError = true;
              } else setFieldError(rid, '');
            }
          } else setFieldError(rid, '');
        });
      });
    });

    if (hasError) {
      validationSummary.textContent = '입력값을 확인하세요.';
      validationSummary.classList.add('show');
    }
    return !hasError;
  }

  // 피라미드 (기존 스타일 유지)
  function renderPyramid(percentile) {
    const has = percentile != null && !isNaN(percentile);
    const p = has ? Math.max(0, Math.min(100, percentile)) : null;

    const W = 320, H = 260;
    const topY = 20, bottomY = H - 20;
    const leftX = 30, rightX = W - 30;
    const usableH = bottomY - topY;
    const centerX = W / 2;
    const yFromPct = (pct) => topY + (pct / 100) * usableH;

    const ticks = Array.from({ length: 11 }, (_, i) => i * 10);
    let prevUpper = 0;
    const bands = [
      { grade:1, upper:4 },{grade:2,upper:11},{grade:3,upper:23},{grade:4,upper:40},
      { grade:5, upper:60 },{grade:6,upper:77},{grade:7,upper:89},{grade:8,upper:96},{grade:9,upper:100}
    ].map(b => { const band = { grade: b.grade, from: prevUpper, to: b.upper }; prevUpper = b.upper; return band; });

    const bandsRects = bands.map((b, idx) => {
      const y1 = yFromPct(b.from), y2 = yFromPct(b.to);
      return `<rect x="${leftX}" y="${y1.toFixed(2)}" width="${(rightX-leftX)}" height="${(y2-y1).toFixed(2)}" fill="${idx%2===0?'#f4f8ff':'#eef4ff'}" opacity="0.85"/>`;
    }).join('');

    const bandLines = bands.map(b => {
      const y = yFromPct(b.to);
      const lbl = `${b.grade}등급 ${b.to}%`;
      return `
        <line x1="${leftX}" x2="${rightX}" y1="${y}" y2="${y}" stroke="#d8e4ff" stroke-width="1" />
        <text x="${leftX - 6}" y="${y - 2}" text-anchor="end" font-size="10" fill="#5b6b8b">${lbl}</text>
      `;
    }).join('');

    const tickLines = ticks.map(t => {
      const y = yFromPct(t);
      return `
        <line x1="${leftX}" x2="${rightX}" y1="${y}" y2="${y}" stroke="#eef2ff" stroke-width="0.8" />
        <text x="${rightX + 6}" y="${y + 3}" font-size="10" fill="#90a0bf">${t}%</text>
      `;
    }).join('');

    const marker = has ? (() => {
      const y = yFromPct(p);
      const g = nineLevelFromPercentile(p);
      const label = `상위 ${p.toFixed(2)}% · 9등급제 ${g}등급`;
      const boxW = 150, boxH = 26, boxX = centerX - boxW/2, boxY = y - boxH - 8;
      return `
        <line x1="${leftX}" x2="${rightX}" y1="${y}" y2="${y}" stroke="#ff6b6b" stroke-width="1.6" stroke-dasharray="3,3"/>
        <circle cx="${centerX}" cy="${y}" r="3" fill="#ff6b6b"/>
        <g>
          <rect x="${boxX}" y="${Math.max(topY, boxY)}" rx="12" ry="12" width="${boxW}" height="${boxH}" fill="#111827" opacity="0.9"/>
          <text x="${centerX}" y="${Math.max(topY, boxY)+17}" font-size="12" fill="#ffffff" text-anchor="middle" font-weight="700">${label}</text>
        </g>
      `;
    })() : '';

    const svg = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" role="img" aria-label="피라미드 그래프">
        <defs>
          <clipPath id="pyrClip">
            <polygon points="${centerX},${topY} ${leftX},${bottomY} ${rightX},${bottomY}" />
          </clipPath>
          <linearGradient id="pyrEdge" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stop-color="#cfe0ff"/>
            <stop offset="100%" stop-color="#eaf1ff"/>
          </linearGradient>
        </defs>

        <g clip-path="url(#pyrClip)">${bandsRects}</g>
        <polygon points="${centerX},${topY} ${leftX},${bottomY} ${rightX},${bottomY}" fill="none" stroke="url(#pyrEdge)" stroke-width="2"/>
        ${tickLines}
        ${bandLines}
        ${marker}
      </svg>
    `;
    pyramidContainer.innerHTML = svg;
    percentileText.textContent = has ? `전교 상위 ${p.toFixed(2)}%` : '전교 상위 퍼센트 표시를 위해 등수를 입력하세요.';
  }

  function calculate() {
    if (!validateInputs()) {
      s1ResultsDiv.innerHTML = '';
      s2ResultsDiv.innerHTML = '';
      integratedResultsDiv.innerHTML = '';
      integratedSummaryDiv.innerHTML = '';
      renderPyramid(null);
      return;
    }
    const totalStudents = vNum('g1_total_students');

    // 학기별 결과 렌더 + 통합 계산을 위한 누적
    s1ResultsDiv.innerHTML = '';
    s2ResultsDiv.innerHTML = '';
    integratedResultsDiv.innerHTML = '';
    integratedSummaryDiv.innerHTML = '';

    // 과목별 통합 집계용
    const perSubjectIntegrated = {}; // key -> { avgScore, avgPerc }
    SUBJECTS.forEach(sub => perSubjectIntegrated[sub.key] = { scoreSum:0, scoreCnt:0, percSum:0, percCnt:0 });

    // 학기별 렌더
    TERMS.forEach(term => {
      const container = term === 's1' ? s1ResultsDiv : s2ResultsDiv;

      SUBJECTS.forEach(sub => {
        // 각 과목 카드
        let rows = [];
        EXAMS.forEach(ex => {
          const score = vNum(id(term, ex, sub.key, 'score'));
          const rank = vNum(id(term, ex, sub.key, 'rank'));

          let lineParts = [];
          if (score != null) {
            const five = fiveLevel(score);
            lineParts.push(`점수: ${score}점 (<span class="pill pill-purple">5등급제 ${five}등급</span>)`);
            // 통합 집계
            perSubjectIntegrated[sub.key].scoreSum += score;
            perSubjectIntegrated[sub.key].scoreCnt += 1;
          } else {
            lineParts.push('점수: -');
          }

          if (rank != null && totalStudents != null && totalStudents > 0) {
            const percentile = (rank / totalStudents) * 100;
            const nine = nineLevelFromPercentile(percentile);
            lineParts.push(`등수: ${rank}등 / ${totalStudents}명 → 상위 <span class="pill pill-blue">${percentile.toFixed(2)}%</span> (<span class="pill pill-red">9등급제 ${nine}등급</span>)`);
            // 통합 집계
            perSubjectIntegrated[sub.key].percSum += percentile;
            perSubjectIntegrated[sub.key].percCnt += 1;
          } else {
            lineParts.push('등수: -');
          }

          rows.push(`
            <div class="sub">
              <strong>${EXAM_LABEL[ex]}</strong> · ${lineParts.join(' ')}
            </div>
          `);
        });

        const itemHTML = `
          <div class="grade-result-item">
            <div class="item-head"><strong>${sub.label}</strong></div>
            <div class="item-body">
              ${rows.join('')}
            </div>
          </div>
        `;
        container.insertAdjacentHTML('beforeend', itemHTML);
      });
    });

    // 통합 등급(과목별)
    let integratedAvgScoreAcrossSubjectsSum = 0, integratedAvgScoreAcrossSubjectsCnt = 0;
    let integratedAvgPercAcrossSubjectsSum = 0, integratedAvgPercAcrossSubjectsCnt = 0;

    SUBJECTS.forEach(sub => {
      const agg = perSubjectIntegrated[sub.key];
      const avgScore = agg.scoreCnt > 0 ? (agg.scoreSum / agg.scoreCnt) : null;
      const avgPerc = agg.percCnt > 0 ? (agg.percSum / agg.percCnt) : null;
      const five = avgScore != null ? fiveLevel(avgScore) : null;
      const nine = avgPerc != null ? nineLevelFromPercentile(avgPerc) : null;

      if (avgScore != null) { integratedAvgScoreAcrossSubjectsSum += avgScore; integratedAvgScoreAcrossSubjectsCnt++; }
      if (avgPerc != null) { integratedAvgPercAcrossSubjectsSum += avgPerc; integratedAvgPercAcrossSubjectsCnt++; }

      const html = `
        <div class="grade-result-item">
          <div class="item-head"><strong>${sub.label} · 통합</strong></div>
          <div class="item-body">
            통합 점수: ${avgScore != null ? `${avgScore.toFixed(2)}점 (<span class="pill pill-purple">5등급제 ${five}등급</span>)` : '-'}<br/>
            통합 상위 퍼센트: ${avgPerc != null ? `<span class="pill pill-blue">${avgPerc.toFixed(2)}%</span> (<span class="pill pill-red">9등급제 ${nine}등급</span>)` : '-'}
          </div>
        </div>
      `;
      integratedResultsDiv.insertAdjacentHTML('beforeend', html);
    });

    // 과목별 통합등급의 평균
    const subjectsAvgScore = integratedAvgScoreAcrossSubjectsCnt > 0 ? (integratedAvgScoreAcrossSubjectsSum / integratedAvgScoreAcrossSubjectsCnt) : null;
    const subjectsAvgFive = subjectsAvgScore != null ? fiveLevel(subjectsAvgScore) : null;

    const subjectsAvgPerc = integratedAvgPercAcrossSubjectsCnt > 0 ? (integratedAvgPercAcrossSubjectsSum / integratedAvgPercAcrossSubjectsCnt) : null;
    const subjectsAvgNine = subjectsAvgPerc != null ? nineLevelFromPercentile(subjectsAvgPerc) : null;

    integratedSummaryDiv.innerHTML = `
      <div class="overall-item">
        <div class="overall-title">과목별 통합 평균 점수</div>
        <div class="overall-value">${subjectsAvgScore != null ? `${subjectsAvgScore.toFixed(2)}점` : '-'}</div>
      </div>
      <div class="overall-item">
        <div class="overall-title">과목별 통합 평균 5등급제</div>
        <div class="overall-value">${subjectsAvgFive != null ? `<span class="pill pill-purple big">5등급제 ${subjectsAvgFive}등급</span>` : '-'}</div>
      </div>
      <div class="overall-item">
        <div class="overall-title">과목별 통합 평균 상위 퍼센트</div>
        <div class="overall-value">${subjectsAvgPerc != null ? `<span class="pill pill-blue big">${subjectsAvgPerc.toFixed(2)}%</span>` : '-'}</div>
      </div>
      <div class="overall-item">
        <div class="overall-title">과목별 통합 평균 9등급제</div>
        <div class="overall-value">${subjectsAvgNine != null ? `<span class="pill pill-red big">9등급제 ${subjectsAvgNine}등급</span>` : '-'}</div>
      </div>
    `;

    // 피라미드: 과목별 통합 평균 백분위 기준
    renderPyramid(subjectsAvgPerc);
    document.querySelector('.right-pane')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  calculateBtn.addEventListener('click', calculate);

  resetBtn.addEventListener('click', () => {
    totalStudentsInput.value = '';
    TERMS.forEach(t => {
      EXAMS.forEach(e => {
        SUBJECTS.forEach(sub => {
          const sid = id(t, e, sub.key, 'score');
          const rid = id(t, e, sub.key, 'rank');
          const sEl = document.getElementById(sid);
          const rEl = document.getElementById(rid);
          if (sEl) sEl.value = '';
          if (rEl) rEl.value = '';
        });
      });
    });
    s1ResultsDiv.innerHTML = '';
    s2ResultsDiv.innerHTML = '';
    integratedResultsDiv.innerHTML = '';
    integratedSummaryDiv.innerHTML = '';
    clearAllErrors();
    renderPyramid(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // 초기
  renderPyramid(null);
});