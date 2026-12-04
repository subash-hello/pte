import { NextRequest, NextResponse } from "next/server";
import { verifyApprovedAuth } from "@/lib/auth";
import { generateTutorResponse } from "@/lib/gemini";
import { supabaseStore } from "@/server/db/supabaseStore";

export async function POST(req: NextRequest) {
  const auth = await verifyApprovedAuth(req);
  if (!auth.user) {
    return NextResponse.json(
      { success: false, error: auth.errorMessage || "Unauthorized" },
      { status: auth.errorStatus || 401 }
    );
  }

  try {
    const { messages, userMessage } = await req.json();

    if (!userMessage || typeof userMessage !== "string" || !userMessage.trim()) {
      return NextResponse.json(
        { success: false, error: "Please enter a question for the AI Tutor." },
        { status: 400 }
      );
    }

    // Read admin-configured model if available
    let configuredModel = "gemini-2.5-flash";
    try {
      const cfg = await supabaseStore.getCollection<any>("ai_config");
      if (cfg?.[0]?.model) configuredModel = cfg[0].model;
    } catch {}

    const result = await generateTutorResponse(messages || [], userMessage.trim(), {
      name: auth.user.name,
      targetGse: Number(auth.user.pteGoal) || 79,
      progress: auth.user.progress,
      model: configuredModel,
    });

    return NextResponse.json({
      success: true,
      reply: result.reply,
      aiEvaluated: result.aiEvaluated,
    });
  } catch (error: any) {
    console.error("API Tutor Route Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to process tutor query" },
      { status: 500 }
    );
  }
}
