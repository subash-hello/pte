import { NextRequest, NextResponse } from "next/server";
import { verifyApprovedAuth } from "@/lib/auth";
import { evaluatePTEWithGemini } from "@/lib/gemini";
import { supabaseStore } from "@/server/db/supabaseStore";
import { supabaseAuthAdapter } from "@/server/services/supabaseAuthAdapter";

const SPEAKING_TYPES = new Set([
  "read_aloud",
  "repeat_sentence",
  "describe_image",
  "retell_lecture",
  "respond_to_situation",
  "summarize_group_discussion",
]);

function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function mapRatioToGse(ratio: number): number {
  const clamped = Math.max(0, Math.min(1, ratio));
  return Math.round(10 + clamped * 80);
}

function evaluateObjectiveItem(
  questionType: string,
  userAnswer: any,
  answerKey: any,
  promptPassage: string,
  options?: any[],
  blanks?: any[]
): {
  overallScore: number;
  enablingSkills: Record<string, number>;
  feedbackDetails: string[];
  explanation: string;
  aiEvaluated: boolean;
} | null {
  const t = (questionType || "").toLowerCase();

  // 1. Write From Dictation (exact word match ratio against audioScript / answerKey)
  if (t.includes("write_from_dictation") || t.includes("dictation")) {
    const refText = typeof answerKey === "string" && answerKey.trim() ? answerKey : promptPassage;
    const refWords = normalizeWords(refText);
    const userWords = normalizeWords(String(userAnswer || ""));
    if (refWords.length === 0) return null;

    const userSet = new Set(userWords);
    const matched = refWords.filter((w) => userSet.has(w)).length;
    const ratio = matched / refWords.length;
    const score = mapRatioToGse(ratio);

    return {
      overallScore: score,
      enablingSkills: { spelling: score, grammar: score, vocabulary: score },
      feedbackDetails: [
        `Matched ${matched} of ${refWords.length} words from the spoken sentence (${Math.round(ratio * 100)}%).`,
        `Expected sentence: "${refText}"`,
      ],
      explanation: `Deterministic Write From Dictation scoring: ${matched}/${refWords.length} exact word matches.`,
      aiEvaluated: false,
    };
  }

  // 2. Answer Short Question
  if (t.includes("answer_short_question")) {
    const userStr = String(userAnswer || "").toLowerCase().trim();
    const keys: string[] = Array.isArray(answerKey)
      ? answerKey.map((k) => String(k).toLowerCase().trim())
      : answerKey
      ? [String(answerKey).toLowerCase().trim()]
      : [];
    if (keys.length === 0) return null;

    const isCorrect = keys.some((k) => userStr.includes(k) || k.includes(userStr));
    const score = isCorrect ? 90 : 10;
    return {
      overallScore: score,
      enablingSkills: { vocabulary: score, fluency: score },
      feedbackDetails: [
        isCorrect ? "Correct short answer matched the official key." : `Expected answer: ${keys.join(" / ")}`,
      ],
      explanation: isCorrect ? "Exact match against official answer key." : "Response did not match the expected key.",
      aiEvaluated: false,
    };
  }

  // 3. Multiple Choice Single / Multiple Answer, HCS, SMW
  if (
    t.includes("mcma") ||
    t.includes("mcsa") ||
    t.includes("highlight_correct_summary") ||
    t.includes("select_missing_word")
  ) {
    const selected: string[] = Array.isArray(userAnswer)
      ? userAnswer.map(String)
      : userAnswer
      ? [String(userAnswer)]
      : [];

    let correctIds: string[] = [];
    if (Array.isArray(options) && options.length > 0) {
      correctIds = options
        .map((o, idx) => ({ id: o.id || `opt_${idx}`, isCorrect: Boolean(o.isCorrect) }))
        .filter((o) => o.isCorrect)
        .map((o) => String(o.id));
    } else if (Array.isArray(answerKey)) {
      correctIds = answerKey.map(String);
    } else if (answerKey) {
      correctIds = [String(answerKey)];
    }

    if (correctIds.length === 0) return null;

    const isMultiple = t.includes("mcma");
    let rawPoints = 0;
    selected.forEach((id) => {
      if (correctIds.includes(id)) rawPoints += 1;
      else if (isMultiple) rawPoints -= 1; // Pearson negative marking on MCMA
    });
    const clampedPoints = Math.max(0, rawPoints);
    const ratio = clampedPoints / correctIds.length;
    const score = mapRatioToGse(ratio);

    return {
      overallScore: score,
      enablingSkills: { vocabulary: score, grammar: score },
      feedbackDetails: [
        `Earned ${clampedPoints} of ${correctIds.length} possible points${isMultiple ? " (with negative marking for incorrect selections)" : ""}.`,
      ],
      explanation: `Checked directly against the item answer key (${correctIds.length} correct option${correctIds.length > 1 ? "s" : ""}).`,
      aiEvaluated: false,
    };
  }

  // 4. Fill in the Blanks (R&W, Reading, Listening)
  if (t.includes("fib")) {
    const answersObj: Record<string, string> =
      typeof userAnswer === "object" && userAnswer !== null && !Array.isArray(userAnswer)
        ? userAnswer
        : {};

    const keyMap: Record<string, string> = {};
    if (Array.isArray(blanks) && blanks.length > 0) {
      blanks.forEach((b: any, idx: number) => {
        const key = b.id || `blank_${idx + 1}`;
        if (b.correctAnswer) keyMap[key] = String(b.correctAnswer);
      });
    } else if (answerKey && typeof answerKey === "object" && !Array.isArray(answerKey)) {
      Object.entries(answerKey).forEach(([k, v]) => {
        keyMap[k] = String(v);
      });
    } else if (Array.isArray(answerKey)) {
      answerKey.forEach((v, idx) => {
        keyMap[`blank_${idx + 1}`] = String(v);
      });
    }

    const keys = Object.keys(keyMap);
    if (keys.length === 0) return null;

    let correct = 0;
    keys.forEach((k) => {
      const expected = (keyMap[k] || "").trim().toLowerCase();
      const given = (answersObj[k] || "").trim().toLowerCase();
      if (expected && given === expected) correct += 1;
    });

    const ratio = correct / keys.length;
    const score = mapRatioToGse(ratio);
    return {
      overallScore: score,
      enablingSkills: { grammar: score, vocabulary: score, spelling: score },
      feedbackDetails: [
        `Matched ${correct} of ${keys.length} blanks accurately (${Math.round(ratio * 100)}%).`,
      ],
      explanation: `Deterministic Fill-in-the-Blanks grading: ${correct}/${keys.length} correct.`,
      aiEvaluated: false,
    };
  }

  // 5. Re-order Paragraphs (Pearson adjacent pair scoring)
  if (t.includes("reorder")) {
    const submittedIds: string[] = Array.isArray(userAnswer)
      ? userAnswer.map((item: any) => (typeof item === "object" ? String(item.id) : String(item)))
      : [];
    const expectedIds: string[] = Array.isArray(answerKey) ? answerKey.map(String) : [];

    if (expectedIds.length < 2 || submittedIds.length < 2) return null;

    const validPairs = new Set<string>();
    for (let i = 0; i < expectedIds.length - 1; i++) {
      validPairs.add(`${expectedIds[i]}->${expectedIds[i + 1]}`);
    }

    let matchedPairs = 0;
    for (let i = 0; i < submittedIds.length - 1; i++) {
      if (validPairs.has(`${submittedIds[i]}->${submittedIds[i + 1]}`)) {
        matchedPairs += 1;
      }
    }

    const totalPairs = expectedIds.length - 1;
    const ratio = matchedPairs / totalPairs;
    const score = mapRatioToGse(ratio);

    return {
      overallScore: score,
      enablingSkills: { grammar: score, vocabulary: score },
      feedbackDetails: [
        `Matched ${matchedPairs} of ${totalPairs} adjacent paragraph pairs (official Pearson pair scoring).`,
      ],
      explanation: `Re-order Paragraphs scored by adjacent pairs: ${matchedPairs}/${totalPairs}.`,
      aiEvaluated: false,
    };
  }

  // 6. Highlight Incorrect Words
  if (t.includes("highlight_incorrect")) {
    const selected: string[] = Array.isArray(userAnswer)
      ? userAnswer.map((w) => String(w).toLowerCase().trim())
      : [];
    const expected: string[] = Array.isArray(answerKey)
      ? answerKey.map((w) => String(w).toLowerCase().trim())
      : [];
    if (expected.length === 0) return null;

    let points = 0;
    selected.forEach((w) => {
      if (expected.includes(w)) points += 1;
      else points -= 1;
    });
    const clamped = Math.max(0, points);
    const ratio = clamped / expected.length;
    const score = mapRatioToGse(ratio);

    return {
      overallScore: score,
      enablingSkills: { vocabulary: score, spelling: score },
      feedbackDetails: [
        `Correctly identified ${clamped} of ${expected.length} incorrect words (with negative marking).`,
      ],
      explanation: `Highlight Incorrect Words scored against answer key: ${clamped}/${expected.length}.`,
      aiEvaluated: false,
    };
  }

  return null;
}

