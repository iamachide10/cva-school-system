

const maximums = [5, 5, 5, 5, 5, 6, 7, 7, 10, 10, 15, 20];
const columns = [
  ...maximums.map((max, i) => ({ key: `a${i + 1}`, label: i + 1, max })),
  { key: "exam", label: "Exam", max: 100 },
];
const round = (n) => Math.round(n * 10) / 10;

export default function MarksSheet({ students, marks, setMarks, readOnly }) {

  function update(id, column, value) {
    if (!/^\d*\.?\d{0,2}$/.test(value) || Number(value) > column.max) return;
    setMarks((m) => ({ ...m, [id]: { ...m[id], [column.key]: value } }));
  }

  function moveDown(e, row, col) {
    const step = { Enter: 1, ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    document.getElementById(`cell-${row + step}-${col}`)?.focus();
  }

  function totals(row = {}) {
    const total = maximums.reduce((sum, _, i) => sum + Number(row[`a${i + 1}`] || 0), 0);
    const classScore = total * 0.5;
    const examScore = Number(row.exam || 0) * 0.5;
    return { total, classScore, examScore, final: classScore + examScore };
  }

  const cell = "border border-border px-2 py-1 text-center";

  return (
    <div className="overflow-auto max-h-[75vh]">
      <table className="border-collapse text-sm">
        <thead className="sticky top-0 z-20 bg-card">
          <tr>
            <th className={`${cell} sticky left-0 bg-card text-left`}>Name of learner</th>
            {columns.slice(0, 12).map((c) => (
              <th key={c.key} className={cell}>{c.label}<div className="text-xs font-normal">/{c.max}</div></th>
            ))}
            <th className={cell}>Total</th>
            <th className={cell}>50%</th>
            <th className={cell}>Exam</th>
            <th className={cell}>50%</th>
            <th className={cell}>Final</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student, row) => {
            const t = totals(marks[student.id]);
            const input = (column, col) => (
              <td key={column.key} className="border border-border p-0">
                <input
                  id={`cell-${row}-${col}`}
                  aria-label={`${student.name}, ${column.label}`}
                  inputMode="decimal"
                  className="w-12 py-2 text-center focus:bg-primary/15 outline-none"
                  value={marks[student.id]?.[column.key] ?? ""}
                  onChange={(e) => update(student.id, column, e.target.value)}
                  onKeyDown={(e) => moveDown(e, row, col)}
                />
              </td>
            );
            return (
              <tr key={student.id}>
                <td className={`${cell} sticky left-0 z-10 bg-card text-left min-w-40`}>
                  {student.no ?? row + 1}. {student.name}
                </td>
                {columns.slice(0, 12).map(input)}
                <td className={cell}>{t.total}</td>
                <td className={cell}>{round(t.classScore)}</td>
                {input(columns[12], 12)}
                <td className={cell}>{round(t.examScore)}</td>
                <td className={`${cell} font-semibold`}>{round(t.final)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
