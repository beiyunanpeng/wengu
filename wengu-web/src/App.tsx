import { Navigate, Route, Routes } from "react-router-dom";

import AppLayout from "./components/AppLayout";
import BackupPage from "./pages/BackupPage";
import BankPage from "./pages/BankPage";
import CoveragePage from "./pages/CoveragePage";
import DashboardPage from "./pages/DashboardPage";
import IntakePage from "./pages/IntakePage";
import LocalSeedPage from "./pages/LocalSeedPage";
import MistakeDetailPage from "./pages/MistakeDetailPage";
import MistakesPage from "./pages/MistakesPage";
import ParentPage from "./pages/ParentPage";
import PrintDictationSheetPage from "./pages/PrintDictationSheetPage";
import PrintMistakesPage from "./pages/PrintMistakesPage";
import PaperAdminPage from "./pages/PapersAdminPage";
import PapersPage from "./pages/PapersPage";
import PrintPaperPage from "./pages/PrintPaperPage";
import PracticePage from "./pages/PracticePage";
import RecitationsPage from "./pages/RecitationsPage";
import RecordsPage from "./pages/RecordsPage";
import ReviewCalendarPage from "./pages/ReviewCalendarPage";
import ReviewPage from "./pages/ReviewPage";
import SchedulePage from "./pages/SchedulePage";
import SetupPage from "./pages/SetupPage";
import { ParentSessionProvider } from "./parent/ParentSession";
import { SetupStatusProvider } from "./setup/SetupStatus";

export default function App() {
  return (
    <ParentSessionProvider>
      <SetupStatusProvider>
        <Routes>
          <Route path="print/mistakes" element={<PrintMistakesPage />} />
          <Route path="print/paper" element={<PrintPaperPage />} />
          <Route path="print/dictation" element={<PrintDictationSheetPage />} />
          <Route element={<AppLayout />}>
            <Route index element={<Navigate to="/import" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="import" element={<Navigate to="/intake" replace />} />
            <Route path="intake" element={<IntakePage />} />
            <Route path="mistakes" element={<MistakesPage />} />
            <Route path="mistakes/:mistakeId" element={<MistakeDetailPage />} />
            <Route path="practice" element={<PracticePage />} />
            <Route path="review" element={<ReviewPage />} />
            <Route path="recitations" element={<RecitationsPage />} />
            <Route path="schedule" element={<SchedulePage />} />
            <Route path="review-calendar" element={<ReviewCalendarPage />} />
            <Route path="coverage" element={<CoveragePage />} />
            <Route path="papers" element={<PapersPage />} />
            <Route path="papers-admin" element={<PaperAdminPage />} />
            <Route path="records" element={<RecordsPage />} />
            <Route path="bank" element={<BankPage />} />
            <Route path="local-seed" element={<LocalSeedPage />} />
            <Route path="backup" element={<BackupPage />} />
            <Route path="parent" element={<ParentPage />} />
            <Route path="setup" element={<SetupPage />} />
            <Route path="*" element={<Navigate to="/import" replace />} />
          </Route>
        </Routes>
      </SetupStatusProvider>
    </ParentSessionProvider>
  );
}
