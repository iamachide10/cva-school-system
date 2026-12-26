import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/layout/Layout";
import AuthPage from "./pages/AuthPage";
import Approvals from "./pages/Approvals";
import MarksSheet from "./features/marks/components/MarksSheet";
import Teachers from "./pages/admin/Teachers";
import Setup from "./pages/admin/Setup";
import Students from "./pages/admin/Students";
import RecordMarks from "./features/marks/pages/RecordMarks";
import MyClass from "./pages/teacher/MyClass";
import Removals from "./pages/admin/Removals";
import ForgotPassword from "./pages/ForgotPassword";
import ReportCards from "./pages/admin/ReportCards";
import { useSyncExternalStore } from "react";
import FullScreenLoader from "./components/common/Loader";
import { subscribe, isBusy } from "./services/api";

const students = [{ id: 1, name: "Mensah Kofi" }, { id: 2, name: "Owusu Yaw" }];

function GlobalLoader() {
  return useSyncExternalStore(subscribe, isBusy) ? <FullScreenLoader /> : null;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
      <Route path="/admin/setup" element={<Layout role="admin" title="School setup"><Setup /></Layout>} />
      <Route path="/admin/students" element={<Layout role="admin" title="Students"><Students /></Layout>} />
      <Route path="/my-class" element={<Layout role="teacher" title="My Class"><MyClass /></Layout>} />
      <Route path="/admin" element={<Layout role="admin" title="Approvals"><Approvals /><Removals /></Layout>} />
        <Route path="/login" element={<AuthPage />} />
<Route path="/admin/reports" element={<Layout role="admin" title="Report Cards"><ReportCards /></Layout>} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/admin/teachers" element={<Layout role="admin" title="Teachers"><Teachers /></Layout>} />
        <Route path="/register" element={<AuthPage register />} />
        <Route path="/admin" element={<Layout role="admin" title="Pending teachers"><Approvals /></Layout>} />
        <Route path="/marks" element={<Layout role="teacher" title="Record marks"><RecordMarks /></Layout>} />
        <Route path="/marks" element={
          <Layout role="teacher" title="Record marks">
            <div className="bg-card border border-border rounded-2xl p-3"><MarksSheet students={students} /></div>
          </Layout>
        } />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  );
}