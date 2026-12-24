import { existsSync } from "node:fs";
import path from "node:path";

import Image from "next/image";
import Link from "next/link";

import { SiteFooter } from "@/components/back-link";
import { ExternalLink } from "@/components/external-link";
import { LocalTime } from "@/components/local-time";
import { NoteRows } from "@/components/note-rows";
import { listArticles } from "@/lib/articles";
import { site } from "@/lib/site";
import { allThoughts, listThoughts } from "@/lib/thoughts";
import { experience, sideProjects } from "@/lib/work";

export const revalidate = 3600;

const HOME_NOTES = 4;

// A logo shows only once its file exists in public/logos.
function logoFor(slug: string): string | null {
  for (const ext of ["svg", "png"]) {
    if (existsSync(path.join(process.cwd(), "public", "logos", `${slug}.${ext}`))) return `/logos/${slug}.${ext}`;
  }
  return null;
}

// Case studies stay live at /work/[slug]; they are not linked from here.
export default function HomePage() {
  const articles = listArticles();
  const thoughts = allThoughts();
  const notes = listThoughts().slice(0, HOME_NOTES);
  const older = thoughts.length - notes.length;

  return (
    <div className="page">
      <header className="intro-head appear">
        <Image className="avatar" src="/derrick.jpg" alt="" width={40} height={40} priority />
        <h1 className="title">Derrick Schippert</h1>
      </header>

      <section className="stack appear" aria-label="About" style={{ ["--d" as string]: "130ms" }}>
        <p>
          I’m a product designer and builder based in the Bay Area, focused on how AI changes the way people work. I
          take products from early discovery through design, engineering and deployment. I spent the past seven years at{" "}
          <ExternalLink href="https://squareup.com/us/en">Square</ExternalLink> designing AI products and enterprise
          software. Previously at <ExternalLink href="https://about.google/">Google</ExternalLink>,{" "}
          <ExternalLink href="https://www.salesforce.com/">Salesforce</ExternalLink>,{" "}
          <ExternalLink href="https://www.godaddy.com/">GoDaddy</ExternalLink> and{" "}
          <ExternalLink href="https://www.usertesting.com/">UserTesting</ExternalLink>.
        </p>
        <p>
          Download my{" "}
          <a href="/derrick-schippert-resume.pdf" download="Derrick-Schippert-Resume.pdf">
            resume
          </a>
          .
        </p>
      </section>

      <section className="section appear" aria-labelledby="side-h" style={{ ["--d" as string]: "200ms" }}>
        <h2 id="side-h" className="label">
          Side projects
        </h2>
        <div className="rows rows--between">
          {sideProjects.map((project) => (
            <ExternalLink key={project.href} href={project.href} className="row">
              <span>
                <span className="strong">{project.title}</span>
                <span className="muted"> — {project.note}</span>
              </span>
              <span className="mono muted">{project.platform}</span>
            </ExternalLink>
          ))}
        </div>
      </section>

      {articles.length > 0 ? (
        <section id="articles" className="section appear" aria-labelledby="articles-h" style={{ ["--d" as string]: "270ms" }}>
          <h2 id="articles-h" className="label">
            Articles
          </h2>
          <div className="rows rows--between">
            {articles.map((article) => (
              <Link key={article.slug} href={`/articles/${article.slug}`} className="row">
                <span>{article.title}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section id="thoughts" className="section appear" aria-labelledby="notes-h" style={{ ["--d" as string]: "340ms" }}>
        <h2 id="notes-h" className="label">
          Thoughts
        </h2>
        {notes.length === 0 ? (
          <p className="empty">Nothing published yet. The note lands Monday at 7am PT.</p>
        ) : (
          <NoteRows thoughts={notes} between />
        )}
        {older > 0 ? (
          <Link href="/thoughts" className="more">
            All thoughts ({thoughts.length})
          </Link>
        ) : null}
      </section>

      <section id="experience" className="section appear" aria-labelledby="exp-h" style={{ ["--d" as string]: "410ms" }}>
        <h2 id="exp-h" className="label">
          Experience
        </h2>
        <ul className="roles">
          {experience.map((role) => {
            const logo = logoFor(role.logo);
            return (
              <li key={role.company} className={logo ? "has-logo" : undefined}>
                <span className="role-head">
                  {logo ? <img className="role-logo" src={logo} alt="" width={16} height={16} /> : null}
                  <span>
                    <span className="role-company">{role.company}</span> <span className="mono muted">{role.years}</span>
                  </span>
                </span>
                <span className="muted role-title">{role.title}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="stack appear" aria-labelledby="connect-h" style={{ ["--d" as string]: "480ms" }}>
        <h2 id="connect-h" className="label">
          Connect
        </h2>
        <p>
          Hiring, building something hard, or just want to talk shop?
          <br />
          Email <a href={`mailto:${site.email}`}>{site.email}</a>. I’m also on{" "}
          <ExternalLink href={site.linkedin}>LinkedIn</ExternalLink>.
        </p>
      </section>

      <SiteFooter name={false}>
        <LocalTime />
      </SiteFooter>
    </div>
  );
}
