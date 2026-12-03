import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAccessibility } from './context/AccessibilityContext';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ExhibitPage from './pages/ExhibitPage';
import QRManagementPage from './pages/QRManagementPage';
import StaffLoginPage from './pages/StaffLoginPage';
import CameraPIP from './modules/ai/components/CameraPIP.jsx';
import { getStaffToken } from './services/api';

function ProtectedStaffRoute({ children }) {
  const location = useLocation();
  if (!getStaffToken()) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return children;
}

function App() {
  const { darkMode } = useAccessibility();

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen flex flex-col bg-surface-light dark:bg-museum-dark text-gray-900 dark:text-gray-100 transition-colors duration-300">
        <Header />
        <main className="flex-1">
          <Routes>
            <Route path="/"            element={<HomePage />} />
            <Route path="/exhibit/:id" element={<ExhibitPage />} />
            <Route path="/login"       element={<StaffLoginPage />} />
            <Route
              path="/qr-codes"
              element={
                <ProtectedStaffRoute>
                  <QRManagementPage />
                </ProtectedStaffRoute>
              }
            />
          </Routes>
        </main>
        <Footer />

        {/* Floating AI Camera Preview PIP overlay */}
        <CameraPIP />
      </div>
    </div>
  );
}

export default App;
