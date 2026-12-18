# Backup copy on claude.ai (備用網址)

Every screen has two addresses (see `english-quest/js/links.js`):

- **Main — GitHub Pages:** https://imacipadtw-lang.github.io/123456/english-quest/ (published automatically by `.github/workflows/pages.yml` on every push, to the `gh-pages` branch)
- **Backup — claude.ai Artifact:** https://claude.ai/artifact/EGDBXGnMnVbkMtdUMgWxjn (`#gate-1` … `#gate-6`, `#final`, `#opening`)

To update the backup, a Claude session publishes `deploy/claude-launch.html` with the Artifact tool to the URL above, with
`root: "english-quest"` and `files` = every tracked file under `english-quest/` except `index.html` (the launcher replaces it),
`README.md`, `sw.js`, `js/offline.js` (the list of the main site's 📥 離線版 button — only `index.html` and `sw.js` use it),
`app.webmanifest` and `assets/img/tucheng-emblem-512.png` (its ② 放到桌面 — only `index.html` uses them) and
`apps-script/` (list them with `python3 deploy/claude_files.py`). The backup has no microphone, camera, print or offline
(the claude.ai frame does not allow them), so teachers press ✓/Enter after a child speaks.

One version of the artifact holds at most 512 files (the page counts as one), so `README.md` and `sw.js` are not
published there. After the second 2026-11-21 publish (the nine-unit question bank and the 3D Ollie) the backup holds
about 390 files: `node tools/prune_audio.js --apply` removed the ElevenLabs clips no screen says any more, and they were
passed as `null` in the `files` map. Before adding many new files, run that tool again and remove what it lists.

Only Bella's clips are published file by file. The five other voices (Liam under `assets/audio/m/`; Jessica, Chris, Matilda and
Brian under `assets/audio/v/`, since 2026-12-04) would pass the 512-file limit, so for the backup their clips travel inside two
packed lists: `python3 tools/pack_voice.py --packed <scratchpad>/voice-m.js --packed-x <scratchpad>/voice-x.js`, then
`python3 deploy/claude_files.py --packed-m <scratchpad>/voice-m.js --packed-x <scratchpad>/voice-x.js` prints the `files` map
(202 files on 2026-12-04; `downloads/` is left out) with `assets/audio/voice-m.js` and `assets/audio/voice-x.js` pointing at the packed files. The words the toys say when tapped (62 clips under `assets/audio/toy/`, since
2026-12-04) travel the same way: add `--packed-toy <scratchpad>/toy-voice.js` to both commands, so `assets/audio/toy-voice.js` points at
the packed file (`toy-words.js` goes up for `credits.html`; `toy-words.json` and `assets/audio/toy/` do not). Never publish
`assets/audio/m/…`, `assets/audio/v/…`, `assets/audio/toy/…`, or the `.json` manifests of those voices there. Files removed since the last publish go in as
`null` (the 203 Wikimedia recordings with `credits.js` / `credits.json` on 2026-12-04; one publish sends at most 255 files). The launcher
`deploy/claude-launch.html` shows the same one-screen home as `index.html`: the six gates round the 3D campus. Publish only what changed since the last publish
(`git diff --name-only <last published commit> HEAD -- english-quest`); if another session published in between, list
the published files first (`action: "list", scope: "files"`) and compare their hashes with that session's commit.

Since 2026-12-08 the change list is worked out by a script and the state of the backup is written down in the repository:
`deploy/published.json` holds the commit the backup was last published from, the date, the number of files and the hashes of the
three packed lists as the backup holds them. After the commit that is to go up:

    python3 tools/pack_voice.py --packed <A> --packed-x <B> --packed-toy <C>
    python3 deploy/claude_changes.py --packed-m <A> --packed-x <B> --packed-toy <C> --out <map.json>
    (publish deploy/claude-launch.html with root "english-quest" and the files map of <map.json>)
    python3 deploy/claude_changes.py --packed-m <A> --packed-x <B> --packed-toy <C> --done

The second command prints what will be sent (new, changed, removed as `null`) and how many files the new version will hold;
`--done` writes the new state into `deploy/published.json` — commit it. The script stops when `english-quest/` has changes that
are not committed, because the record names a commit. If the record is ever in doubt, list the published files
(`action: "list", scope: "files"`) and compare their hashes with the commit it names.

2026-12-08, from commit 400a610 (no repeated questions, the six-minute clock, 🦉, the one-page 📋 list, one press of DONE): the
publish sent 107 files (64 new — 63 of Bella's clips and `js/fx.js` — 32 changed, 11 removed as `null`) and the backup now holds
258 files with the page; the listing afterwards showed the three packed lists and eighteen other files with the hashes of that
commit. `tools/pack_voice.py` always rewrites the lists inside the checkout it runs in, so while tests are playing from the main
checkout, make the packed lists in a second one (`git worktree add --detach <dir> HEAD`, run the tool there): the result is the same.
