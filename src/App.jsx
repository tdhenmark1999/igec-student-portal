import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import AppShell from "./layout/AppShell.jsx";
import StudentListing from "./pages/StudentListing.jsx";
import StudentProfile from "./pages/StudentProfile.jsx";

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/students" replace />} />
          <Route path="/students"          element={<StudentListing />} />
          <Route path="/students/:id/*"    element={<StudentProfile />} />
          {/* Placeholder routes for the side nav (so links don't 404) */}
          <Route path="*" element={<div className="p-8 text-gray-500">Section coming soon.</div>} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
