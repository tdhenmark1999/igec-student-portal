import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { loadStudents, initials, colorFromString } from "../lib/data.js";
import { stageBadgeHtml, parseStage } from "../lib/stage.js";
import { showDistinctLevel, levelCode, levelColor } from "../lib/levels.js";

const ALL_COLUMNS = [
  { id: "std_name",      label: "Student",  weight: 26, minWidth: 160, defaultVisible: true },
  { id: "_stage_base",   label: "Status",   weight: 22, minWidth: 160, defaultVisible: true },
  { id: "_std_info",     label: "Std. Info",weight:  7, minWidth:  70, defaultVisible: true },
  { id: "_levels",       label: "Levels",   weight:  9, minWidth:  70, defaultVisible: true },
  { id: "_office",       label: "Office",   weight:  9, minWidth:  80, defaultVisible: true },
  { id: "std_subagent",  label: "Subagent", weight: 17, minWidth: 130, defaultVisible: true },
  { id: "_actions",      label: "Actions",  weight:  5, minWidth:  60, defaultVisible: true },
];

const PAGE_SIZE = 25;
const DATE_RANGE_LABEL = "Student Created: 01 Jan 2025 → 31 Dec 2025";

export default function StudentListing() {
  const gridContainer = useRef(null);
  const gridRef = useRef(null);
  const allRowsRef = useRef([]);  // master list (unfiltered, unpaginated)
  const filterValuesRef = useRef({}); // per-column filter values
  const navigate = useNavigate();

  const [appliedFilters, setAppliedFilters] = useState([]);
  const [dateChip, setDateChip] = useState(true);
  const [loading, setLoading] = useState(true);
  const [visibleCols, setVisibleCols] = useState(
    () => new Set(ALL_COLUMNS.filter((c) => c.defaultVisible).map((c) => c.id))
  );
  const [showColMenu, setShowColMenu] = useState(false);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const students = await loadStudents();
        if (cancelled) return;

        if (!window.dhx) {
          console.error("DHTMLX not loaded — check CDN in index.html");
          return;
        }

        const data = students.map((s) => ({
          ...s,
          _stage_html: stageBadgeHtml(s.std_stage),
          _stage_base: parseStage(s.std_stage).base,
          _office: shortOffice(s.std_office),
          _levels: showDistinctLevel(s.programs || []),
        }));
        allRowsRef.current = data;
        __allRows = data;
        __filterValues = {};
        setTotalCount(data.length);

        const grid = new window.dhx.Grid(gridContainer.current, {
          css: "dhx_widget--bordered dhx_widget--bg_white",
          rowHeight: 32,
          headerRowHeight: 36,
          autoWidth: true,
          adjust: false,
          resizable: true,
          sortable: true,
          selection: "row",
          htmlEnable: true,
          columns: buildColumns(),
          data: data.slice(0, PAGE_SIZE),
        });

        // Distribute widths to fill container
        const resizeColumns = () => {
          const containerW = gridContainer.current?.clientWidth || 0;
          if (containerW < 200) return;
          const activeCols = ALL_COLUMNS.filter((c) =>
            grid.config.columns.some((gc) => gc.id === c.id)
          );
          const totalWeight = activeCols.reduce((s, c) => s + c.weight, 0);
          activeCols.forEach((c) => {
            const px = Math.max(c.minWidth, Math.floor((c.weight / totalWeight) * containerW) - 1);
            const col = grid.config.columns.find((gc) => gc.id === c.id);
            if (col) col.width = px;
          });
          grid.paint();
        };
        resizeColumns();
        const ro = new ResizeObserver(resizeColumns);
        ro.observe(gridContainer.current);
        grid._resizeObserver = ro;
        grid._resizeColumns = resizeColumns;

        gridRef.current = grid;

        // Header-filter handling: route to our own filter chips + paginate
        grid.data.events.on("filter", () => {
          const chips = [];
          const filters = {};
          for (const col of grid.config.columns) {
            const filter = grid.getHeaderFilter(col.id);
            const val = filter?.value;
            if (val) {
              filters[col.id] = String(val).toLowerCase();
              chips.push({
                colId: col.id,
                label: `${col.header[0].text}: ${val}`,
              });
            }
          }
          filterValuesRef.current = filters;
          __filterValues = filters;
          setAppliedFilters(chips);
          setPage(1);
          applyFilterAndPage(grid, 1);
        });

        // Row click → profile
        grid.events.on("cellClick", (row, col) => {
          if (col.id === "_actions") return;
          navigate(`/students/${encodeURIComponent(row.std_id)}`);
        });
      } catch (err) {
        console.error("Listing init failed:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      if (gridRef.current?._resizeObserver) gridRef.current._resizeObserver.disconnect();
      if (gridRef.current?.destructor) gridRef.current.destructor();
    };
  }, [navigate]);

  // Re-apply filter + pagination whenever page changes
  useEffect(() => {
    if (gridRef.current) applyFilterAndPage(gridRef.current, page);
  }, [page]);

  // Computed: filtered count for pager
  const filteredCount = applyFilters(allRowsRef.current || [], filterValuesRef.current).length;
  const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));

  // React to visibleCols changes → show/hide columns in DHTMLX
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    ALL_COLUMNS.forEach((c) => {
      if (visibleCols.has(c.id)) grid.showColumn(c.id);
      else grid.hideColumn(c.id);
    });
    grid._resizeColumns?.();
  }, [visibleCols]);

  const removeFilter = (colId) => {
    const grid = gridRef.current;
    if (!grid) return;
    grid.getHeaderFilter(colId)?.clear?.();
    const next = { ...filterValuesRef.current };
    delete next[colId];
    filterValuesRef.current = next;
    __filterValues = next;
    setAppliedFilters((cur) => cur.filter((c) => c.colId !== colId));
    setPage(1);
    applyFilterAndPage(grid, 1);
  };

  const clearAllFilters = () => {
    const grid = gridRef.current;
    if (!grid) return;
    grid.config.columns.forEach((col) => {
      grid.getHeaderFilter(col.id)?.clear?.();
    });
    filterValuesRef.current = {};
    __filterValues = {};
    setAppliedFilters([]);
    setPage(1);
    applyFilterAndPage(grid, 1);
  };

  const toggleCol = (id) => {
    setVisibleCols((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="flex items-center gap-3 px-4 py-2 border-b border-gray-200">
        <h1 className="text-base font-semibold text-gray-800">Student Listing</h1>

        <button className="ml-auto bg-pink-600 hover:bg-pink-700 text-white text-sm px-4 py-1.5 rounded">
          Search
        </button>
        <button className="bg-purple-600 hover:bg-purple-700 text-white text-sm px-4 py-1.5 rounded">
          Export to Excel
        </button>

        {/* Show/Hide columns */}
        <div className="relative">
          <button
            className="text-sm text-gray-700 hover:text-gray-900 border border-gray-300 rounded px-3 py-1.5"
            onClick={() => setShowColMenu((v) => !v)}
          >
            Columns ▾
          </button>
          {showColMenu && (
            <div className="absolute right-0 mt-1 z-20 bg-white border border-gray-200 rounded shadow-md p-2 w-48">
              {ALL_COLUMNS.map((c) => (
                <label
                  key={c.id}
                  className="flex items-center gap-2 px-2 py-1 text-sm hover:bg-gray-50 rounded cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={visibleCols.has(c.id)}
                    onChange={() => toggleCol(c.id)}
                  />
                  {c.label}
                </label>
              ))}
            </div>
          )}
        </div>

        <button
          className="text-sm text-gray-600 hover:text-gray-800"
          onClick={clearAllFilters}
        >
          Clear Filters
        </button>
      </div>

      {/* Filter chips bar */}
      {(dateChip || appliedFilters.length > 0) && (
        <div className="flex flex-wrap gap-2 px-4 py-2 border-b border-gray-200 bg-gray-50">
          {dateChip && (
            <span className="filter-chip">
              {DATE_RANGE_LABEL}
              <button onClick={() => setDateChip(false)} aria-label="remove filter">×</button>
            </span>
          )}
          {appliedFilters.map((c) => (
            <span key={c.colId} className="filter-chip">
              {c.label}
              <button onClick={() => removeFilter(c.colId)} aria-label="remove filter">×</button>
            </span>
          ))}
        </div>
      )}

      {loading && (
        <div className="p-8 text-center text-gray-500">Loading students…</div>
      )}

      <div ref={gridContainer} className="flex-1 min-h-0" />

      {/* Pagination */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-gray-200 bg-white text-sm text-gray-600">
        <div>
          Showing {filteredCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
          {Math.min(page * PAGE_SIZE, filteredCount)} of {filteredCount}
          {filteredCount !== totalCount && (
            <span className="ml-1 text-gray-400">(filtered from {totalCount})</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            className="px-2 py-1 border border-gray-300 rounded disabled:opacity-50"
            disabled={page <= 1}
            onClick={() => setPage(1)}
          >
            « First
          </button>
          <button
            className="px-2 py-1 border border-gray-300 rounded disabled:opacity-50"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ‹ Prev
          </button>
          <span className="px-2">
            Page {page} of {totalPages}
          </span>
          <button
            className="px-2 py-1 border border-gray-300 rounded disabled:opacity-50"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next ›
          </button>
          <button
            className="px-2 py-1 border border-gray-300 rounded disabled:opacity-50"
            disabled={page >= totalPages}
            onClick={() => setPage(totalPages)}
          >
            Last »
          </button>
        </div>
      </div>
    </div>
  );
}

// ---- pagination + filtering helpers ----

let __allRows = [];
let __filterValues = {};

function applyFilters(rows, filterValues) {
  const keys = Object.keys(filterValues || {});
  if (keys.length === 0) return rows;
  return rows.filter((row) => {
    return keys.every((k) => {
      const want = filterValues[k];
      const got = String(row[k] ?? "").toLowerCase();
      return got.includes(want);
    });
  });
}

function applyFilterAndPage(grid, page) {
  if (!grid || !grid.data) return;
  const filtered = applyFilters(__allRows, __filterValues);
  const start = (page - 1) * PAGE_SIZE;
  const slice = filtered.slice(start, start + PAGE_SIZE);
  grid.data.parse(slice);
}

// Build initial column configs (DHTMLX expects them at construction time)
function buildColumns() {
  return [
    {
      id: "std_name",
      header: [{ text: "Student" }, { content: "inputFilter" }],
      htmlEnable: true,
      minWidth: 160,
      template: (v, row) => `<b>${escapeHtml(row.std_name || "")}</b>`,
    },
    {
      id: "_stage_base",
      header: [{ text: "Status" }, { content: "selectFilter" }],
      htmlEnable: true,
      minWidth: 160,
      template: (_, row) => row._stage_html,
    },
    {
      id: "_std_info",
      header: [{ text: "Std. Info" }],
      htmlEnable: true,
      minWidth: 70,
      template: (_, row) => renderAvatars(row),
    },
    {
      id: "_levels",
      header: [{ text: "Levels" }],
      htmlEnable: true,
      minWidth: 70,
      template: (_, row) => renderLevels(row._levels),
    },
    {
      id: "_office",
      header: [{ text: "Office" }, { content: "selectFilter" }],
      htmlEnable: true,
      minWidth: 80,
      template: (v) =>
        v ? `<span class="office-cell ${officeClass(v)}">${escapeHtml(v)}</span>` : "",
    },
    {
      id: "std_subagent",
      header: [{ text: "Subagent" }, { content: "selectFilter" }],
      htmlEnable: true,
      minWidth: 130,
      template: (v) =>
        v
          ? `<span class="filter-chip" style="background:#e0e7ff;border-color:#a5b4fc;color:#3730a3">${escapeHtml(v)}</span>`
          : "—",
    },
    {
      id: "_actions",
      header: [{ text: "Actions" }],
      htmlEnable: true,
      minWidth: 60,
      template: (_, row) =>
        `<a href="#/students/${encodeURIComponent(row.std_id)}" style="color:#2563eb;text-decoration:underline">Details</a>`,
    },
  ];
}

// ---- helpers ----

function shortOffice(raw) {
  if (!raw) return "";
  return raw.replace(/-Office$/i, "").trim();
}

function officeClass(short) {
  const key = (short || "").toLowerCase();
  if (key.includes("dubai")) return "office-dubai";
  if (key.includes("melbourne")) return "office-melbourne";
  if (key.includes("kuwait")) return "office-kuwait";
  if (key.includes("jeddah")) return "office-jeddah";
  if (key === "hq") return "office-hq";
  if (key.includes("amman")) return "office-amman";
  if (key.includes("sydney")) return "office-sydney";
  if (key.includes("riyadh")) return "office-riyadh";
  if (key.includes("tehran")) return "office-tehran";
  if (key.includes("baghdad")) return "office-baghdad";
  return "office-default";
}

function renderAvatars(row) {
  const people = [
    { name: row.std_office, label: "Office" },
    { name: row.std_counselor, label: "Counsellor" },
    { name: row.std_adm_officer, label: "Admission Officer" },
  ];
  return people.map((p) => avatar(p.name, p.label)).join("");
}

function avatar(name, label) {
  const init = initials(name);
  const bg = colorFromString(name);
  return `<span title="${escapeHtml(label)}: ${escapeHtml(name || "")}"
    style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;
    background:${bg};color:#1f2937;font-size:9px;font-weight:600;margin-right:-6px;border:2px solid #fff">${init}</span>`;
}

function renderLevels(levels) {
  if (!levels || levels.length === 0) return "";
  return levels
    .map((lvl) => {
      const code = levelCode(lvl);
      const bg = levelColor(code);
      return `<span title="${escapeHtml(lvl)}"
        style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;
        background:${bg};color:#1f2937;font-size:9px;font-weight:700;margin-right:-4px;border:2px solid #fff">${escapeHtml(code)}</span>`;
    })
    .join("");
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}
