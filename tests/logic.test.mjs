import { test } from 'node:test'
import assert from 'node:assert/strict'
import { retrieve, predict } from '../src/simulation.ts'
import { scoreSignals, fraudArchitecture } from '../src/fraud.ts'
import { architecture, catalog } from '../src/architectures.ts'
import { fraudFixture } from '../src/data.ts'

const usual = { usualAmount: 85, usualAttemptsPerHour: 1 }

test('a normal payment earns no fraud points', () => {
  assert.equal(scoreSignals({ amount: 60, attemptsLastHour: 1 }, usual).score, 0)
})

test('each signal adds points only when it is above the usual level', () => {
  assert.equal(scoreSignals({ amount: 480, attemptsLastHour: 1 }, usual).score, 45)
  assert.equal(scoreSignals({ amount: 50, attemptsLastHour: 4 }, usual).score, 30)
  assert.equal(scoreSignals(fraudFixture.transaction, fraudFixture.history).score, 75)
})

test('fraud connections follow the real flow', () => {
  const a = fraudArchitecture(false, null)
  assert.equal(a.connections.length, a.nodes.length)
  const incoming = a.nodes.findIndex(n => n.name === 'Incoming transaction')
  assert.notEqual(a.connections[incoming][0], 'Review policy')
  const policy = a.nodes.findIndex(n => n.name === 'Review policy')
  assert.equal(a.connections[policy][1], 'Check policy evidence')
})

test('missing evidence stops before a draft, report or audit', () => {
  const a = fraudArchitecture(true, 'approve')
  assert.equal(a.route.length, 8)
  for (const name of ['Draft the case', 'Finalize case report']) assert.equal(a.nodes.find(n => n.name === name).sample, null)
  assert.equal(a.nodes.find(n => n.name === 'Audit & team impact').sample.audit, null)
})

test('an analyst decision produces the report and audit event', () => {
  const report = d => fraudArchitecture(false, d).nodes.find(n => n.name === 'Finalize case report').sample
  assert.equal(report(null), null)
  assert.equal(report('approve').disposition, 'Recommend cardholder verification')
  assert.equal(report('override').disposition, 'Hold for additional evidence')
  assert.equal(fraudArchitecture(false, 'approve').nodes.at(-1).sample.audit.event, 'analyst_decision_recorded')
})

test('hybrid retrieval ranks the returns passage first', () => {
  const top = retrieve(false).ranked[0]
  assert.match(top.id, /^returns\.md/)
  assert.ok(top.bm25 > 0 && top.semantic > 0)
})

test('reciprocal rank fusion adds 1 / (60 + rank) per positive match', () => {
  const { ranked } = retrieve(false)
  for (const s of ranked) {
    const rank = k => s[k] ? 1 / (60 + 1 + ranked.filter(x => x[k] > s[k]).length) : 0
    assert.ok(Math.abs(s.fusion - rank('semantic') - rank('bm25')) < 1e-12)
  }
})

test('an off-topic question finds no evidence', () => {
  assert.ok(retrieve(true).ranked.every(s => s.fusion === 0))
})

test('the delay model fits on training rows and passes the held-out gate', () => {
  const p = predict(false)
  assert.equal(p.cut, 5.5)
  assert.equal(p.accuracy, 1)
  assert.ok(p.score > 0.65)
  const review = predict(true).score
  assert.ok(review >= 0.35 && review <= 0.65)
})

test('every lesson has four stages of three components', () => {
  catalog.forEach((_, kind) => {
    for (const fail of [false, true]) {
      const a = architecture(kind, fail)
      assert.equal(a.stages.length, 4)
      assert.equal(a.nodes.length, 12)
      assert.equal(a.transfers.length, 12)
    }
  })
})
