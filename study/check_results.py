"""Independent restricted DNS resolver and selector/census verifier. No study imports."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];ZONE='example.test.';IP='192.0.2.10'
def suffixes(n):
    labels=n.strip('.').split('.');out=[]
    while len(labels)>=2:out.append('.'.join(labels)+'.');labels=labels[1:]
    return out

def existence(records):
    answer={ZONE,'ns.example.test.'}
    for owner in records:
        for s in suffixes(owner):answer.add(s)
    return answer

def lookup(records,start):
    known=existence(records);visited=[];current=start
    while True:
        assert current not in visited;visited.append(current)
        if current in records:
            typ,rdata=records[current]
            if typ=='CNAME':current=rdata;continue
            return rdata==IP,visited
        if current in known:return False,visited
        options=[s for s in known if current.endswith('.'+s)]
        encloser=max(options,key=lambda s:len(s.split('.')));record=records.get('*.'+encloser)
        return bool(record and record==['A',IP]),visited

def main():
    snapshots=json.loads((ROOT/'data/snapshots.json').read_text());queries=json.loads((ROOT/'data/queries.json').read_text());assert len(snapshots)==256 and len(queries)==8
    native=[json.loads(x) for x in (ROOT/'results/first-native.jsonl').read_text().splitlines()];assert len(native)==2048;byid={s['id']:s for s in snapshots};outcomes={};dependencies={}
    for r in native:
        records=byid[r['snapshot_id']]['records'];expected,path=lookup(records,r['query']);assert expected==r['native']['good']==r['reference']['good'];assert r['native']['returncode']==0;assert r['native']['good']==(len(r['native']['violations'])==0);assert all(v.get('Property')=='Response Value' for v in r['native']['violations'])
        key=(r['snapshot_id'],r['query_index']);assert key not in outcomes;outcomes[key]=expected;deps=set()
        for n in path:
            deps.add('record:'+n)
            for suffix in suffixes(n):deps.add('exists:'+suffix);deps.add('record:*.'+suffix)
        assert deps==set(r['reference']['dependencies']);dependencies[key]=deps
    details=json.loads((ROOT/'results/transitions.json').read_text());summary=json.loads((ROOT/'results/summary.json').read_text());assert len(details)==1024
    totals={p:{'selected':0,'skipped':0,'stale_reuse':0,'false_clear':0,'stale_alarm':0} for p in ['full','exact_owner','reverse_cname','certificate']};changed_count=0;certkeys=0;deltakeys=0;seen=set()
    for change in details:
        before=byid[change['before_id']];after=byid[change['after_id']];a=before['records'];b=after['records'];owner=change['changed_owner'];assert (before['id'],owner) not in seen;seen.add((before['id'],owner));assert before['aliases']==after['aliases'];assert sum(x!=y for x,y in zip(before['bits'],after['bits']))==1
        delta={'record:'+n for n in set(a)|set(b) if a.get(n)!=b.get(n)}|{'exists:'+n for n in existence(a)^existence(b)};reverse={owner}
        while True:
            additions={n for records in [a,b] for n,v in records.items() if v[0]=='CNAME' and v[1] in reverse};new=reverse|additions
            if new==reverse:break
            reverse=new
        for qi,q in enumerate(queries):
            row=change['queries'][qi];assert row['query']==q;old=outcomes[(before['id'],qi)];new=outcomes[(after['id'],qi)];assert row['old_good']==old and row['new_good']==new and row['changed']==(old!=new);changed_count+=old!=new;deps=dependencies[(before['id'],qi)];expected={'full':True,'exact_owner':q==owner,'reverse_cname':q in reverse,'certificate':bool(deps&delta)}
            assert row['selection']['changed_keys']==sorted(delta);assert row['selection']['intersecting_keys']==sorted(deps&delta);certkeys+=len(deps);deltakeys+=len(delta)
            for policy,selected in expected.items():
                assert row['selection'][policy]==selected;t=totals[policy];t['selected']+=selected;t['skipped']+=not selected;t['stale_reuse']+=(old!=new and not selected);t['false_clear']+=(old and not new and not selected);t['stale_alarm']+=(not old and new and not selected)
    assert len(seen)==1024;assert totals==summary['selectors'];assert summary['changed_status']==changed_count and summary['unchanged_status']==8192-changed_count;assert summary['bookkeeping']=={'certificate_keys':certkeys,'changed_keys':deltakeys}
    print('Independent resolver matches2048native outcomes; all1024transitions/8192selections/directionalstale counts and bookkeeping verified without primary imports.')
if __name__=='__main__':main()
