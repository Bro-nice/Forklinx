import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCalibrationStats,
  computeNodeProbability,
  decodeShareBrief,
  encodeShareBrief,
  getInitialSliderValues,
  normalizeScenarioPayload,
  recalculateSimulation,
} from './engine';
import type { CalibrationEntry, Scenario } from '../types/forkline';

const sampleScenario: Scenario = {
  id: 'test_sim',
  title: 'Join Early Robotics Startup',
  category: 'Career',
  dilemma: 'Leave senior staff role for a 4-person seed robotics company?',
  contextNotes: 'Offered 1.2% equity and 35% salary cut.',
  horizonLabel: '24 Months',
  createdAt: '2026-12-18T00:00:00.000Z',
  variables: [
    {
      id: 'runway',
      label: 'Personal Runway',
      unit: 'mo',
      min: 3,
      max: 24,
      step: 1,
      defaultValue: 10,
      description: 'Liquid savings buffer.',
    },
    {
      id: 'market_pull',
      label: 'Customer Demand',
      unit: '%',
      min: 10,
      max: 90,
      step: 5,
      defaultValue: 50,
      description: 'Pilot conversion rate.',
    },
  ],
  branches: [
    {
      id: 'commit_leap',
      label: 'Commit Full-Time',
      stance: 'High Asymmetric Upside',
      summary: 'Accept seed offer immediately.',
      preMortem: {
        failureHeadline: 'Runway cliff hits before Series A.',
        rootCause: 'Hardware iteration slips 6 months.',
        earlySignals: ['Pilot delayed past Q1'],
        exitPlan: 'Keep advisory relationships warm.',
      },
      nodes: [
        {
          id: 'n1',
          branchId: 'commit_leap',
          horizon: '30d',
          title: 'Onboarding Sprint',
          summary: 'Ship first firmware milestone.',
          secondOrderEffect: 'Builds immediate founder trust.',
          triggerCondition: 'Accept offer.',
          baseProbability: 70,
          reversibility: 'partial',
          tone: 'favorable',
          impacts: { upsideDelta: 15, riskDelta: 10, leverageDelta: 12, energyDelta: -6 },
          variableWeights: { runway: 0.4, market_pull: 0.3 },
        },
        {
          id: 'n2',
          branchId: 'commit_leap',
          horizon: '6m',
          title: 'Series A Readiness',
          summary: 'Enterprise pilot revenue validates hardware.',
          secondOrderEffect: 'Equity mark-up and hiring control.',
          triggerCondition: '2 paid deployments.',
          baseProbability: 52,
          reversibility: 'irreversible',
          tone: 'caution',
          impacts: { upsideDelta: 24, riskDelta: 16, leverageDelta: 20, energyDelta: -10 },
          variableWeights: { runway: 0.6, market_pull: 0.8 },
        },
        {
          id: 'n3',
          branchId: 'commit_leap',
          horizon: '2y',
          title: 'Leadership Equity Anchor',
          summary: 'Own core robotics stack.',
          secondOrderEffect: 'Unlocks executive trajectory.',
          triggerCondition: 'Series A closes.',
          baseProbability: 45,
          reversibility: 'irreversible',
          tone: 'favorable',
          impacts: { upsideDelta: 28, riskDelta: 12, leverageDelta: 25, energyDelta: -4 },
          variableWeights: { runway: 0.5, market_pull: 0.7 },
        },
      ],
    },
    {
      id: 'stay_safe',
      label: 'Remain in Current Role',
      stance: 'Capital Preservation',
      summary: 'Stay and build side prototypes.',
      preMortem: {
        failureHeadline: 'Golden handcuffs erode urgency.',
        rootCause: 'Comfort suppresses risk appetite.',
        earlySignals: ['Zero prototypes shipped in 60 days'],
        exitPlan: 'Set hard 6-month sabbatical deadline.',
      },
      nodes: [
        {
          id: 's1',
          branchId: 'stay_safe',
          horizon: '30d',
          title: 'Steady Paycheck',
          summary: 'Maintain full savings rate.',
          secondOrderEffect: 'Zero acute financial stress.',
          triggerCondition: 'Decline offer.',
          baseProbability: 90,
          reversibility: 'reversible',
          tone: 'favorable',
          impacts: { upsideDelta: 2, riskDelta: -14, leverageDelta: -2, energyDelta: 8 },
          variableWeights: { runway: -0.2, market_pull: 0 },
        },
        {
          id: 's2',
          branchId: 'stay_safe',
          horizon: '6m',
          title: 'Routine Plateau',
          summary: 'Predictable promotions cycle.',
          secondOrderEffect: 'Startup window closes.',
          triggerCondition: 'Status quo continues.',
          baseProbability: 78,
          reversibility: 'partial',
          tone: 'caution',
          impacts: { upsideDelta: -4, riskDelta: -8, leverageDelta: -6, energyDelta: 4 },
          variableWeights: { runway: -0.1, market_pull: -0.4 },
        },
        {
          id: 's3',
          branchId: 'stay_safe',
          horizon: '2y',
          title: 'Compound Savings / Lower Ownership',
          summary: 'Strong cash position, less equity upside.',
          secondOrderEffect: 'Regret if startup breaks out.',
          triggerCondition: '24 months tenure.',
          baseProbability: 72,
          reversibility: 'partial',
          tone: 'caution',
          impacts: { upsideDelta: 4, riskDelta: -10, leverageDelta: -4, energyDelta: 5 },
          variableWeights: { runway: -0.1, market_pull: -0.5 },
        },
      ],
    },
  ],
  stakeholders: [
    {
      id: 'founder',
      name: 'Marcus',
      role: 'CEO',
      attitude: 'Urgent',
      hiddenAgenda: 'Needs someone to sign by Friday.',
      openingLine: 'We need your answer this week.',
      contextPrompt: 'Push gently on timeline.',
    },
  ],
};

