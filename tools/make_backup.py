#!/usr/bin/env python3
"""The backup of this repository as ONE ZIP (the teacher, 2026-12-13: 「你要不要做一個備份？我真的很怕這一份資料不見」,
then 「你再做一份，然後一樣是放在 GitHub 好了。然後寫個備份兩個字」).

    python3 tools/make_backup.py <dir outside the repo>   the FULL backup 土城英語日-完整備份-<date>.zip, checked
    python3 tools/make_backup.py --in-repo                the copy ON GITHUB: 備份/土城英語日-備份-<date>.zip and
                                                          備份/README.md, checked (then commit and push them)

The full backup has one folder of its own name, holding
  * every file of HEAD, byte for byte (the commit, not the working tree: its tracked files must have no changes), but not
    the folder 備份/ (the older copies: they are in the history);
  * 修改紀錄-git.bundle: the whole history, this branch and every other branch on GitHub except gh-pages (the Pages
    workflow makes that one from this branch), so `git clone 修改紀錄-git.bundle <dir>` gives the repository back;
  * 請先讀我.txt: what is inside, how to play it from the disk, how to restore it (UTF-8 with a BOM and CRLF line ends,
    so that every Notepad shows the Chinese).
The copy on GitHub is the same without the bundle (the history is the repository itself), about 16 MB; GitHub shows the
folder 「備份」 on the repository's front page. It is the one way this environment can put a backup on GitHub: a Release
(HTTP 403 "Creating, editing, or deleting releases is not permitted for this session type") and a tag (git push: HTTP 403)
were both refused on 2026-12-13 — do not try other ways. Every copy in 備份/ stays in the history for ever (about 16 MB
each): make one only when the teacher asks for a backup on GitHub.
Neither ever holds the classroom edition: the repository is public, and those files go only on USB sticks and classroom
computers. Every entry carries the commit's time, so one commit always gives the same ZIP.

Before the script ends the ZIP is checked: exactly the files of HEAD (but 備份/) plus 請先讀我.txt (and the bundle), each
with the blob id git has for it, every CRC right; the bundle verifies; a clone of it checks out this branch at HEAD, has
the other branches and the same number of commits, and passes `git fsck --full`.
"""
import datetime, hashlib, io, os, re, shutil, subprocess, sys, tarfile, tempfile, urllib.parse, zipfile

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MAIN_URL = "https://imacipadtw-lang.github.io/123456/english-quest/"   # the two addresses of english-quest/js/links.js
BACKUP_URL = "https://claude.ai/artifact/EGDBXGnMnVbkMtdUMgWxjn"
SHELF = "備份"                                                         # the folder of the copies on GitHub
BUNDLE, README = "修改紀錄-git.bundle", "請先讀我.txt"
STORED = {".mp3", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".zip", ".docx", ".woff", ".woff2", ".bundle"}
TAIPEI = datetime.timezone(datetime.timedelta(hours=8))


