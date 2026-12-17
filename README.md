# AI Architecture Explorer

A static, interactive React and TypeScript lesson on retrieval-augmented generation, prediction, and fraud investigation. All examples use fictional records. Each walkthrough starts with preparation, then follows a request into execution and operations. Preparation runs once per revision. Trust checks, model responses, timings and operations records are simulated. Retrieval scores, training cutoffs, evaluation accuracy and prediction scores are calculated in the browser.

## Local setup

Use Node 24. Run `npm ci`, then `npm run dev`. Run `npm test` for the scoring and workflow tests, and `npm run build` to type-check and generate dist/. Vite emits relative asset URLs for repository-subpath hosting.

## Lessons

Click a component, inspect its payload, or choose a scenario and use Play, Back, Next and Reset. Clicking a node pauses playback. The review and missing-evidence scenarios stop at the decision point. The inspector remains available to investigate downstream telemetry.

## Fraud Investigation

Open https://adharsha07.github.io/ai-architecture-explorer/#fraud-investigation. This fraud analytics portfolio lesson uses fictional data and is not a production system. It illustrates how risk scoring prioritizes work, how an investigation workflow gathers evidence and drafts a case, and how an analyst approves or overrides the recommendation. The browser uses illustrative points and deterministic text; no trained model, LangGraph service, or payment integration is running here.

- **Review a flagged payment:** advance until the analyst decision. Approve or override to see the final report and audit event. No report is available before the decision.
- **Missing policy evidence:** playback stops at evidence review with no recommendation, final report, or audit event.
- The operational hypothesis is less time gathering evidence and more consistent reviews. Measure time per case and cases reviewed per analyst against a manual baseline; this demo does not report measured gains.

## Extend the explorer

Place fictional records in src/data.ts and deterministic scoring functions in src/simulation.ts. Add a catalog entry and definition in src/architectures.ts. Supply named stages, colors, nodes (icon, technology, explanation, steps, sample and failure), scenario route, transfer labels and failure message. The current diagram template uses three components per stage. Add a corresponding scenario pair for the new catalog index. The inspector and playback components in src/main.tsx render these definitions.

## GitHub Pages

Select Settings → Pages → Build and deployment → Source → GitHub Actions. Pull requests and pushes to main run .github/workflows/pages.yml. The workflow installs locked dependencies, runs the unit tests, builds dist/ and runs the browser smoke test. Only a push to main deploys, and only when every check passes.

### Browser smoke test

After the build, run `CHROMIUM_PATH=/path/to/chromium npm run test:browser` with a local Chromium installation. The workflow runs it with the runner's Chrome. It checks both fraud scenarios, both analyst decisions, the Pages subpath, and the original tabs.
