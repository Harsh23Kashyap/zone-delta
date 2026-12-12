# A child record can invalidate a wildcard answer

The frozen study checks whether a DNS change-review policy can reuse cached static query checks safely in a restricted A/CNAME/wildcard fragment. It uses the current native GRoot verifier, rather than treating a handwritten resolver as the only oracle.

## Actual census

There are 256 authored single-zone snapshots and eight fixed A queries. Each of four record-presence bits is toggled in both directions, yielding 1,024 directed transitions and 8,192 transition-query opportunities. Native GRoot performed all 2,048 unique snapshot/query jobs. Its ResponseValue outcome agrees with the separately implemented restricted resolver throughout. A fresh set of 2,048 native jobs is byte-identical, including every normalized property output and reference trace.

| Invalidation policy | Query checks selected | Skipped checks | Stale reused outcomes | False clears | Stale alarms |
|---|---:|---:|---:|---:|---:|
| Full recheck | 8,192 | 0 | 0 | 0 | 0 |
| Exact changed owner | 768 | 7,424 | 1,120 | 560 | 560 |
| Reverse-CNAME index | 1,024 | 7,168 | 960 | 480 | 480 |
| Lookup dependency certificate | 3,792 | 4,400 | 0 | 0 | 0 |

A stale reuse skips a query whose native status changed. A false clear is specifically an old passing result reused after the new snapshot fails; a stale alarm is the opposite direction. There are 1,632 changed and 6,560 unchanged native outcomes across transitions. Cached failures remain failures when legitimately reused; skipping a check does not imply a clean zone.

The certificate policy rechecks 46.29% of opportunities and reuses 53.71%, without a stale outcome in this census. It does more checking than the incomplete exact-owner and reverse-CNAME rules. Full native rechecking is the strongest correctness control, and it also has no stale outcome. This is not evidence that the certificate is more correct than full GRoot.

## Mechanism

A DNS name can exist without an explicit record when it has a descendant. The authors' corrected paper models these empty non-terminals. When `x.api.app.example.test.` is added, `api.app.example.test.` may become such a node. A query for `api.app.example.test.` can stop matching `*.app.example.test.` even though neither the queried name's record nor a CNAME edge changed.

The candidate records positive and negative record lookups plus ancestor-node existence in the old restricted lookup trace. Before/after RRset and existence changes invalidate intersecting certificates. A standard reverse-CNAME index misses the existence dependency; a full recheck catches it. This is a conventional dependency-invalidation idea applied to this DNS fragment, not a new general verification algorithm or a discovery of the already documented empty-nonterminal correction.

## Preservation and verification

- Original and corrected 19-page GRoot papers were read through references and appendices A/B.
- Protocol commit `4910c6e`; complete input/implementation freeze `d80f9f3`, before the main census.
- Five native smoke controls cover exact A, wildcard A, CNAME, missing name and empty-nonterminal wildcard suppression.
- The native binary is pinned by SHA-256; upstream GRoot commit `c6943a08596c6f308b381dd6a68c3b279cbd2edc` remains unchanged.
- Compatibility adjustments are limited to CMake targets/toolchain paths, a configured docopt header path and an atomic counter's logging conversion. The public patch and MIT notice preserve attribution.
- First dependency/configure/compile failures remain recorded. The original nonvirtual abstract Task destructor warning was retained, not silently corrected.
- Independent checking imports no primary study modules. It reconstructs restricted DNS outcomes, all 1,024 transitions, all 8,192 selector decisions and every directional stale count.
- Fresh inference uses the same native executable; it is a reproducibility check, not a separate GRoot implementation.

## Practical and scientific limits

The inputs are authored, not sampled production zones. No confidence interval or real-world prevalence claim follows from this exact finite census. The eight queries are a fixed service-check workload, not every query equivalence class. Alias assignments do not change during transitions; there are no alias cycles, wildcard CNAMEs, delegation, DNAME, multiple zones, DNSSEC, resolver cache timing or live DNS requests.

The saved replay indicates which query checks a policy would select. It does not execute an incremental GRoot engine, measure separate-policy runtime, or establish a global EC-verification speedup. Bookkeeping totals are 60,416 certificate-key memberships and 17,408 changed-key memberships across opportunities; they are not a wall-time estimate. Full zone-delta construction also has a cost.

A substantive next test would execute selected jobs in an incremental engine with matched end-to-end timing, then add delegation, DNAME and independently sampled service workloads. That work is unrun. No benefit is assumed.
