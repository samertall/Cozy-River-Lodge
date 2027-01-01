from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess, json, re, hashlib, time

root = Path('public')
versions = json.loads(re.search(r'const V=(.*?),f=window', (root/'index.html').read_text())[1])
photos = set(re.findall("'(\\d\\d|toilet|terrace)'", (root/'main.js').read_text().split('const PHOTOS=')[1].split('function size(')[0]))
paths = [*versions, *sorted('photos/'+x+'.webp' for x in photos), *('lib/'+x+'.js' for x in ['three.core','three.module','BufferGeometryUtils','SkeletonUtils','GLTFLoader'])]
def download(name):
    p = root / name
    p.parent.mkdir(exist_ok=True, parents=True)
    for n in range(4):
        if not p.exists():
            url = 'https://cozy-river-lodge.pages.dev/'+name
            if n%2 and name in versions:
                url += '?v='+versions[name]
            ret = subprocess.run(['curl','-fsSL','--max-time','90',url,'-o',str(p)])
            if ret.returncode:
                p.unlink(missing_ok=True)
                time.sleep(n+1)
                continue
        data = p.read_bytes()
        if data and not data.lstrip().startswith(b'<') and hashlib.sha1(data).hexdigest().startswith(versions.get(name,'')):
            return True
        p.unlink()
        time.sleep(n+1)
    print('Failed:',name,flush=True)
    return False

with ThreadPoolExecutor(12) as pool:
    ok = list(pool.map(download, paths))
print(sum(ok), 'of',len(paths),'assets ready')
if not all(ok): raise SystemExit(1)