def git(*args, cwd=ROOT, binary=False, check=True):
    r = subprocess.run(["git", *args], cwd=cwd, capture_output=True)
    if check and r.returncode:
        sys.exit("git %s failed:\n%s" % (" ".join(args), r.stderr.decode(errors="replace")))
    return r.stdout if binary else r.stdout.decode().strip()


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def readme_text(info, history):
    have = ("  ・{bundle}：完整的修改紀錄（{commits} 次修改，每一次改了什麼、為什麼改），給技術人員還原用。\n" if history else
            "  ・修改紀錄不在這個 ZIP 裡：它就在 GitHub 儲存庫本身（{commits} 次修改），也在老師保存的「完整備份」ZIP 裡。\n")
    restore = ("""  用「{bundle}」還原整個 GitHub 儲存庫：
      git clone {bundle} tucheng-english-day
  裡面的分支：{branches}。
""" if history else """  這個 ZIP 有那一天的所有檔案；含修改紀錄的還原方法寫在「完整備份」ZIP 的「請先讀我.txt」。
""")
    text = ("""土城國小 運動會英語日（英語闖關）— {title}
製作時間：{date}（GitHub 版本 {short}）

一、這個備份裡有什麼
  ・english-quest 資料夾：整個遊戲——首頁、六關、終點登機門、開場動畫、教師手冊（guide.html）、
    闖關小卡、關主一頁卡、練習本、網址總表、來源與授權，以及全部的圖、字型和六種聲音的所有音檔。
  ・english-quest/downloads：題庫 Word 檔、複習句子清單和 MP3。
  ・tools、deploy：檢查程式和發布方式（給技術人員）。
  ・picture-books、kansai-2027：同一個 GitHub 儲存庫裡的其他作品，一起備份。
""" + have + """  ・不包含「教室版（無須連線版）」檔案：那是另一個 ZIP，只放教室電腦和隨身碟，不要放到網路上。

二、沒有網路時，直接用這份備份玩
  1. 把這個 ZIP 解壓縮（按右鍵 →「解壓縮全部」）。
  2. 打開資料夾 english-quest，在 index.html 上按右鍵 →「開啟檔案」→ 選 Chrome 或 Edge。
  3. 從電腦裡的檔案打開，不需要網路；首頁的「📥 離線版」按鈕在這裡不用按。

三、萬一線上的資料不見了（給技術人員或 Claude）
""" + restore + """  推到新的 GitHub 儲存庫，再到 Settings → Pages 開啟網站（說明在 english-quest/README.md 和 deploy/publish-claude.md）。

四、目前資料存放的地方
  1. GitHub 原始碼：https://github.com/{repo}（分支 {branch}）
  2. 主網址（GitHub Pages）：{main}
  3. 備用網址（claude.ai）：{backup}
  4. GitHub 上的備份：https://github.com/{repo} 首頁的「{shelf}」資料夾（每一份是那一天所有檔案的 ZIP）
  5. 完整備份（含修改紀錄）：建議放三個地方——老師的電腦、隨身碟、Google 雲端硬碟。

五、聲音與版權
  ・歐力說的每一句，都是用學校的 ElevenLabs 帳號產生的 AI 語音（不是真人錄音）。
  ・程式、圖、音效都是為這個活動自己做的；字型 Fredoka 是 SIL Open Font License。
    詳見 english-quest/credits.html。
""").format(**info)
    return "﻿" + text.replace("\n", "\r\n")


def head_files():
    """path -> (blob id, mode) of every file of HEAD but the shelf of older copies"""
    out = {}
    for line in git("ls-tree", "-r", "-z", "HEAD").split("\0"):
        if line:
            meta, path = line.split("\t", 1)
            mode, kind, blob = meta.split()
            if path.startswith(SHELF + "/"):
                continue
            if mode not in ("100644", "100755"):
                sys.exit("Not a plain file in HEAD (a link?): " + path)
            out[path] = (blob, mode)
    return out


