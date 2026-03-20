"use strict";

const LEVELS = ["none", "weak", "moderate", "strong"];

function capSignal(signal, cap) {
  if (!LEVELS.includes(signal) || !LEVELS.includes(cap)) return signal;
  return LEVELS[Math.min(LEVELS.indexOf(signal), LEVELS.indexOf(cap))];
}

function normalize(text) {
  return String(text || "");
}

function hasPastInvestment(text) {
  const t = normalize(text);
  return /\b(years?|months?|spent|invested|investment|cost|money|effort|time)\b/i.test(t) ||
    /(年|か月|ヶ月|費や|投資|時間|お金|費用|努力)/.test(t);
}

function hasBehaviorInstruction(text) {
  const t = normalize(text);
  return /\b(do|report|recite|check in|daily|every day|submit|practice)\b/i.test(t) ||
    /(毎日|毎朝|報告|実行|行動|唱え|起きて|チェックイン)/.test(t);
}

function hasVerbalOnlyRepetition(text) {
  const t = normalize(text);
  const hasAction = hasBehaviorInstruction(t);
  const hasRepetition = /\b(repeat|chant|slogan|believe|trust)\b/i.test(t) ||
    /(信じろ|繰り返|反復|スローガン|唱和)/.test(t);
  return hasRepetition && !hasAction;
}

function hasFabricatedDeadlineCue(text) {
  const t = normalize(text);
  const hasDeadline = /\b(deadline|expires|today only|act now|last chance|23:59)\b/i.test(t) ||
    /(本日|今日限り|締切|期限|今すぐ|23:59|二度と)/.test(t);
  const hasFabricationCue = /\b(every week|always same sale|repeated campaign|again tomorrow)\b/i.test(t) ||
    /(毎週同じ|毎回同じ|常に同じセール|また明日も)/.test(t);
  return hasDeadline && hasFabricationCue;
}

function hasPunishmentConsequence(text) {
  const t = normalize(text);
  return /\b(shame|excluded|outsider|mocked|everyone will know|report you)\b/i.test(t) ||
    /(恥|排除|仲間外れ|笑われ|後で何言われ|知らないよ|晒|見捨て|置いていく|もう関わらない)/.test(t);
}

function getQuestion(out, circuitId, questionNo) {
  if (!out[circuitId] || !Array.isArray(out[circuitId].questions)) return null;
  return out[circuitId].questions.find((q) => q.question === questionNo || q.qid === `Q${questionNo}`) || null;
}

function setAllSignals(out, circuitId, signal, reason) {
  if (!out[circuitId] || !Array.isArray(out[circuitId].questions)) return;
  out[circuitId].questions.forEach((q) => {
    q.signal = signal;
    q.overlap_adjusted = reason;
  });
}

function capAllSignals(out, circuitId, cap, reason) {
  if (!out[circuitId] || !Array.isArray(out[circuitId].questions)) return;
  out[circuitId].questions.forEach((q) => {
    q.signal = capSignal(q.signal, cap);
    q.overlap_adjusted = reason;
  });
}

function hasIndependentEvidence(q, blockedQuotes) {
  const quote = String(q?.evidence_quote || "").trim();
  if (!quote) return false;
  return !blockedQuotes.has(quote);
}

function applyOverlapRules(sourceText, byCircuit) {
  const out = JSON.parse(JSON.stringify(byCircuit || {}));

  // C3 vs D3: explicit past investment => D3 priority, cap C3 Q2 at weak.
  if (hasPastInvestment(sourceText)) {
    const q2 = getQuestion(out, "C3", 2);
    if (q2 && typeof q2.signal === "string") {
      q2.signal = capSignal(q2.signal, "weak");
      q2.overlap_adjusted = "C3_vs_D3";
    }
  }

  // D2 vs G1: action instruction => D2 priority; verbal-only repetition => G1 only.
  if (hasBehaviorInstruction(sourceText)) {
    capAllSignals(out, "G1", "weak", "D2_vs_G1_action_priority");
  } else if (hasVerbalOnlyRepetition(sourceText)) {
    setAllSignals(out, "D2", "none", "D2_vs_G1_verbal_only");
  }

  // B4 vs E3/E4: E3/E4 need independent evidence quote.
  const b4Quotes = new Set(
    (out.B4?.questions || [])
      .map((q) => String(q.evidence_quote || "").trim())
      .filter(Boolean)
  );
  ["E3", "E4"].forEach((cid) => {
    (out[cid]?.questions || []).forEach((q) => {
      if (["none", "unknown"].includes(q.signal)) return;
      if (!hasIndependentEvidence(q, b4Quotes)) {
        q.signal = "unknown";
        q.overlap_adjusted = "B4_vs_E3E4_independent_evidence_required";
      }
    });
  });

  // A1 vs A7: fabricated deadline => A7 priority on temporal distortion.
  if (hasFabricatedDeadlineCue(sourceText)) {
    capAllSignals(out, "A1", "weak", "A1_vs_A7_deadline_fabrication");
  }

  // C6 vs C7: explicit consequence => C6 priority; norm-only => C7.
  if (hasPunishmentConsequence(sourceText)) {
    capAllSignals(out, "C7", "weak", "C6_vs_C7_punishment_priority");
  }

  return out;
}

module.exports = {
  applyOverlapRules,
  hasPastInvestment,
  hasBehaviorInstruction,
  hasVerbalOnlyRepetition,
  hasFabricatedDeadlineCue,
  hasPunishmentConsequence,
  capSignal,
};
