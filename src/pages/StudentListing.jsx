import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { loadStudents, initials, colorFromString } from "../lib/data.js";
import { stageBadgeHtml, parseStage } from "../lib/stage.js";

export default function StudentListing() {
  const gridContainer = useRef(null);
  const gridRef = useRef(null);
  const navigate = useNavigate();
  const [appliedFilters, setAppliedFilters] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const students = await loadStudents();
      if (cancelled) return;

      // Wait until DHTMLX (loaded via CDN in index.html) is ready
      if (!window.dhx) {
        console.error("DHTMLX not loaded — check CDN in index.html");
        setLoading(false);
        return;
      }

      const data = students.map((s) => ({
        ...s,
        // pre-computed fields for the grid
        _stage_html: stageBadgeHtml(s.std_stage),
        _stage_base: parseStage(s.std_stage).base,
        _office: s.std_office,
      }));

      // Column weights — used to distribute container width proportionally
      const COL_WEIGHTS = {
        std_name: 22,
        _stage_base: 18,
        _std_info: 11,
        _office: 12,
        std_subagent: 17,
        std_lead_source: 11,
        _actions: 9,
      };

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
        columns: [
          {
            id: "std_name",
            header: [{ text: "Student" }, { content: "inputFilter" }],
            htmlEnable: true,
            minWidth: 140,
            template: (v, row) => `<b>${escapeHtml(row.std_name || "")}</b>`,
          },
          {
            id: "_stage_base",
            header: [{ text: "Status" }, { content: "selectFilter" }],
            htmlEnable: true,
            minWidth: 140,
            template: (_, row) => row._stage_html,
          },
          {
            id: "_std_info",
            header: [{ text: "Std. Info" }],
            htmlEnable: true,
            minWidth: 90,
            template: (_, row) => renderAvatars(row),
          },
          {
            id: "_office",
            header: [{ text: "Std. Office" }, { content: "selectFilter" }],
            minWidth: 100,
          },
          {
            id: "std_subagent",
            header: [{ text: "Subagent" }, { content: "selectFilter" }],
            htmlEnable: true,
            minWidth: 130,
            template: (v) => (v ? `<span class="filter-chip" style="background:#e0e7ff;border-color:#a5b4fc;color:#3730a3">${escapeHtml(v)}</span>` : "—"),
          },
          {
            id: "std_lead_source",
            header: [{ text: "Sponsor" }, { content: "selectFilter" }],
            minWidth: 90,
            template: (v) => v || "—",
          },
          {
            id: "_actions",
            header: [{ text: "Actions" }],
            htmlEnable: true,
            minWidth: 70,
            template: (_, row) =>
              `<a href="#/students/${encodeURIComponent(row.std_id)}" style="color:#2563eb;text-decoration:underline">Details</a>`,
          },
        ],
        data,
      });

      // Responsive column widths: distribute container width by COL_WEIGHTS
      const resizeColumns = () => {
        const containerW = gridContainer.current?.clientWidth || 0;
        if (containerW < 200) return;
        const totalWeight = Object.values(COL_WEIGHTS).reduce((a, b) => a + b, 0);
        grid.config.columns.forEach((col) => {
          const w = COL_WEIGHTS[col.id] ?? 10;
          const px = Math.max(col.minWidth || 60, Math.floor((w / totalWeight) * containerW) - 1);
          col.width = px;
        });
        grid.paint();
      };
      resizeColumns();
      const ro = new ResizeObserver(resizeColumns);
      ro.observe(gridContainer.current);
      // Track for cleanup
      grid._resizeObserver = ro;

      gridRef.current = grid;

      // Track filter changes → applied chips
      grid.data.events.on("filter", () => {
        const chips = [];
        for (const col of grid.config.columns) {
          const filter = grid.getHeaderFilter(col.id);
          if (filter && filter.value) {
            chips.push({ colId: col.id, label: `${col.header[0].text}: ${filter.value}` });
          }
        }
        setAppliedFilters(chips);
      });

      // Row click → navigate to profile
      grid.events.on("cellClick", (row, col) => {
        if (col.id === "_actions") return; // <a> handles it
        navigate(`/students/${encodeURIComponent(row.std_id)}`);
      });

      setLoading(false);
    })();

    return () => {
      cancelled = true;
      if (gridRef.current?._resizeObserver) gridRef.current._resizeObserver.disconnect();
      if (gridRef.current && gridRef.current.destructor) gridRef.current.destructor();
    };
  }, [navigate]);

  const removeFilter = (colId) => {
    const grid = gridRef.current;
    if (!grid) return;
    grid.getHeaderFilter(colId)?.clear?.();
    setAppliedFilters((cur) => cur.filter((c) => c.colId !== colId));
  };

  return (
    <div className="p-4">
      <div className="bg-white rounded shadow-sm border border-gray-200">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200">
          <h1 className="text-lg font-semibold text-gray-800">Student Listing</h1>
          <button className="ml-auto bg-pink-600 hover:bg-pink-700 text-white text-sm px-4 py-1.5 rounded">
            Search
          </button>
          <button className="bg-purple-600 hover:bg-purple-700 text-white text-sm px-4 py-1.5 rounded">
            Export to Excel
          </button>
          <button className="text-sm text-gray-600 hover:text-gray-800">
            Clear Filters
          </button>
        </div>

        {/* Applied filter chips */}
        {appliedFilters.length > 0 && (
          <div className="flex flex-wrap gap-2 px-4 py-3 border-b border-gray-200 bg-gray-50">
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

        <div ref={gridContainer} style={{ width: "100%", height: "calc(100vh - 220px)" }} />
      </div>
    </div>
  );
}

// ---- helpers ----

function renderAvatars(row) {
  const people = [
    { name: row.std_office, label: "Office" },
    { name: row.std_counselor, label: "Counsellor" },
    { name: row.std_adm_officer, label: "Admission Officer" },
  ];
  return people
    .map((p) => avatar(p.name, p.label))
    .join("");
}

function avatar(name, label) {
  const init = initials(name);
  const bg = colorFromString(name);
  return `<span title="${escapeHtml(label)}: ${escapeHtml(name || "")}"
    style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;
    background:${bg};color:#1f2937;font-size:10px;font-weight:600;margin-right:-6px;border:2px solid #fff">${init}</span>`;
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}
