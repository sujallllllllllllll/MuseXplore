import { useEffect, useRef, useState } from 'react';

const LANGUAGES = [
  { code: 'en', label: 'English', native: 'EN' },
  { code: 'hi', label: 'Hindi',   native: 'हिंदी' },
  { code: 'mr', label: 'Marathi', native: 'मराठी' },
];

export default function LanguageSelector({ currentLang, onSelect }) {
  const containerRef = useRef(null);
  const [sliderStyle, setSliderStyle] = useState({});

  useEffect(() => {
    const activeBtn = containerRef.current?.querySelector(`[data-lang="${currentLang}"]`);
    if (activeBtn) {
      setSliderStyle({
        width: `${activeBtn.offsetWidth}px`,
        transform: `translateX(${activeBtn.offsetLeft}px)`,
      });
    }
  }, [currentLang]);

  return (
    <div aria-label="Language selection" className="inline-block">
      <div 
        ref={containerRef}
        className="relative flex p-1.5 bg-gray-100 dark:bg-slate-800 rounded-full border border-gray-200 dark:border-slate-700/50"
      >
        {/* Animated Background Slider */}
        <div 
          className="absolute top-1.5 bottom-1.5 left-0 bg-primary-500 rounded-full shadow-md transition-all duration-300 ease-out pointer-events-none"
          style={sliderStyle}
        />
        
        {LANGUAGES.map((lang) => {
          const active = currentLang === lang.code;
          return (
            <button
              key={lang.code}
              data-lang={lang.code}
              onClick={() => onSelect(lang.code)}
              aria-label={`Switch to ${lang.label}`}
              aria-pressed={active}
              className={`
                relative z-10 px-6 py-2.5 rounded-full text-xs font-black tracking-wide
                transition-colors duration-300 select-none
                ${active
                  ? 'text-white'
                  : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                }
              `}
            >
              {lang.native}
            </button>
          );
        })}
      </div>
    </div>
  );
}

