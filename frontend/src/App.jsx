import { useSyncExternalStore } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import FullScreenLoader from "./components/common/Loader";
import { subscribe, isBusy } from "./services/api";
import Layout from "./components/layout/Layout";
import AuthPage from "./pages/AuthPage";
import Approvals from "./pages/Approvals";
import Setup from "./pages/admin/Setup";
import Students from "./pages/admin/Students";
import Teachers from "./pages/admin/Teachers";
import Removals from "./pages/admin/Removals";
import ReportCards from "./pages/admin/ReportCards";
import MyClass from "./pages/teacher/MyClass";
import RecordMarks from "./features/marks/pages/RecordMarks";
import Classes from "./pages/admin/Classes";
import StaffList from "./pages/admin/StaffList";
import ForgotPassword from "./pages/ForgotPassword";


function GlobalLoader() {
  return useSyncExternalStore(subscribe, isBusy) ? <FullScreenLoader /> : null;
}

const page = (role, title, content) => <Layout role={role} title={title}>{content}</Layout>;

export default function App() {
  return (
    <BrowserRouter>
      <GlobalLoader />
      <Routes>
        <Route path="/admin/classes" element={page("admin", "Classes", <Classes />)} />
        <Route path="/admin/teachers" element={page("admin", "Teachers", <><Teachers /><StaffList /></>)} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage register />} />
        <Route path="/admin" element={page("admin", "Approvals", <><Approvals /><Removals /></>)} />
        <Route path="/admin/setup" element={page("admin", "School setup", <Setup />)} />
        <Route path="/admin/students" element={page("admin", "Students", <Students />)} />
        <Route path="/admin/teachers" element={page("admin", "Teachers", <Teachers />)} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/admin/reports" element={page("admin", "Report Cards", <ReportCards />)} />
        <Route path="/my-class" element={page("teacher", "My Class", <MyClass />)} />
        <Route path="/marks" element={page("teacher", "Record marks", <RecordMarks />)} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}