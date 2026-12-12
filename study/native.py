"""Run the pinned native verifier on a private, authored zone and fixed query."""
import json,subprocess
from pathlib import Path
from model import ZONE,ADDRESS
ROOT=Path(__file__).resolve().parents[1]
BINARY=ROOT/'sources/groot-native/build/bin/groot'
def invoke(records,query,directory):
    directory=Path(directory);directory.mkdir(parents=True,exist_ok=False);zone=directory/'zone';zone.mkdir()
    lines=[f'{ZONE} 300 IN SOA ns.example.test. hostmaster.example.test. 1 3600 600 86400 300',f'{ZONE} 300 IN NS ns.example.test.','ns.example.test. 300 IN A 192.0.2.53']+[f'{name} 300 IN {kind} {value}' for name,(kind,value) in sorted(records.items())]
    (zone/'example.zone').write_text('\n'.join(lines)+'\n');(zone/'metadata.json').write_text(json.dumps({'TopNameServers':['ns.example.test.'],'ZoneFiles':[{'FileName':'example.zone','NameServer':'ns.example.test.','Origin':ZONE}]}))
    (directory/'jobs.json').write_text(json.dumps([{'Domain':query,'SubDomain':False,'Properties':[{'PropertyName':'ResponseValue','Types':['A'],'Value':[ADDRESS]}]}]))
    command=[str(BINARY),str(zone),'--jobs='+str(directory/'jobs.json'),'--output='+str(directory/'output.json')]
    result=subprocess.run(command,cwd=directory,text=True,capture_output=True,timeout=10);(directory/'stdout.txt').write_text(result.stdout);(directory/'stderr.txt').write_text(result.stderr);assert result.returncode==0,(query,result.returncode,result.stdout,result.stderr);assert (directory/'output.json').exists(),(query,result.stdout,result.stderr)
    violations=json.loads((directory/'output.json').read_text());assert isinstance(violations,list);assert all(v.get('Property')=='Response Value' for v in violations),violations
    return {'good':not bool(violations),'violations':violations,'returncode':result.returncode,'stdout':result.stdout,'stderr':result.stderr}
