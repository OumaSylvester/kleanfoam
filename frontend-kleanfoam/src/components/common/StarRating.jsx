export function StarRating({ rating = 5, showLabel = true }) {
  const safeRating = Math.max(1, Math.min(5, Number(rating) || 5))
  const filled = '★'.repeat(safeRating)
  const empty = '☆'.repeat(5 - safeRating)

  return (
    <span
      className="star-rating"
      aria-label={`${safeRating} out of 5 stars`}
    >
      <span className="stars-filled" aria-hidden="true">
        {filled}
      </span>
      {empty && (
        <span className="stars-empty" aria-hidden="true">
          {empty}
        </span>
      )}
      {showLabel && <span className="star-score">{safeRating}/5</span>}
    </span>
  )
}

export default StarRating
