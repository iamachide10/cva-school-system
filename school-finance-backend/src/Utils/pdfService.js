import puppeteer from "puppeteer";
import fs from "fs";
import path from "path";
import { PDFDocument } from "pdf-lib";
import { buildReportCardHTML } from "./reportCardTemplate.js";
import { updateJob } from "./jobStore.js";


const imagePath = path.join(process.cwd(), "../school-finance-backend/src/assets", "myself2 (2).jpg");

export const schoolImage = `data:image/jpeg;base64,${fs
  .readFileSync(imagePath)
  .toString("base64")}`;


const OUTPUT_DIR = path.join(process.cwd(), "storage", "report-cards");
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

export const generateBatchPDF = async (students, jobId, batchLabel) => {
  updateJob(jobId, { status: "processing" });

  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });

  const buffers = [];

  try {
    for (let i = 0; i < students.length; i++) {
      const page = await browser.newPage();
      await page.setContent(buildReportCardHTML(students[i]), { waitUntil: "networkidle0" });
      const pdfBuffer = await page.pdf({ format: "A4", printBackground: true });
      buffers.push(pdfBuffer);
      await page.close();
      updateJob(jobId, { completed: i + 1 });
    }

    const merged = await PDFDocument.create();
    for (const buffer of buffers) {
      const doc = await PDFDocument.load(buffer);
      const pages = await merged.copyPages(doc, doc.getPageIndices());
      pages.forEach((p) => merged.addPage(p));
    }

    const filePath = path.join(OUTPUT_DIR, `${batchLabel}-${jobId}.pdf`);
    fs.writeFileSync(filePath, await merged.save());

    updateJob(jobId, { status: "done", filePath, completed: students.length });
    return filePath;
  } catch (err) {
    updateJob(jobId, { status: "failed", error: err.message });
    throw err;
  } finally {
    await browser.close();
  }
};