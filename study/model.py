"""Restricted authoritative A/CNAME/wildcard model and dependency certificates."""
import itertools
ZONE='example.test.'
QUERIES=[x+'.example.test.' for x in ['front','mobile','api.app','portal.app','x.api.app','other.app','y.api.app','app']]
ALIASES=['front.example.test.','mobile.example.test.']
OWNERS=[x+'.example.test.' for x in ['api.app','portal.app','x.api.app','*.app']]
ADDRESS='192.0.2.10'
def snapshots():
    result=[]
    for aliases in itertools.product(range(4),repeat=2):
        for bits in itertools.product([False,True],repeat=4):
            records={}
            for name,choice in zip(ALIASES,aliases):
                if choice==1:records[name]=['A',ADDRESS]
                elif choice in [2,3]:records[name]=['CNAME',OWNERS[choice-2]]
            for name,enabled in zip(OWNERS,bits):
                if enabled:records[name]=['A',ADDRESS]
            result.append({'id':f'snapshot-{len(result):03d}','aliases':list(aliases),'bits':list(bits),'records':records})
    return result

def ancestors(name):
    parts=name.rstrip('.').split('.');z=ZONE.rstrip('.').split('.')
    return ['.'.join(parts[i:])+'.' for i in range(len(parts)-len(z)+1)] if name.endswith(ZONE) else []
def nodes(records):
    values={ZONE,'ns.example.test.'}
    for name in records:values.update(ancestors(name))
    return values

def resolve(records,query):
    present=nodes(records);seen=set();trace=[];dependencies=set();current=query
    while current not in seen:
        seen.add(current);line={'query':current};parents=ancestors(current)
        for p in parents:
            dependencies.add('exists:'+p);dependencies.add('record:*.'+p)
        dependencies.add('record:'+current)
        if current in records:
            kind,value=records[current];line.update(match='exact',owner=current,type=kind,value=value);trace.append(line)
            if kind=='A':return {'answer':value,'good':value==ADDRESS,'trace':trace,'dependencies':sorted(dependencies)}
            current=value;continue
        if current in present:
            line.update(match='empty_nonterminal',owner=current);trace.append(line);return {'answer':None,'good':False,'trace':trace,'dependencies':sorted(dependencies)}
        closest=next(p for p in parents if p in present);wild='*.'+closest
        if wild in records:
            line.update(match='wildcard',owner=wild,type=records[wild][0],value=records[wild][1]);trace.append(line);return {'answer':records[wild][1],'good':records[wild][1]==ADDRESS,'trace':trace,'dependencies':sorted(dependencies)}
        line.update(match='nxdomain',closest_encloser=closest,wildcard_checked=wild);trace.append(line);return {'answer':None,'good':False,'trace':trace,'dependencies':sorted(dependencies)}
    raise ValueError('Cyclic CNAME outside the frozen input universe')

def delta_keys(before,after):
    keys={'record:'+n for n in set(before)|set(after) if before.get(n)!=after.get(n)}
    keys.update('exists:'+n for n in nodes(before)^nodes(after));return keys

def select(before,after,owner,query):
    reverse={}
    for records in [before,after]:
        for name,(kind,target) in records.items():
            if kind=='CNAME':reverse.setdefault(target,set()).add(name)
    impacted={owner};frontier=[owner]
    while frontier:
        for n in reverse.get(frontier.pop(),set())-impacted:impacted.add(n);frontier.append(n)
    certificate=resolve(before,query);changed=delta_keys(before,after);intersection=set(certificate['dependencies'])&changed
    return {'full':True,'exact_owner':query==owner,'reverse_cname':query in impacted,'certificate':bool(intersection),'intersecting_keys':sorted(intersection),'old_trace':certificate['trace'],'old_dependencies':certificate['dependencies'],'changed_keys':sorted(changed)}
