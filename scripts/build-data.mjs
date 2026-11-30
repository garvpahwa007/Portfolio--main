// Bakes static JSON and syncs identity across the portfolio from portfolio.config.json.
// Usage:
//   node scripts/build-data.mjs                 # offline mode: applies portfolio.config.json using baked GitHub stats
//   node scripts/build-data.mjs --fetch-github  # online mode: fetches live GitHub stats, calendar & code wall via `gh` CLI
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, "portfolio.config.json"), "utf8"));
const LOCAL_ICONS = fs.existsSync(path.join(ROOT, "scripts/icons.json"))
  ? JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/icons.json"), "utf8"))
  : {};
const FETCH_GH = process.argv.includes("--fetch-github");

const ID = CONFIG.identity;
const OWNER = ID.github;
const now = new Date();
const iso = now.toISOString();
const YEAR = now.getUTCFullYear();
const TODAY = iso.slice(0, 10);
const ASSET_STAMP = TODAY.replace(/-/g, "");

const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");
const readJson = (file) => JSON.parse(read(file));
const write = (file, value) => {
  fs.mkdirSync(path.dirname(path.join(ROOT, file)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, file), typeof value === "string" ? value : JSON.stringify(value, null, 1));
  console.log("wrote", file);
};
const slug = (s) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9.]+/g, "-").replace(/^-|-$/g, "");
const wrap = (text, width = 76) => {
  const out = [];
  for (const para of String(text || "").split(/\n{2,}/)) {
    let line = "";
    for (const word of para.trim().split(/\s+/).filter(Boolean)) {
      if ((line + " " + word).trim().length > width) {
        out.push(line);
        line = word;
      } else {
        line = (line + " " + word).trim();
      }
    }
    if (line) out.push(line);
    out.push("");
  }
  if (out.at(-1) === "") out.pop();
  return out;
};

