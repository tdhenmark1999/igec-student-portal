// Parse a std_stage / opp_salaes_stage string into a base stage name + count + (PKG) flag.
// Examples:
//   "Offered Conditional (2) (PKG)" -> { base: "Offered Conditional", count: 2, pkg: true }
//   "New"                            -> { base: "New", count: null, pkg: false }
//   "Commenced & Pipelined) (PKG)"   -> { base: "Commenced & Pipelined", count: null, pkg: true }
export function parseStage(raw) {
  if (!raw) return { base: "", count: null, pkg: false, raw: "" };
  let s = String(raw).trim();
  const pkg = /\(PKG\)/i.test(s);
  s = s.replace(/\(PKG\)/i, "").trim();

  // Match trailing "(n)"
  const m = s.match(/\((\d+)\)\s*$/);
  let count = null;
  if (m) {
    count = parseInt(m[1], 10);
    s = s.slice(0, m.index).trim();
  }
  // Clean stray punctuation like the "Commenced & Pipelined)" data bug
  s = s.replace(/\)+\s*$/, "").trim();
  return { base: s, count, pkg, raw };
}

// Map a base stage to a CSS class (defined in src/index.css)
export function stageClass(base) {
  const b = (base || "").toLowerCase();
  if (b.includes("commenced & pipelined")) return "status-pipelined";
  if (b.includes("not commenced")) return "status-not-commenced";
  if (b.includes("commenced")) return "status-commenced";
  if (b.includes("offered unconditional")) return "status-offered-uncond";
  if (b.includes("offered conditional")) return "status-offered-cond";
  if (b.includes("application lodged")) return "status-lodged";
  if (b.includes("awaiting lodgement")) return "status-awaiting";
  if (b.includes("coe requested")) return "status-coe";
  if (b.includes("need more information")) return "status-info";
  if (b === "new") return "status-new";
  if (b.includes("rejected")) return "status-rejected";
  if (b.includes("no active program")) return "status-no-active";
  return "status-unknown";
}

// Render a status badge as an HTML string (for DHTMLX cell templates)
export function stageBadgeHtml(raw) {
  const { base, count, pkg } = parseStage(raw);
  if (!base) return "";
  const cls = stageClass(base);
  const countStr = count != null ? ` (${count})` : "";
  const pkgStr = pkg ? " (PKG)" : "";
  // Use a wrapper so DHTMLX can apply ellipsis truncation
  return `<span class="status-cell ${cls}">${escapeHtml(base)}${countStr}${pkgStr}</span>`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}