def make(out_dir, date, history):
    if git("status", "--porcelain", "--untracked-files=no"):
        sys.exit("The working tree has changes that are not committed: commit them first (the backup is of HEAD).")
    head = git("rev-parse", "HEAD")
    short = head[:7]
    branch = git("rev-parse", "--abbrev-ref", "HEAD")
    if branch == "HEAD":
        sys.exit("HEAD is not on a branch.")
    url = git("remote", "get-url", "origin")
    m = re.search(r"github\.com[/:]([^/]+)/([^/]+?)(?:\.git)?$", url)
    repo = "%s/%s" % (m.group(1), m.group(2)) if m else "imacipadtw-lang/123456"
    others = []
    for line in git("for-each-ref", "refs/remotes/origin", "--format=%(refname) %(symref)").splitlines():
        ref, *sym = line.split()
        name = ref[len("refs/remotes/origin/"):]
        if sym or name in ("HEAD", "gh-pages", branch):
            continue
        others.append((ref, name))
    when = datetime.datetime.fromtimestamp(int(git("show", "-s", "--format=%ct", "HEAD")), TAIPEI).timetuple()[:6]
    files = head_files()

    os.makedirs(out_dir, exist_ok=True)
    folder = ("土城英語日-完整備份-%s" if history else "土城英語日-備份-%s") % date
    zpath = os.path.join(out_dir, folder + ".zip")
    tmp = tempfile.mkdtemp(prefix="backup-")
    try:
        commits = int(git("rev-list", "--count", "HEAD", *[ref for ref, _ in others]))
        bpath = None
        if history:
            # a bare repository with exactly the branches to keep, HEAD on this branch
            bare = os.path.join(tmp, "history.git")
            git("init", "-q", "--bare", bare)
            specs = ["%s:refs/heads/%s" % (head, branch)] + ["%s:refs/heads/%s" % (ref, name) for ref, name in others]
            git("fetch", "-q", ROOT, *specs, cwd=bare)
            git("symbolic-ref", "HEAD", "refs/heads/" + branch, cwd=bare)
            bpath = os.path.join(tmp, "history.bundle")
            git("bundle", "create", "-q", bpath, "--all", cwd=bare)
            commits = int(git("rev-list", "--count", "--all", cwd=bare))
        info = dict(title="完整備份" if history else "備份（GitHub 上的一份）", date=date, short=short, bundle=BUNDLE,
                    commits=commits, repo=repo, branch=branch, main=MAIN_URL, backup=BACKUP_URL, shelf=SHELF,
                    branches="、".join(["%s（目前的版本）" % branch] + ["%s（舊的工作分支）" % n for _, n in others]))
        tar = tarfile.open(fileobj=io.BytesIO(git("archive", "--format=tar", "HEAD", binary=True)))
        if os.path.exists(zpath):
            os.remove(zpath)
        with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
            def put(name, data, mode=0o644):
                zi = zipfile.ZipInfo(folder + "/" + name, date_time=when)
                zi.external_attr = (0o100000 | mode) << 16
                zi.compress_type = zipfile.ZIP_STORED if os.path.splitext(name)[1].lower() in STORED else zipfile.ZIP_DEFLATED
                z.writestr(zi, data)
            for member in tar:
                if member.name in files:
                    put(member.name, tar.extractfile(member).read(), 0o755 if files[member.name][1] == "100755" else 0o644)
            if bpath:
                with open(bpath, "rb") as f:
                    put(BUNDLE, f.read())
            put(README, readme_text(info, history).encode("utf-8"))
        check(zpath, folder, files, head, branch, others, commits, history, tmp)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return dict(zip=zpath, folder=folder, head=head, short=short, branch=branch, repo=repo, files=len(files),
                commits=commits, size=os.path.getsize(zpath), sha=sha256(zpath))


def check(zpath, folder, files, head, branch, others, commits, history, tmp):
    want = {folder + "/" + p: blob for p, (blob, _) in files.items()}
    extra_ok = {folder + "/" + README} | ({folder + "/" + BUNDLE} if history else set())
    with zipfile.ZipFile(zpath) as z:
        bad = z.testzip()
        if bad:
            sys.exit("CHECK FAILED: bad CRC in " + bad)
        names = z.namelist()
        if len(names) != len(set(names)):
            sys.exit("CHECK FAILED: a name is in the ZIP twice")
        extra, missing = set(names) - set(want) - extra_ok, (set(want) | extra_ok) - set(names)
        if extra or missing:
            sys.exit("CHECK FAILED: not in HEAD %s / missing %s" % (sorted(extra)[:5], sorted(missing)[:5]))
        for name, blob in want.items():
            data = z.read(name)
            if hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest() != blob:
                sys.exit("CHECK FAILED: %s differs from HEAD" % name)
        text = z.read(folder + "/" + README).decode("utf-8")
        if not text.startswith("﻿") or head[:7] not in text:
            sys.exit("CHECK FAILED: " + README)
        if history:
            bundle = os.path.join(tmp, "check.bundle")
            with open(bundle, "wb") as f:
                f.write(z.read(folder + "/" + BUNDLE))
    if not history:
        print("checked: %d files = HEAD %s (but %s/), every CRC right" % (len(want), head[:7], SHELF))
        return
    r = subprocess.run(["git", "bundle", "verify", bundle], cwd=ROOT, capture_output=True)   # needs a repository
    if r.returncode:
        sys.exit("CHECK FAILED: git bundle verify\n" + r.stderr.decode(errors="replace"))
    clone = os.path.join(tmp, "clone")
    git("clone", "-q", bundle, clone, cwd=tmp)
    if git("rev-parse", "HEAD", cwd=clone) != head or git("rev-parse", "--abbrev-ref", "HEAD", cwd=clone) != branch:
        sys.exit("CHECK FAILED: the clone of the bundle is not %s at %s" % (branch, head[:7]))
    for ref, name in others:
        if git("rev-parse", "-q", "--verify", "refs/remotes/origin/" + name, cwd=clone, check=False) != git("rev-parse", ref):
            sys.exit("CHECK FAILED: branch %s in the clone" % name)
    if int(git("rev-list", "--count", "--all", cwd=clone)) != commits:
        sys.exit("CHECK FAILED: number of commits in the clone")
    r = subprocess.run(["git", "fsck", "--full", "--no-progress"], cwd=clone, capture_output=True)
    if r.returncode or re.search(rb"^(error|missing|broken)", r.stdout + r.stderr, re.M):
        sys.exit("CHECK FAILED: git fsck\n" + (r.stdout + r.stderr).decode(errors="replace"))
    print("checked: %d files = HEAD %s (but %s/), every CRC right; the bundle verifies, its clone is %s at HEAD with %d "
          "commits and passes git fsck" % (len(want), head[:7], SHELF, branch, commits))


