import "server-only";

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { isIsoDate, safeHttpUrl, todayInPT } from "@/lib/format";

// Long pieces, one markdown file each in content/articles. Supported: paragraphs,
// "## " headings, _italics_, [links](https://…), and ![alt](/image.jpg) on its own line.

export type ArticleSpan = { text: string; href?: string; em?: boolean };

export type ArticleBlock =
  | { kind: "heading"; text: string }
  | { kind: "image"; src: string; alt: string }
  | { kind: "paragraph"; spans: ArticleSpan[] };

export type Article = {
  slug: string;
  title: string;
  date: string;
  description: string;
  cover: string | null;
  coverAlt: string;
  source: string | null;
  minutes: number;
  blocks: ArticleBlock[];
};

const DIR = path.join(process.cwd(), "content", "articles");

function parseSpans(text: string): ArticleSpan[] {
  const spans: ArticleSpan[] = [];
  let last = 0;
  for (const match of text.matchAll(/\[([^\]]+)\]\((https?:[^)\s]+)\)|(?<!\w)_([^_]+)_(?!\w)/g)) {
    if (match.index > last) spans.push({ text: text.slice(last, match.index) });
    if (match[3]) {
      spans.push({ text: match[3], em: true });
    } else {
      const href = safeHttpUrl(match[2]);
      spans.push(href ? { text: match[1], href } : { text: match[1] });
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) spans.push({ text: text.slice(last) });
  return spans;
}

function parseBlock(block: string): ArticleBlock {
  if (block.startsWith("## ")) return { kind: "heading", text: block.slice(3).trim() };
  const image = block.match(/^!\[([^\]]*)\]\((\/[^)\s]+)\)$/);
  if (image) return { kind: "image", alt: image[1], src: image[2] };
  return { kind: "paragraph", spans: parseSpans(block.replace(/\s*\n\s*/g, " ")) };
}

function readArticle(file: string): Article | null {
  const raw = readFileSync(path.join(DIR, file), "utf8").replace(/\r\n/g, "\n");
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) return null;

  const meta: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const at = line.indexOf(":");
    if (at > 0) meta[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  if (!meta.title || !isIsoDate(meta.date ?? "")) return null;

  const blocks = match[2]
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map(parseBlock);
  const words = blocks
    .map((block) =>
      block.kind === "paragraph" ? block.spans.map((span) => span.text).join("") : block.kind === "heading" ? block.text : "",
    )
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;

  return {
    slug: file.replace(/\.md$/, ""),
    title: meta.title,
    date: meta.date,
    description: meta.description ?? "",
    cover: meta.cover || null,
    coverAlt: meta.coverAlt ?? "",
    source: safeHttpUrl(meta.source),
    minutes: Math.max(1, Math.round(words / 220)),
    blocks,
  };
}

// Newest first. A future date keeps an article hidden until that day (Pacific time).
export function listArticles(now = new Date()): Article[] {
  const today = todayInPT(now);
  let files: string[] = [];
  try {
    files = readdirSync(DIR).filter((name) => name.endsWith(".md"));
  } catch {
    return [];
  }
  return files
    .map(readArticle)
    .filter((article): article is Article => article !== null && article.date <= today)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getArticle(slug: string): Article | null {
  return listArticles().find((article) => article.slug === slug) ?? null;
}
