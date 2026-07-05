import { schoolImage } from "./pdfService.js";

export const buildReportCardHTML = (student) => {
  const { name, className, term, imageBase64, grades, average } = student;
  

  const gradeRows = grades
    .map((g) => `<tr><td>${g.subject}</td><td class="score">${g.score}</td></tr>`)
    .join("");

  return `
  <html>
  <head>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: Arial, sans-serif; padding: 40px; color: #222; }
      .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 12px; margin-bottom: 20px; }
      .student-info { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; color: red; }
      .student-info img { width: 90px; height: 90px; object-fit: cover; border: 1px solid #ccc; border-radius: 4px; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
      th, td { border: 1px solid #999; padding: 8px 10px; font-size: 13px; text-align: left; }
      th { background: #f0f0f0; }
      .score { text-align: center; }
    </style>
  </head>
  <body>
    <div class="header"><h1>ABC SCHOOL</h1><p>Student Academic Report - ${term}</p></div>
    <div class="student-info">
      <div><p><strong>Name:</strong> ${name}</p><p><strong>Class:</strong> ${className}</p></div>
      ${imageBase64 ? `<img src="${imageBase64}" />` : `<img src="${schoolImage}" />`}
    </div>
    <table>
      <thead><tr><th>Subject</th><th>Score</th></tr></thead>
      <tbody>${gradeRows}</tbody>
    </table>
    <p><strong>Average:</strong> ${average}</p>
  </body>
  </html>`;
};