test('slider changes deterministically adjust node probability within [5, 95]', () => {
  const baseline = getInitialSliderValues(sampleScenario.variables);
  const node = sampleScenario.branches[0].nodes[1];

  const baseProb = computeNodeProbability(node, sampleScenario.variables, baseline);
  const boostedProb = computeNodeProbability(node, sampleScenario.variables, {
    ...baseline,
    runway: 24,
    market_pull: 90,
  });
  const starvedProb = computeNodeProbability(node, sampleScenario.variables, {
    ...baseline,
    runway: 3,
    market_pull: 10,
  });

  assert.equal(baseProb, 52);
  assert.ok(boostedProb > baseProb);
  assert.ok(starvedProb < baseProb);
  assert.ok(boostedProb <= 95);
  assert.ok(starvedProb >= 5);
});

test('recalculateSimulation shifts recommended branch when assumptions swing sharply', () => {
  const optimistic = recalculateSimulation(sampleScenario, { runway: 24, market_pull: 90 });
  const pessimistic = recalculateSimulation(sampleScenario, { runway: 3, market_pull: 10 });

  assert.ok(
    optimistic.metricsByBranch.commit_leap.viabilityScore >
      pessimistic.metricsByBranch.commit_leap.viabilityScore,
  );
  assert.equal(optimistic.recommendation.bestBranchId, 'commit_leap');
});

test('computeCalibrationStats accurately measures prediction error and optimism bias', () => {
  const entries: CalibrationEntry[] = [
    {
      id: 'c1',
      scenarioId: 's1',
      scenarioTitle: 'Test 1',
      branchId: 'b1',
      branchLabel: 'Path A',
      predictedViability: 80,
      checkpointDate: '2026-12-25',
      createdAt: '2026-12-18',
      status: 'resolved',
      actualOutcomeScore: 65,
      tripwires: [
        { id: 't1', signal: 'Signal 1', checked: true },
        { id: 't2', signal: 'Signal 2', checked: false },
      ],
    },
    {
      id: 'c2',
      scenarioId: 's2',
      scenarioTitle: 'Test 2',
      branchId: 'b2',
      branchLabel: 'Path B',
      predictedViability: 70,
      checkpointDate: '2026-12-30',
      createdAt: '2026-12-18',
      status: 'resolved',
      actualOutcomeScore: 65,
      tripwires: [{ id: 't3', signal: 'Signal 3', checked: true }],
    },
  ];

  const stats = computeCalibrationStats(entries);
  assert.equal(stats.totalCommitted, 2);
  assert.equal(stats.resolvedCount, 2);
  assert.equal(stats.tripwireCheckRate, 67);
  assert.equal(stats.meanAbsoluteError, 10);
  assert.equal(stats.optimismBias, 10);
});

test('encodeShareBrief and decodeShareBrief round-trip scenario and slider state', () => {
  const sliders = { runway: 18, market_pull: 75 };
  const encoded = encodeShareBrief(sampleScenario, sliders);
  const decoded = decodeShareBrief(encoded);

  assert.ok(decoded !== null);
  assert.equal(decoded?.scenario.title, sampleScenario.title);
  assert.equal(decoded?.sliderValues.runway, 18);
  assert.equal(decoded?.sliderValues.market_pull, 75);
  assert.equal(decodeShareBrief('not-valid-base64!!!'), null);
});

test('normalizeScenarioPayload enforces 3 horizons per branch and valid defaults', () => {
  const normalized = normalizeScenarioPayload(
    {
      title: 'Test Custom Pivot',
      category: 'Strategy',
      branches: [
        {
          id: 'p1',
          label: 'Narrow Focus',
          nodes: [{ horizon: '30d', title: 'Cut Legacy Tier', baseProbability: 140 }],
        },
      ],
    },
    { dilemma: 'Should we cut our legacy tier?' },
  );

  assert.equal(normalized.branches.length, 1);
  assert.equal(normalized.branches[0].nodes.length, 3);
  assert.equal(normalized.branches[0].nodes[0].baseProbability, 92);
  assert.ok(normalized.variables.length >= 1);
  assert.ok(normalized.stakeholders.length >= 1);
});