// ---------- 1. Sync HTML / JS / SVG identity ----------
function syncIdentity() {
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const domain = esc(ID.domain);
  const name = esc(ID.name);
  const tagline = esc(ID.tagline);
  const ghUrl = `https://github.com/${encodeURIComponent(OWNER)}`;
  const barTitle = esc(ID.barTitle || ID.name.toUpperCase());
  const prefix = ID.storagePrefix || "portfolio";
  const host = `@${ID.terminalHost || "dev"}`;

  // favicon.svg
  let fav = read("favicon.svg");
  fav = fav.replace(/<title>[^<]*<\/title>/, `<title>${domain}</title>`);
  write("favicon.svg", fav);

  // index.html
  let idx = read("index.html");
  idx = idx
    .replace(/<title>[^<]*<\/title>/, `<title>${domain}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${name} — ${tagline}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${name} — ${domain}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${tagline}">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${name} — ${domain}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${tagline}">`)
    .replace(/(<a class="brand"[^>]*>.*?<span>)[^<]*(<\/span><\/a>)/s, `$1${domain}$2`)
    .replace(/<a href="https:\/\/github\.com\/[^"]*" rel="me">github<\/a>/, `<a href="${ghUrl}" rel="me">github</a>`)
    .replace(/<h1 class="sr-only">[^<]*<\/h1>/, `<h1 class="sr-only">${name} (${domain}) — ${tagline}</h1>`)
    .replace(/<p class="note" aria-hidden="true">\/\/ [^<]*<\/p>/, `<p class="note" aria-hidden="true">// ${tagline}</p>`);
  write("index.html", idx);

  // site/index.html
  let sIdx = read("site/index.html");
  sIdx = sIdx
    .replace(/<title>[^<]*<\/title>/, `<title>${name} — ${domain}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${name} — projects, engineering stack, work and themes, opened in an editor.">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${name} — Editor">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="Projects, engineering stack, work and themes, opened in an interactive editor.">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${name} — Editor">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="Projects, engineering stack, work and themes, opened in an interactive editor.">`)
    .replace(/(<a class="brand"[^>]*>.*?<span>)[^<]*(<\/span><\/a>)/s, `$1${domain}$2`)
    .replace(/<a href="https:\/\/github\.com\/[^"]*" rel="me">github<\/a>/, `<a href="${ghUrl}" rel="me">github</a>`)
    .replace(/<h1 class="sr-only">[^<]*<\/h1>/, `<h1 class="sr-only">${name} — projects, engineering stack, work and themes.</h1>`)
    .replace(/<span class="bar-title">[^<]*<\/span>/, `<span class="bar-title">${barTitle}</span>`);
  write("site/index.html", sIdx);

  // glimpse.js
  let glimpse = read("glimpse.js");
  glimpse = glimpse
    .replace(/const NOTE_TEXT = "[^"]*";/, `const NOTE_TEXT = "// ${ID.tagline.replace(/"/g, '\\"')}";`)
    .replace(/const THEME_KEY = "[^"]*";/, `const THEME_KEY = "${prefix}.scheme";`)
    .replace(/const ASSET_V = "[^"]*";/, `const ASSET_V = "${ASSET_STAMP}";`);
  write("glimpse.js", glimpse);

  // site/terminal.js
  let term = read("site/terminal.js");
  term = term
    .replace(/return \[\["[^"]*", "t-user"\], \["@[^"]*", "t-host"\]/, `return [[${JSON.stringify(ID.terminalUser || "dev")}, "t-user"], [${JSON.stringify(host)}, "t-host"]`)
    .replace(/item\.owner !== "[^"]*"/, `item.owner !== ${JSON.stringify(OWNER)}`);
  write("site/terminal.js", term);

  // site/editor.js
  let ed = read("site/editor.js");
  ed = ed
    .replace(/const THEME_KEY = "[^"]*";/, `const THEME_KEY = "${prefix}.scheme";`)
    .replace(/const WORM_KEY = "[^"]*";/, `const WORM_KEY = "${prefix}.worm";`);
  write("site/editor.js", ed);
}

syncIdentity();

// ---------- 2. Themes ----------
const mixHex = (a, b, t) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
const T = (name, description, light, bg, fg, accent, kw, str, num, fn, type, comment) => ({
  name,
  description,
  light,
  bg,
  fg,
  accent,
  kinds: { keyword: kw, string: str, number: num, function: fn, type, comment, text: fg, ident: mixHex(fg, kw, 0.3), member: fn, punct: mixHex(fg, bg, 0.45) },
});
const THEME_DEFS = [
  T("Blackmoney", "Warm paper on near-black", false, "#0b0b0a", "#ebe6db", "#e7c58a", "#7fd1a0", "#e6c37a", "#f0885b", "#8fd0ee", "#c9a0e8", "#7a766a"),
  T("Paper", "Light, ink on cream", true, "#f6f2e9", "#1d1c1a", "#b4532a", "#2f6f4f", "#8a5a1a", "#b4532a", "#2c5d8a", "#5a4a8a", "#8c887c"),
  T("Sora", "Cool steel and teal", false, "#0b1015", "#d9e4ee", "#4cc9f0", "#4cc9f0", "#a9d6e5", "#ffa94d", "#9fb4ff", "#6ee7b7", "#56687a"),
  T("Circuit", "Board green, phosphor on black", false, "#07110c", "#d3f0dd", "#3ddc84", "#3ddc84", "#ffd166", "#ff8f70", "#59c3f0", "#c792ea", "#4d6b5a"),
  T("Amber", "Warm amber on ink", false, "#0e0c08", "#f1e6cc", "#f7931a", "#f7931a", "#e8d9a0", "#ff7a59", "#ffcf6b", "#9ad1d4", "#7a6a4a"),
  T("Indigo", "Violet on deep indigo", false, "#0d0b14", "#e2dcf2", "#a97bff", "#a97bff", "#c7b8f0", "#ff9ecb", "#8fb2ff", "#7ad9d0", "#665f80"),
  T("Crimson", "Warm terracotta and charcoal", false, "#140a0a", "#f4e3d0", "#ff8f1f", "#ff8f1f", "#e8c39e", "#ffd27a", "#7fd1c8", "#e08a96", "#7a5a52"),
  T("Slate", "Neutral graphite", false, "#111214", "#d6d8dc", "#9aa5b1", "#9ab0c4", "#b9c4b0", "#d3a37a", "#c4b8d6", "#a3c4c0", "#666b73"),
];
const shade = (hex, f) =>
  "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, "0")).join("");
const palettes = THEME_DEFS.map((t) => ({
  ...t,
  cursorline: shade(t.bg, t.light ? 0.96 : 1.5),
  ansi: [t.bg, t.kinds.keyword, t.kinds.string, t.kinds.number, t.kinds.function, t.kinds.type, t.accent, t.fg, t.kinds.comment, t.kinds.keyword, t.kinds.string, t.kinds.number, t.kinds.function, t.kinds.type, t.accent, t.fg],
  color1: t.kinds.keyword,
}));
const themes = palettes.map((t) => ({
  slug: slug(t.name),
  name: t.name,
  description: t.description,
  image: `/site/assets/themes/${slug(t.name)}.svg`,
  palette: t.ansi.slice(0, 8),
  repo: `https://github.com/${OWNER}`,
  included: true,
  source: "built-in palette",
}));
for (const t of palettes) {
  const k = t.kinds;
  const row = (y, w, c) => `<rect x="14" y="${y}" width="${w}" height="5" rx="2" fill="${c}" opacity=".9"/>`;
  write(
    `site/assets/themes/${slug(t.name)}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100"><rect width="160" height="100" fill="${t.bg}"/><rect y="0" width="160" height="9" fill="${t.cursorline}"/>${row(18, 50, k.keyword)}${row(30, 90, k.string)}${row(42, 36, k.function)}${row(54, 70, t.fg)}${row(66, 28, k.number)}${row(78, 100, k.comment)}<rect x="130" y="30" width="16" height="16" rx="3" fill="${t.accent}"/></svg>`
  );
}

// ---------- 3. GitHub helpers ----------
const gh = (...args) => JSON.parse(execFileSync("gh", ["api", ...args], { encoding: "utf8", maxBuffer: 1 << 28 }));
const ghTry = (...args) => { try { return gh(...args); } catch { return null; } };
const ghRaw = (url) => execFileSync("gh", ["api", url, "-H", "Accept: application/vnd.github.raw"], { encoding: "utf8", maxBuffer: 1 << 26 });
const gql = (query) => gh("graphql", "-f", `query=${query}`).data;

function repoFacts(full) {
  if (!FETCH_GH || !full) return {};
  const r = ghTry(`repos/${full}`);
  if (!r) return {};
  let commits = null;
  try {
    const out = execFileSync("gh", ["api", `repos/${full}/commits?per_page=1`, "--include"], { encoding: "utf8", maxBuffer: 1 << 24 });
    const m = out.match(/page=(\d+)>; rel="last"/i);
    commits = m ? Number(m[1]) : 1;
  } catch {}
  const tree = ghTry(`repos/${full}/git/trees/${r.default_branch}?recursive=1`);
  return {
    stars: r.stargazers_count,
    forks: r.forks_count,
    watchers: r.subscribers_count ?? r.watchers_count,
    issues: r.open_issues_count,
    license: r.license?.spdx_id ?? null,
    language: r.language,
    pushed: r.pushed_at?.slice(0, 10) ?? null,
    created: r.created_at?.slice(0, 10) ?? null,
    branch: r.default_branch,
    commits,
    files: tree?.tree?.filter((n) => n.type === "blob").length ?? null,
  };
}

// ---------- 4. Projects ----------
const existingProjects = fs.existsSync(path.join(ROOT, "site/content.json"))
  ? Object.fromEntries((readJson("site/content.json").projects || []).map((p) => [p.slug || p.repo, p]))
  : {};

const MORE = [];
const projects = CONFIG.projects.map((p) => {
  const id = p.slug || slug(p.name);
  if (p.more) MORE.push(id);
  const full = p.githubRepo || (p.url?.startsWith("https://github.com/") ? p.url.replace("https://github.com/", "").replace(/\/$/, "") : null);
  const prev = existingProjects[id] || {};
  const facts = FETCH_GH ? repoFacts(full) : {};
  const images = (p.shots || []).map((s, i) => {
    const raw = typeof s === "string" ? s : s.file;
    const label = typeof s === "object" && s.label ? s.label : null;
    return {
      file: raw.startsWith("shots/") ? raw : `shots/${path.basename(raw)}`,
      source: raw,
      label,
      alt: label || `${p.name} screenshot ${i + 1}`,
      xray: false,
    };
  });
  const lines = [
    `# ${p.name}`,
    "",
    ...images.slice(0, 1).map((_, i) => `\u0001IMG${i}\u0001`),
    "",
    `### ${p.desc}`,
    "",
    ...wrap(p.long || p.desc),
    "",
    ...(p.stack?.length ? ["Built with " + p.stack.join(" · "), ""] : []),
    ...images.slice(1).flatMap((_, i) => [`\u0001IMG${i + 1}\u0001`, ""]),
    ...(p.url ? [`[Visit](${p.url})`] : []),
    ...(p.links || []).map((l) => `[${l.label}](${l.url})`),
  ];
  return {
    slug: id,
    repo: id,
    label: p.label || id,
    title: p.name,
    url: p.url || null,
    description: p.desc,
    long: p.long || "",
    tag: p.tag || null,
    stars: facts.stars ?? p.stars ?? prev.stars ?? null,
    language: facts.language ?? p.language ?? prev.language ?? p.stack?.[0] ?? null,
    pushed: facts.pushed ?? p.pushed ?? prev.pushed ?? null,
    forks: facts.forks ?? p.forks ?? prev.forks ?? null,
    watchers: facts.watchers ?? p.watchers ?? prev.watchers ?? null,
    issues: facts.issues ?? p.issues ?? prev.issues ?? null,
    license: facts.license ?? p.license ?? prev.license ?? null,
    created: facts.created ?? p.created ?? prev.created ?? null,
    branch: facts.branch ?? p.branch ?? prev.branch ?? "main",
    commits: facts.commits ?? p.commits ?? prev.commits ?? null,
    files: facts.files ?? p.files ?? prev.files ?? null,
    counts: p.counts || prev.counts || {},
    github: p.githubUrl !== undefined ? p.githubUrl : full ? `https://github.com/${full}` : null,
    links: p.links || [],
    stack: p.stack || [],
    images,
    lines,
  };
});

// ---------- 5. GitHub Stats, Months, Wall ----------
const ICON_SLUG = {
  "C#": "csharp",
  "C++": "cplusplus",
  C: "c",
  HTML: "html5",
  CSS: "css3",
  "Jupyter Notebook": "jupyter",
  "Objective-C": "apple",
  Shell: "gnubash",
  CMake: "cmake",
  Makefile: "cmake",
  Vue: "vuedotjs",
  "Next.js": "nextdotjs",
  "Node.js": "nodedotjs",
  "NestJS": "nestjs",
  "React Native": "react",
  "Socket.io": "socketdotio",
  Rails: "rubyonrails",
  "Three.js": "threedotjs",
  Vercel: "vercel",
  Android: "android",
  Flutter: "flutter",
  Dart: "dart",
  PostgreSQL: "postgresql",
  Prisma: "prisma",
  Express: "express",
  React: "react",
  Vite: "vite",
  "Tailwind CSS": "tailwindcss",
  MongoDB: "mongodb",
  SQLite: "sqlite",
  Flask: "flask",
  Docker: "docker",
  Git: "git",
  "GitHub Actions": "githubactions",
  Linux: "linux",
  Neovim: "neovim",
  "Fusion 360": "autodesk",
  AutoCAD: "autodesk",
  Autodesk: "autodesk",
  OpenAI: "openai",
  Claude: "claude",
  "Vanilla JS": "javascript",
  JavaScript: "javascript",
  TypeScript: "typescript",
  Python: "python",
  "Canvas 2D": "html5",
};
const iconCache = new Map();
async function icon(name) {
  const s = ICON_SLUG[name] || name.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (iconCache.has(s)) return iconCache.get(s);
  let out = LOCAL_ICONS[s] ? { slug: s, path: LOCAL_ICONS[s] } : null;
  if (!out) {
    try {
      const r = await fetch(`https://cdn.jsdelivr.net/npm/simple-icons@13.21.0/icons/${s}.svg`);
      if (r.ok) {
        const m = (await r.text()).match(/<path d="([^"]+)"/);
        if (m) out = { slug: s, path: m[1] };
      }
    } catch {}
  }
  iconCache.set(s, out);
  return out;
}

