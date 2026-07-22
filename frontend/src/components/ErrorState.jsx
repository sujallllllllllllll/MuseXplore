import { useNavigate } from 'react-router-dom';

export default function ErrorState({ type = 'not-found' }) {
  const navigate = useNavigate();

  const content = {
    'not-found': {
      icon: '🔍',
      title: 'Exhibit Not Found',
      message: 'This exhibit doesn\'t exist or has been removed. Please scan a valid QR code or browse available exhibits.',
    },
    'network': {
      icon: '📡',
      title: 'Connection Error',
      message: 'Unable to load exhibit data. Please check your internet connection and try again.',
    },
  };

  const { icon, title, message } = content[type] || content['not-found'];

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20">
      <div className="max-w-md mx-auto text-center">
        <div className="inline-flex items-center justify-center w-24 h-24 rounded-3xl
          bg-gradient-to-br from-gray-100 to-gray-200 dark:from-museum-card dark:to-museum-mid
          mb-6 shadow-museum border border-gray-200 dark:border-slate-700">
          <span className="text-5xl">{icon}</span>
        </div>
        <h2 className="text-2xl font-black text-gray-900 dark:text-slate-50 mb-3 tracking-tight">{title}</h2>
        <p className="text-gray-600 dark:text-slate-300 mb-8 leading-relaxed">{message}</p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3.5 rounded-xl bg-primary-500 text-white font-bold
              hover:bg-primary-600 hover:scale-105 active:scale-95
              transition-all duration-200 shadow-museum"
          >
            Try Again
          </button>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3.5 rounded-xl bg-gray-100 dark:bg-slate-800
              text-gray-700 dark:text-slate-200 font-bold
              hover:bg-gray-200 dark:hover:bg-slate-700 hover:scale-105 active:scale-95
              transition-all duration-200 border-2 border-gray-200 dark:border-slate-700"
          >
            Browse All Exhibits
          </button>
        </div>
      </div>
    </div>
  );
}
