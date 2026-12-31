import { resolve, selection, nextSnapshot } from "./engine.mjs";
const $ = (id) => document.getElementById(id),
  owners = [
    "api.app.example.test.",
    "portal.app.example.test.",
    "x.api.app.example.test.",
    "*.app.example.test.",
  ],
  names = {
    full: "Full recheck",
    exact_owner: "Exact changed owner",
    reverse_cname: "Reverse-CNAME index",
    certificate: "Lookup certificate",
  };
let data,
  beforeId = "snapshot-181",
  bit = 2,
  qi = 0,
  policy = "certificate",
  step = 0,
  timer = null,
  undo = null;
const key = () => `zone-delta:${beforeId}:${bit}:${qi}`;
function text(tag, value, cls) {
  const e = document.createElement(tag);
  e.textContent = value;
  if (cls) e.className = cls;
  return e;
}
const tabNotes = new Map();
let storageIssue = "";
function note() {
  if (tabNotes.has(key())) return tabNotes.get(key());
  try {
    const value = localStorage.getItem(key()) || "";
    tabNotes.set(key(), value);
    return value;
  } catch {
    storageIssue =
      "Saved notes could not be read. New notes can still be exported.";
    return "";
  }
}
function store(value) {
  tabNotes.set(key(), value);
  try {
    localStorage.setItem(key(), value);
    storageIssue = "";
    return true;
  } catch {
    storageIssue =
      "Browser storage is unavailable. Your note remains in this tab and can be exported.";
    $("notice").textContent = storageIssue;
    return false;
  }
}
function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  $("play").textContent = "Play lookup";
}
function current() {
  const before = data.snapshots.find((s) => s.id === beforeId),
    after = nextSnapshot(data, before, bit),
    query = data.queries[qi];
  return {
    before,
    after,
    query,
    certificate: selection(before.records, after.records, owners[bit], query),
    oldTrace: resolve(before.records, query),
    newTrace: resolve(after.records, query),
  };
}
function trace(id, record) {
  const box = $(id);
  box.replaceChildren();
  const ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg");
  svg.classList.add("trace-svg");
  svg.setAttribute("viewBox", "0 0 400 54");
  svg.setAttribute("aria-hidden", "true");
  const points = record.trace.length;
  for (let i = 0; i < points; i++) {
    const x = 28 + i * 115;
    if (i) {
      const line = document.createElementNS(ns, "line");
      for (const [k, v] of Object.entries({
        x1: x - 100,
        x2: x - 15,
        y1: 26,
        y2: 26,
        stroke: "var(--line)",
        "stroke-width": 2,
      }))
        line.setAttribute(k, v);
      svg.append(line);
    }
    const circle = document.createElementNS(ns, "circle");
    for (const [k, v] of Object.entries({
      cx: x,
      cy: 26,
      r: i === step ? 10 : 6,
      fill: i === step ? "var(--accent)" : "var(--ink)",
    }))
      circle.setAttribute(k, v);
    svg.append(circle);
  }
  box.append(svg);
  const list = document.createElement("ol");
  list.className = "trace";
  record.trace.forEach((r, i) => {
    const li = document.createElement("li");
    if (i === step) li.className = "current";
    li.append(
      text("b", r.query),
      text(
        "span",
        r.match === "empty_nonterminal"
          ? "Existing empty node: no A answer. Wildcard is not used."
          : r.match === "nxdomain"
            ? `No match; closest encloser ${r.closest_encloser}.`
            : `${r.match === "wildcard" ? "Wildcard" : "Exact"} ${r.type} at ${r.owner}${r.type === "CNAME" ? " → " + r.value : ": " + r.value}`,
      ),
    );
    list.append(li);
  });
  box.append(list);
}
function policyTable(c) {
  const table = document.createElement("table");
  table.append(
    text(
      "caption",
      "Selections on this exact edit; cached passing/failing status is compared with the saved new native result.",
    ),
  );
  const tr = document.createElement("tr");
  for (const v of ["Policy", "Action", "Cached result current?"])
    tr.append(text("th", v));
  const head = document.createElement("thead");
  head.append(tr);
  table.append(head);
  const body = document.createElement("tbody");
  for (const p of Object.keys(names)) {
    const row = document.createElement("tr"),
      selected = c.certificate[p],
      old = c.before.native_good[qi],
      now = c.after.native_good[qi];
    row.append(
      text("th", names[p]),
      text("td", selected ? "Recheck" : "Reuse"),
      text(
        "td",
        selected || old === now ? "Yes" : "No — stale result",
        selected || old === now ? "good" : "bad",
      ),
    );
    body.append(row);
  }
  table.append(body);
  $("policy-table").replaceChildren(table);
}
function render() {
  if (!data) return;
  const c = current(),
    old = c.before.native_good[qi],
    now = c.after.native_good[qi],
    selected = c.certificate[policy],
    cached = selected ? now : old;
  const count = Math.max(c.oldTrace.trace.length, c.newTrace.trace.length);
  step = Math.min(step, count - 1);
  $("snapshot").value = beforeId;
  $("query").value = String(qi);
  $("policy").value = policy;
  document
    .querySelectorAll("[data-bit]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.bit) === bit)),
    );
  const added = !!c.after.records[owners[bit]];
  $("change-description").textContent =
    `${added ? "Add" : "Remove"} ${owners[bit]}`;
  $("record-diff").textContent =
    `${c.before.records[owners[bit]]?.join(" ") || "not present"} → ${c.after.records[owners[bit]]?.join(" ") || "not present"}`;
  for (const [id, v] of [
    ["before-verdict", old],
    ["after-verdict", now],
  ]) {
    $(id).textContent = v
      ? "Expected A answer returned."
      : "Expected A answer not returned.";
    $(id).className = v ? "good" : "bad";
  }
  trace("before-trace", c.oldTrace);
  trace("after-trace", c.newTrace);
  $("step").max = count - 1;
  $("step").value = step;
  $("step").setAttribute(
    "aria-valuetext",
    `Reference step ${step + 1} of ${count}`,
  );
  $("step").disabled = count === 1;
  $("previous").disabled = step === 0;
  $("next").disabled = step === count - 1;
  $("play").disabled = count === 1;
  $("step-label").textContent =
    `Reference step ${step + 1} of ${count}; final native statuses remain displayed.`;
  $("decision-title").textContent = selected
    ? "Run this query check again."
    : "Reuse the previous query result.";
  $("decision-text").textContent =
    policy === "certificate"
      ? selected
        ? "A changed record or existence key intersects the old lookup certificate."
        : "No changed key intersects the old lookup certificate in this restricted model."
      : policy === "full"
        ? "Full rechecking selects every query. It is the correctness control."
        : policy === "reverse_cname"
          ? "This index follows explicit CNAME targets. It does not track wildcard or empty-node lookup dependencies."
          : "Only a query exactly matching the edited owner is selected.";
  $("keys").replaceChildren(
    ...(c.certificate.intersecting_keys.length
      ? c.certificate.intersecting_keys.map((k) => text("li", k))
      : [text("li", "No certificate key changed.")]),
  );
  $("cache-status").textContent =
    cached === now
      ? "The resulting cached status agrees with the new native check."
      : `Stale reuse: the cached status ${cached ? "passes" : "fails"}, but the new native check ${now ? "passes" : "fails"}.`;
  $("cache-status").className = cached === now ? "good" : "bad";
  $("record").textContent = JSON.stringify(
    {
      before: c.before,
      after: c.after,
      query: c.query,
      certificate: c.certificate,
    },
    null,
    2,
  );
  $("note-preview").textContent =
    note() || "No note saved for this change and query.";
  $("undo").disabled = !undo || undo.key !== key();
  policyTable(c);
}
function aggregates() {
  const s = data.summary,
    table = document.createElement("table");
  table.append(
    text(
      "caption",
      "Exact authored census. Stale outcomes are not population error-rate estimates.",
    ),
  );
  const head = document.createElement("thead"),
    tr = document.createElement("tr");
  for (const v of [
    "Policy",
    "Checks selected",
    "Stale reuse",
    "False clear",
    "Stale alarm",
  ])
    tr.append(text("th", v));
  head.append(tr);
  table.append(head);
  const body = document.createElement("tbody"),
    bars = document.createElement("div");
  bars.className = "comparison-bars";
  for (const [p, v] of Object.entries(s.selectors)) {
    const row = document.createElement("tr");
    row.append(
      text("th", names[p]),
      ...["selected", "stale_reuse", "false_clear", "stale_alarm"].map((k) =>
        text("td", v[k].toLocaleString()),
      ),
    );
    body.append(row);
    const item = document.createElement("div"),
      label = document.createElement("div");
    label.className = "bar-title";
    label.append(
      text("span", names[p]),
      text(
        "span",
        `${v.selected.toLocaleString()}/8,192 selected · ${v.stale_reuse} stale`,
      ),
    );
    const track = document.createElement("div");
    track.className = "bar-track";
    track.setAttribute("role", "img");
    track.setAttribute(
      "aria-label",
      `${names[p]} selects ${v.selected} of 8192 checks and leaves ${v.stale_reuse} stale outcomes.`,
    );
    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = `${(100 * v.selected) / 8192}%`;
    track.append(fill);
    item.append(label, track);
    bars.append(item);
  }
  table.append(body);
  const wrapper = document.createElement("div");
  wrapper.className = "table-scroll";
  wrapper.tabIndex = 0;
  wrapper.setAttribute("role", "region");
  wrapper.setAttribute("aria-label", "Exact census policy values");
  wrapper.append(table);
  $("aggregate").replaceChildren(bars, wrapper);
}
function clearEvidence() {
  stop();
  data = undefined;
  step = 0;
  $("app").hidden = true;
  for (const e of document.querySelectorAll(
    "[data-bit], #snapshot, #query, #policy, #step, #previous, #next, #play, #edit, #undo, #export",
  ))
    e.disabled = true;
  for (const id of [
    "snapshot",
    "query",
    "before-trace",
    "after-trace",
    "keys",
    "policy-table",
    "aggregate",
  ])
    $(id).replaceChildren();
  for (const id of [
    "before-verdict",
    "after-verdict",
    "record",
    "decision-title",
    "decision-text",
    "cache-status",
    "change-description",
    "record-diff",
  ])
    $(id).textContent = "";
  $("step-label").textContent = "No saved trace loaded.";
}
function enableEvidence() {
  for (const e of document.querySelectorAll(
    "[data-bit], #snapshot, #query, #policy, #edit, #export",
  ))
    e.disabled = false;
}
async function load(retrying = false) {
  const retry = $("retry");
  if (retrying && retry.getAttribute("aria-disabled") === "true") return;
  if (retrying) retry.setAttribute("aria-disabled", "true");
  clearEvidence();
  if (!retrying) retry.hidden = true;
  try {
    $("load").textContent = "Loading saved native checks…";
    const response = await fetch("evidence.json");
    if (!response.ok) throw Error(`HTTP ${response.status}`);
    const value = await response.json();
    if (
      value.snapshots.length !== 256 ||
      value.queries.length !== 8 ||
      value.snapshots.some((s) => s.native_good.length !== 8)
    )
      throw Error("Incomplete native projection");
    data = value;
    $("snapshot").replaceChildren(
      ...data.snapshots.map((s) => {
        const o = document.createElement("option");
        o.value = s.id;
        o.textContent = `${s.id} · front: ${["absent", "A record", "API alias", "portal alias"][s.aliases[0]]}; mobile: ${["absent", "A record", "API alias", "portal alias"][s.aliases[1]]}; A records: ${["API", "portal", "child", "wildcard"].filter((_, i) => s.bits[i]).join(", ") || "none"}`;
        return o;
      }),
    );
    $("query").replaceChildren(
      ...data.queries.map((q, i) => {
        const o = document.createElement("option");
        o.value = i;
        o.textContent = q;
        return o;
      }),
    );
    $("app").hidden = false;
    $("load").textContent =
      "256 saved snapshots · native GRoot results and independently checked lookup certificates";
    aggregates();
    render();
    enableEvidence();
    if (document.activeElement === retry) $("query").focus({ preventScroll: true });
    retry.hidden = true;
  } catch (e) {
    clearEvidence();
    $("retry").hidden = false;
    $("load").textContent =
      `Saved native checks could not load (${e.message}). No substitute results are shown.`;
  } finally {
    if (retrying) retry.removeAttribute("aria-disabled");
  }
}
$("retry").onclick = () => load(true);
document.querySelectorAll("[data-bit]").forEach(
  (b) =>
    (b.onclick = () => {
      stop();
      bit = Number(b.dataset.bit);
      step = 0;
      undo = null;
      render();
    }),
);
$("snapshot").onchange = () => {
  stop();
  beforeId = $("snapshot").value;
  step = 0;
  undo = null;
  render();
};
$("query").onchange = () => {
  stop();
  qi = Number($("query").value);
  step = 0;
  undo = null;
  render();
};
$("policy").onchange = () => {
  stop();
  policy = $("policy").value;
  render();
};
$("step").oninput = () => {
  stop();
  step = Number($("step").value);
  render();
};
$("previous").onclick = () => {
  stop();
  step--;
  render();
};
$("next").onclick = () => {
  stop();
  step++;
  render();
};
$("play").onclick = () => {
  if (timer) {
    stop();
    return;
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $("notice").textContent =
      "Reduced motion is enabled. Use the static trace controls.";
    return;
  }
  const c = current(),
    count = Math.max(c.oldTrace.trace.length, c.newTrace.trace.length);
  if (step >= count - 1) step = 0;
  timer = setInterval(() => {
    if (step >= count - 1) {
      stop();
      return;
    }
    step++;
    render();
    if (step >= count - 1) stop();
  }, 900);
  $("play").textContent = "Pause lookup";
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
new IntersectionObserver((e) => {
  if (!e[0].isIntersecting) stop();
}).observe(document.querySelector(".pair"));
matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", stop);
$("edit").onclick = () => {
  stop();
  $("note").value = note();
  $("storage-status").textContent = storageIssue;
  $("dialog").showModal();
  $("note").focus();
};
$("cancel").onclick = () => $("dialog").close();
$("note-form").onsubmit = (e) => {
  e.preventDefault();
  undo = { key: key(), value: note() };
  const persisted = store($("note").value);
  $("dialog").close();
  render();
  if (persisted) $("notice").textContent = "Note saved in this browser.";
};
$("undo").onclick = () => {
  if (undo?.key === key()) {
    const persisted = store(undo.value);
    undo = null;
    render();
    if (persisted) $("notice").textContent = "Previous note restored.";
  }
};
$("export").onclick = () => {
  const c = current(),
    payload = {
      schema: "zone-delta-review-v1",
      before: c.before,
      after: c.after,
      query: c.query,
      policy,
      selected: c.certificate[policy],
      certificate: c.certificate,
      reference_before: c.oldTrace,
      reference_after: c.newTrace,
      step,
      note: note(),
      native_source_sha256: data.native_source_sha256,
      scope:
        "Saved native restricted-fragment evidence; not live DNS or global incremental verification.",
    };
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = `zone-delta-${beforeId}-${bit}-${qi}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("notice").textContent =
    "Review exported with both native statuses, certificate and source hash.";
};
$("theme").onclick = () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $("theme").textContent = dark ? "Light theme" : "Dark theme";
  $("theme").setAttribute("aria-pressed", String(dark));
};
load();
