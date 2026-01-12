// lib/compliments.ts
export type Lang = "th" | "en";

export const COMPLIMENTS: Record<Lang, string[]> = {
  th: [
    "แค่คุณอยู่ตรงนี้ก็มีความหมายมากแล้ว",
    "คุณทำได้ดีมากแล้วจริง ๆ",
    "วันนี้อาจยาก แต่คุณก็ยังไม่ยอมแพ้—เท่มาก",
    "คุณมีเสน่ห์แบบที่คนอื่นเลียนแบบไม่ได้",
    "ขอบคุณที่พยายาม แม้ไม่มีใครเห็นทั้งหมด",
    "คุณเก่งเรื่อง “ไปต่อ” มากกว่าที่คุณคิด",
    "คุณเป็นคนที่อยู่ด้วยแล้วสบายใจ",
    "สิ่งที่คุณทำอยู่ มันค่อยๆ เปลี่ยนชีวิตคุณจริง ๆ",
    "คุณมีวินัยที่น่าชื่นชมมาก",
    "คุณเป็นคนมีน้ำใจ และมันมีค่าเสมอ",
  ],
  en: [
    "Just by being here, you already matter.",
    "You’re doing better than you think.",
    "You kept going—today that’s brave.",
    "Your vibe is uniquely yours, and it’s awesome.",
    "Thank you for trying, even when it’s hard.",
    "Consistency is your superpower.",
    "You make people feel safe and seen.",
    "Small steps. Real progress. That’s you.",
    "Your effort is visible—keep it up.",
    "You’ve got this. Seriously.",
  ],
};

export function pickRandom(list: string[], last?: string) {
  if (list.length === 0) return "";
  if (list.length === 1) return list[0];

  let next = list[Math.floor(Math.random() * list.length)];
  if (next === last) {
    const idx = list.indexOf(next);
    next = list[(idx + 1) % list.length];
  }
  return next;
}
