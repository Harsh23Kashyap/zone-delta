import json
from pathlib import Path
from model import resolve,ADDRESS
from native import invoke,ROOT
controls=[('exact',{'api.app.example.test.':['A',ADDRESS]},'api.app.example.test.',True),('wildcard',{'*.app.example.test.':['A',ADDRESS]},'api.app.example.test.',True),('empty_nonterminal',{'*.app.example.test.':['A',ADDRESS],'x.api.app.example.test.':['A',ADDRESS]},'api.app.example.test.',False),('cname',{'front.example.test.':['CNAME','api.app.example.test.'],'api.app.example.test.':['A',ADDRESS]},'front.example.test.',True),('missing',{},'api.app.example.test.',False)]
rows=[]
for name,records,query,expected in controls:
    oracle=resolve(records,query);native=invoke(records,query,ROOT/'sources/controls'/name);assert oracle['good']==native['good']==expected,(name,oracle,native);rows.append({'name':name,'expected':expected,'native':native,'reference':oracle})
(ROOT/'environment/CONTROLS.json').write_text(json.dumps(rows,indent=2)+'\n');print('Five native/reference controls pass, including empty-nonterminal wildcard suppression.')
