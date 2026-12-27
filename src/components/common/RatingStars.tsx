import React from 'react';
import { Star } from 'lucide-react';

interface RatingStarsProps {
  rating: number;
  count?: number;
  size?: 'xs' | 'sm' | 'md';
  showNumber?: boolean;
}

export const RatingStars: React.FC<RatingStarsProps> = ({
  rating,
  count,
  size = 'sm',
  showNumber = false,
}) => {
  const iconClass =
    size === 'xs' ? 'w-3 h-3' : size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';

  return (
    <div className="inline-flex items-center gap-1">
      <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = rating >= star - 0.2;
          const partial = !filled && rating >= star - 0.7;
          return (
            <span key={star} className="relative inline-flex">
              <Star
                className={`${iconClass} ${
                  filled ? 'fill-[#FFA41C] text-[#E47911]' : 'fill-slate-100 text-slate-300'
                }`}
              />
              {partial && (
                <span className="absolute inset-0 overflow-hidden w-1/2">
                  <Star className={`${iconClass} fill-[#FFA41C] text-[#E47911]`} />
                </span>
              )}
            </span>
          );
        })}
      </div>
      {showNumber && (
        <span className="text-xs font-semibold text-[#0F1111] tabular-nums">
          {rating.toFixed(1)}
        </span>
      )}
      {typeof count === 'number' && (
        <span className="text-xs text-[#007185] hover:text-[#C7511F] tabular-nums">
          ({count.toLocaleString()})
        </span>
      )}
    </div>
  );
};
