#!/bin/bash
# Publishes the current commit of `main`: pushes it to the code branch (flux-arcade), rebuilds the whole public site from dist/ (branch gh-pages,
# GitHub Pages) and waits for the deployment.
# Every publication puts its modules in a folder of its own (m-<commit>/), so that neither a visitor, nor the separate thread, nor the offline
# copy can mix two versions. The previous folder stays online for the pages still open; the older ones are removed.
# Usage: scripts/publish.sh "message"            BUILD=<folder> scripts/publish.sh   builds the site there and publishes nothing (tests)
set -e
cd "$(dirname "$0")/.."
MSG="$1"; WT="${BUILD:-${PUBLISH_DIR:-$HOME/claude/.atelier-v2/gh-pages}}"; VER=$(git rev-parse --short HEAD)
if [ -z "$BUILD" ]; then
  [ -n "$MSG" ] || { echo "arrêt : il manque le message"; exit 1; }
  [ "$(git branch --show-current)" = main ] || { echo "arrêt : ce n'est pas la branche main"; exit 1; }
  [ -z "$(git status --short dist)" ] || { echo "arrêt : dist/ n'est pas enregistré"; exit 1; }
  git fetch -q github gh-pages
  [ -e "$WT/.git" ] || { git worktree prune; mkdir -p "$(dirname "$WT")"; git worktree add -q --detach "$WT" github/gh-pages; }
  # This copy only serves to publish: start from what is online.
  git -C "$WT" reset -q --hard github/gh-pages
else mkdir -p "$WT"; fi
python3 - "$WT" "$VER" <<'PY'
import sys,re,glob,os,shutil,json,subprocess,datetime
wt,ver=sys.argv[1:3];m='m-'+ver;J=os.path.join;name=os.path.basename;rd=lambda f:open(f,encoding='utf-8').read()
def wr(f,t):
    with open(f,'w',encoding='utf-8') as o:o.write(t)
age=lambda f:int(subprocess.run(['git','-C',wt,'log','-1','--format=%ct','--',f],capture_output=True,text=True).stdout.strip() or 0)
olds=sorted((o for o in glob.glob(J(wt,'m-*')) if name(o)!=m),key=age)
# Version 1 kept its modules at the root and the trial of version 2 in v2/: they stay one publication more, for the pages still open.
if olds:
    for f in glob.glob(J(wt,'*.js')):
        if name(f)!='mf-sw.js': os.remove(f)
    for f in glob.glob(J(wt,'v2','m-*'))+[J(wt,'vendor')]: shutil.rmtree(f,ignore_errors=True)
for o in olds[:-1]: shutil.rmtree(o)
dst=J(wt,m);shutil.rmtree(dst,ignore_errors=True);shutil.copytree('dist/vendor',J(dst,'vendor'))
for f in glob.glob('dist/*.js'):
    if name(f)!='mf-sw.js': shutil.copy(f,dst)
shutil.copy('dist/icon-180.png',wt);os.makedirs(J(wt,'images'),exist_ok=True)
for f in glob.glob('dist/images/*.jpg'): shutil.copy(f,J(wt,'images'))
pages=[];os.makedirs(J(wt,'v2'),exist_ok=True)
to=lambda p:f'<!doctype html><html lang="fr"><meta charset="utf-8"><title>BusinessFront</title><meta name="robots" content="noindex"><script>location.replace("../{p}"+location.search+location.hash)</script><noscript><meta http-equiv="refresh" content="0;url=../{p}"></noscript><a href="../{p}">Ouvrir BusinessFront</a></html>\n'
for f in sorted(glob.glob('dist/*.html')):
    n=name(f);t=rd(f)
    if n=='accueil.html': # the home page (index.html too): it says when the site was last updated
        d=datetime.date.today();mois='janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()
        t,c=re.subn(r'<time data-maj datetime="[^"]*">[^<]*</time>',f'<time data-maj datetime="{d.isoformat()}">{"1er" if d.day==1 else d.day} {mois[d.month-1]} {d.year}</time>',t)
        assert c==1,'date de mise à jour introuvable dans accueil.html'
        wr(J(wt,'index.html'),t);wr(J(wt,n),t);pages+=['index.html',n];continue
    t,a=re.subn(r'<script type="importmap">.*?</script>','<script type="importmap">'+json.dumps({"imports":{"three":f"./{m}/vendor/three.module.js"}})+'</script>',t,count=1,flags=re.S)
    t,b=re.subn(r'<script type="module" src="\./(\w+\.js)">',lambda q:f'<script type="module" src="./{m}/{q.group(1)}">',t)
    assert a==1 and b==1,n
    wr(J(wt,n),t);pages.append(n);wr(J(wt,'v2',n),to(n))
wr(J(wt,'v2','index.html'),to('hq.html'))
# Offline mode: the service worker of this publication, with its version and every file the site needs.
assets=['./']+['./'+p for p in pages]+['./icon-180.png']+sorted('./'+os.path.relpath(f,wt) for f in glob.glob(J(dst,'**','*.js'),recursive=True))
wr(J(wt,'mf-sw.js'),rd('dist/mf-sw.js').replace("'__VERSION__'",json.dumps(ver)).replace('__ASSETS__',json.dumps(assets)))
for a in assets[1:]: assert os.path.isfile(J(wt,a)),a
PY
[ -z "$BUILD" ] || { echo "site construit dans $WT, rien n'est publié"; exit 0; }
AE=$(git log -1 --format='%ae'); git -C "$WT" add -A
# Only former modules may leave the site.
GONE=$(git -C "$WT" diff --cached --no-renames --name-only --diff-filter=D | grep -Ev '^(m-[0-9a-f]+/|v2/m-|vendor/|[a-z-]+\.js$)' || true); [ -z "$GONE" ] || { echo "arrêt : ces fichiers disparaîtraient du site :"; echo "$GONE"; exit 1; }
git -C "$WT" -c user.name="Tommy Bourdin" -c user.email="$AE" commit -q -m "$MSG (site statique)" -m "Co-Authored-By: Claude <noreply@anthropic.com>" || echo "rien à publier sur gh-pages"
GIT_TERMINAL_PROMPT=0 git push github main:flux-arcade 2>&1 | tail -1
GIT_TERMINAL_PROMPT=0 git -C "$WT" push github HEAD:gh-pages 2>&1 | tail -1
SHA=$(git -C "$WT" rev-parse HEAD)
[ "$(git ls-remote github refs/heads/gh-pages | cut -f1)" = "$SHA" ] || { echo "arrêt : le site n'a pas été envoyé"; exit 1; }
for i in $(seq 1 30); do R=$(gh run list -R tommybrd/businessfront -b gh-pages -L 3 --json headSha,status,conclusion --jq '.[] | select(.headSha=="'$SHA'") | .status+"/"+.conclusion' | head -1); case "$R" in completed/*) break;; esac; sleep 10; done
echo "déploiement: $R"
