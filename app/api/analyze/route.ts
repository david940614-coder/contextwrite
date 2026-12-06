import { NextRequest, NextResponse } from "next/server";
import { analyzeText, applySuggestions } from "@/lib/engine";

/**
 * POST /api/analyze  { "text": "我姐姐回來了，他很累。" }
 * -> { suggestions: [...], correctedText: "我姐姐回來了，她很累。" }
 * 未來接 LLM 時改這支即可，前端介面不用動。
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "請求內容不是合法 JSON" }, { status: 400 }); }
  const text = (body as { text?: unknown })?.text;
  if (typeof text !== "string") return NextResponse.json({ error: "缺少 text 字串欄位" }, { status: 400 });
  if (text.length > 5000) return NextResponse.json({ error: "單次最多 5000 字" }, { status: 413 });
  const suggestions = analyzeText(text);
  return NextResponse.json({ suggestions, correctedText: applySuggestions(text, suggestions) });
}

export async function GET() {
  return NextResponse.json({ ok: true, service: "contextwrite", version: "0.1.0" });
}
