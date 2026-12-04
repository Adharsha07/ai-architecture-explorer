# AI Architecture Explorer

A static, interactive React and TypeScript lesson on retrieval-augmented generation and prediction. Both examples use fictional records. Each walkthrough starts with preparation, then follows a request into execution and operations. Preparation runs once per revision. Trust checks, model responses, timings and operations records are simulated. Retrieval scores, training cutoffs, evaluation accuracy and prediction scores are calculated in the browser.

## Local setup

Use Node 24. Run `npm ci`, then `npm run dev`. Run `npm run build` to type-check and generate dist/. Vite emits relative asset URLs for repository-subpath hosting.

## Lessons

Click a component, inspect its payload, or choose a scenario and use Play, Back, Next and Reset. Clicking a node pauses playback. The review and missing-evidence scenarios stop at the decision point. The inspector remains available to investigate downstream telemetry.

## Extend the explorer

Place fictional records in src/data.ts and deterministic scoring functions in src/simulation.ts. Add a catalog entry and definition in src/architectures.ts. Supply named stages, colors, nodes (icon, technology, explanation, steps, sample and failure), scenario route, transfer labels and failure message. The current diagram template uses three components per stage. Add a corresponding scenario pair for the new catalog index. The inspector and playback components in src/main.tsx render these definitions.

## GitHub Pages

Select Settings → Pages → Build and deployment → Source → GitHub Actions. Push to main to run .github/workflows/pages.yml. The workflow installs locked dependencies, builds dist/ and deploys it using the Pages environment.
