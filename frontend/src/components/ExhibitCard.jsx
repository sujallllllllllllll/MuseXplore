import { useState } from 'react';

export default function ExhibitCard({ title, description, image }) {
  const [imgError, setImgError] = useState(false);

  return (
    <article className="space-y-5">
      {/* Exhibit image */}
      {image !== undefined && (
        <div className="rounded-2xl overflow-hidden bg-gradient-to-br from-primary-100 to-primary-50 dark:from-gray-800 dark:to-gray-900 aspect-video flex items-center justify-center">
          {image && !imgError ? (
            <img
              src={image}
              alt={title}
              className="w-full h-full object-cover"
              onError={() => setImgError(true)}
              loading="lazy"
            />
          ) : (
            <div className="text-center p-8">
              <span className="text-5xl block mb-3">🔬</span>
              <p className="text-sm text-primary-400 dark:text-primary-300 font-medium">
                {title}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Title */}
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white leading-tight">
        {title}
      </h2>

      {/* Description */}
      <p className="text-base leading-relaxed text-gray-600 dark:text-gray-300">
        {description}
      </p>
    </article>
  );
}