def shelf_readme(shelf):
    rows = []
    for name in sorted(os.listdir(shelf), reverse=True):
        m = re.match(r"土城英語日-備份-(\d{4}-\d\d-\d\d)\.zip$", name)
        if m:
            with zipfile.ZipFile(os.path.join(shelf, name)) as z:
                ver = re.search(r"GitHub 版本 ([0-9a-f]{7})", z.read(name[:-4] + "/" + README).decode("utf-8"))
            rows.append("| [%s](%s) | %s | %s | %.1f MB |" % (name, urllib.parse.quote(name), m.group(1), ver.group(1) if ver else "?",
                                                           os.path.getsize(os.path.join(shelf, name)) / 1e6))
    return """# 備份

這個資料夾放的是整個儲存庫的備份：每一份是那一天所有檔案的 ZIP，之後不會再改變。

| 檔案 | 日期 | 版本 | 大小 |
|---|---|---|---|
%s

- **下載：** 點檔名，再按「View raw」（或右上角的下載鍵）。
- **沒有網路時直接玩：** 解壓縮 → 打開 english-quest 資料夾 → 在 index.html 上按右鍵 →「開啟檔案」→ Chrome 或 Edge。
- 這裡的 ZIP 不含修改紀錄（修改紀錄就在這個儲存庫裡）；含修改紀錄的「完整備份」ZIP 放在老師的電腦、隨身碟和雲端硬碟。
- 教室版（無須連線版）不放在這裡：這個儲存庫是公開的，教室版只放教室電腦和隨身碟。
- 製作方式：`python3 tools/make_backup.py --in-repo`（說明在那個檔案的開頭）。
""" % "\n".join(rows)


def main():
    in_repo = "--in-repo" in sys.argv
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(args) != (0 if in_repo else 1):
        sys.exit(__doc__)
    date = datetime.datetime.now(TAIPEI).strftime("%Y-%m-%d")
    subprocess.run(["git", "fetch", "-q", "origin"], cwd=ROOT)   # the newest list of branches (offline: what is known)
    if in_repo:
        shelf = os.path.join(ROOT, SHELF)
        if os.path.exists(os.path.join(shelf, "土城英語日-備份-%s.zip" % date)):
            sys.exit("%s/ already has the copy of %s (a copy is never replaced)." % (SHELF, date))
        b = make(shelf, date, history=False)
        with open(os.path.join(shelf, "README.md"), "w", encoding="utf-8", newline="\n") as f:
            f.write(shelf_readme(shelf))
        print("copy on GitHub: %s\n  %d files of %s, %d bytes, SHA-256 %s\n  now: git add %s && git commit, and push" % (
            os.path.relpath(b["zip"], ROOT), b["files"], b["short"], b["size"], b["sha"], SHELF))
        return
    out = os.path.abspath(args[0])
    if out == ROOT or out.startswith(ROOT + os.sep):
        sys.exit("Write the full backup OUTSIDE the repository (it holds the repository).")
    b = make(out, date, history=True)
    print("backup: %s\n  %d files of %s (%s) + %s (%d commits) + %s\n  %d bytes, SHA-256 %s" % (
        b["zip"], b["files"], b["short"], b["branch"], BUNDLE, b["commits"], README, b["size"], b["sha"]))


if __name__ == "__main__":
    main()
