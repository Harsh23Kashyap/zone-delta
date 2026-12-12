"""Check complete public projection against first native records and frozen inputs."""
import hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];data=json.loads((ROOT/'website/evidence.json').read_text());snapshots=json.loads((ROOT/'data/snapshots.json').read_text());native=[json.loads(x) for x in (ROOT/'results/first-native.jsonl').read_text().splitlines()];lookup={(r['snapshot_id'],r['query_index']):r['native']['good'] for r in native}
for s in snapshots:s['native_good']=[lookup[(s['id'],q)] for q in range(8)]
assert snapshots==data['snapshots'];assert data['queries']==json.loads((ROOT/'data/queries.json').read_text());assert data['summary']==json.loads((ROOT/'results/summary.json').read_text());assert data['native_source_sha256']==hashlib.sha256((ROOT/'results/first-native.jsonl').read_bytes()).hexdigest();assert {p.name for p in (ROOT/'website').iterdir()}=={'index.html','style.css','app.js','engine.mjs','evidence.json'}
print('All256publicsnapshots/2048nativeverdicts and aggregate/sourcehash match first outputs; runtime allowlist exact.')
