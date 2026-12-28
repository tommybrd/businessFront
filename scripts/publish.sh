#!/bin/bash
# Publishes the current commit of `main`: pushes it to the code branch (flux-arcade) and copies the given files of dist/ to the
# public site (branch gh-pages, GitHub Pages), then waits for the deployment. Every module is requested with this publication's
# number (import map + script tag), so a visitor never gets a mix of old and new files (GitHub Pages caches files 10 minutes).
# Usage: scripts/publish.sh "message" file1.js file2.html ...
set -e
cd "$(dirname "$0")/.."
MSG="$1"; shift
WT="${PUBLISH_DIR:-${TMPDIR:-/tmp}/marketfront-gh-pages}"
git worktree prune
[ -e "$WT/.git" ] || { git fetch -q github gh-pages && git worktree add -q -B gh-pages "$WT" github/gh-pages; }
AE=$(git log -1 --format='%ae'); VER=$(git rev-parse --short HEAD)
git -C "$WT" fetch -q github gh-pages
# This copy only serves to publish: start from what is online, so that files swept away by the system (temporary folders) are never removed from the site.
git -C "$WT" reset -q --hard github/gh-pages
for f in "$@"; do cp "dist/$f" "$WT/$f"; done
cp dist/accueil.html "$WT/index.html"; mkdir -p "$WT/images"; cp dist/images/*.jpg "$WT/images/" # the home page; the game itself opens on hq.html
python3 - "$WT" "$VER" <<'PY'
import sys,re,glob,os,json
wt,ver=sys.argv[1:3]
mods=sorted(os.path.basename(f) for f in glob.glob(wt+'/*.js'))
for page in ('index.html','arcade.html','camping.html','hq.html','saas.html','tube.html','logi.html','bakery.html','hotel.html','gym.html','btp.html','reseau.html'):
    p=os.path.join(wt,page)
    if not os.path.exists(p): continue
    t=open(p,encoding='utf-8').read()
    t=re.sub(r'<script type="importmap">.*?</script>','<script type="importmap">'+json.dumps({"imports":{"three":"./vendor/three.module.js",**{'./'+m:'./'+m+'?v='+ver for m in mods}}})+'</script>',t,count=1,flags=re.S)
    t=re.sub(r'src="\./((?:arcade|camping|hq|saas|tube|logi|bakery|hotel|gym|btp|reseau)\.js)(?:\?v=\w+)?"',lambda m:'src="./'+m.group(1)+'?v='+ver+'"',t)
    open(p,'w',encoding='utf-8').write(t)
# The home page says when the site was last updated.
import datetime
d=datetime.date.today();p=os.path.join(wt,'index.html');t=open(p,encoding='utf-8').read()
mois='janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()
t,n=re.subn(r'<time data-maj datetime="[^"]*">[^<]*</time>',f'<time data-maj datetime="{d.isoformat()}">{"1er" if d.day==1 else d.day} {mois[d.month-1]} {d.year}</time>',t)
assert n==1,'date de mise à jour introuvable dans accueil.html'
open(p,'w',encoding='utf-8').write(t)
# Offline mode: the service worker of this publication, with its version and every file of the site (modules with their version).
tpl=open('dist/mf-sw.js',encoding='utf-8').read()
assets=['./']+sorted('./'+os.path.basename(f) for f in glob.glob(wt+'/*') if os.path.isfile(f) and f.endswith(('.html','.css','.png','.webmanifest')))
assets+=['./'+m+'?v='+ver for m in mods if m not in ('mf-sw.js','sw.js')]+sorted('./vendor/'+os.path.basename(f) for f in glob.glob(wt+'/vendor/*.js'))
open(os.path.join(wt,'mf-sw.js'),'w',encoding='utf-8').write(tpl.replace("'__VERSION__'",json.dumps(ver)).replace('__ASSETS__',json.dumps(assets)))
PY
git -C "$WT" add -A
GONE=$(git -C "$WT" diff --cached --name-only --diff-filter=D); [ -z "$GONE" ] || { echo "arrêt : ces fichiers disparaîtraient du site :"; echo "$GONE"; exit 1; }
git -C "$WT" -c user.name="Tommy Bourdin" -c user.email="$AE" commit -q -m "$MSG (site statique)" -m "Co-Authored-By: Claude <noreply@anthropic.com>" || echo "rien à publier sur gh-pages"
GIT_TERMINAL_PROMPT=0 git push github main:flux-arcade 2>&1 | tail -1
GIT_TERMINAL_PROMPT=0 git -C "$WT" push github gh-pages:gh-pages 2>&1 | tail -1
SHA=$(git -C "$WT" rev-parse --short HEAD)
for i in $(seq 1 30); do R=$(gh run list -R tommybrd/businessfront -b gh-pages -L 1 --json headSha,status,conclusion --jq '.[0] | select(.headSha|startswith("'$SHA'")) | .status+"/"+.conclusion'); case "$R" in completed/*) break;; esac; sleep 10; done
echo "déploiement: $R"
