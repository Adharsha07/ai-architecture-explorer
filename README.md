# AI Architecture Explorer

A static, interactive React and TypeScript lesson on retrieval-augmented generation, prediction, and fraud investigation. All examples use fictional records. Each walkthrough starts with preparation, then follows a request into execution and operations. Preparation runs once per revision. Trust checks, model responses, timings and operations records are simulated. Retrieval scores, training cutoffs, evaluation accuracy and prediction scores are calculated in the browser.

## Architecture and flow

### Architecture diagram

This shows how the fictional data, the scoring code, the architecture definitions and the React interface fit together, and how the site is built and published.

```mermaid
flowchart TB
    subgraph Data["Fictional data, src/data.ts"]
        direction LR
        DOCS[("documents<br/>3 policy files")]
        TRIPS[("trips<br/>6 load and delay pairs")]
        FIX[("fraudFixture<br/>transaction, history, policy")]
    end

    subgraph Logic["Scoring logic"]
        direction LR
        RETR["retrieve<br/>simulation.ts<br/>chunks, BM25, cosine, rank fusion"]
        PRED["predict<br/>simulation.ts<br/>midpoint cut, logistic score"]
        FRAUD["fraudArchitecture<br/>fraud.ts<br/>risk points, evidence gate,<br/>analyst decision"]
    end

    subgraph Defs["Architecture definitions, architectures.ts"]
        CAT["catalog<br/>RAG, Prediction, Fraud Investigation"]
        ARCH["architecture kind, fail, decision<br/>12 nodes in 4 stages,<br/>route, transfers, failure text"]
    end

    subgraph UI["Browser interface, main.tsx"]
        HTML["index.html<br/>root div"]
        APP["App<br/>tab, scenario, step, decision state"]
        MAP["Architecture map<br/>4 lanes of 3 components"]
        PLAY["Play bar<br/>Play, Back, Next, Reset"]
        INSPECT["Component inspector<br/>steps, payload, tradeoffs"]
        REVIEW["Analyst review panel<br/>fraud tab only"]
    end

    subgraph Ship["Build and publish"]
        BUILD["npm run build<br/>tsc --noEmit, then vite build"]
        DIST[("dist/<br/>relative asset paths")]
        PAGES["pages.yml<br/>GitHub Pages"]
        SMOKE["tests/fraud-smoke.mjs<br/>local Chromium check"]
    end

    DOCS --> RETR
    TRIPS --> PRED
    FIX --> FRAUD
    RETR --> ARCH
    PRED --> ARCH
    FRAUD --> ARCH
    CAT --> APP
    HTML --> APP
    ARCH -- "nodes, route, captions" --> APP
    APP --> MAP
    APP --> PLAY
    APP --> INSPECT
    APP --> REVIEW
    REVIEW -- "approve or override" --> APP
    APP -- "bundled by" --> BUILD
    BUILD --> DIST
    DIST --> PAGES
    SMOKE -.-> DIST
```

Three small fictional datasets feed the scoring code: `retrieve` ranks policy passages, `predict` fits a delay threshold and scores a trip, and `fraudArchitecture` adds illustrative risk points and checks for policy evidence. `architecture` turns the chosen tab and scenario into plain data: 12 components in 4 stages, the route a scenario follows, and the failure message. `App` in `main.tsx` draws that data as the map, the play bar and the inspector, and on the fraud tab shows the analyst review panel, whose decision is fed back into `architecture`. The build type-checks and bundles everything into `dist/`, which the workflow publishes to GitHub Pages; the smoke test is run by hand against that build.

### Step-by-step flow

This is what happens when someone opens the page and plays a scenario.

```mermaid
flowchart TD
    START(["Start: open the page"]) --> HASH{"URL hash is<br/>fraud-investigation?"}
    HASH -- "yes" --> FRAUDTAB["Open the Fraud Investigation tab"]
    HASH -- "no" --> RAGTAB["Open the RAG application tab"]
    FRAUDTAB --> PICK["Choose a tab and a scenario"]
    RAGTAB --> PICK
    PICK --> BUILDARCH["architecture builds 12 components<br/>and the scenario route"]
    BUILDARCH --> STEP["Play or Next moves one step<br/>and highlights the next component"]
    STEP --> REVIEWQ{"Fraud tab, evidence found,<br/>and at analyst review?"}
    REVIEWQ -- "yes" --> WAIT["Pause playback and show<br/>Approve or Override"]
    WAIT --> DECIDE["Analyst decision is stored<br/>route extends to report and audit"]
    DECIDE --> STEP
    REVIEWQ -- "no" --> LAST{"Last step of the route?"}
    LAST -- "no" --> STEP
    LAST -- "yes" --> FAILQ{"Failure scenario?"}
    FAILQ -- "yes" --> FAILMSG(["End: route stops early,<br/>caption shows the failure message"])
    FAILQ -- "no" --> DONE(["End: full route played"])
```

While playing, the explorer moves one step every 3.2 seconds, and clicking a component pauses it. On the fraud tab, the review scenario stops at the analyst review step until someone approves or overrides; only then does the route continue to the final report and audit event. The failure scenarios cut the route short: the RAG tab stops at missing evidence, the prediction tab stops at an ambiguous score, and the fraud tab stops at evidence review with no recommendation, report or audit event.

## Local setup

Use Node 24. Run `npm ci`, then `npm run dev`. Run `npm run build` to type-check and generate dist/. Vite emits relative asset URLs for repository-subpath hosting.

## Lessons

Click a component, inspect its payload, or choose a scenario and use Play, Back, Next and Reset. Clicking a node pauses playback. The review and missing-evidence scenarios stop at the decision point. The inspector remains available to investigate downstream telemetry.

## Fraud Investigation

Open https://adharsha07.github.io/ai-architecture-explorer/#fraud-investigation. This Fiserv-inspired portfolio lesson uses fictional data and is not a client deployment. It illustrates how risk scoring prioritizes work, how an investigation workflow gathers evidence and drafts a case, and how an analyst approves or overrides the recommendation. The browser uses illustrative points and deterministic text; no trained model, LangGraph service, or payment integration is running here.

- **Review a flagged payment:** advance until the analyst decision. Approve or override to see the final report and audit event. No report is available before the decision.
- **Missing policy evidence:** playback stops at evidence review with no recommendation, final report, or audit event.
- The operational hypothesis is less time gathering evidence and more consistent reviews. Measure time per case and cases reviewed per analyst against a manual baseline; this demo does not report measured gains.

## Extend the explorer

Place fictional records in src/data.ts and deterministic scoring functions in src/simulation.ts. Add a catalog entry and definition in src/architectures.ts. Supply named stages, colors, nodes (icon, technology, explanation, steps, sample and failure), scenario route, transfer labels and failure message. The current diagram template uses three components per stage. Add a corresponding scenario pair for the new catalog index. The inspector and playback components in src/main.tsx render these definitions.

## GitHub Pages

Select Settings → Pages → Build and deployment → Source → GitHub Actions. Push to main to run .github/workflows/pages.yml. The workflow installs locked dependencies, builds dist/ and deploys it using the Pages environment.

### Browser smoke test

After the build, run `CHROMIUM_PATH=/path/to/chromium node tests/fraud-smoke.mjs` with a local Chromium installation. It checks both fraud scenarios, both analyst decisions, the Pages subpath, and the original tabs.
