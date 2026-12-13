#!/usr/bin/env python3
"""The full backup of this repository as ONE ZIP (the teacher, 2026-12-13: 「你要不要做一個備份？我真的很怕這一份資料
不見」, then 「你再做一份，然後一樣是放在 GitHub 好了。然後寫個備份兩個字」).

    python3 tools/make_backup.py <dir outside the repo>             the ZIP, checked
    python3 tools/make_backup.py <dir outside the repo> --release   ... and the GitHub Release 「備份 <date>」 with it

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

--release puts it on GitHub with `gh api` (REST; gh's other commands are refused in this environment): a draft Release
on a NEW tag backup-<date> (backup-<date>-2, -3 ... when that day has one already; an old backup is never replaced) at
HEAD, which must already be on GitHub; the ZIP is uploaded as backup-tucheng-english-day-<date>.zip (GitHub renames a
non-ASCII asset name; the label carries the Chinese name), downloaded again and compared by SHA-256; only then is the
Release published, named 「備份 <date>（運動會英語日 英語闖關）」, and the public download is compared once more. A tag
does not start the Pages workflow (it runs on branch pushes only). If anything fails, the draft is deleted again.
"""
import datetime, hashlib, io, json, os, re, shutil, subprocess, sys, tarfile, tempfile, time, urllib.parse, urllib.request, zipfile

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


def gh(*args, data=None):
    r = subprocess.run(["gh", "api", *args], capture_output=True, input=data)
    return r.returncode, r.stdout, r.stderr.decode(errors="replace")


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
  4. GitHub 上的備份：https://github.com/{repo}/releases（標題是「備份」加日期，下載裡面的 ZIP）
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


def release(b, date):
    rc, out, err = gh("repos/%s/commits/%s" % (b["repo"], b["head"]), "--jq", ".sha")
    if rc or out.decode().strip() != b["head"]:
        sys.exit("HEAD %s is not on GitHub yet: push it first.\n%s" % (b["short"], err))
    rc, out, err = gh("--paginate", "repos/%s/releases?per_page=100" % b["repo"], "--jq", ".[].tag_name")
    if rc:
        sys.exit("Cannot list the releases:\n" + err)
    taken = set(out.decode().split())
    rc, out, err = gh("--paginate", "repos/%s/tags?per_page=100" % b["repo"], "--jq", ".[].name")
    taken |= set(out.decode().split())
    k, tag = 1, "backup-" + date
    while tag in taken:
        k += 1
        tag = "backup-%s-%d" % (date, k)
    nth = "" if k == 1 else "（第 %d 份）" % k
    asset = "backup-tucheng-english-day-%s%s.zip" % (date, "" if k == 1 else "-%d" % k)
    label = "土城英語日-完整備份-%s%s.zip" % (date, "" if k == 1 else "-%d" % k)   # the name of the ZIP itself
    mb = "%.1f" % (b["size"] / 1e6)
    body = """**土城國小 運動會英語日（英語闖關）的完整備份**　製作時間：{date}（版本 {short}）

下載下面的 **{label}**（約 {mb} MB），裡面有：
- 整個遊戲（english-quest 資料夾）：首頁、六關、終點登機門、開場動畫、教師手冊、闖關小卡、練習本……以及全部的圖、字型和六種聲音的所有音檔。
- 修改紀錄-git.bundle：完整的修改紀錄（{commits} 次修改），給技術人員還原整個儲存庫用。
- 請先讀我.txt：怎麼用、怎麼還原。

**沒有網路時直接玩：** 解壓縮 → 打開 english-quest 資料夾 → 在 index.html 上按右鍵 →「開啟檔案」→ 選 Chrome 或 Edge。

**不包含教室版（無須連線版）：** 這個儲存庫是公開的，教室版只放教室電腦和隨身碟。

歐力的每一句都是學校 ElevenLabs 帳號產生的 AI 語音（不是真人錄音）。下面兩個「Source code」是 GitHub 自動附上的同一版檔案（沒有修改紀錄）。

SHA-256：`{sha}`
""".format(date=date, short=b["short"], label=label, mb=mb, commits=b["commits"], sha=b["sha"])
    name = "備份 %s%s（運動會英語日 英語闖關）" % (date, nth)
    rc, out, err = gh("-X", "POST", "repos/%s/releases" % b["repo"], "-f", "tag_name=" + tag, "-f",
                      "target_commitish=" + b["head"], "-f", "name=" + name, "-f", "body=" + body, "-F", "draft=true",
                      "-F", "prerelease=false")
    if rc:
        sys.exit("Cannot create the release:\n" + err)
    rel = json.loads(out)
    rid = rel["id"]

    def give_up(why):
        gh("-X", "DELETE", "repos/%s/releases/%d" % (b["repo"], rid))
        sys.exit(why + "\n(the draft release was deleted again; nothing is on GitHub)")

    with open(b["zip"], "rb") as f:
        data = f.read()
    up = "https://uploads.github.com/repos/%s/releases/%d/assets?name=%s&label=%s" % (
        b["repo"], rid, urllib.parse.quote(asset), urllib.parse.quote(label))
    rc, out, err = gh("-X", "POST", up, "-H", "Content-Type: application/zip", "--input", "-", data=data)
    if rc:
        give_up("The upload failed:\n" + err)
    a = json.loads(out)
    if a.get("state") != "uploaded" or a.get("size") != b["size"]:
        give_up("The upload is not whole: %s" % {k: a.get(k) for k in ("state", "size", "name")})
    rc, out, err = gh("-H", "Accept: application/octet-stream", "repos/%s/releases/assets/%d" % (b["repo"], a["id"]))
    if rc or hashlib.sha256(out).hexdigest() != b["sha"]:
        give_up("The uploaded file read back is not the same (SHA-256).\n" + err)
    rc, out, err = gh("-X", "PATCH", "repos/%s/releases/%d" % (b["repo"], rid), "-F", "draft=false",
                      "-f", "make_latest=true")
    if rc:
        give_up("Cannot publish the release:\n" + err)
    rel = json.loads(out)
    public = "https://github.com/%s/releases/download/%s/%s" % (b["repo"], tag, a["name"])
    got = None
    for wait in (0, 5, 15, 30):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(public, timeout=120) as r:
                got = hashlib.sha256(r.read()).hexdigest()
            break
        except Exception as e:  # a new release can take a moment to be served
            got = "error: %s" % e
    print("release: %s\n  name : %s\n  tag  : %s at %s\n  asset: %s (label %s), %d bytes\n  public download %s: %s" % (
        rel["html_url"], name, tag, b["short"], a["name"], label, b["size"], public,
        "same SHA-256" if got == b["sha"] else "NOT CHECKED (%s)" % got))
    if got != b["sha"]:
        sys.exit(1)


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
    if "--release" in sys.argv:
        release(b, date)


if __name__ == "__main__":
    main()
