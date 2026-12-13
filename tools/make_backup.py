#!/usr/bin/env python3
"""The full backup of this repository as ONE ZIP (the teacher, 2026-12-13: 「你要不要做一個備份？我真的很怕這一份資料
不見」, then 「你再做一份，然後一樣是放在 GitHub 好了。然後寫個備份兩個字」).

    python3 tools/make_backup.py <dir outside the repo>         the ZIP, checked
    python3 tools/make_backup.py <dir outside the repo> --tag   ... and the tag 「備份-<date>」 on GitHub at HEAD

The ZIP 土城英語日-完整備份-<date>.zip has one folder of the same name, holding
  * every file of HEAD, byte for byte (the commit, not the working tree: the working tree must be clean);
  * 修改紀錄-git.bundle: the whole history, this branch and every other branch on GitHub except gh-pages (the Pages
    workflow makes that one from this branch), so `git clone 修改紀錄-git.bundle <dir>` gives the repository back;
  * 請先讀我.txt: what is inside, how to play it from the disk, how to restore it (UTF-8 with a BOM and CRLF line ends,
    so that every Notepad shows the Chinese).
It NEVER holds the classroom edition: the repository is public, and those files go only on USB sticks and classroom
computers. Every entry carries the commit's time, so one commit always gives the same files.

Before the script ends the ZIP is checked: exactly the files of HEAD plus those two, each with the blob id git has for
it, every CRC right; the bundle verifies; a clone of it checks out this branch at HEAD, has the other branches and the
same number of commits, and passes `git fsck --full`.

--tag marks HEAD on GitHub as the backup: an annotated tag 「備份-<date>」 (「備份-<date>-2」, -3 ... when that day has one
already; a tag is never moved or replaced), pushed and read back with `git ls-remote`. GitHub shows it in the repository's
tag list and gives its files as one ZIP (archive/refs/tags/備份-<date>.zip, the files without the history: the history is
the repository itself). A Release with the ZIP attached cannot be made from this environment (2026-12-13: "Creating,
editing, or deleting releases is not permitted for this session type", HTTP 403); the full ZIP stays with the teacher
(her computer, a USB stick, her own Google Drive). A tag does not start the Pages workflow (it runs on branch pushes).
"""
import datetime, hashlib, io, os, re, shutil, subprocess, sys, tarfile, tempfile, urllib.parse, zipfile

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MAIN_URL = "https://imacipadtw-lang.github.io/123456/english-quest/"   # the two addresses of english-quest/js/links.js
BACKUP_URL = "https://claude.ai/artifact/EGDBXGnMnVbkMtdUMgWxjn"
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


def readme_text(info):
    lines = """土城國小 運動會英語日（英語闖關）— 完整備份
製作時間：{date}（GitHub 版本 {short}）

一、這個備份裡有什麼
  ・english-quest 資料夾：整個遊戲——首頁、六關、終點登機門、開場動畫、教師手冊（guide.html）、
    闖關小卡、關主一頁卡、練習本、網址總表、來源與授權，以及全部的圖、字型和六種聲音的所有音檔。
  ・english-quest/downloads：題庫 Word 檔、複習句子清單和 MP3。
  ・tools、deploy：檢查程式和發布方式（給技術人員）。
  ・picture-books、kansai-2027：同一個 GitHub 儲存庫裡的其他作品，一起備份。
  ・{bundle}：完整的修改紀錄（{commits} 次修改，每一次改了什麼、為什麼改），給技術人員還原用。
  ・不包含「教室版（無須連線版）」檔案：那是另一個 ZIP，只放教室電腦和隨身碟，不要放到網路上。

二、沒有網路時，直接用這份備份玩
  1. 把這個 ZIP 解壓縮（按右鍵 →「解壓縮全部」）。
  2. 打開資料夾 english-quest，在 index.html 上按右鍵 →「開啟檔案」→ 選 Chrome 或 Edge。
  3. 從電腦裡的檔案打開，不需要網路；首頁的「📥 離線版」按鈕在這裡不用按。

三、萬一線上的資料不見了（給技術人員或 Claude）
  用「{bundle}」還原整個 GitHub 儲存庫：
      git clone {bundle} tucheng-english-day
  裡面的分支：{branches}。
  推到新的 GitHub 儲存庫，再到 Settings → Pages 開啟網站（說明在 english-quest/README.md 和 deploy/publish-claude.md）。

四、目前資料存放的地方
  1. GitHub 原始碼：https://github.com/{repo}（分支 {branch}）
  2. 主網址（GitHub Pages）：{main}
  3. 備用網址（claude.ai）：{backup}
  4. GitHub 上的備份：https://github.com/{repo}/tags（名字是「備份」加日期，每一個都能按「zip」下載）
  5. 這份備份：建議再放三個地方——老師的電腦、隨身碟、Google 雲端硬碟。

五、聲音與版權
  ・歐力說的每一句，都是用學校的 ElevenLabs 帳號產生的 AI 語音（不是真人錄音）。
  ・程式、圖、音效都是為這個活動自己做的；字型 Fredoka 是 SIL Open Font License。
    詳見 english-quest/credits.html。
""".format(**info)
    return "﻿" + lines.replace("\n", "\r\n")


