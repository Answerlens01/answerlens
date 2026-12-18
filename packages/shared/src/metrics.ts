// Metric definitions from PLAN.md section 1.2. Every metric keeps its numerator and
// denominator so the UI can show confidence ("12 of 15 samples").

export type Metric = {
  numerator: number;
  denominator: number;
  /** numerator / denominator, or null when there is nothing to divide by. */
  value: number | null;
};

function metric(numerator: number, denominator: number): Metric {
  return { numerator, denominator, value: denominator === 0 ? null : numerator / denominator };
}

/** Samples where the brand is mentioned / total valid samples. */
export function mentionRate(mentionedSamples: number, validSamples: number): Metric {
  return metric(mentionedSamples, validSamples);
}

/** Brand mentions / (brand mentions + all tracked competitor mentions). */
export function shareOfVoice(brandMentions: number, competitorMentions: number): Metric {
  return metric(brandMentions, brandMentions + competitorMentions);
}

/** Samples where a brand-owned domain appears in the citations / total samples. */
export function citationRate(citedSamples: number, validSamples: number): Metric {
  return metric(citedSamples, validSamples);
}

/** Mean rank among entities named in the answer, over samples where the brand is mentioned. */
export function averagePosition(positions: readonly number[]): Metric {
  return metric(
    positions.reduce((sum, position) => sum + position, 0),
    positions.length,
  );
}

/** Mean judged sentiment (-1 to 1) over mentioned samples. */
export function sentimentScore(scores: readonly number[]): Metric {
  for (const score of scores) {
    if (score < -1 || score > 1) throw new RangeError(`sentiment ${score} is outside -1..1`);
  }
  return metric(
    scores.reduce((sum, score) => sum + score, 0),
    scores.length,
  );
}
