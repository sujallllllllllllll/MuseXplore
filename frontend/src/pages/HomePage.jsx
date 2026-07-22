import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchExhibitList } from '../services/api';
import QRScanner from '../components/QRScanner';

export default function HomePage() {
  const [exhibits, setExhibits]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showScanner, setShowScanner] = useState(false);

  useEffect(() => {
    fetchExhibitList()
      .then((data) => setExhibits(data.exhibits || []))
      .catch(() => setExhibits([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col justify-center pt-20 pb-20 px-6">
      <div className="max-w-2xl mx-auto w-full space-y-16 animate-fade-in">

        {/* ── HERO ── */}
        <section className="text-center space-y-6">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-[2rem]
            bg-gradient-to-br from-primary-500 via-primary-600 to-primary-700
            shadow-museum mb-3 transform hover:scale-105 transition-transform duration-300">
            <span className="text-5xl text-white font-black select-none">M</span>
          </div>

          <div>
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-black text-gray-900 dark:text-slate-50 tracking-tight leading-tight mb-2">
              MuseXplore
            </h1>
            <p className="text-xs sm:text-sm font-black tracking-museum text-primary-600 dark:text-primary-400 uppercase">
              Interactive Museum Guide System
            </p>
          </div>

          <p className="text-base sm:text-lg md:text-xl text-gray-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed font-medium">
            Welcome to Nehru Science Centre's immersive exhibit experience.
          </p>

          {/* Primary instruction card */}
          <div className="flex sm:inline-flex flex-col items-center gap-4 px-6 sm:px-10 py-6 sm:py-8 rounded-3xl
            bg-gradient-to-br from-white to-gray-50 dark:from-museum-card dark:to-museum-mid
            border-2 border-primary-200 dark:border-primary-700/40
            shadow-museum mt-4 w-full sm:w-auto">
            <span className="text-5xl sm:text-6xl">📱</span>
            <div className="text-center space-y-2">
              <p className="font-black text-gray-900 dark:text-slate-50 text-lg sm:text-xl">
                Scan a QR Code to Begin
              </p>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-400 max-w-xs mx-auto">
                Use your phone camera on exhibit panels, or tap below to scan in-app.
              </p>
            </div>
            {/* In-app scanner button */}
            <button
              onClick={() => setShowScanner(true)}
              className="mt-1 w-full sm:w-auto px-5 sm:px-7 py-3.5 rounded-xl bg-primary-500 text-white font-black
                hover:bg-primary-600 hover:scale-105 active:scale-95
                transition-all duration-200 shadow-museum flex items-center justify-center gap-2 text-sm sm:text-base"
            >
              <span className="text-xl">📷</span>
              <span>Open QR Scanner</span>
            </button>
          </div>

          {/* How it works */}
          <div className="pt-6 space-y-4">
            <p className="text-xs font-black tracking-museum uppercase text-gray-400 dark:text-slate-500">
              How It Works
            </p>
            <div className="grid sm:grid-cols-3 gap-4 text-left">
              {[
                { icon: '🔍', title: 'Find QR Code',       desc: 'Located on exhibit panels throughout the museum' },
                { icon: '📸', title: 'Scan with Camera',   desc: 'Use your phone\'s built-in camera app' },
                { icon: '🎧', title: 'Listen & Learn',     desc: 'Audio guide starts instantly in your language' },
              ].map((step, i) => (
                <div key={i} className="flex items-start gap-3 p-4 rounded-2xl
                  bg-gray-50 dark:bg-slate-800/50
                  border border-gray-200 dark:border-slate-700">
                  <span className="text-2xl flex-shrink-0">{step.icon}</span>
                  <div>
                    <p className="font-bold text-sm text-gray-900 dark:text-slate-100 mb-0.5">{step.title}</p>
                    <p className="text-xs text-gray-500 dark:text-slate-400">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── SIMULATE QR SECTION ── */}
        <section>
          <div className="flex items-center gap-4 mb-6">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-300 dark:via-slate-600 to-transparent" />
            <span className="text-xs font-black tracking-museum text-gray-500 dark:text-slate-400 uppercase whitespace-nowrap px-3">
              Demo Mode · Simulate QR Scan
            </span>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-300 dark:via-slate-600 to-transparent" />
          </div>

          <p className="text-center text-sm text-gray-500 dark:text-slate-400 mb-5 max-w-md mx-auto">
            For demonstration, browse exhibits below. In production, visitors scan QR codes directly.
          </p>

          {loading ? (
            <div className="grid sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton h-[80px] rounded-2xl" />
              ))}
            </div>
          ) : exhibits.length === 0 ? (
            <div className="text-center py-16 px-6 rounded-3xl
              bg-red-50 dark:bg-red-900/10
              border border-red-200 dark:border-red-800/30">
              <p className="text-4xl mb-4">⚠️</p>
              <p className="font-bold text-red-800 dark:text-red-300 mb-2">Backend Server Not Reachable</p>
              <p className="text-sm text-red-600 dark:text-red-400">
                Start the backend with{' '}
                <code className="font-mono bg-red-100 dark:bg-red-900/30 px-1.5 py-0.5 rounded text-xs">
                  uvicorn main:app --reload
                </code>{' '}
                and refresh.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {exhibits.map((ex) => (
                <Link
                  key={ex.id}
                  to={`/exhibit/${ex.id}`}
                  className="flex items-center gap-4 px-5 py-5 rounded-2xl
                    bg-white dark:bg-museum-card
                    border-2 border-gray-200 dark:border-slate-700
                    hover:border-primary-500 dark:hover:border-primary-500
                    shadow-sm hover:shadow-museum
                    transition-all duration-300 museum-card group"
                >
                  <div className="w-12 h-12 flex-shrink-0 rounded-xl
                    bg-gradient-to-br from-primary-100 to-primary-200 dark:from-primary-900/60 dark:to-primary-800/40
                    flex items-center justify-center
                    text-primary-700 dark:text-primary-300 text-sm font-black
                    group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                    #{ex.id}
                  </div>
                  <span className="flex-1 text-sm font-bold text-gray-800 dark:text-slate-100
                    group-hover:text-primary-600 dark:group-hover:text-primary-400
                    transition-colors duration-300 truncate">
                    {ex.title}
                  </span>
                  <span className="text-gray-400 dark:text-slate-500 group-hover:text-primary-500 text-xl transition-all duration-300 group-hover:translate-x-1">
                    ›
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* ── Staff Link ── */}
        <div className="text-center space-y-2 pt-4">
          <p className="text-xs text-gray-400 dark:text-slate-500">Powered by MuseXplore</p>
          <p className="text-xs text-gray-400 dark:text-slate-500">Nehru Science Centre, Mumbai</p>
          <Link
            to="/qr-codes"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold
              text-gray-400 dark:text-slate-600
              hover:text-primary-500 dark:hover:text-primary-400
              transition-colors duration-200 mt-1"
          >
            <span>🔲</span>
            <span>Staff: Manage QR Codes</span>
          </Link>
        </div>

      </div>

      {/* QR Scanner modal */}
      {showScanner && <QRScanner onClose={() => setShowScanner(false)} />}
    </div>
  );
}
