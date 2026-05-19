import { NavLink, Outlet } from "react-router-dom";

const NAV = [
  { label: "Dashboards", to: "/dashboards" },
  { label: "SubAgents", to: "/subagents" },
  { label: "Revenue & Expenses", to: "/revenue" },
  { label: "Performance", to: "/performance" },
  { label: "Misc", to: "/misc" },
  { label: "All Students", to: "/students" },
  { label: "My Students New", to: "/my-students" },
  { label: "All Programs", to: "/programs" },
  { label: "All Leads", to: "/leads" },
  { label: "Leads Assignment", to: "/leads-assignment" },
  { label: "Assignment Dashboard", to: "/assignment-dashboard" },
  { label: "IGEC Agreements", to: "/agreements" },
  { label: "Scholarships", to: "/scholarships" },
  { label: "Institute Documents", to: "/institute-docs" },
];

export default function AppShell() {
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Side nav */}
      <aside className="w-60 shrink-0 bg-white border-r border-gray-200 flex flex-col">
        <div className="px-4 py-4 border-b border-gray-200">
          <div className="text-pink-600 font-semibold text-sm leading-tight">
            International Group for
            <br />
            Educational Consultancy
          </div>
        </div>
        <div className="px-4 py-3 text-sm font-medium text-gray-700">
          Mohammad Nimrawi
        </div>
        <nav className="flex-1 overflow-y-auto text-sm">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `block px-4 py-2 hover:bg-gray-100 ${
                  isActive ? "bg-pink-50 text-pink-700 font-medium" : "text-gray-700"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="px-4 py-3 border-t border-gray-200 text-sm text-gray-600">
          Logout
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-14 bg-white border-b border-gray-200 flex items-center px-4 gap-3">
          <button className="text-gray-500 hover:text-gray-700">←</button>
          <div className="text-pink-600 font-medium">Dashboards</div>
          <div className="ml-auto flex items-center gap-3">
            <input
              type="search"
              placeholder="Global Search"
              className="border border-gray-300 rounded px-3 py-1.5 text-sm w-72"
            />
            <button className="bg-pink-600 hover:bg-pink-700 text-white text-sm px-4 py-1.5 rounded">
              Search
            </button>
            <button className="bg-yellow-400 hover:bg-yellow-500 text-black text-sm px-4 py-1.5 rounded">
              Tasks
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