def make(out_dir, date):
    if git("status", "--porcelain", "--untracked-files=no"):
        sys.exit("The working tree has changes that are not committed: commit them first (the backup is of HEAD).")
    loose = git("status", "--porcelain").splitlines()
    if loose:
        print("note: %d files are not in git and so not in the backup, e.g. %s" % (len(loose), loose[0][3:]))
    head = git("rev-parse", "HEAD")
    short = head[:7]
    branch = git("rev-parse", "--abbrev-ref", "HEAD")
    if branch == "HEAD":
        sys.exit("HEAD is not on a branch.")
    url = git("remote", "get-url", "origin")
    m = re.search(r"([^/:]+)/([^/]+?)(?:\.git)?$", url)
    repo = "%s/%s" % (m.group(1), m.group(2)) if m else "imacipadtw-lang/123456"
    others = []
    for line in git("for-each-ref", "refs/remotes/origin", "--format=%(refname) %(symref)").splitlines():
        ref, *sym = line.split()
        name = ref[len("refs/remotes/origin/"):]
        if sym or name in ("HEAD", "gh-pages", branch):
            continue
        others.append((ref, name))
    stamp = int(git("show", "-s", "--format=%ct", "HEAD"))
    when = datetime.datetime.fromtimestamp(stamp, TAIPEI).timetuple()[:6]

    os.makedirs(out_dir, exist_ok=True)
    folder = "土城英語日-完整備份-%s" % date
    zpath = os.path.join(out_dir, folder + ".zip")
    tmp = tempfile.mkdtemp(prefix="backup-", dir=out_dir)
    try:
        # the history: a bare repository with exactly the branches to keep, HEAD on this branch
        bare = os.path.join(tmp, "history.git")
        git("init", "-q", "--bare", bare)
        specs = ["%s:refs/heads/%s" % (head, branch)] + ["%s:refs/heads/%s" % (ref, name) for ref, name in others]
        git("fetch", "-q", ROOT, *specs, cwd=bare)
        git("symbolic-ref", "HEAD", "refs/heads/" + branch, cwd=bare)
        bpath = os.path.join(tmp, "history.bundle")
        git("bundle", "create", "-q", bpath, "--all", cwd=bare)
        commits = int(git("rev-list", "--count", "--all", cwd=bare))
        info = dict(date=date, short=short, bundle=BUNDLE, commits=commits, repo=repo, branch=branch, main=MAIN_URL,
                    backup=BACKUP_URL,
                    branches="、".join(["%s（目前的版本）" % branch] + ["%s（舊的工作分支）" % n for _, n in others]))

        # the files of HEAD, straight from git
        tar = tarfile.open(fileobj=io.BytesIO(git("archive", "--format=tar", "HEAD", binary=True)))
        if os.path.exists(zpath):
            os.remove(zpath)
        with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
            def put(name, data, mode=0o644):
                zi = zipfile.ZipInfo(folder + "/" + name, date_time=when)
                zi.external_attr = (0o100000 | mode) << 16
                zi.compress_type = zipfile.ZIP_STORED if os.path.splitext(name)[1].lower() in STORED else zipfile.ZIP_DEFLATED
                z.writestr(zi, data)
            n = 0
            for member in tar:
                if member.isdir() or member.name == "pax_global_header":
                    continue
                if not member.isfile():
                    sys.exit("Not a plain file in HEAD (a link?): " + member.name)
                put(member.name, tar.extractfile(member).read(), 0o755 if member.mode & 0o111 else 0o644)
                n += 1
            with open(bpath, "rb") as f:
                put(BUNDLE, f.read())
            put(README, readme_text(info).encode("utf-8"))
        check(zpath, folder, head, branch, others, commits, tmp)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return dict(zip=zpath, folder=folder, head=head, short=short, branch=branch, repo=repo, files=n, commits=commits,
                size=os.path.getsize(zpath), sha=sha256(zpath))


