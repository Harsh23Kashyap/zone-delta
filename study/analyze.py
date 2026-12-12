"""Score frozen transition selectors against native per-query snapshot outcomes."""
import json
from pathlib import Path
from model import OWNERS,QUERIES,select
ROOT=Path(__file__).resolve().parents[1]
def main():
    out=ROOT/'results/summary.json'
    if out.exists():raise SystemExit('Refusing to overwrite first summary')
    snapshots=json.loads((ROOT/'data/snapshots.json').read_text());rows=[json.loads(x) for x in (ROOT/'results/first-native.jsonl').read_text().splitlines()];assert len(rows)==2048
    outcomes={(r['snapshot_id'],r['query_index']):r['native']['good'] for r in rows};assert len(outcomes)==2048;states={(tuple(s['aliases']),tuple(s['bits'])):s for s in snapshots};result={'snapshots':256,'native_jobs':2048,'transitions':1024,'transition_query_opportunities':8192,'changed_status':0,'unchanged_status':0,'selectors':{p:{'selected':0,'skipped':0,'stale_reuse':0,'false_clear':0,'stale_alarm':0} for p in ['full','exact_owner','reverse_cname','certificate']},'bookkeeping':{'certificate_keys':0,'changed_keys':0}};details=[]
    for before in snapshots:
        for bit,owner in enumerate(OWNERS):
            bits=before['bits'].copy();bits[bit]=not bits[bit];after=states[(tuple(before['aliases']),tuple(bits))];queries=[]
            for qi,query in enumerate(QUERIES):
                old=outcomes[(before['id'],qi)];new=outcomes[(after['id'],qi)];selection=select(before['records'],after['records'],owner,query);changed=old!=new;result['changed_status']+=changed;result['unchanged_status']+=not changed;result['bookkeeping']['certificate_keys']+=len(selection['old_dependencies']);result['bookkeeping']['changed_keys']+=len(selection['changed_keys'])
                for policy in result['selectors']:
                    selected=selection[policy];p=result['selectors'][policy];p['selected']+=selected;p['skipped']+=not selected;p['stale_reuse']+=changed and not selected;p['false_clear']+=old and not new and not selected;p['stale_alarm']+=not old and new and not selected
                queries.append({'query':query,'old_good':old,'new_good':new,'changed':changed,'selection':selection})
            details.append({'id':f'change-{len(details):04d}','before_id':before['id'],'after_id':after['id'],'changed_owner':owner,'queries':queries})
    (ROOT/'results/transitions.json').write_text(json.dumps(details,separators=(',',':'))+'\n');out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
if __name__=='__main__':main()
