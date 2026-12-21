import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BackLink, SiteFooter } from "@/components/back-link";
import { DesignThought } from "@/components/design-thought";
import { NoteRows } from "@/components/note-rows";
import { isIsoDate } from "@/lib/format";
import { allThoughts, getThought, headline, isFeatured, listThoughts, readMinutes } from "@/lib/thoughts";

export const revalidate = 3600;

const MORE = 3;

export function generateStaticParams() {
  return allThoughts().map((thought) => ({ date: thought.date }));
}

export async function generateMetadata({ params }: { params: Promise<{ date: string }> }): Promise<Metadata> {
  const { date } = await params;
  const thought = isIsoDate(date) ? getThought(date) : null;
  if (!thought) return { title: "Notes" };
  return {
    title: headline(thought).replace(/\.$/, ""),
    description: "A note on product design.",
    ...(isFeatured(thought.date) ? {} : { robots: { index: false, follow: false } }),
  };
}

export default async function ThoughtPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!isIsoDate(date)) notFound();
  const thought = getThought(date);
  if (!thought) notFound();

  // "More" follows the featured order, wrapping to the top at the end.
  const all = listThoughts();
  const index = all.findIndex((item) => item.date === thought.date);
  const more = (index === -1 ? all : [...all.slice(index + 1), ...all.slice(0, index)]).slice(0, MORE);

  return (
    <div className="page page--tight">
      <BackLink href="/#thoughts" />

      <article className="stack appear" style={{ ["--d" as string]: "80ms" }}>
        <header className="note-head mono">
          <span>{readMinutes(thought)} min read</span>
        </header>
        <h1 className="title">{headline(thought)}</h1>
        <DesignThought thought={thought} />
      </article>

      {more.length > 0 ? (
        <section className="section appear" aria-labelledby="more-h" style={{ ["--d" as string]: "160ms" }}>
          <h2 id="more-h" className="label">
            More
          </h2>
          <NoteRows thoughts={more} />
        </section>
      ) : null}

      <SiteFooter />
    </div>
  );
}
