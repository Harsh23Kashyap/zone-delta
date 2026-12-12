"""Collect the complete native census, preserving every first result."""
import argparse,json,time,traceback
from pathlib import Path
from native import ROOT,invoke
from model import QUERIES,resolve

def main():
    p=argparse.ArgumentParser();p.add_argument('--name',required=True);a=p.parse_args();dest=ROOT/'sources'/a.name;out=ROOT/'results'/f'{a.name}.jsonl'
    if dest.exists() or out.exists():raise SystemExit('Refusing to overwrite existing run')
    dest.mkdir();snapshots=json.loads((ROOT/'data/snapshots.json').read_text());start=time.monotonic();count=0
    with out.open('x') as stream:
        for snapshot in snapshots:
            for index,query in enumerate(QUERIES):
                try:
                    actual=invoke(snapshot['records'],query,dest/f'{snapshot["id"]}-{index}');reference=resolve(snapshot['records'],query)
                    row={'snapshot_id':snapshot['id'],'query_index':index,'query':query,'native':actual,'reference':reference};stream.write(json.dumps(row,sort_keys=True)+'\n');stream.flush();count+=1
                    assert actual['good']==reference['good'],(snapshot['id'],query,actual,reference)
                except Exception:
                    (ROOT/'results'/f'{a.name}-failure.txt').write_text(traceback.format_exc());raise
            if count%128==0:print(count,'/2048 native jobs complete',flush=True)
    assert count==2048
    print('Terminal complete:',count,'native jobs;',round(time.monotonic()-start,3),'seconds',flush=True)
if __name__=='__main__':main()
