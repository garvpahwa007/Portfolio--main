# Garv Pahwa — Developer Portfolio (`garvpahwa.dev`)

Interactive terminal & Neovim-inspired portfolio for **Garv Pahwa** — Computer Science student at **DIT University (Dehradun)** building closed-loop defensive security systems, privacy-first applications, C & Python tooling, and CAD/robotics prototypes.

Built with **vanilla ES modules, HTML5 Canvas, and CSS custom properties** (zero runtime npm dependencies).

---

## Architecture

- **`/` (`index.html`, `glimpse.js`, `glimpse.css`)** — Full-viewport syntax-colored Wall of Code generated from real repository source files (`wall.json`), featuring an autonomous ghost Neovim cursor, visitor live typing, floating `:theme` colorscheme picker, and dive transition.
- **`/site/` (`site/index.html`, `site/editor.js`, `site/terminal.js`, `site/wheel.js`, `site/blueprint.js`, `site/archive.js`)** — Split-pane interactive editor with a 3D cylindrical project wheel, animated terminal playback, CAD `GP` contribution blueprint, screenshot viewer + lightbox, tech stack gauges, 8 synchronized color schemes, `:command` bar, `Space` X-ray mode, and worm easter egg.
- **`portfolio.config.json` + `scripts/build-data.mjs`** — Single source of truth for identity, bio, projects, work log, links, and code-wall repositories.

---

## Running Locally

```bash
python3 serve.py 8767
```

Open `http://localhost:8767/` for the landing canvas or `http://localhost:8767/site/` for the inner editor.

---

## Updating Content & Live GitHub Data

1. Edit `portfolio.config.json` (and place any new project screenshots or SVG diagrams in `site/shots/`).
2. Rebuild static data:

```bash
# Offline rebuild (uses baked GitHub stats):
node scripts/build-data.mjs

# Online rebuild (refreshes GitHub contributions, commits, languages & code wall via `gh` CLI):
node scripts/build-data.mjs --fetch-github
```

---

## Keyboard Shortcuts (`/site/`)

| Key | Action |
| :--- | :--- |
| `↑` / `↓` or `j` / `k` | Navigate the 3D project wheel |
| `←` / `→` or `h` / `l` | Cycle project screenshots |
| `Enter` | Open fullscreen screenshot lightbox |
| `:` | Open Vim command line (`:colorscheme sora`, `:q`, `:help`) |
| `/` | Search across open buffer |
| `Hold Space` | Toggle DOM layout X-ray overlay |

---

## License

MIT
