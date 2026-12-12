# Prospective DNS change-impact census

No main snapshot outputs have been observed at this freeze. Source-native smoke controls remain separate.

## Scope and inputs

A single authoritative example.test zone. Two service owners front.example.test and mobile.example.test, each one of: absent, direct A192.0.2.10, CNAMEapi.app.example.test, CNAMEportal.app.example.test. Four independent booleans: api A, portal A, x.api A, *.app wildcard A. All A records return192.0.2.10. This yields4²×2⁴=256snapshots. For each snapshot toggle exactly one of the four booleans:1024directed transitions. Alias values do not change in this census. No delegation, DNAME, wildcard CNAME, multi-zone, cyclic aliases, cache or live DNS queries.

Eight fixed A queries: front, mobile, api.app, portal.app, x.api.app, other.app, y.api.app, app (all under example.test). The zone apex SOA/NS and nameserver A are fixed. Collect all256×8=2048native GRoot ResponseValue jobs, each expecting192.0.2.10, before analysis. Retain complete native JSON/stdout/stderr and return status. A native failure, missing output, unexpected property schema or disagreement with independent restricted resolver must prevent a success claim, not be dropped. Cap each invocation at10seconds and abort on first technical failure, preserving it. Reruns use a new destination.

## Comparison

Full recheck selects all8queries. Exact-owner comparator selects a query only when its name equals changed owner. Conventional reverse-CNAME selects changed owner and aliases reaching it in either snapshot; this is a useful but incomplete dependency index for wildcard/existence changes. Candidate certificate records every lookup's exact-name record dependency, existence of all ancestors up to the zone apex, and wildcard-record keys at those ancestors. Follow only the actual old snapshot CNAME chain. Compute changed keys from before/after RRsets and prefix-closed owner existence; select queries whose old dependency set intersects changed keys. No candidate tuning after outcomes.

Primary: stale reuse = native ResponseValue status changed while selector skipped the query. Separately report false clear (old good, new bad, skipped) and stale alarm (old bad, new good, skipped). Report both improvements and regressions against every comparator. Mandatory cost: query selections out of8192transition-query opportunities and certificate/key bookkeeping, not claimed wall-time speed or global EC reduction. Full recheck is the strongest correctness control; savings against it matter only if no stale reuse occurs. Report changed/unchanged native outcomes separately. Census counts are exact for these authored inputs, not prevalence estimates or a population confidence interval.

## Verification and preservation

Independent resolver implements closest-encloser wildcard semantics with implicit empty non-terminals, without importing native code. Independent analyzer recomputes changed states and candidate selections without primary code imports. Validate positive exact/wildcard/CNAME and negative empty-nonterminal cases before census. Fresh native2048jobs go to a new directory; compare normalized property outputs and statuses (timestamps/log order may differ), not durations. No overwrite of first outputs or post-outcome parameter search.

## Publication

Publish authored inputs, runner, compatibility patch with MIT attribution, numeric/normalized findings and application. Original PDFs and downloaded repositories/binaries stay private. No live DNS configuration is edited; no message is sent. An independently correct result for8queries over256authoredstates is not full DNS incremental verification.

Terminology clarification before the main census: initial protocol4910c6e called every skipped status change a false clear. These include both directions; the present definition separates stale reuse, false clear and stale alarm. No census outcome was observed before this clarification.
