// Centralised data loader: fetches /students.json, normalises a couple of data quirks
// (leading-space office, nulls), and caches in memory for the session.

let cache = null;

export async function loadStudents() {
  if (cache) return cache;
  const res = await fetch("/students.json");
  if (!res.ok) throw new Error("Failed to load students.json");
  const raw = await res.json();
  cache = raw.map(normalise);
  return cache;
}

export async function findStudent(id) {
  const all = await loadStudents();
  return all.find((s) => s.std_id === id) || null;
}

function normalise(s) {
  return {
    ...s,
    std_office: (s.std_office || "").trim(), // " Baghdad-Office" bug
    std_created_by: s.std_created_by || "",
    std_lead_source: s.std_lead_source || "",
    programs: Array.isArray(s.programs) ? s.programs : [],
  };
}

// Return initials from a name string ("Anas Tarman Counselor" -> "AT")
export function initials(name) {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

// Deterministic colour from a string (for avatar bg)
export function colorFromString(str) {
  const palette = [
    "#fda4af", "#fdba74", "#fcd34d", "#86efac", "#67e8f9",
    "#93c5fd", "#a5b4fc", "#c4b5fd", "#f0abfc", "#fb7185",
  ];
  if (!str) return palette[0];
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}
