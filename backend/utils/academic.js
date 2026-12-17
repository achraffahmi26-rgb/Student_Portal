// Shared academic calculations: per-module averages, coefficient-weighted
// general average (/20) and GPA (/4). Used by GET /api/student/my-status
// and by the virtual assistant so both always quote the same numbers.
//
// Module average rule (same as the dashboard): 0.4 * CC + 0.6 * Exam when
// both exist, otherwise whichever mark exists (mean of CC marks if several).

const round2 = (value) => Math.round(value * 100) / 100;

// grades: rows with mark, exam_type, module_id, semester and an included
// `module` ({ name, code, coefficient }) when available.
function computeModuleAverages(grades) {
  const byKey = new Map();
  for (const grade of grades || []) {
    const key = `${grade.module_id}-${grade.semester || 'S1'}`;
    if (!byKey.has(key)) {
      byKey.set(key, {
        module_id: grade.module_id,
        semester: grade.semester || 'S1',
        name: grade.module ? grade.module.name : null,
        code: grade.module ? grade.module.code : null,
        coefficient: grade.module ? parseFloat(grade.module.coefficient) || 1 : 1,
        _cc: [],
        _exam: null
      });
    }
    const entry = byKey.get(key);
    if (grade.exam_type === 'Exam') entry._exam = parseFloat(grade.mark);
    else entry._cc.push(parseFloat(grade.mark));
  }

  return [...byKey.values()].map((entry) => {
    const ccAverage = entry._cc.length
      ? entry._cc.reduce((sum, mark) => sum + mark, 0) / entry._cc.length
      : null;
    let average = null;
    if (ccAverage !== null && entry._exam !== null) average = ccAverage * 0.4 + entry._exam * 0.6;
    else if (entry._exam !== null) average = entry._exam;
    else if (ccAverage !== null) average = ccAverage;
    const { _cc, _exam, ...rest } = entry;
    return { ...rest, average: average === null ? null : round2(average) };
  }).filter((entry) => entry.average !== null);
}

// Weighted by module coefficient. Returns { weightedAverage, gpa,
// totalCoefficient, moduleAverages, weakModules } with nulls when the
// student has no grades yet (never invents a 0 average as if it were real
// for GPA purposes; callers decide how to display "no grades").
function computeAcademicSummary(grades) {
  const moduleAverages = computeModuleAverages(grades);
  const totalCoefficient = moduleAverages.reduce((sum, m) => sum + m.coefficient, 0);
  const weightedAverage = totalCoefficient > 0
    ? moduleAverages.reduce((sum, m) => sum + m.average * m.coefficient, 0) / totalCoefficient
    : null;
  const weakModules = moduleAverages
    .filter((m) => m.average < 10)
    .sort((a, b) => a.average - b.average);
  return {
    moduleAverages,
    totalCoefficient: round2(totalCoefficient),
    weightedAverage: weightedAverage === null ? null : round2(weightedAverage),
    // GPA on a 4.0 scale, linear conversion from the /20 weighted average.
    gpa: weightedAverage === null ? null : round2((weightedAverage / 20) * 4),
    gpaScale: 4,
    weakModules
  };
}

module.exports = { computeModuleAverages, computeAcademicSummary, round2 };
