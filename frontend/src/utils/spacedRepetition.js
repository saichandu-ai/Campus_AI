export function scheduleCardReview(card, rating) {
  const prevEase = card.ease ?? 2.3;
  const prevInterval = card.intervalDays ?? 0;
  const prevReps = card.reps ?? 0;

  let nextEase = prevEase;
  let nextInterval = 0;
  let nextReps = prevReps;

  if (rating === 'Difficult') {
    nextInterval = 0; // Due immediately for re-review
    nextReps = 0;
    nextEase = Math.max(1.3, Number((prevEase - 0.2).toFixed(2)));
  } else if (rating === 'Medium') {
    nextInterval = prevReps === 0 ? 1 : Math.max(1, Math.round(prevInterval * 1.4));
    nextReps = prevReps + 1;
  } else {
    // Easy
    nextInterval = prevReps === 0 ? 2 : Math.max(3, Math.round(prevInterval * prevEase));
    nextReps = prevReps + 1;
    nextEase = Math.min(2.8, Number((prevEase + 0.1).toFixed(2)));
  }

  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + nextInterval);

  return {
    ...card,
    ease: nextEase,
    intervalDays: nextInterval,
    reps: nextReps,
    lastRating: rating,
    lastReviewedAt: new Date().toISOString(),
    nextReviewAt: nextDate.toISOString(),
  };
}

export function isCardDue(card) {
  if (!card.nextReviewAt) return true;
  return new Date(card.nextReviewAt) <= new Date();
}
