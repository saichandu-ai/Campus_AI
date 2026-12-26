/**
 * Computes personalized learning recommendations strictly from real stored activity.
 * Never fabricates weaknesses or learning history.
 */
export function computeLearningRecommendations({
  tasks = [],
  quizResults = [],
  documents = [],
  learningHistory = [],
}) {
  const recs = [];

  // 1. Revision recommendations from actual quiz mistakes
  const missedTopicCounts = {};
  quizResults.forEach((quiz) => {
    (quiz.missedTopics || []).forEach((tag) => {
      if (!tag) return;
      missedTopicCounts[tag] = (missedTopicCounts[tag] || 0) + 1;
    });
  });

  Object.entries(missedTopicCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .forEach(([topic, count]) => {
      recs.push({
        id: `revise_${topic}`,
        type: 'revision',
        title: `Revise: ${topic}`,
        reason: `Missed ${count} question${count > 1 ? 's' : ''} in recent quiz attempts.`,
        actionLabel: 'Practice in Buddy AI',
        suggestedPrompt: `Explain ${topic} step by step and give me 2 practice questions.`,
        mode: 'practice',
      });
    });

  // 2. High-priority pending coursework
  const highPending = tasks.find((t) => !t.completed && t.priority === 'High');
  if (highPending) {
    recs.push({
      id: `task_${highPending.id}`,
      type: 'task',
      title: `Prepare for: ${highPending.title}`,
      reason: `High-priority task in ${highPending.category} due ${highPending.dueDate}.`,
      actionLabel: 'Study with Buddy',
      suggestedPrompt: `Help me break down and study for: ${highPending.title}`,
      mode: 'learn',
    });
  }

  // 3. Uploaded document quiz suggestion
  if (documents.length > 0 && quizResults.length === 0) {
    const doc = documents[0];
    recs.push({
      id: `doc_quiz_${doc.id}`,
      type: 'quiz',
      title: `Quiz yourself on ${doc.filename}`,
      reason: 'You uploaded this study material—test your recall with an AI quiz.',
      actionLabel: 'Open Quiz Generator',
      suggestedTab: 'quiz',
    });
  }

  // 4. Follow-up from recent learning session
  if (learningHistory.length > 0 && recs.length < 3) {
    const recent = learningHistory[0];
    recs.push({
      id: `followup_${recent.id}`,
      type: 'followup',
      title: `Continue: ${recent.title}`,
      reason: `Last studied in ${recent.mode} mode.`,
      actionLabel: 'Revisit Session',
      sessionId: recent.id,
    });
  }

  return recs;
}
