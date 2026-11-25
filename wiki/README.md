# Wiki content for GitHub

Markdown in this folder is meant to be copied into **GitHub Wiki** (Wiki tab → New page / Edit).

## Page titles on GitHub

Use these **Title** values so `[[...]]` links work:

| File in repo | GitHub page **Title** |
|--------------|------------------------|
| `Home.md` | `Home` |
| `Home-ru.md` | `Home-ru` |
| `Getting-Started.md` | `Getting-Started` |
| `Getting-Started-ru.md` | `Getting-Started-ru` |
| `Configuration.md` | `Configuration` |
| `Configuration-ru.md` | `Configuration-ru` |
| `How-Comparison-Works.md` | `How-Comparison-Works` |
| `How-Comparison-Works-ru.md` | `How-Comparison-Works-ru` |
| `Windows-Portable.md` | `Windows-Portable` |
| `Windows-Portable-ru.md` | `Windows-Portable-ru` |
| `API-Reference.md` | `API-Reference` |
| `API-Reference-ru.md` | `API-Reference-ru` |
| `Troubleshooting.md` | `Troubleshooting` |
| `Troubleshooting-ru.md` | `Troubleshooting-ru` |

## Quick paste (macOS)

```bash
pbcopy < wiki/Home.md          # then paste into GitHub Home page
pbcopy < wiki/Home-ru.md
# …repeat for each file
```

## Git clone wiki (optional)

```bash
git clone https://github.com/<owner>/webdelta.wiki.git
# copy *.md from wiki/ into the clone, commit, push
```