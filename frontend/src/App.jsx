import { Routes, Route } from 'react-router-dom';
import { useAccessibility } from './context/AccessibilityContext';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ExhibitPage from './pages/ExhibitPage';
import QRManagementPage from './pages/QRManagementPage';
import CameraPIP from './modules/ai/components/CameraPIP.jsx';

function App() {
  const { darkMode } = useAccessibility();

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen flex flex-col bg-surface-light dark:bg-museum-dark text-gray-900 dark:text-gray-100 transition-colors duration-300">
        <Header />
        <main className="flex-1">
          <Routes>
            <Route path="/"           element={<HomePage />} />
            <Route path="/exhibit/:id" element={<ExhibitPage />} />
            <Route path="/qr-codes"   element={<QRManagementPage />} />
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
