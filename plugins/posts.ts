// Turns posts/*.md into static pages at /writing/<slug>/ plus an index at /writing/.
//
// - Build: emits dist/writing/<slug>/index.html and dist/writing/index.html,
//   linked to the site's own stylesheet. The pages ship no JavaScript.
// - Dev: serves the same pages from memory and reloads when a post changes.
// - The home page imports `virtual:posts` (title, date, summary per post) to
//   show "Read more" links. Drafts (`draft: true`) appear in dev only.
//
// Post format:
//
//   ---
//   title: What I worked on at Tesla
//   date: 2026-11-21
//   summary: One sentence for link previews and the /writing/ list.
//   draft: true
//   ---
//   Markdown body...

import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";
import type { Plugin, ViteDevServer } from "vite";

export interface PostMeta {
  slug: string;
  title: string;
  date: string; // YYYY-MM-DD
  summary: string;
  draft: boolean;
}

interface Post extends PostMeta {
  html: string;
}

const VIRTUAL_ID = "virtual:posts";
const RESOLVED_ID = "\0" + VIRTUAL_ID;
const SITE_NAME = "Andrew Mao";
const ROUTE = "/writing/";

function parsePost(file: string): Post {
  const slug = path.basename(file, ".md");
  const raw = fs.readFileSync(file, "utf8");
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (!match) throw new Error(`${file}: missing --- front matter --- block`);

  const fields: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = /^(\w+):\s*(.*)$/.exec(line.trim());
    if (kv) fields[kv[1]] = kv[2].replace(/^(["'])(.*)\1$/, "$2");
  }
  for (const key of ["title", "date", "summary"]) {
    if (!fields[key]) throw new Error(`${file}: front matter needs "${key}:"`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.date)) {
    throw new Error(`${file}: date must be YYYY-MM-DD, got "${fields.date}"`);
  }

  return {
    slug,
    title: fields.title,
    date: fields.date,
    summary: fields.summary,
    draft: fields.draft === "true",
    html: marked.parse(match[2], { async: false }),
  };
}

function loadPosts(dir: string, includeDrafts: boolean): Post[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => parsePost(path.join(dir, f)))
    .filter((p) => includeDrafts || !p.draft)
    .sort((a, b) => b.date.localeCompare(a.date));
}

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function page(opts: { title: string; description: string; css: string; body: string; article?: boolean }) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escape(opts.title)}</title>
    <meta name="description" content="${escape(opts.description)}" />
    <meta property="og:title" content="${escape(opts.title)}" />
    <meta property="og:description" content="${escape(opts.description)}" />
    <meta property="og:type" content="${opts.article ? "article" : "website"}" />
    <link rel="icon" href="/icon.svg" />
    <link rel="stylesheet" href="${opts.css}" />
  </head>
  <body>
${opts.body}
  </body>
</html>
`;
}

const draftNote = (p: PostMeta) => (p.draft ? " <b>(draft: not published)</b>" : "");

function postPage(p: Post, css: string) {
  return page({
    title: `${p.title} · ${SITE_NAME}`,
    description: p.summary,
    css,
    article: true,
    body: `    <p><a href="/">← ${SITE_NAME}</a></p>
    <article>
      <h1>${escape(p.title)}</h1>
      <p><i>${formatDate(p.date)}</i>${draftNote(p)}</p>
${p.html}
    </article>
    <footer>
      <hr />
      <p><a href="${ROUTE}">All writing</a> · <a href="/">Home</a></p>
    </footer>`,
  });
}

function indexPage(posts: Post[], css: string) {
  const items = posts
    .map(
      (p) =>
        `      <li><a href="${ROUTE}${p.slug}/">${escape(p.title)}</a> (${formatDate(p.date)})${draftNote(p)}: ${escape(p.summary)}</li>`,
    )
    .join("\n");
  return page({
    title: `Writing · ${SITE_NAME}`,
    description: `Longer write-ups by ${SITE_NAME}.`,
    css,
    body: `    <p><a href="/">← ${SITE_NAME}</a></p>
    <h1>Writing</h1>
    <ul>
${items}
    </ul>`,
  });
}

export default function posts(options: { dir?: string; css?: string } = {}): Plugin {
  let root = process.cwd();
  let isDev = false;
  const dir = () => path.resolve(root, options.dir ?? "posts");
  // The site's stylesheet, as the dev server serves it; in builds we link the hashed asset.
  const devCss = options.css ?? "/src/index.css";

  return {
    name: "posts",
    enforce: "post",

    configResolved(config) {
      root = config.root;
      isDev = config.command === "serve";
    },

    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },

    load(id) {
      if (id !== RESOLVED_ID) return;
      // No addWatchFile here: in dev Vite would try to import the folder. The
      // configureServer watcher below invalidates this module instead.
      const meta: PostMeta[] = loadPosts(dir(), isDev).map((p) => ({
        slug: p.slug,
        title: p.title,
        date: p.date,
        summary: p.summary,
        draft: p.draft,
      }));
      return `export const posts = ${JSON.stringify(meta)};`;
    },

    configureServer(server: ViteDevServer) {
      server.watcher.add(dir());
      const reload = (file: string) => {
        if (!file.startsWith(dir())) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.on("change", reload).on("add", reload).on("unlink", reload);

      // Registered directly (not returned), so it runs before Vite's SPA fallback.
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? "").split("?")[0];
        if (url !== ROUTE.slice(0, -1) && !url.startsWith(ROUTE)) return next();
        try {
          const all = loadPosts(dir(), true);
          const slug = url.slice(ROUTE.length).replace(/\/$/, "");
          let html: string;
          if (url === ROUTE.slice(0, -1) || url === ROUTE) {
            html = indexPage(all, devCss);
          } else {
            const post = all.find((p) => p.slug === slug);
            if (!post) {
              res.statusCode = 404;
              res.end(`No post "${slug}" in posts/`);
              return;
            }
            html = postPage(post, devCss);
          }
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(await server.transformIndexHtml(url, html));
        } catch (err) {
          next(err);
        }
      });
    },

    generateBundle(_options, bundle) {
      const published = loadPosts(dir(), false);
      const cssAsset = Object.values(bundle).find((f) => f.type === "asset" && f.fileName.endsWith(".css"));
      if (!cssAsset) this.error("posts: couldn't find the site's CSS asset to link from post pages");
      const css = "/" + cssAsset.fileName;

      for (const p of published) {
        this.emitFile({ type: "asset", fileName: `writing/${p.slug}/index.html`, source: postPage(p, css) });
      }
      if (published.length > 0) {
        this.emitFile({ type: "asset", fileName: "writing/index.html", source: indexPage(published, css) });
      }
    },
  };
}
