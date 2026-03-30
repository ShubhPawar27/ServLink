import { FiStar } from 'react-icons/fi';

const StarRating = ({ rating = 0, onRate = null, size = 'md' }) => {
  const stars = [1, 2, 3, 4, 5];
  const isInteractive = !!onRate;

  if (!isInteractive) {
    return (
      <div className="star-rating-display">
        {stars.map((star) => (
          <span key={star} className={`star ${star <= Math.round(rating) ? 'filled' : ''}`}>
            ★
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="star-rating">
      {stars.map((star) => (
        <span
          key={star}
          className={`star ${star <= rating ? 'filled' : ''}`}
          onClick={() => onRate(star)}
          role="button"
          aria-label={`Rate ${star} stars`}
        >
          ★
        </span>
      ))}
    </div>
  );
};

export default StarRating;