const hasFace = fs.existsSync(path.join(ROOT, "face-track.json"));

if (FETCH_GH) {
  const owned = gh("--paginate", `users/${OWNER}/repos?per_page=100&type=owner`).filter(
    (r) => !r.fork && !/^Portfolio-/i.test(r.name)
  );
  const extraFulls = CONFIG.projects
    .map((p) => p.githubRepo)
    .filter((full) => full && !full.toLowerCase().startsWith(`${OWNER.toLowerCase()}/`));
  const extraRepos = [...new Set(extraFulls)].map((full) => ghTry(`repos/${full}`)).filter(Boolean);
  const langSources = [...owned.slice(0, 80), ...extraRepos];

  const RUNNER_NOISE = new Set(["Objective-C", "Ruby", "Kotlin", "Swift", "CMake", "Makefile", "Dockerfile", "Batchfile"]);
  const langBytes = new Map();
  const seenLangRepo = new Set();
  for (const r of langSources) {
    const l = ghTry(`repos/${r.full_name}/languages`) || {};
    for (const [name, bytes] of Object.entries(l)) {
      if (RUNNER_NOISE.has(name) && bytes < 40000) continue;
      const e = langBytes.get(name) || { name, bytes: 0, repos: 0 };
      e.bytes += bytes;
      const key = `${name}:${r.full_name.toLowerCase()}`;
      if (!seenLangRepo.has(key)) {
        seenLangRepo.add(key);
        e.repos += 1;
      }
      langBytes.set(name, e);
    }
  }
  const KNOWN_LANGS = new Set(["Python", "JavaScript", "TypeScript", "C", "C++", "Dart", "HTML", "CSS", "Shell"]);
  for (const p of CONFIG.projects) {
    const repoKey = (p.githubRepo || p.slug || p.name).toLowerCase();
    for (const candidate of [p.language, ...(p.stack || [])]) {
      if (!candidate || !KNOWN_LANGS.has(candidate)) continue;
      const key = `${candidate}:${repoKey}`;
      if (seenLangRepo.has(key)) continue;
      seenLangRepo.add(key);
      const e = langBytes.get(candidate) || { name: candidate, bytes: 25000, repos: 0 };
      e.repos += 1;
      langBytes.set(candidate, e);
    }
  }
  const totalBytes = [...langBytes.values()].reduce((s, l) => s + l.bytes, 0) || 1;
  const languages = [];
  for (const l of [...langBytes.values()].sort((a, b) => b.repos - a.repos || b.bytes - a.bytes).slice(0, 10)) {
    languages.push({ ...l, share: l.bytes / totalBytes, icon: await icon(l.name) });
  }
  const toolCount = new Map();
  for (const p of CONFIG.projects) for (const s of p.stack || []) toolCount.set(s, (toolCount.get(s) || 0) + 1);
  const tools = [];
  for (const [name, repos] of [...toolCount].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 18)) {
    tools.push({ name, repos, via: ["projects"], icon: await icon(name) });
  }
  const ai = [];
  for (const item of CONFIG.aiTools || []) {
    const name = typeof item === "string" ? item : item.name;
    ai.push({ name, repos: typeof item === "object" ? item.repos : undefined, icon: await icon(name) });
  }
  const site = [];
  for (const s of CONFIG.siteStack || []) site.push({ ...s, icon: await icon(s.name) });
  write("site/stack.json", {
    fetchedAt: iso,
    owner: OWNER,
    repos: Math.max(langSources.length, CONFIG.projects.length),
    languages,
    tools,
    ai,
    site,
    source: "GitHub languages API + project stacks",
  });

  const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
  const cal = gql(
    `{user(login:"${OWNER}"){followers{totalCount} contributionsCollection(from:"${YEAR}-01-01T00:00:00Z",to:"${iso}"){totalCommitContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`
  ).user;
  const days = cal.contributionsCollection.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .filter((d) => d.date <= TODAY)
    .map((d) => ({ date: d.date, count: d.contributionCount, level: LEVEL[d.contributionLevel] ?? 0 }));
  const allOwned = gh("--paginate", `users/${OWNER}/repos?per_page=100&type=owner`).filter((r) => !r.fork);
  const starRepos = allOwned.filter((r) => r.stargazers_count > 0).sort((a, b) => b.stargazers_count - a.stargazers_count);
  const ownStars = starRepos.reduce((s, r) => s + r.stargazers_count, 0);
  const snapshot = {
    account: OWNER,
    followers: cal.followers.totalCount,
    profile: `https://github.com/${OWNER}`,
    stars: {
      total: ownStars,
      own: ownStars,
      marketplace: 0,
      repositoryCount: allOwned.length,
      scope: "Public owned non-fork repositories",
      repositories: starRepos.map((r) => ({ name: r.full_name, url: r.html_url, stars: r.stargazers_count, extra: false })),
    },
    contributions: {
      from: `${YEAR}-01-01`,
      to: TODAY,
      year: YEAR,
      total: cal.contributionsCollection.contributionCalendar.totalContributions,
      commits: cal.contributionsCollection.totalCommitContributions,
      source: "GitHub GraphQL contributionCalendar",
      days,
    },
    sources: ["GitHub REST + GraphQL via gh"],
    fetchedAt: iso,
  };
  write("github-snapshot.json", snapshot);

  const months = [];
  for (let m = 0; m <= now.getUTCMonth(); m++) {
    const from = new Date(Date.UTC(YEAR, m, 1)).toISOString();
    const to = new Date(Math.min(Date.UTC(YEAR, m + 1, 1) - 1, now.getTime())).toISOString();
    const r = gql(
      `{user(login:"${OWNER}"){contributionsCollection(from:"${from}",to:"${to}"){commitContributionsByRepository(maxRepositories:5){repository{name owner{login}} contributions{totalCount}}}}}`
    ).user.contributionsCollection.commitContributionsByRepository;
    months.push({
      month: from.slice(0, 7),
      top: r.map((x) => ({ repo: x.repository.name, owner: x.repository.owner.login, commits: x.contributions.totalCount })),
    });
  }
  write("site/months.json", {
    from: snapshot.contributions.from,
    to: TODAY,
    fetchedAt: iso,
    scope: "GitHub-attributed public commit contributions per repository and month",
    months,
  });

  const LANG = {
    ts: "js",
    tsx: "js",
    js: "js",
    jsx: "js",
    mjs: "js",
    c: "c",
    h: "c",
    cpp: "c",
    dart: "c",
    rs: "c",
    go: "c",
    cs: "c",
    kt: "c",
    java: "c",
    rb: "ruby",
    py: "python",
  };
  const wallRepos = CONFIG.wallRepos?.length ? CONFIG.wallRepos : owned.slice(0, 5).map((r) => [r.full_name, 2]);
  const files = [...(CONFIG.wallExtraFiles || [])];
  for (const [full, n] of wallRepos) {
    const r = ghTry(`repos/${full}`);
    if (!r) continue;
    const tree = ghTry(`repos/${full}/git/trees/${r.default_branch}?recursive=1`)?.tree || [];
    const pick = tree
      .filter(
        (f) =>
          f.type === "blob" &&
          LANG[f.path.split(".").pop()?.toLowerCase()] &&
          f.size > 350 &&
          f.size < 14000 &&
          !/test|spec|mock|node_modules|dist|vendor|\.min\.|generated|lock/i.test(f.path)
      )
      .slice(0, n);
    for (const f of pick) {
      const text = ghRaw(`repos/${full}/git/blobs/${f.sha}`);
      const cleanLines = text
        .replace(/\r\n/g, "\n")
        .replace(/\t/g, "  ")
        .split("\n")
        .slice(0, 80)
        .map((l) => l.replace(/\s+$/, ""));
      if (cleanLines.filter(Boolean).length < 10) continue;
      files.push({
        repo: full.split("/")[1],
        path: f.path,
        sha: f.sha.slice(0, 7),
        lang: LANG[f.path.split(".").pop().toLowerCase()],
        firstLine: 1,
        url: `https://github.com/${full}/blob/${r.default_branch}/${f.path}`,
        lines: cleanLines,
      });
    }
  }
  const wallThemes = palettes.map((t) => ({
    name: slug(t.name),
    light: t.light,
    source: "built-in palette",
    accent: t.accent,
    bg: t.bg,
    fg: t.fg,
    selection: t.accent,
    selectionText: t.bg,
    kinds: t.kinds,
    cursorline: t.cursorline,
  }));
  if (files.length) {
    write("wall.json", { hasFace, files, themes: wallThemes });
    write("wall.txt", files.flatMap((f) => f.lines).filter(Boolean).join("\n"));
  }
} else {
  const wall = readJson("wall.json");
  wall.hasFace = hasFace;
  wall.themes = palettes.map((t) => ({
    name: slug(t.name),
    light: t.light,
    source: "built-in palette",
    accent: t.accent,
    bg: t.bg,
    fg: t.fg,
    selection: t.accent,
    selectionText: t.bg,
    kinds: t.kinds,
    cursorline: t.cursorline,
  }));
  write("wall.json", wall);
}

// ---------- 6. content.json & themes.json ----------
const aboutLines = [
  `# ${ID.name}`,
  "",
  CONFIG.about.bio,
  ...(CONFIG.about.extra ? ["", CONFIG.about.extra] : []),
  "",
  ...CONFIG.links.map((l) => `[${l.label}](${l.url})`),
];
const about = { repo: OWNER, lines: aboutLines };
const themeThumbs = Object.fromEntries(themes.map((t) => [t.slug, `assets/themes/${t.slug}.svg`]));
write("site/content.json", {
  owner: OWNER,
  ownerName: ID.name,
  initials: ID.initials || ID.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 3).toUpperCase(),
  fetchedAt: iso,
  about,
  projects,
  palettes,
  themeStats: {},
  themeThumbs,
  work: CONFIG.work || [],
  talks: CONFIG.talks || [],
  links: CONFIG.links || [],
  more: MORE,
});
write("themes.json", { source: "built-in palettes", snapshot: TODAY, themes });
console.log(`done (${FETCH_GH ? "online" : "offline"}): ${projects.length} projects, ${themes.length} themes`);
