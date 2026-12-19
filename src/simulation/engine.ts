import type {
  BranchMetrics,
  CalibrationEntry,
  CalibrationStats,
  ConsequenceNode,
  DecisionBranch,
  HorizonId,
  RecommendationSummary,
  Reversibility,
  RiskTone,
  Scenario,
  ScenarioCategory,
  SensitivityVariable,
  ShareBriefPayload,
} from '../types/forkline';

const HORIZON_WEIGHTS: Record<HorizonId, number> = {
  '30d': 0.25,
  '6m': 0.4,
  '2y': 0.35,
};

const REVERSIBILITY_BASE: Record<Reversibility, number> = {
  reversible: 92,
  partial: 54,
  irreversible: 16,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function getInitialSliderValues(variables: SensitivityVariable[]): Record<string, number> {
  const values: Record<string, number> = {};
  for (const variable of variables) {
    values[variable.id] = variable.defaultValue;
  }
  return values;
}

export function computeVariableShift(
  variable: SensitivityVariable,
  currentValue: number | undefined,
): number {
  const val = currentValue ?? variable.defaultValue;
  const halfSpan = (variable.max - variable.min) / 2;
  if (halfSpan <= 0) {
    return 0;
  }
  return clamp((val - variable.defaultValue) / halfSpan, -1, 1);
}

export function computeNodeProbability(
  node: ConsequenceNode,
  variables: SensitivityVariable[],
  sliderValues: Record<string, number>,
): number {
  let adjustment = 0;
  for (const variable of variables) {
    const weight = node.variableWeights[variable.id] ?? 0;
    if (weight === 0) continue;
    const shift = computeVariableShift(variable, sliderValues[variable.id]);
    adjustment += shift * weight * 22;
  }
  return Math.round(clamp(node.baseProbability + adjustment, 5, 95));
}

export function computeBranchMetrics(
  branch: DecisionBranch,
  variables: SensitivityVariable[],
  sliderValues: Record<string, number>,
): BranchMetrics {
  const nodeProbabilities: Record<string, number> = {};
  let weightedUpside = 0;
  let weightedRisk = 0;
  let weightedLeverage = 0;
  let weightedEnergy = 0;
  let weightedReversibility = 0;
  let weightedMomentum = 0;
  let horizonTotal = 0;

  for (const node of branch.nodes) {
    const prob = computeNodeProbability(node, variables, sliderValues);
    nodeProbabilities[node.id] = prob;

    const horizonWeight = HORIZON_WEIGHTS[node.horizon] ?? 0.33;
    const probFactor = 0.4 + (prob / 100) * 0.85;
    const combinedWeight = horizonWeight * probFactor;

    weightedUpside += node.impacts.upsideDelta * combinedWeight;
    weightedRisk += node.impacts.riskDelta * (node.tone === 'critical' ? combinedWeight : horizonWeight * 0.85);
    weightedLeverage += node.impacts.leverageDelta * combinedWeight;
    weightedEnergy += node.impacts.energyDelta * horizonWeight;
    weightedReversibility += REVERSIBILITY_BASE[node.reversibility] * horizonWeight;

    const toneSign = node.tone === 'critical' ? -0.6 : node.tone === 'favorable' ? 1 : 0.45;
    weightedMomentum += (prob - 55) * toneSign * horizonWeight;
    horizonTotal += horizonWeight;
  }

  const norm = horizonTotal > 0 ? horizonTotal : 1;
  const avgUpside = weightedUpside / norm;
  const avgRisk = weightedRisk / norm;
  const avgLeverage = weightedLeverage / norm;
  const avgEnergy = weightedEnergy / norm;
  const avgMomentum = weightedMomentum / norm;

  const upsidePotential = Math.round(clamp(50 + avgUpside * 1.45 + avgLeverage * 0.55 + avgMomentum * 0.4, 5, 98));
  const downsideExposure = Math.round(clamp(42 + avgRisk * 1.35 - avgEnergy * 0.35 - avgMomentum * 0.38, 5, 96));
  const reversibilityIndex = Math.round(clamp(weightedReversibility / norm, 10, 96));
  const energyBalance = Math.round(clamp(avgEnergy, -30, 30));

  const rawViability =
    52 +
    (upsidePotential - 50) * 0.74 -
    (downsideExposure - 40) * 0.52 +
    (reversibilityIndex - 50) * 0.16 +
    energyBalance * 0.22;

  const viabilityScore = Math.round(clamp(rawViability, 8, 96));

  let statusLabel: BranchMetrics['statusLabel'] = 'Balanced Trade-Off';
  if (viabilityScore >= 68 && downsideExposure <= 48) {
    statusLabel = 'Favorable Trajectory';
  } else if (downsideExposure >= 62 || viabilityScore < 46) {
    statusLabel = 'Elevated Exposure';
  }

  return {
    branchId: branch.id,
    label: branch.label,
    viabilityScore,
    reversibilityIndex,
    upsidePotential,
    downsideExposure,
    energyBalance,
    statusLabel,
    nodeProbabilities,
  };
}

export function recalculateSimulation(
  scenario: Scenario,
  sliderValues: Record<string, number>,
): {
  metricsByBranch: Record<string, BranchMetrics>;
  orderedMetrics: BranchMetrics[];
  recommendation: RecommendationSummary;
} {
  const orderedMetrics = scenario.branches.map((branch) =>
    computeBranchMetrics(branch, scenario.variables, sliderValues),
  );

  const metricsByBranch: Record<string, BranchMetrics> = {};
  for (const metric of orderedMetrics) {
    metricsByBranch[metric.branchId] = metric;
  }

  const sorted = [...orderedMetrics].sort((a, b) => b.viabilityScore - a.viabilityScore);
  const best = sorted[0];
  const runnerUp = sorted[1];

  let topVarLabel = scenario.variables[0]?.label ?? 'Core Assumptions';
  let largestShift = -1;
  for (const variable of scenario.variables) {
    const absShift = Math.abs(computeVariableShift(variable, sliderValues[variable.id]));
    if (absShift > largestShift) {
      largestShift = absShift;
      topVarLabel = variable.label;
    }
  }

  return {
    metricsByBranch,
    orderedMetrics,
    recommendation: {
      bestBranchId: best?.branchId ?? '',
      bestBranchLabel: best?.label ?? '',
      marginPoints: best && runnerUp ? best.viabilityScore - runnerUp.viabilityScore : 0,
      primaryDriverLabel: largestShift > 0.05 ? topVarLabel : scenario.variables[0]?.label ?? 'Baseline',
    },
  };
}

export function computeCalibrationStats(entries: CalibrationEntry[]): CalibrationStats {
  const totalCommitted = entries.length;
  const resolved = entries.filter(
    (entry) => entry.status === 'resolved' && typeof entry.actualOutcomeScore === 'number',
  );

  let totalTripwires = 0;
  let checkedTripwires = 0;
  for (const entry of entries) {
    totalTripwires += entry.tripwires.length;
    checkedTripwires += entry.tripwires.filter((item) => item.checked).length;
  }

  const tripwireCheckRate =
    totalTripwires > 0 ? Math.round((checkedTripwires / totalTripwires) * 100) : 0;

  if (resolved.length === 0) {
    return {
      totalCommitted,
      resolvedCount: 0,
      tripwireCheckRate,
      meanAbsoluteError: null,
      optimismBias: null,
    };
  }

  let absErrorSum = 0;
  let signedBiasSum = 0;
  for (const entry of resolved) {
    const actual = entry.actualOutcomeScore as number;
    const predicted = entry.predictedViability;
    absErrorSum += Math.abs(predicted - actual);
    signedBiasSum += predicted - actual;
  }

  return {
    totalCommitted,
    resolvedCount: resolved.length,
    tripwireCheckRate,
    meanAbsoluteError: Math.round((absErrorSum / resolved.length) * 10) / 10,
    optimismBias: Math.round((signedBiasSum / resolved.length) * 10) / 10,
  };
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(encoded: string): Uint8Array {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeShareBrief(
  scenario: Scenario,
  sliderValues: Record<string, number>,
): string {
  const payload: ShareBriefPayload = {
    version: 1,
    scenario: {
      ...scenario,
      coverImage: undefined,
    },
    sliderValues,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return toBase64Url(bytes);
}

export function decodeShareBrief(encoded: string): ShareBriefPayload | null {
  try {
    if (!encoded || encoded.length > 50000) return null;
    const bytes = fromBase64Url(encoded);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as ShareBriefPayload;
    if (
      parsed &&
      parsed.version === 1 &&
      parsed.scenario &&
      Array.isArray(parsed.scenario.branches) &&
      parsed.scenario.branches.length > 0
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

const VALID_CATEGORIES: ScenarioCategory[] = [
  'Career',
  'Strategy',
  'Conversation',
  'Relocation',
  'Personal',
];

const VALID_REVERSIBILITY: Reversibility[] = ['reversible', 'partial', 'irreversible'];
const VALID_TONES: RiskTone[] = ['favorable', 'caution', 'critical'];
const HORIZONS: HorizonId[] = ['30d', '6m', '2y'];

export function normalizeScenarioPayload(
  raw: Record<string, unknown>,
  fallback: { dilemma: string; category?: ScenarioCategory; horizonLabel?: string },
): Scenario {
  const now = new Date().toISOString();
  const id = `sim_${Date.now().toString(36)}`;
  const rawCategory = String(raw.category ?? fallback.category ?? 'Strategy') as ScenarioCategory;
  const category = VALID_CATEGORIES.includes(rawCategory) ? rawCategory : 'Strategy';

  const rawVariables = Array.isArray(raw.variables) ? raw.variables : [];
  const variables: SensitivityVariable[] = rawVariables.slice(0, 4).map((item, idx) => {
    const v = (item ?? {}) as Record<string, unknown>;
    const min = Number.isFinite(Number(v.min)) ? Number(v.min) : 0;
    const maxCandidate = Number.isFinite(Number(v.max)) ? Number(v.max) : 100;
    const max = maxCandidate > min ? maxCandidate : min + 10;
    const def = clamp(
      Number.isFinite(Number(v.defaultValue)) ? Number(v.defaultValue) : Math.round((min + max) / 2),
      min,
      max,
    );
    const step = Number.isFinite(Number(v.step)) && Number(v.step) > 0 ? Number(v.step) : 1;
    return {
      id: String(v.id || `var_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_'),
      label: String(v.label || `Assumption ${idx + 1}`),
      unit: String(v.unit || ''),
      min,
      max,
      step,
      defaultValue: def,
      description: String(v.description || 'Adjust this assumption to observe second-order shifts.'),
    };
  });

  if (variables.length === 0) {
    variables.push({
      id: 'execution_buffer',
      label: 'Execution Buffer',
      unit: 'wks',
      min: 2,
      max: 24,
      step: 1,
      defaultValue: 8,
      description: 'Available margin for unexpected delays or scope changes.',
    });
  }

  const varIds = variables.map((v) => v.id);
  const rawBranches = Array.isArray(raw.branches) ? raw.branches : [];

  const branches: DecisionBranch[] = rawBranches.slice(0, 3).map((item, bIdx) => {
    const b = (item ?? {}) as Record<string, unknown>;
    const branchId = String(b.id || `branch_${bIdx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_');
    const rawNodes = Array.isArray(b.nodes) ? b.nodes : [];

    const nodes: ConsequenceNode[] = HORIZONS.map((horizon, hIdx) => {
      const match =
        (rawNodes.find((n) => (n as Record<string, unknown>)?.horizon === horizon) as Record<
          string,
          unknown
        >) ??
        (rawNodes[hIdx] as Record<string, unknown>) ??
        {};

      const rawImpacts = (match.impacts ?? {}) as Record<string, unknown>;
      const rawWeights = (match.variableWeights ?? {}) as Record<string, unknown>;
      const weights: Record<string, number> = {};
      for (const vid of varIds) {
        const w = Number(rawWeights[vid]);
        weights[vid] = Number.isFinite(w) ? clamp(w, -1, 1) : bIdx === 0 ? 0.45 : -0.25;
      }

      const rev = String(match.reversibility ?? 'partial') as Reversibility;
      const tone = String(match.tone ?? 'caution') as RiskTone;

      return {
        id: String(match.id || `${branchId}_${horizon}`),
        branchId,
        horizon,
        title: String(match.title || `${horizon.toUpperCase()} Milestone`),
        summary: String(
          match.summary || 'Direct operational milestone emerging along this trajectory.',
        ),
        secondOrderEffect: String(
          match.secondOrderEffect ||
            'Shifts downstream leverage and constrains or expands adjacent options.',
        ),
        triggerCondition: String(
          match.triggerCondition || 'Triggered by sustained execution over the preceding phase.',
        ),
        baseProbability: Math.round(
          clamp(Number(match.baseProbability) || 60, 10, 92),
        ),
        reversibility: VALID_REVERSIBILITY.includes(rev) ? rev : 'partial',
        tone: VALID_TONES.includes(tone) ? tone : 'caution',
        impacts: {
          upsideDelta: Math.round(clamp(Number(rawImpacts.upsideDelta) || 8, -28, 28)),
          riskDelta: Math.round(clamp(Number(rawImpacts.riskDelta) || 6, -28, 28)),
          leverageDelta: Math.round(clamp(Number(rawImpacts.leverageDelta) || 5, -28, 28)),
          energyDelta: Math.round(clamp(Number(rawImpacts.energyDelta) || 0, -28, 28)),
        },
        variableWeights: weights,
      };
    });

    const rawPm = (b.preMortem ?? {}) as Record<string, unknown>;
    const signals = Array.isArray(rawPm.earlySignals)
      ? rawPm.earlySignals.map((s) => String(s)).filter(Boolean).slice(0, 4)
      : [];

    return {
      id: branchId,
      label: String(b.label || `Path ${String.fromCharCode(65 + bIdx)}`),
      stance: String(b.stance || 'Strategic Option'),
      summary: String(b.summary || 'Evaluated trajectory across near- and long-term horizons.'),
      nodes,
      preMortem: {
        failureHeadline: String(
          rawPm.failureHeadline || 'Hidden bottleneck erodes momentum before stabilization.',
        ),
        rootCause: String(
          rawPm.rootCause ||
            'Unchecked assumptions compound faster than corrective feedback loops.',
        ),
        earlySignals:
          signals.length > 0
            ? signals
            : [
                'Key stakeholder response time stretches past 7 days',
                'Core metric misses baseline for two consecutive weeks',
              ],
        exitPlan: String(
          rawPm.exitPlan ||
            'Pre-commit to a 30-day review gate with a defined fallback anchor.',
        ),
      },
    };
  });

  const rawStakeholders = Array.isArray(raw.stakeholders) ? raw.stakeholders : [];
  const stakeholders = rawStakeholders.slice(0, 3).map((item, idx) => {
    const s = (item ?? {}) as Record<string, unknown>;
    return {
      id: String(s.id || `stakeholder_${idx + 1}`),
      name: String(s.name || `Counterpart ${idx + 1}`),
      role: String(s.role || 'Key Decision Stakeholder'),
      attitude: String(s.attitude || 'Skeptical but pragmatic'),
      hiddenAgenda: String(
        s.hiddenAgenda || 'Wants downside protection before granting full buy-in.',
      ),
      openingLine: String(
        s.openingLine ||
          'Walk me through why this timing makes sense and what happens if your main assumption slips.',
      ),
      contextPrompt: String(
        s.contextPrompt ||
          'Evaluate the user carefully, ask sharp follow-ups, and protect your core interests.',
      ),
    };
  });

  if (stakeholders.length === 0) {
    stakeholders.push({
      id: 'stakeholder_advisor',
      name: 'Elena Vance',
      role: 'Candid Strategic Advisor',
      attitude: 'Analytical and protective of downside',
      hiddenAgenda: 'Testing whether you have an honest exit plan or are rationalizing.',
      openingLine:
        'Before you commit to this path, tell me what specific signal in the next 30 days would prove you wrong.',
      contextPrompt:
        'Challenge wishful thinking constructively while helping the user clarify leverage.',
    });
  }

  return {
    id,
    title: String(raw.title || fallback.dilemma.slice(0, 60)),
    category,
    dilemma: fallback.dilemma,
    contextNotes: String(raw.contextNotes || ''),
    horizonLabel: String(raw.horizonLabel || fallback.horizonLabel || '24 Months'),
    createdAt: now,
    variables,
    branches,
    stakeholders,
  };
}
