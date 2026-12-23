/** Browser Web Speech API helper for Read Out Loud accessibility */

const LANG_TO_BCP47: Record<string, string> = {
  en: "en-US",
  es: "es-ES",
  zh: "zh-CN",
  ko: "ko-KR",
  hi: "hi-IN",
  vi: "vi-VN",
  fr: "fr-FR",
};

export function speakText(text: string, langCode = "en"): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANG_TO_BCP47[langCode] || "en-US";
    utterance.rate = 0.96;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Gracefully ignore if browser blocks speech
  }
}

export function stopSpeaking(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}
