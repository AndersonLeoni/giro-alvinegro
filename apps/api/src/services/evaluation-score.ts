export type EvaluationScores = {
  sourceReliability: number;
  factualConsistency: number;
  originality: number;
  relevance: number;
  freshness: number;
  editorialQuality: number;
};

export function weightedScore(scores: EvaluationScores) {
  return Math.round(scores.sourceReliability * 0.25 + scores.factualConsistency * 0.25 + scores.originality * 0.15 + scores.relevance * 0.15 + scores.freshness * 0.1 + scores.editorialQuality * 0.1);
}

export function editorialDecision(score: number) {
  if (score >= 85) return 'ELIGIBLE' as const;
  if (score >= 70) return 'REPROCESS' as const;
  return 'QUARANTINE' as const;
}
