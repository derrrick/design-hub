import "server-only";

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { safeHttpUrl, todayInPT } from "@/lib/format";

export type ThoughtSpan = {
  text: string;
  href?: string;
};

export type Thought = {
  date: string;
  // Editorial grade, 1–10. Unscored notes (new ones) sort above scored ones.
  score: number | null;
  paragraphs: ThoughtSpan[][];
};

function thoughtDir(): string {
  return path.join(process.cwd(), "content", "thoughts");
}

function readThought(file: string): Thought | null {
  try {
    const raw = JSON.parse(readFileSync(file, "utf8")) as {
      date?: unknown;
      score?: unknown;
      paragraphs?: unknown;
    };
    if (typeof raw.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw.date)) return null;
    if (!Array.isArray(raw.paragraphs) || raw.paragraphs.length === 0) return null;
    const paragraphs = raw.paragraphs.flatMap((paragraph) => {
      if (!Array.isArray(paragraph)) return [];
      const spans = paragraph.flatMap((span) => {
        if (!span || typeof span !== "object") return [];
        const text = "text" in span && typeof span.text === "string" ? span.text : "";
        if (!text) return [];
        const href = "href" in span && typeof span.href === "string" ? safeHttpUrl(span.href) : null;
        return [href ? { text, href } : { text }];
      });
      return spans.length > 0 ? [spans] : [];
    });
    if (paragraphs.length === 0) return null;
    const score = typeof raw.score === "number" && Number.isFinite(raw.score) ? raw.score : null;
    return { date: raw.date, score, paragraphs };
  } catch {
    return null;
  }
}

// The notes shown on the home page, in this order. Every note, these first,
// appears on /thoughts.
export const FEATURED = ["2026-11-11", "2026-11-08", "2026-11-13", "2026-10-24"];

export function isFeatured(date: string): boolean {
  return FEATURED.includes(date);
}

// The notes visitors see, in FEATURED order.
export function listThoughts(now = new Date()): Thought[] {
  const all = publishedThoughts(now);
  return FEATURED.flatMap((date) => all.filter((thought) => thought.date === date));
}

// Every published note: featured first, then the rest newest first.
export function allThoughts(now = new Date()): Thought[] {
  const featured = listThoughts(now);
  const rest = publishedThoughts(now)
    .filter((thought) => !isFeatured(thought.date))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  return [...featured, ...rest];
}

function publishedThoughts(now = new Date()): Thought[] {
  const today = todayInPT(now);
  let files: string[] = [];
  try {
    files = readdirSync(thoughtDir()).filter((name) => name.endsWith(".json"));
  } catch {
    return [];
  }

  return files
    .map((name) => readThought(path.join(thoughtDir(), name)))
    .filter((thought): thought is Thought => thought !== null && thought.date <= today)
    .sort(byScoreThenDate);
}

// Highest score first. Unscored notes go on top, newest first, until they're graded.
// Ties fall back to newest first.
function byScoreThenDate(a: Thought, b: Thought): number {
  const sa = a.score ?? Number.POSITIVE_INFINITY;
  const sb = b.score ?? Number.POSITIVE_INFINITY;
  if (sa !== sb) return sb - sa;
  return a.date < b.date ? 1 : -1;
}

export function getLatestThought(now = new Date()): Thought | null {
  return [...allThoughts(now)].sort((a, b) => (a.date < b.date ? 1 : -1))[0] ?? null;
}

export function getThought(date: string, now = new Date()): Thought | null {
  return allThoughts(now).find((thought) => thought.date === date) ?? null;
}

function plain(spans: ThoughtSpan[]): string {
  return spans.map((span) => span.text).join("").replace(/\s+/g, " ").trim();
}

// The first paragraph of every note is a one-line claim; it doubles as the title.
export function headline(thought: Thought): string {
  return plain(thought.paragraphs[0] ?? []);
}

export function bodyParagraphs(thought: Thought): ThoughtSpan[][] {
  return thought.paragraphs.slice(1);
}

export function readMinutes(thought: Thought): number {
  const words = thought.paragraphs.reduce((sum, paragraph) => sum + plain(paragraph).split(" ").length, 0);
  return Math.max(1, Math.round(words / 220));
}
