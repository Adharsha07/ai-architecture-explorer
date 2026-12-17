import { fraudFixture } from './data'
import type { Node } from './architectures'

export type FraudDecision = 'approve' | 'override'
export const FRAUD_TAB = 2
export const FRAUD_HASH = '#fraud-investigation'
export const FRAUD_REVIEW_STEP = 9

type Transaction = { amount: number, attemptsLastHour: number }
type History = { usualAmount: number, usualAttemptsPerHour: number }

// Each signal adds its weight only when the observed value is above the account's usual level.
export function scoreSignals(transaction: Transaction, history: History) {
  const signal = (name: string, observed: number, baseline: number, weight: number) =>
    ({ name, observed, baseline, weight, points: observed > baseline ? weight : 0 })
  const signals = [
    signal('Amount above typical spend', transaction.amount, history.usualAmount, 45),
    signal('More attempts than usual', transaction.attemptsLastHour, history.usualAttemptsPerHour, 30),
  ]
  return { signals, score: signals.reduce((total, item) => total + item.points, 0) }
}

// What feeds each component and where its output goes, in node order.
export const fraudConnections: [string, string][] = [
  ['Account records', 'Explain the score, Gather case context'],
  ['Model release', 'Score the risk'],
  ['Policy library', 'Check policy evidence'],
  ['Card payment network', 'Score the risk'],
  ['Incoming transaction, Risk model snapshot', 'Explain the score'],
  ['Score the risk, Transaction history', 'Gather case context'],
  ['Explain the score, Transaction history', 'Check policy evidence'],
  ['Gather case context, Review policy', 'Draft the case'],
  ['Check policy evidence', 'Analyst review'],
  ['Draft the case', 'Finalize case report'],
  ['Analyst review', 'Audit & team impact'],
  ['Finalize case report', 'Operations review'],
]

