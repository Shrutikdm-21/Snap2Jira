import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { ToastProvider } from "./components/StatusToast";
import { BugReportPage } from "./pages/BugReportPage";
import { SettingsPage } from "./pages/SettingsPage";

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Navbar />
        <Routes>
          <Route path="/" element={<BugReportPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  );
}
