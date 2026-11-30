import { Star } from 'lucide-react';

export interface RatingProps {
  value: number;
  count?: number;
}

export function Rating({ value, count }: RatingProps) {
  const roundedRating = Math.round(Math.max(0, Math.min(5, value)));

  return (
    <div className="ds-rating" aria-label={`${value.toFixed(1)} out of 5 stars${count === undefined ? '' : `, ${count} reviews`}`}>
      <span className="ds-rating__stars" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => (
          <Star key={index} className={index < roundedRating ? 'is-filled' : ''} />
        ))}
      </span>
      <span className="ds-rating__value">{value.toFixed(1)}</span>
      {count !== undefined && <span className="ds-rating__count">({count})</span>}
    </div>
  );
}
