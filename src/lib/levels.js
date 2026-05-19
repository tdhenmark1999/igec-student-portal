// Adapted from the showDistinctLevel function provided by the client.
// Note: data uses `opp_course_level` (not `op_level`), so we read both keys.
// Order matters — it groups levels logically (lowest → highest qualification).

export function showDistinctLevel(oppsarray) {
  const levels = [];
  for (let i = 0; i < oppsarray.length; i++) {
    const oppsLevel = oppsarray[i].op_level ?? oppsarray[i].opp_course_level;
    if (oppsLevel && !levels.includes(oppsLevel)) {
      levels.push(oppsLevel);
    }
  }
  const sortedLevels = [];
  if (levels.indexOf("Language Course") > -1) sortedLevels.push("Language Course");
  if (levels.indexOf("Foundation") > -1) sortedLevels.push("Foundation");
  if (levels.indexOf("Vocational Course") > -1) sortedLevels.push("Vocational Course");
  if (levels.indexOf("Associate") > -1) sortedLevels.push("Associate");
  if (levels.indexOf("Diploma") > -1) sortedLevels.push("Diploma");
  if (levels.indexOf("Advanced Diploma") > -1) sortedLevels.push("Advanced Diploma");
  if (levels.indexOf("Undergraduate") > -1) sortedLevels.push("Undergraduate");
  if (levels.indexOf("Bachelors") > -1) sortedLevels.push("Undergraduate");
  if (levels.indexOf("Post-Graduate Qualifying Program") > -1) sortedLevels.push("PG Qualifying Program");
  if (levels.indexOf("Graduate") > -1) sortedLevels.push("Graduate");
  if (levels.indexOf("Postgraduate") > -1) sortedLevels.push("Postgraduate");
  if (levels.indexOf("MPhil") > -1) sortedLevels.push("MPhil");
  if (levels.indexOf("PhD") > -1) sortedLevels.push("PhD");
  return sortedLevels;
}

// Map a long level name → short code shown inside the round avatar
// Client said: UG / PG / DIP / PhD / EN. Other levels get sensible short codes.
const LEVEL_TO_CODE = {
  "Language Course": "EN",
  "Foundation": "FND",
  "Vocational Course": "VOC",
  "Associate": "ASC",
  "Diploma": "DIP",
  "Advanced Diploma": "DIP",
  "Undergraduate": "UG",
  "Bachelors": "UG",
  "PG Qualifying Program": "PGQ",
  "Graduate": "PG",
  "Postgraduate": "PG",
  "MPhil": "MPh",
  "PhD": "PhD",
};

// Each code gets a deterministic colour (kept distinct from office colours)
const CODE_TO_COLOR = {
  EN:  "#bae6fd",
  FND: "#fde68a",
  VOC: "#fcd34d",
  ASC: "#a7f3d0",
  DIP: "#86efac",
  UG:  "#93c5fd",
  PGQ: "#c4b5fd",
  PG:  "#a78bfa",
  MPh: "#f0abfc",
  PhD: "#f9a8d4",
};

export function levelCode(longName) {
  return LEVEL_TO_CODE[longName] || (longName || "?").slice(0, 3).toUpperCase();
}

export function levelColor(code) {
  return CODE_TO_COLOR[code] || "#e5e7eb";
}
