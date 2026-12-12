import fs from 'node:fs';
import assert from 'node:assert/strict';
import {resolve,selection,nextSnapshot} from '../website/engine.mjs';
const data=JSON.parse(fs.readFileSync(new URL('../website/evidence.json',import.meta.url))),transitions=JSON.parse(fs.readFileSync(new URL('../results/transitions.json',import.meta.url))),byid=new Map(data.snapshots.map(s=>[s.id,s]));let verdicts=0,selections=0;
for(const s of data.snapshots)for(let q=0;q<8;q++){assert.equal(resolve(s.records,data.queries[q]).good,s.native_good[q]);verdicts++;}
for(const t of transitions){const before=byid.get(t.before_id),after=byid.get(t.after_id),bit=['api.app.example.test.','portal.app.example.test.','x.api.app.example.test.','*.app.example.test.'].indexOf(t.changed_owner);assert.equal(nextSnapshot(data,before,bit).id,after.id);for(const row of t.queries){assert.deepEqual(selection(before.records,after.records,t.changed_owner,row.query),row.selection);selections++;}}
console.log(JSON.stringify({passed:true,native_verdicts_matched:verdicts,complete_transition_selections:selections,comparators_per_selection:4}));
