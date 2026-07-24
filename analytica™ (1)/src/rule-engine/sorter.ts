export interface RuleSortable {
  confidence?: string;
  support_n?: number;
  rule?: {
    confidence?: string;
    support_n?: number;
    [key: string]: any;
  };
  [key: string]: any;
}

/**
 * Pure confidence-then-support_n sorting logic used to order matched rules.
 * Confidence High (3) -> Medium (2) -> Low (1), then support_n Descending.
 */
export function sortRulesByConfidenceAndSupport<T extends RuleSortable>(matches: T[]): T[] {
  const confidenceScores: Record<string, number> = { 'High': 3, 'Medium': 2, 'Low': 1 };

  return matches.sort((a, b) => {
    const confA = (a.rule ? a.rule.confidence : a.confidence) || 'Low';
    const confB = (b.rule ? b.rule.confidence : b.confidence) || 'Low';
    const scoreA = confidenceScores[confA] || 0;
    const scoreB = confidenceScores[confB] || 0;

    if (scoreA !== scoreB) {
      return scoreB - scoreA;
    }

    const suppA = a.rule ? (a.rule.support_n !== undefined ? a.rule.support_n : 0) : (a.support_n !== undefined ? a.support_n : 0);
    const suppB = b.rule ? (b.rule.support_n !== undefined ? b.rule.support_n : 0) : (b.support_n !== undefined ? b.support_n : 0);

    return suppB - suppA;
  });
}
