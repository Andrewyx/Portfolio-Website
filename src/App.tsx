import { Fragment } from "react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { posts } from "virtual:posts";
import { AsciiWalle } from "./Components/AsciiWalle";
import {
  EMAIL,
  categories,
  experience,
  openSource,
  otherLinks,
  primaryLinks,
  projects,
  skills,
  type Link,
  type Project,
  type Role,
} from "./content";
import selfie from "./assets/selfie.jpg";

function LinkList({ links }: { links: Link[] }) {
  return (
    <>
      {links.map((l, i) => (
        <Fragment key={l.href}>
          {i > 0 && " · "}
          <a href={l.href}>{l.label}</a>
        </Fragment>
      ))}
    </>
  );
}

function ProjectItem({ p }: { p: Project }) {
  const meta = [p.event, p.award].filter(Boolean).join(", ");
  const links: Link[] = [];
  if (p.live) links.push({ label: p.category === "Games" ? "Play" : "Live", href: p.live });
  if (p.code) links.push({ label: "Code", href: p.code });
  return (
    <li>
      <b>{p.title}</b>
      {meta && ` (${meta})`}: {p.blurb} <LinkList links={links} />
    </li>
  );
}

function roleLinks(r: Role): Link[] {
  const links = [...(r.links ?? [])];
  if (posts.some((p) => p.slug === r.post)) links.push({ label: "Read more", href: `/writing/${r.post}/` });
  return links;
}

// The Writing link appears once at least one post is published (drafts count in dev).
const headerLinks: Link[] = posts.length > 0 ? [...primaryLinks, { label: "Writing", href: "/writing/" }] : primaryLinks;

function App() {
  return (
    <>
      <header>
        <AsciiWalle />
        <h1>Andrew Mao</h1>
        <p>
          Software engineer working on C++, robotics, and games. Currently interning at Tesla on the
          Infotainment UI team. Big fan of design & creative media through software! 
        </p>
        <p>
          <LinkList links={headerLinks} />
        </p>
      </header>

      <main>
        <section id="about">
          <h2>About</h2>
          <img src={selfie} alt="Andrew" width={160} height={160} decoding="async" />
          <p>
            I love making things, especially projects that mix software and hardware. The WallE
            above started as a CAD model I designed for an old project. I've worked on everything
            from low-level optimizations for microcontrollers to XR development, and lately a lot of open
            source. I hope you enjoy my simple little page. 
          </p>
          <p>
            I also adore game design, so if you have an idea to share or want to team up for a game
            jam, <a href={`mailto:${EMAIL}`}>get in touch</a>!
          </p>
        </section>

        <section id="experience">
          <h2>Experience</h2>
          {experience.map((r) => (
            <article key={r.org}>
              <h3>
                {r.org}, {r.position}
              </h3>
              <p>
                <i>{r.dates}</i>
              </p>
              <p>{r.desc}</p>
              {roleLinks(r).length > 0 && (
                <p>
                  <LinkList links={roleLinks(r)} />
                </p>
              )}
            </article>
          ))}
        </section>

        <section id="projects">
          <h2>Projects</h2>
          {categories.map((c) => (
            <Fragment key={c}>
              <h3>{c}</h3>
              <ul>
                {projects
                  .filter((p) => p.category === c)
                  .sort((a, b) => Number(!!b.starred) - Number(!!a.starred))
                  .map((p) => (
                    <ProjectItem key={p.title} p={p} />
                  ))}
              </ul>
            </Fragment>
          ))}
        </section>

        <section id="open-source">
          <h2>Open source</h2>
          <ul>
            {openSource.map((o) => (
              <li key={o.href}>
                <a href={o.href}>{o.title}</a>: {o.desc}
              </li>
            ))}
          </ul>
        </section>

        <section id="skills">
          <h2>Skills</h2>
          <p>Languages: {skills.languages.join(", ")}</p>
          <p>Tools: {skills.tools.join(", ")}</p>
        </section>
      </main>

      <footer>
        <hr />
        <p>
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a> · <LinkList links={otherLinks} /> · Andrew Mao,
          2026
        </p>
      </footer>
      <SpeedInsights />
    </>
  );
}

export default App;