export function fraudArchitecture(missingEvidence: boolean, decision: FraudDecision | null) {
  const { transaction, history, policy } = fraudFixture
  const { signals, score } = scoreSignals(transaction, history)
  const evidence = missingEvidence ? [] : [policy]
  const recommendation = evidence.length
    ? 'Review the transaction and verify with the cardholder before making a fraud decision.'
    : null
  const draft = recommendation ? {
    transactionId: transaction.id,
    summary: 'The amount and recent attempt count are both above the fictional account’s typical activity. Review is warranted; fraud is not established.',
    citations: evidence.map(item => item.id),
    recommendation,
    state: 'draft_only',
  } : null
  const report = draft && decision ? {
    ...draft,
    state: 'finalized_demo',
    analystDecision: decision,
    disposition: decision === 'approve' ? 'Recommend cardholder verification' : 'Hold for additional evidence',
    paymentAction: 'none',
  } : null
  const audit = report ? {
    transactionId: transaction.id,
    event: 'analyst_decision_recorded',
    outcome: report.disposition,
    citedEvidence: report.citations,
    simulated: true,
  } : null

  const node = (name: string, tech: string, icon: string, description: string, steps: string[], risk: string, sample: unknown): Node =>
    ({ name, tech, icon, description, steps, risk, sample })
  const nodes = [
    node('Transaction history', 'Account baseline', 'files', 'Past account activity gives the analyst a baseline for comparison.',
      ['Load prior synthetic activity', 'Keep future outcomes out of the risk inputs'], 'Incomplete history can make normal behavior look unusual.', history),
    node('Risk model snapshot', 'ML scoring concept', 'cpu', 'In the real pattern a versioned ML model produces a risk score. This browser demo substitutes illustrative points so the logic is visible.',
      ['Load the demo scoring rules', 'Show which inputs raise priority'], 'This score is not a probability, a trained model, or a real fraud decision.', { version: 'demo-v1', scoreType: 'illustrative risk points' }),
    node('Review policy', 'Evidence library', 'database', 'Policy tells the team how to review a flagged case. It does not label the transaction as fraud.',
      ['Load the fictional policy', 'Give the passage an evidence ID'], 'Without a matching policy, the case cannot get an evidence-backed recommendation.', { evidenceId: policy.id, fictional: true }),
    node('Incoming transaction', 'Card payment alert', 'message', 'An incoming card transaction starts the case.',
      ['Validate the synthetic transaction', 'Read only information available at scoring time'], 'Missing transaction data should be routed for review, not silently guessed.', transaction),
    node('Score the risk', 'Prioritize for review', 'chart', 'Scoring helps analysts decide which alerts to look at first; it does not decide the case.',
      ['Compute illustrative risk points', 'Place the alert in the review queue'], 'A high score is not a finding of fraud.', { score, scale: '0–100 illustrative points', queue: 'analyst_review' }),
    node('Explain the score', 'Risk drivers', 'list', 'The analyst sees which observations contributed to the flag instead of a score alone.',
      ['Compare spend with the account baseline', 'Compare the recent attempt count'], 'Risk drivers explain the score, not the customer’s intent.', signals),
    node('Gather case context', 'LangGraph workflow concept', 'workflow', 'The workflow coordinates the evidence-gathering steps so the analyst does not have to open each source separately.',
      ['Carry the transaction ID through the case', 'Assemble history and the reasons for the flag'], 'The browser simulates the workflow; it does not run a LangGraph backend.', { transactionId: transaction.id, history, signals }),
    node('Check policy evidence', 'Retrieval and evidence gate', 'search', 'The case needs a relevant policy excerpt before the demo will draft a recommendation.',
      ['Look for a relevant approved passage', 'Stop here if no passage is available'], 'No matching evidence means no generated recommendation.', { status: evidence.length ? 'supported' : 'insufficient_evidence', evidence }),
    node('Draft the case', 'AI narrative concept', 'sparkles', 'The AI step turns the known facts and policy into a concise, cited summary for the reviewer.',
      ['Summarize only supported facts', 'Attach the relevant policy citation'], 'A draft is not approval. This example uses deterministic text, not a live model.', draft),
    node('Analyst review', 'Human decision', 'shield', 'The investigation pauses here. The analyst can accept the recommendation or override it.',
      ['Review the score drivers and evidence', 'Choose an explicit decision to continue'], 'No decision means no final report or audit event.', { state: missingEvidence ? 'blocked_no_evidence' : decision ? 'decision_received' : 'awaiting_review', decision: missingEvidence ? null : decision }),
    node('Finalize case report', 'Approved case record', 'files', 'The case report records the analyst’s decision and the evidence behind it.',
      ['Attach the decision and disposition', 'Keep payment actions outside this demo'], 'The report is unavailable before an evidenced human decision.', report),
    node('Audit & team impact', 'Traceable operations', 'activity', 'The workflow brings evidence together before review. The intended benefit is less manual lookup, more consistent reviews, and a traceable decision.',
      ['Record the simulated decision and citations', 'Measure time per case and cases reviewed per analyst'], 'No measured improvement is claimed. Compare those metrics against the manual workflow.', { audit, proposedMetrics: ['Time per case', 'Cases reviewed per analyst'] }),
  ]
  return {
    nodes,
    connections: fraudConnections,
    stages: ['Preparation', 'Score & explain', 'Investigate & draft', 'Review & record'],
    colors: ['violet', 'blue', 'orange', 'green'],
    scenario: missingEvidence ? 'Missing policy evidence' : 'Review a flagged payment',
    route: nodes.map((_, i) => i).slice(0, missingEvidence ? 8 : report ? 12 : FRAUD_REVIEW_STEP + 1),
    transfers: ['Prior activity', 'Account baseline', 'Review policy', 'New payment', 'Validated payment', 'Risk points',
      'Risk drivers', 'Case context', 'Cited evidence', 'Case draft', 'Analyst decision', 'Final report'],
    failure: 'Insufficient policy evidence. The case is held for manual review. No recommendation, final report, or audit event was created.',
  }
}
