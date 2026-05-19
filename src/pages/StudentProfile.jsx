import { useEffect, useState } from "react";
import { useParams, NavLink, Routes, Route, Navigate, Link } from "react-router-dom";
import { findStudent, initials, colorFromString } from "../lib/data.js";
import { stageBadgeHtml, parseStage, stageClass } from "../lib/stage.js";
import { showDistinctLevel, levelCode, levelColor } from "../lib/levels.js";

const SECTIONS = [
  { id: "overview",  label: "Overview" },
  { id: "timeline",  label: "Timeline" },
  { id: "profile",   label: "Profile" },
  { id: "programs",  label: "Programs" },
  { id: "crm",       label: "CRM" },
  { id: "documents", label: "Documents" },
];

export default function StudentProfile() {
  const { id } = useParams();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    findStudent(id).then((s) => {
      setStudent(s);
      setLoading(false);
    });
  }, [id]);

  if (loading) return <div className="p-8 text-gray-500">Loading…</div>;
  if (!student) return <div className="p-8 text-red-600">Student not found.</div>;

  const init = initials(student.std_name);
  const bg = colorFromString(student.std_name);

  return (
    <div className="flex flex-col h-full">
      {/* Sticky student basic info */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-6 py-3 shadow-sm">
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
          <Link to="/students" className="text-pink-600 hover:underline">← Back to Listing</Link>
        </div>
        <div className="flex items-center gap-4">
          <span
            className="inline-flex items-center justify-center w-14 h-14 rounded-full font-semibold text-lg"
            style={{ background: bg, color: "#1f2937" }}
          >
            {init}
          </span>
          <div className="flex-1">
            <h1 className="text-xl font-semibold text-gray-900">{student.std_name}</h1>
            <div className="text-sm text-gray-600 flex flex-wrap gap-x-4 gap-y-1 mt-1">
              <span>{student.std_email}</span>
              <span>{student.std_phone_mobile}</span>
              <span>{student.std_nationality}</span>
              <span>CRM: {student.std_crm_number}</span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span dangerouslySetInnerHTML={{ __html: stageBadgeHtml(student.std_stage) }} />
            <span className="text-xs text-gray-500">{student.std_office}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Vertical sub-nav (per spec: NOT horizontal tabs) */}
        <nav className="w-44 shrink-0 bg-white border-r border-gray-200 py-3">
          {SECTIONS.map((s) => (
            <NavLink
              key={s.id}
              to={s.id}
              className={({ isActive }) =>
                `block px-4 py-2 text-sm border-l-2 ${
                  isActive
                    ? "border-pink-600 bg-pink-50 text-pink-700 font-medium"
                    : "border-transparent text-gray-700 hover:bg-gray-50"
                }`
              }
            >
              {s.label}
            </NavLink>
          ))}
        </nav>

        {/* Body */}
        <div className="flex-1 overflow-auto p-6">
          <Routes>
            <Route index element={<Navigate to="programs" replace />} />
            <Route path="overview"  element={<OverviewSection  s={student} />} />
            <Route path="timeline"  element={<Placeholder      title="Timeline" />} />
            <Route path="profile"   element={<PersonalSection  s={student} />} />
            <Route path="programs"  element={<ProgramsSection  s={student} />} />
            <Route path="crm"       element={<CRMSection       s={student} />} />
            <Route path="documents" element={<Placeholder      title="Documents" />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

function OverviewSection({ s }) {
  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-gray-800">Overview</h2>
      <p className="text-sm text-gray-600">
        Quick snapshot. Programs section is the main focus — see the Programs tab.
      </p>
    </div>
  );
}

function ProgramsSection({ s }) {
  const programs = s.programs || [];
  const distinctLevels = showDistinctLevel(programs);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-semibold text-gray-800">Programs ({programs.length})</h2>
        <div className="flex gap-1 ml-auto">
          {distinctLevels.map((lvl) => {
            const code = levelCode(lvl);
            return (
              <span
                key={lvl}
                title={lvl}
                className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[10px] font-bold border-2 border-white shadow-sm"
                style={{ background: levelColor(code), color: "#1f2937" }}
              >
                {code}
              </span>
            );
          })}
        </div>
      </div>

      {programs.length === 0 && (
        <div className="text-sm text-gray-500">No programs.</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {programs.map((p) => (
          <ProgramCard key={p.opp_id} p={p} />
        ))}
      </div>
    </div>
  );
}

function ProgramCard({ p }) {
  const stage = parseStage(p.opp_salaes_stage);
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <div className="text-sm text-gray-500">{p.opp_institute_name}</div>
          <div className="font-medium text-gray-900 leading-snug">{p.opp_name}</div>
        </div>
        <span className={`status-cell ${stageClass(stage.base)}`}>{stage.base || p.opp_salaes_stage}</span>
      </div>
      <div className="grid grid-cols-2 gap-y-2 gap-x-4 mt-3 text-sm">
        <Field label="Level"           value={p.opp_course_level} />
        <Field label="Commence"        value={p.opp_commence_date} />
        <Field label="Last Stage Chg." value={p.opp_last_stage_change_date} />
        <Field label="Office"          value={p.opp_office} />
        <Field label="Counsellor"      value={p.opp_counselor} />
        <Field label="Adm. Officer"    value={p.opp_adm_officer} />
      </div>
    </div>
  );
}

function PersonalSection({ s }) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-800">Personal Information</h2>
      <div className="bg-white border border-gray-200 rounded-lg p-4 grid grid-cols-2 gap-y-3 gap-x-6 text-sm">
        <Field label="Full Name"   value={s.std_name} />
        <Field label="Email"       value={s.std_email} />
        <Field label="Mobile"      value={s.std_phone_mobile} />
        <Field label="Date of Birth" value={s.std_dob} />
        <Field label="Gender"      value={s.std_gender} />
        <Field label="Passport"    value={s.std_passport} />
        <Field label="Nationality" value={s.std_nationality} />
      </div>
    </div>
  );
}

function CRMSection({ s }) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-800">CRM Information</h2>
      <div className="bg-white border border-gray-200 rounded-lg p-4 grid grid-cols-2 gap-y-3 gap-x-6 text-sm">
        <Field label="CRM Number"   value={s.std_crm_number} />
        <Field label="Lead Source"  value={s.std_lead_source} />
        <Field label="Date Entered" value={s.std_date_entered} />
        <Field label="Created By"   value={s.std_created_by} />
        <Field label="Office"       value={s.std_office} />
        <Field label="Subagent"     value={s.std_subagent} />
        <Field label="Counsellor"   value={s.std_counselor} />
        <Field label="Adm. Officer" value={s.std_adm_officer} />
      </div>
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <div className="text-xs text-gray-500 uppercase tracking-wide">{label}</div>
      <div className="text-gray-900">{value || "—"}</div>
    </div>
  );
}

function Placeholder({ title }) {
  return (
    <div className="text-sm text-gray-500">
      <h2 className="text-lg font-semibold text-gray-800 mb-2">{title}</h2>
      <p>Coming soon.</p>
    </div>
  );
}
