import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fragment } from "react";

import { BackLink, SiteFooter } from "@/components/back-link";
import { ExternalLink } from "@/components/external-link";
import { getArticle, listArticles, type ArticleBlock, type ArticleSpan } from "@/lib/articles";
import { formatNoteDate } from "@/lib/format";
import { site } from "@/lib/site";

export const revalidate = 3600;

export function generateStaticParams() {
  return listArticles().map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return { title: "Articles" };
  const { title, description } = article;
  const images = article.cover ? [{ url: article.cover, alt: article.coverAlt }] : undefined;
  return {
    title: title.replace(/\.$/, ""),
    description,
    alternates: { canonical: `/articles/${slug}` },
    openGraph: { type: "article", title, description, images, publishedTime: article.date, authors: [site.name], siteName: site.name },
    twitter: { card: images ? "summary_large_image" : "summary", title, description, images },
  };
}

function Spans({ spans }: { spans: ArticleSpan[] }) {
  return spans.map((span, index) =>
    span.href ? (
      <ExternalLink key={index} href={span.href}>
        {span.text}
      </ExternalLink>
    ) : span.em ? (
      <em key={index}>{span.text}</em>
    ) : (
      <Fragment key={index}>{span.text}</Fragment>
    ),
  );
}

// Text runs keep the reading column; images break out to the wide frame between them.
function groupBlocks(blocks: ArticleBlock[]): ArticleBlock[][] {
  const groups: ArticleBlock[][] = [];
  for (const block of blocks) {
    const current = groups[groups.length - 1];
    if (block.kind === "image" || !current || current[0].kind === "image") groups.push([block]);
    else current.push(block);
  }
  return groups;
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  return (
    <div className="spread article">
      <div className="measure stack stack--loose">
        <BackLink href="/#articles" />
        <header className="stack appear" style={{ ["--d" as string]: "60ms" }}>
          <div className="section-head mono muted">
            <time dateTime={article.date}>{formatNoteDate(article.date)}</time>
            <span>{article.minutes} min read</span>
          </div>
          <h1 className="title">{article.title}</h1>
        </header>
      </div>

      {article.cover ? (
        <figure className="shot wide appear" style={{ ["--d" as string]: "140ms" }}>
          <div className="shot-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={article.cover} alt={article.coverAlt} width={1672} height={941} fetchPriority="high" />
          </div>
        </figure>
      ) : null}

      {groupBlocks(article.blocks).map((group, groupIndex) =>
        group[0].kind === "image" ? (
          <figure key={groupIndex} className="shot wide">
            <div className="shot-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={group[0].src} alt={group[0].alt} width={1672} height={941} loading="lazy" />
            </div>
          </figure>
        ) : (
          <div key={groupIndex} className="prose measure">
            {group.map((block, index) =>
              block.kind === "heading" ? (
                <h2 key={index} className="title">
                  {block.text}
                </h2>
              ) : block.kind === "paragraph" ? (
                <p key={index}>
                  <Spans spans={block.spans} />
                </p>
              ) : null,
            )}
          </div>
        ),
      )}

      <div className="measure">
        {article.source ? (
          <p className="muted">
            First published <ExternalLink href={article.source}>on X</ExternalLink>.
          </p>
        ) : null}
        <SiteFooter />
      </div>
    </div>
  );
}