def check(zpath, folder, head, branch, others, commits, tmp):
    want = {}
    for line in git("ls-tree", "-r", "-z", "HEAD").split("\0"):
        if line:
            meta, path = line.split("\t", 1)
            want[folder + "/" + path] = meta.split()[2]
    with zipfile.ZipFile(zpath) as z:
        bad = z.testzip()
        if bad:
            sys.exit("CHECK FAILED: bad CRC in " + bad)
        names = z.namelist()
        if len(names) != len(set(names)):
            sys.exit("CHECK FAILED: a name is in the ZIP twice")
        extra = set(names) - set(want) - {folder + "/" + BUNDLE, folder + "/" + README}
        missing = set(want) - set(names)
        if extra or missing:
            sys.exit("CHECK FAILED: not in HEAD %s / missing %s" % (sorted(extra)[:5], sorted(missing)[:5]))
        for name, blob in want.items():
            data = z.read(name)
            if hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest() != blob:
                sys.exit("CHECK FAILED: %s differs from HEAD" % name)
        bundle = os.path.join(tmp, "check.bundle")
        with open(bundle, "wb") as f:
            f.write(z.read(folder + "/" + BUNDLE))
        text = z.read(folder + "/" + README).decode("utf-8")
        if not text.startswith("﻿") or head[:7] not in text:
            sys.exit("CHECK FAILED: " + README)
    r = subprocess.run(["git", "bundle", "verify", bundle], cwd=ROOT, capture_output=True)   # needs a repository
    if r.returncode:
        sys.exit("CHECK FAILED: git bundle verify\n" + r.stderr.decode(errors="replace"))
    clone = os.path.join(tmp, "clone")
    git("clone", "-q", bundle, clone, cwd=tmp)
    if git("rev-parse", "HEAD", cwd=clone) != head or git("rev-parse", "--abbrev-ref", "HEAD", cwd=clone) != branch:
        sys.exit("CHECK FAILED: the clone of the bundle is not %s at %s" % (branch, head[:7]))
    for _, name in others:
        if git("rev-parse", "-q", "--verify", "refs/remotes/origin/" + name, cwd=clone, check=False) != \
                git("rev-parse", "refs/remotes/origin/" + name):
            sys.exit("CHECK FAILED: branch %s in the clone" % name)
    if int(git("rev-list", "--count", "--all", cwd=clone)) != commits:
        sys.exit("CHECK FAILED: number of commits in the clone")
    r = subprocess.run(["git", "fsck", "--full", "--no-progress"], cwd=clone, capture_output=True)
    if r.returncode or re.search(rb"^(error|missing|broken)", r.stdout + r.stderr, re.M):
        sys.exit("CHECK FAILED: git fsck\n" + (r.stdout + r.stderr).decode(errors="replace"))
    print("checked: %d files = HEAD %s, every CRC right; the bundle verifies, its clone is %s at HEAD "
          "with %d commits and passes git fsck" % (len(want), head[:7], branch, commits))


def tag(b, date):
    remote = git("ls-remote", "origin", "refs/heads/" + b["branch"]).split()
    if not remote or remote[0] != b["head"]:
        sys.exit("HEAD %s is not on GitHub yet (or GitHub cannot be reached): push it first." % b["short"])
    taken = set(git("tag", "--list").split())
    for line in git("ls-remote", "--tags", "origin").splitlines():
        taken.add(line.split("refs/tags/", 1)[1].replace("^{}", ""))
    k, name = 1, "備份-" + date
    while name in taken:
        k += 1
        name = "備份-%s-%d" % (date, k)
    msg = ("備份 %s：土城國小 運動會英語日（英語闖關）\n\n"
           "這個標籤是 %s 那一天整個儲存庫的樣子（版本 %s，%d 個檔案，%d 次修改），不會再改變。\n"
           "下載：在 GitHub 的標籤列表按「zip」，解壓縮後打開 english-quest/index.html（Chrome 或 Edge）。\n"
           "教室版（無須連線版）不在這裡：這個儲存庫是公開的。") % (date, date, b["short"], b["files"], b["commits"])
    git("tag", "-a", name, "-m", msg, b["head"])
    r = subprocess.run(["git", "push", "origin", "refs/tags/%s:refs/tags/%s" % (name, name)], cwd=ROOT, capture_output=True)
    if r.returncode:
        git("tag", "-d", name)
        sys.exit("The tag could not be pushed (nothing is on GitHub):\n" + r.stderr.decode(errors="replace"))
    peeled = git("ls-remote", "origin", "refs/tags/%s^{}" % name).split()
    if not peeled or peeled[0] != b["head"]:
        sys.exit("CHECK FAILED: GitHub does not show the tag %s at %s" % (name, b["short"]))
    q = urllib.parse.quote(name)
    print("tag: %s at %s, on GitHub (read back)\n  https://github.com/%s/tree/%s\n  ZIP of its files: "
          "https://github.com/%s/archive/refs/tags/%s.zip\n  all backups: https://github.com/%s/tags" % (
              name, b["short"], b["repo"], q, b["repo"], q, b["repo"]))
    return name


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(args) != 1:
        sys.exit(__doc__)
    out = os.path.abspath(args[0])
    if out == ROOT or out.startswith(ROOT + os.sep):
        sys.exit("Write the backup OUTSIDE the repository (it holds the repository).")
    date = datetime.datetime.now(TAIPEI).strftime("%Y-%m-%d")
    subprocess.run(["git", "fetch", "-q", "origin"], cwd=ROOT)   # the newest list of branches (offline: what is known)
    b = make(out, date)
    print("backup: %s\n  %d files of %s (%s) + %s (%d commits) + %s\n  %d bytes, SHA-256 %s" % (
        b["zip"], b["files"], b["short"], b["branch"], BUNDLE, b["commits"], README, b["size"], b["sha"]))
    if "--tag" in sys.argv:
        tag(b, date)


if __name__ == "__main__":
    main()
