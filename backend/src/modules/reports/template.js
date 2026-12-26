const safe = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function card({ name, className, term, grades, average }) {
  return `<section>
    <div class="header"><h1>CHRIST VICTORY ACADEMY</h1><p>Student Academic Report - ${safe(term)}</p></div>
    <p><strong>Name:</strong> ${safe(name)}</p>
    <p class="class"><strong>Class:</strong> ${safe(className)}</p>
    <table>
      <thead><tr><th>Subject</th><th class="score">Score</th></tr></thead>
      <tbody>${grades.map((g) => `<tr><td>${safe(g.subject)}</td><td class="score">${g.score ?? "—"}</td></tr>`).join("")}</tbody>
    </table>
    <p><strong>Average:</strong> ${average}</p>
  </section>`;
}

export const buildHTML = (students) => `<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; color: #222; }
  section { padding: 40px; break-after: page; }
  section:last-child { break-after: auto; }
  .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 12px; margin-bottom: 20px; }
  .class { margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
  th, td { border: 1px solid #999; padding: 8px 10px; font-size: 13px; text-align: left; }
  th { background: #f0f0f0; }
  .score { text-align: center; }
</style></head><body>${students.map(card).join("")}</body></html>`;