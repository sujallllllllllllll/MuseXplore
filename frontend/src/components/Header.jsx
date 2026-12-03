import AccessibilityBar from './AccessibilityBar';
import AITogglePanel from '../modules/ai/components/AITogglePanel.jsx';
import GestureToast from '../modules/ai/components/GestureToast.jsx';
import { Link, useLocation } from 'react-router-dom';

export default function Header() {
  const location = useLocation();

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 glass">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">

          {/* MuseXplore branding */}
          <Link to="/" className="flex items-center gap-3 no-underline group flex-shrink-0" aria-label="Home">
            <div className="relative flex-shrink-0 w-9 h-9 rounded-xl
              bg-gradient-to-br from-primary-500 to-primary-700
              flex items-center justify-center
              shadow-lg shadow-primary-500/30
              group-hover:shadow-primary-500/50 transition-shadow duration-300">
              <span className="text-base text-white font-black select-none">M</span>
            </div>
            <div className="leading-none hidden sm:block">
              <span className="block text-sm font-black tracking-tight text-gray-900 dark:text-slate-50">
                MuseXplore
              </span>
              <span className="block text-[10px] font-semibold tracking-[0.14em] uppercase text-gray-500 dark:text-slate-400 mt-0.5">
                Interactive Exhibit Guide
              </span>
            </div>
          </Link>

          {/* Staff QR link — subtle nav item */}
          <Link
            to="/qr-codes"
            className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold
              transition-all duration-200 ml-auto mr-3
              ${location.pathname === '/qr-codes'
                ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800'
              }`}
            title="Staff QR Code Management"
          >
            <span>🔲</span>
            <span>QR Codes</span>
          </Link>

          {/* AI Interaction Mode Toggle */}
          <AITogglePanel />

          {/* Accessibility controls */}
          <AccessibilityBar />
        </div>
      </header>

      {/* Gesture feedback toast — rendered outside header flow */}
      <GestureToast />
    </>
  );
}

