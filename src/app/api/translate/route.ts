import { NextRequest, NextResponse } from "next/server";

const translationCache = new Map<string, string>();

const SUPPORTED_TARGETS = new Set(["es", "zh", "ko", "hi", "vi", "fr"]);

async function translateSingle(text: string, target: string): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return text;
  const cacheKey = `${target}::${trimmed}`;
  const cached = translationCache.get(cacheKey);
  if (cached) return cached;

  try {
    const langPair = `en|${target === "zh" ? "zh-CN" : target}`;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      trimmed
    )}&langpair=${encodeURIComponent(langPair)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return text;
    const data = (await res.json()) as {
      responseData?: { translatedText?: string };
    };
    const translated = data?.responseData?.translatedText || text;
    translationCache.set(cacheKey, translated);
    return translated;
  } catch {
    return text;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      texts?: string[];
      targetLang?: string;
    };
    const target = body.targetLang || "en";
    const texts = Array.isArray(body.texts) ? body.texts : [];

    if (target === "en" || !SUPPORTED_TARGETS.has(target) || texts.length === 0) {
      return NextResponse.json({ translations: texts });
    }

    const translations = await Promise.all(
      texts.map((t) => translateSingle(String(t), target))
    );
    return NextResponse.json({ translations });
  } catch {
    return NextResponse.json({ translations: [] }, { status: 400 });
  }
}
