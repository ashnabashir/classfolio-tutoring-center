import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider, useApp } from "./app/AppContext";
import { Layout } from "./components/Layout";
import { ErrorState, LoadingState } from "./components/ui";
import { Dashboard } from "./pages/Dashboard";
import { GradebookPage, AttendancePage, TimetablePage } from "./pages/Learning";
import {
  InvoicesPage,
  PackagesPage,
  ReportsPage,
  TimesheetsPage,
} from "./pages/Finance";
import { StudentDetailPage, StudentsPage, TutorsPage } from "./pages/People";
import { AuditPage, SettingsPage } from "./pages/Settings";

const OperationsPage = lazy(() =>
  import("./pages/Operations").then((module) => ({
    default: module.OperationsPage,
  })),
);
const StudioPage = lazy(() =>
  import("./pages/Studio").then((module) => ({
    default: module.StudioPage,
  })),
);
const CommandCenterPage = lazy(() =>
  import("./pages/CommandCenter").then((module) => ({
    default: module.CommandCenterPage,
  })),
);

function RoutedApp() {
  const { loading, error, reset } = useApp();
  if (loading) return <LoadingState />;
  if (error && error.includes("could not be loaded")) {
    return (
      <div className="startup-error">
        <ErrorState message={error} onRetry={reset} />
      </div>
    );
  }
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="students/:id" element={<StudentDetailPage />} />
        <Route path="tutors" element={<TutorsPage />} />
        <Route path="timetable" element={<TimetablePage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="gradebook" element={<GradebookPage />} />
        <Route path="packages" element={<PackagesPage />} />
        <Route path="timesheets" element={<TimesheetsPage />} />
        <Route path="invoices" element={<InvoicesPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route
          path="studio"
          element={
            <Suspense fallback={<LoadingState label="Loading studio" />}>
              <StudioPage />
            </Suspense>
          }
        />
        <Route
          path="operations"
          element={
            <Suspense fallback={<LoadingState label="Loading operations" />}>
              <OperationsPage />
            </Suspense>
          }
        />
        <Route
          path="command"
          element={
            <Suspense fallback={<LoadingState label="Loading command center" />}>
              <CommandCenterPage />
            </Suspense>
          }
        />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="settings/audit" element={<AuditPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <RoutedApp />
      </BrowserRouter>
    </AppProvider>
  );
}
