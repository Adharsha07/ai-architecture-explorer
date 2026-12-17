import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname
  const file = path === '/ai-architecture-explorer/' ? 'index.html' : path.match(/^\/ai-architecture-explorer\/(assets\/[\w.-]+)$/)?.[1]
  if (!file) { response.writeHead(404).end(); return }
  try {
    const bytes = await readFile(new URL('../dist/' + file, import.meta.url))
    const type = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html'
    response.writeHead(200, { 'Content-Type': type }).end(bytes)
  } catch { response.writeHead(404).end() }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'] })
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const base = process.env.EXPLORER_SMOKE_URL || ('http://127.0.0.1:' + server.address().port + '/ai-architecture-explorer/')
  const next = () => page.getByRole('button', { name: 'Next', exact: true })
  const control = name => page.getByRole('button', { name, exact: true })
  const caption = () => page.locator('.caption').innerText()
  const steps = async count => {for (let i = 0; i < count; i++) await next().click()}
  const scenario = page.getByRole('combobox', { name: 'Scenario' })
  const payload = async name => {
    await page.locator('.nodes').getByRole('button', { name: new RegExp(name) }).click()
    return JSON.parse(await page.locator('aside pre').innerText())
  }
  await page.goto(base + '#fraud-investigation')
  await page.getByRole('heading', { name: 'Fraud Investigation', exact: true }).waitFor()
  assert.equal(await payload('Finalize case report'), null)
  assert.equal((await payload('Audit & team impact')).audit, null)
  await control('Reset').click()
  await steps(9)
  assert.match(await caption(), /Paused for an analyst decision/)
  assert.equal(await next().isEnabled(), false)
  await control('Approve recommendation').click()
  assert.equal(await next().evaluate(el => el === document.activeElement), true)
  assert.equal((await payload('Finalize case report')).analystDecision, 'approve')
  await next().click()
  assert.equal((await payload('Audit & team impact')).audit.event, 'analyst_decision_recorded')
  await control('Reset').click()
  await steps(9)
  await control('Override: hold for evidence').click()
  assert.equal((await payload('Finalize case report')).disposition, 'Hold for additional evidence')
  await scenario.selectOption({label:'Missing policy evidence'})
  await steps(7)
  assert.match(await caption(), /Insufficient policy evidence/)
  assert.equal(await next().isEnabled(), false)
  assert.equal(await control('Approve recommendation').count(), 0)
  assert.equal(await payload('Finalize case report'), null)
  assert.equal((await payload('Audit & team impact')).audit, null)
  for (const [tab,heading] of [['RAG application','Retrieval-augmented generation'],['Prediction application','Prediction pipeline']]) {
    await control(tab).click()
    await page.getByRole('heading', {name:heading,exact:true}).waitFor()
    assert.equal(await scenario.locator('option').count(), 2)
    await next().click()
    assert.match(await caption(), /→/)
  }
  await page.setViewportSize({ width: 320, height: 700 })
  await control('Fraud Investigation').click()
  assert.equal(await page.locator('nav').evaluate(el => el.scrollWidth <= el.clientWidth+1), true)
  assert.deepEqual(errors, [])
  console.log('Passed: direct link, approve, override, missing evidence, unchanged earlier tabs, mobile tab layout')
} finally {
  await browser?.close()
  await new Promise(resolve => server.close(resolve))
}
