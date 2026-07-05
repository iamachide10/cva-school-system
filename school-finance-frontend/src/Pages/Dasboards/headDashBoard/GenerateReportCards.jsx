import { useState, useEffect, useRef } from "react";
import BACKEND_URL from "../../../utils/backend";

const TERMS = ["Term 1", "Term 2", "Term 3"];

export default function GenerateReportCards() {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedTerm, setSelectedTerm] = useState(TERMS[0]);
  const [studentCount, setStudentCount] = useState(null);
  const [countLoading, setCountLoading] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState({ completed: 0, total: 0 });
  const [jobId, setJobId] = useState(null);
  const [jobDone, setJobDone] = useState(false);

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const pollRef = useRef(null);

useEffect(() => {
  const fetchClasses = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/classes/getallclasses`);
      if (res.ok) {
        const data = await res.json();
        console.log("classes response:", data); // check the shape in console
        setClasses(Array.isArray(data) ? data : data.result || data.data || []);
      }
    } catch (e) {
      console.log("Error fetching classes:", e);
    }
  };
  fetchClasses();
}, []);

  useEffect(() => {
    if (!selectedClass) {
      setStudentCount(null);
      return;
    }

    const fetchCount = async () => {
      setCountLoading(true);
      try {
        const res = await fetch(`${BACKEND_URL}/api/reports/student-count/${selectedClass}`);
        if (res.ok) {
          const result = await res.json();
          setStudentCount(result.count);
        }
      } catch (e) {
        console.log(e);
      }
      setCountLoading(false);
    };
    fetchCount();
  }, [selectedClass]);

  const handleGenerate = async () => {
    setSuccess("");
    setError("");

    if (!selectedClass) {
      return setError("Please select a class.");
    }

    setGenerating(true);
    setJobDone(false);
    const data = { classId: selectedClass, term: selectedTerm };

    try {
      const res = await fetch(`${BACKEND_URL}/api/reports/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        const result = await res.json();
        setJobId(result.jobId);
        setProgress({ completed: 0, total: result.total });
        pollRef.current = setInterval(() => pollStatus(result.jobId), 2000);
      } else {
        const result = await res.json();
        setError(result.message || "Failed to start report generation.");
        setGenerating(false);
      }
    } catch (e) {
      setError("Network error. Please try again.");
      console.log(e);
      setGenerating(false);
    }
  };

  const pollStatus = async (id) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/reports/status/${id}`);
      if (res.ok) {
        const result = await res.json();
        setProgress({ completed: result.completed, total: result.total });

        if (result.status === "done") {
          clearInterval(pollRef.current);
          setGenerating(false);
          setJobDone(true);
          setSuccess("Report cards generated successfully.");
        } else if (result.status === "failed") {
          clearInterval(pollRef.current);
          setGenerating(false);
          setError("Report generation failed. Please try again.");
        }
      }
    } catch (e) {
      console.log(e);
    }
  };

  const handleDownload = () => {
    window.open(`${BACKEND_URL}/api/reports/download/${jobId}`, "_blank");
  };

  const handlePrint = () => {
    const printWindow = window.open(`${BACKEND_URL}/api/reports/download/${jobId}`, "_blank");
    if (printWindow) {
      printWindow.addEventListener("load", () => printWindow.print());
    }
  };

  const percent = progress.total ? Math.round((progress.completed / progress.total) * 100) : 0;

  return (
    <div className="max-w-md mx-auto bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-1">Report Cards</h2>
      <p className="text-sm text-gray-500 mb-5">Generate and print report cards for a class.</p>

      <div className="space-y-3 mb-5">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Class</label>
          <select
            value={selectedClass}
            onChange={(e) => {setSelectedClass(e.target.value)  } }
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select a class</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Term</label>
          <select
            value={selectedTerm}
            onChange={(e) => setSelectedTerm(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {TERMS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {selectedClass && (
          <p className="text-xs text-gray-500">
            {countLoading ? "Checking class size..." : `${studentCount ?? 0} student${studentCount === 1 ? "" : "s"} in this class`}
          </p>
        )}
      </div>

      <button
        onClick={handleGenerate}
        disabled={!selectedClass || generating}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
      >
        {generating ? "Generating..." : "Generate Report Cards"}
      </button>

      {generating && (
        <div className="mt-5">
          <div className="flex justify-between text-xs text-gray-500 mb-1.5">
            <span>{progress.completed} / {progress.total} students</span>
            <span>{percent}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}

      {jobDone && (
        <div className="mt-4 flex gap-2">
          <button
            onClick={handleDownload}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
          >
            Download
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 bg-gray-800 hover:bg-gray-900 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
          >
            Print
          </button>
        </div>
      )}

      {success && (
        <p className="mt-4 text-sm text-green-700 bg-green-50 border border-green-100 rounded-lg px-3 py-2">
          {success}
        </p>
      )}

      {error && (
        <p className="mt-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
    </div>
  );
}