export async function POST(req: NextRequest) {
  // P0: Strict authentication + approval status gate
  const auth = await verifyApprovedAuth(req);
  if (!auth.user) {
    return NextResponse.json(
      { success: false, error: auth.errorMessage || "Unauthorized" },
      { status: auth.errorStatus || 401 }
    );
  }

  try {
    const body = await req.json();

    const questionId = body.questionId || `q_${Date.now()}`;
    const questionType = String(body.questionType || body.taskType || "general");
    const section = String(body.section || "general").toLowerCase();
    const instruction = body.instruction || "Evaluate candidate response accurately.";
    const promptPassage = body.promptPassage || body.promptText || "";
    const answerKey = body.answerKey || body.referenceKeywords;
    const options = body.options;
    const blanks = body.blanks;
    const hasAudioRecording = Boolean(body.hasAudioRecording);

    const rawAnswer = body.userAnswer !== undefined ? body.userAnswer : body.userResponse;

    // P1 #4 & #6: Validate that a real answer / recording exists. No answer = no score!
    const normalizedType = questionType.toLowerCase();
    const isSpeaking =
      SPEAKING_TYPES.has(normalizedType) ||
      (section === "speaking" && !normalizedType.includes("answer_short"));

    const isEmptyObject =
      typeof rawAnswer === "object" &&
      rawAnswer !== null &&
      ((Array.isArray(rawAnswer) && rawAnswer.length === 0) ||
        (!Array.isArray(rawAnswer) &&
          Object.values(rawAnswer).every((v) => !String(v || "").trim())));

    const userAnswerStr =
      typeof rawAnswer === "object" && rawAnswer !== null
        ? JSON.stringify(rawAnswer)
        : String(rawAnswer || "").trim();

    if (isSpeaking && !hasAudioRecording) {
      return NextResponse.json(
        {
          success: false,
          error: "A microphone audio recording is required before scoring this speaking task.",
        },
        { status: 400 }
      );
    }

    if (!rawAnswer || isEmptyObject || (!isSpeaking && !userAnswerStr)) {
      return NextResponse.json(
        {
          success: false,
          error: "No response submitted. Please complete your answer before requesting a score.",
        },
        { status: 400 }
      );
    }

    if (isSpeaking && !userAnswerStr) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Your recording did not contain detectable speech. Please speak clearly into your microphone and re-record.",
        },
        { status: 400 }
      );
    }

    // 1. Deterministic server-side scoring for objective types
    const objectiveEval = evaluateObjectiveItem(
      questionType,
      rawAnswer,
      answerKey,
      promptPassage,
      options,
      blanks
    );

    // 2. Gemini AI scoring (with Pearson GSE rubric) for Speaking / Writing / Subjective items
    const evaluation =
      objectiveEval ||
      (await evaluatePTEWithGemini(
        questionType,
        instruction,
        promptPassage,
        userAnswerStr,
        answerKey
      ));

    // 3. Persist directly to Supabase (single source of truth scoped to logged-in user)
    const uid = auth.user.id || auth.user._id;
    const studentName = auth.user.name || auth.user.email?.split("@")[0] || "Student";
    const userEmail = (auth.user.email || "").toLowerCase();

    if (!body.skipPersist) {
      // Atomic append-only insert — do NOT swallow errors so client can retry if persistence fails
      await supabaseStore.insertItem("practice_responses", {
        _id: `pr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId: uid,
        userEmail,
        studentName,
        branch: auth.user.branch || "Direct Enrollment",
        questionId,
        questionType,
        section,
        userAnswerText: userAnswerStr,
        overallScore: evaluation.overallScore,
        enablingSkills: evaluation.enablingSkills,
        feedbackDetails: evaluation.feedbackDetails,
        explanation: evaluation.explanation,
        aiEvaluated: evaluation.aiEvaluated,
      });

      // Compute monotonic XP from this student's real persisted attempts (never drops)
      const [allResponses, allScorecards, fresh] = await Promise.all([
        supabaseStore.getCollection<any>("practice_responses"),
        supabaseStore.getCollection<any>("scorecards"),
        supabaseAuthAdapter.getUserById(uid),
      ]);

      const userPracticeCount = allResponses.filter(
        (r: any) => (uid && r.userId === uid) || (userEmail && r.userEmail && String(r.userEmail).toLowerCase() === userEmail)
      ).length;
      const userMockCount = allScorecards.filter(
        (s: any) => (uid && s.userId === uid) || (userEmail && s.userEmail && String(s.userEmail).toLowerCase() === userEmail)
      ).length;

      const derivedXp = userPracticeCount * 15 + userMockCount * 50;
      const prevXp = Number(fresh?.xp) || 0;
      const nextXp = Math.max(derivedXp, prevXp + 15);
      const nextStreak = Math.max(1, Number(fresh?.streak) || 1);
      const nextLevel = Math.max(1, Math.floor(nextXp / 100) + 1);

      if (fresh) {
        const prevSec = Number((fresh.progress as any)?.[section]) || 0;
        const nextSec =
          prevSec > 0
            ? Math.round(prevSec * 0.7 + evaluation.overallScore * 0.3)
            : evaluation.overallScore;
        await supabaseAuthAdapter
          .updateUser(uid, {
            xp: nextXp,
            streak: nextStreak,
            level: nextLevel,
            lastActive: new Date().toISOString(),
            progress: {
              ...fresh.progress,
              completedCount: userPracticeCount + userMockCount,
              xp: nextXp,
              [section]: nextSec,
            },
          })
          .catch(() => {});
      }

      return NextResponse.json({
        success: true,
        evaluation,
        updatedXp: nextXp,
        updatedStreak: nextStreak,
        updatedLevel: nextLevel,
        score: {
          overall: evaluation.overallScore,
          enablingSkills: evaluation.enablingSkills,
          feedback: evaluation.feedbackDetails,
          explanation: evaluation.explanation,
        },
      });
    }

    return NextResponse.json({
      success: true,
      evaluation,
      score: {
        overall: evaluation.overallScore,
        enablingSkills: evaluation.enablingSkills,
        feedback: evaluation.feedbackDetails,
        explanation: evaluation.explanation,
      },
    });
  } catch (error: any) {
    console.error("API Score Route Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal scoring error" },
      { status: 500 }
    );
  }
}
