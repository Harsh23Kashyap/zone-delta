# Zone Delta

A DNS change-review desk and a bounded study of verification-result reuse, based on **GRoot: Proactive Verification of DNS Configurations** (Kakarla, Beckett, Arzani, Millstein and Varghese, SIGCOMM 2020).

[Interactive change desk](https://harsh23kashyap.github.io/zone-delta/)

A new descendant can create an empty non-terminal and stop a wildcard answer. A reverse-CNAME index alone does not capture that dependency. This study compares full native rechecking, simpler indexes and a conservative lookup certificate on 256 authored snapshots, eight fixed queries and 1,024 directed changes.

The certificate selects 3,792 of 8,192 query checks and leaves no stale reused outcome in the census. Full rechecking also has no stale outcome. A reverse-CNAME index leaves 960 stale outcomes, including 480 false clears. The candidate uses a standard dependency-invalidation idea; these are fixed-query selection counts, not a measured speedup or general incremental DNS verification.

## Evidence

- `PROTOCOL.md`: prospective question, exact finite universe, comparisons and limits.
- `RUN_FREEZE.json`: complete implementation/input/native-control hashes before the census.
- `PAPER_NOTES.md`: original and corrected papers read fully, including appendices.
- `environment/ACQUISITION.json`: source pins, original PDF/build hashes and first failures.
- `environment/native-build.patch`: build-target/header and logging compatibility only, with the upstream MIT notice beside it.
- `results/first-native.jsonl`: all 2,048 native jobs, including raw property JSON and restricted reference traces.
- `results/transitions.json`: all 1,024 transitions and 8,192 selection decisions.
- `results/fresh-native.jsonl`: byte-identical fresh native run.
- `FIRST_RESULTS.json`, `ANALYSIS_SEAL.json`, `EVIDENCE_SEAL.json`: preserved first results, first analysis and validation/replay evidence.

The original GRoot source at `c6943a08596c6f308b381dd6a68c3b279cbd2edc` is unchanged. Current dependency compatibility changes do not modify DNS lookup, equivalence-class or property-checking logic. Original setup failures and compiler warnings remain recorded. Original PDFs, downloaded repositories and compiled binaries are private and excluded.

## Validate saved evidence

Python 3.11+ standard library and Node.js 22+ are enough for the recorded-evidence checks and static application. No native dependency installation is needed to inspect the saved results.

```sh
python study/check_seals.py
python study/check_results.py
python study/check_site.py
node study/check_site.mjs
python -m http.server 8000 --directory website
```

The independent checker imports no primary modules. The JavaScript engine matches all 2,048 native statuses and all 8,192 frozen transition selections, with four policies each. CI checks recorded evidence; it does not rebuild or rerun GRoot.

## Native reproduction

Acquire the pinned upstream repository and concurrentqueue submodule, build docopt.cpp under a private prefix, and apply the compatibility patch to a separate source copy. CMake, Boost, nlohmann-json, spdlog and fmt are required. The binary belongs at `sources/groot-native/build/bin/groot`. The acquisition manifest pins the source and resulting original binary hash; a new toolchain may produce a different binary. Run smoke controls in a fresh private directory before the census. Never overwrite first outputs.

```sh
python study/run.py --name another-native-run
```

The runner writes a new result file and private raw-job directory, refuses existing destinations, and aborts on technical failure or reference disagreement. Each native invocation has a ten-second cap. Native fresh runs use the same binary/scorer; independent checking does not constitute a separate implementation of the entire GRoot verifier.

## Scope

Single authoritative zone; fixed A/CNAME/wildcard states; no alias edits, cycles, DNAME, delegation, DNSSEC, multiple zones or live network requests. Eight fixed queries are not every DNS equivalence class. Reusing a known failure does not make a zone safe. Personal review notes are separate from the saved native result; the application makes no DNS changes and sends no messages.

[Original paper](https://doi.org/10.1145/3387514.3405871), [authors' corrected paper](https://sivakesava1.github.io/assets/pdf/sigcomm20_groot.pdf), [original MIT-licensed implementation](https://github.com/dns-groot/groot). Independent study; no author endorsement.

Harsh Kashyap
