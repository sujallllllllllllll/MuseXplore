import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 dark:border-white/5 py-4 mt-auto">
      <div className="max-w-5xl mx-auto px-4 text-center space-y-1">
        <p className="text-xs text-gray-400 dark:text-slate-500">
          © {new Date().getFullYear()} Nehru Science Centre, Mumbai. All rights reserved.
        </p>
        <p className="text-[10px] text-gray-300 dark:text-slate-600">
          Powered by{' '}
          <Link to="/" className="text-primary-500 hover:text-primary-600 font-semibold transition-colors">
            MuseXplore
          </Link>
          {' '}v2.0 ·{' '}
          <Link to="/qr-codes" className="text-gray-400 dark:text-slate-600 hover:text-primary-500 transition-colors">
            Staff Portal
          </Link>
        </p>
      </div>
    </footer>
  );
}
