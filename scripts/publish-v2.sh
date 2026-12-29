#!/bin/bash
# Publishes the current commit of the branch `v2` next to version 1, which it never touches: https://tommybrd.github.io/businessFront/v2/
# Every publication puts its modules in a folder of its own (v2/m-<commit>/), so that neither a visitor nor the separate thread can mix two versions
# (a worker does not read the import map). The previous folder is kept for the pages still open; the older ones are removed.
# Usage: scripts/publish-v2.sh "message"
set -e
cd "$(dirname "$0")/.."
MSG="$1"; WT="$HOME/claude/.atelier-v2/gh-pages"; VER=$(git rev-parse --short HEAD); AE=$(git log -1 --format='%ae')
[ -z "$(git status --short dist)" ] || { echo "arrêt : dist/ n'est pas enregistré"; exit 1; }
[ "$(git branch --show-current)" = v2 ] || { echo "arrêt : ce n'est pas la branche v2"; exit 1; }
git fetch -q github gh-pages
[ -e "$WT/.git" ] || { mkdir -p "$(dirname "$WT")"; git worktree add -q --detach "$WT" github/gh-pages; }
git -C "$WT" reset -q --hard github/gh-pages
python3 - "$WT" "$VER" <<'PY'
import sys,re,glob,os,shutil,json,subprocess
wt,ver=sys.argv[1:3];d=os.path.join(wt,'v2');m='m-'+ver;os.makedirs(d,exist_ok=True)
olds=sorted((o for o in glob.glob(d+'/m-*') if os.path.basename(o)!=m),key=lambda o:int(subprocess.run(['git','-C',wt,'log','-1','--format=%ct','--',o],capture_output=True,text=True).stdout.strip() or 0))
for o in olds[:-1]: shutil.rmtree(o)
dst=os.path.join(d,m);shutil.rmtree(dst,ignore_errors=True);os.makedirs(dst+'/vendor')
for f in glob.glob('dist/*.js'):
    if os.path.basename(f)!='mf-sw.js': shutil.copy(f,dst)
for f in glob.glob('dist/vendor/*'): shutil.copy(f,dst+'/vendor')
shutil.copy('dist/icon-180.png',d)
for f in glob.glob('dist/*.html'):
    n=os.path.basename(f)
    if n=='accueil.html': continue
    t=open(f,encoding='utf-8').read()
    t,a=re.subn(r'<script type="importmap">.*?</script>','<script type="importmap">'+json.dumps({"imports":{"three":f"./{m}/vendor/three.module.js"}})+'</script>',t,count=1,flags=re.S)
    t,b=re.subn(r'<script type="module" src="\./(\w+\.js)">',lambda q:f'<script type="module" src="./{m}/{q.group(1)}">',t)
    # Offline mode belongs to version 1 until version 2 takes its place.
    t=t.replace("navigator.serviceWorker.register('./mf-sw.js').catch(()=>{})","0")
    assert a==1 and b==1,n
    open(os.path.join(d,n),'w',encoding='utf-8').write(t)
open(os.path.join(d,'index.html'),'w',encoding='utf-8').write('<!doctype html><meta charset="utf-8"><title>BusinessFront v2</title><meta http-equiv="refresh" content="0;url=./hq.html"><a href="./hq.html">Ouvrir la v2</a>')
PY
git -C "$WT" add -A v2
OUT=$(git -C "$WT" status --short | grep -v ' v2/' || true); [ -z "$OUT" ] || { echo "arrêt : autre chose que v2/ changerait :"; echo "$OUT"; exit 1; }
git -C "$WT" -c user.name="Tommy Bourdin" -c user.email="$AE" commit -q -m "v2 : $MSG" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" || echo "rien de nouveau"
GIT_TERMINAL_PROMPT=0 git push github v2:v2 2>&1 | tail -1
GIT_TERMINAL_PROMPT=0 git -C "$WT" push github HEAD:gh-pages 2>&1 | tail -1
SHA=$(git -C "$WT" rev-parse HEAD)
for i in $(seq 1 30); do R=$(gh run list -R tommybrd/businessfront -b gh-pages -L 3 --json headSha,status,conclusion --jq '.[] | select(.headSha=="'$SHA'") | .status+"/"+.conclusion' | head -1); case "$R" in completed/*) break;; esac; sleep 10; done
echo "déploiement: $R"
