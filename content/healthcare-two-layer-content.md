# Healthcare AI Assistant: two-layer content

Every item has two layers that are always shown together:

- **Technical:** the real name and what it does, for readers who know a little AI.
- **Plain English:** the same idea for someone with no tech background, usually with an everyday comparison.

Suggested layout for each box on the map:

```
┌──────────────────────────────────────┐
│  Front door security          ← plain title (big)
│  Authentication, RBAC & PHI guardrails ← technical name (small)
└──────────────────────────────────────┘
```

When the box is opened, show the **Technical** line and the **Plain English** line one under the other.

---

## 1. Start here: the whole system in 7 steps

Show this before the map, as a short story with one picture per step.

**The question:** Priya, a nurse at Meridian Health, types *"When must a pharmacist review a patient's medicines?"*

| # | Plain English | Technical |
|---|---|---|
| 1 | Priya types her question into the hospital's AI app. | The web app sends the question and her login session to the backend API over HTTPS. |
| 2 | The system checks that she really is a nurse and what a nurse is allowed to see. It also hides any patient names in her message. | Authentication verifies her identity. Role-based access control (RBAC) attaches her permissions. A PHI guardrail detects and masks patient identifiers. |
| 3 | A "traffic controller" works out what kind of question this is: a policy question, a data question, a document, a forecast or a multi-step task. | A LangGraph orchestrator runs an intent classifier and routes the request to one of five modules. |
| 4 | Because it's a policy question, the system searches the hospital's policy library for the right pages. | The Clinical Knowledge Assistant runs retrieval-augmented generation (RAG): it searches the ChromaDB vector store for the passages closest in meaning. |
| 5 | An AI writes an answer using **only** those pages, and notes which page each fact came from. | A large language model (LLM) on Vertex AI or Amazon Bedrock gets a grounded prompt (question + retrieved passages) and returns a draft with citations. |
| 6 | Before Priya sees it, the answer is checked: Is every fact backed by a page? Did any private information slip in? Does a human need to look first? | Output validation checks citations and scans for PHI. A rule decides whether human review is required. |
| 7 | Priya gets her answer with a link to the policy it came from. A record of what happened is saved. | The final response is returned with sources, and an audit record is written to an append-only log. |

**Behind the scenes, done ahead of time:** long before Priya asks, the hospital's policy documents were read, cleaned, cut into small passages, turned into numbers that capture their meaning, and stored, so the search in step 4 takes milliseconds.

*Technical:* ingestion → pre-processing → chunking → embedding → indexing in a vector database. This runs once per policy version, not once per question.

**The one idea to remember:** some work happens **ahead of time** (preparing the knowledge) and some happens **every time someone asks** (finding, answering, checking). Almost every AI system is built this way.

---

## 2. Every box on the map

### Who uses it

| Box | Plain English | Technical |
|---|---|---|
| **Doctors** · *clinicians* | Doctors ask about policies, patients' documents or tasks. They can see the most. | User role with the broadest clinical permissions, including identified patient data they are treating. |
| **Nurses** · *ward staff* | Nurses ask everyday care questions, mostly about hospital rules. | User role with access to clinical policies and patients on their ward. |
| **Healthcare Analysts** · *de-identified data* | Analysts ask questions about numbers and trends, but never see who the patients are. | User role limited to de-identified datasets: identifiers are removed before data reaches them. |
| **Hospital Managers** · *aggregates only* | Managers see totals and forecasts, like "how many admissions next week", never individual patients. | User role limited to aggregated data (counts and averages), with no row-level patient records. |

### The front of the system

| Box | Plain English | Technical |
|---|---|---|
| **Unified Healthcare AI Assistant** · *web app* | The app staff open in their browser and type into. Like the reception desk: one place to go for everything. | Client-side web application. It collects input, holds the user's session and renders answers. It runs on the user's device, so it is **untrusted**: nothing it sends is believed without checking. |
| **FastAPI / Django** · *API* | The building's main entrance. Every request comes through here and is checked for the right shape before going further. | Backend web framework exposing an HTTP API. It validates the request schema and hands it to the security layer. FastAPI and Django are two Python options; either works. |
| **Authentication, RBAC & PHI guardrails** · *safety layer 1* | Front door security. It checks who you are, what you're allowed to see, and hides patient names and numbers before anything reaches the AI. Like a security guard who checks your badge and covers private details. | **Authentication** verifies identity (e.g. a signed token). **RBAC** (role-based access control) maps the user's role to permissions. **PHI guardrails** scan input for protected health information (names, record numbers, dates of birth) and redact it. |

### The traffic controller

| Box | Plain English | Technical |
|---|---|---|
| **LangGraph Orchestrator** · *state graph* | The manager who runs each request from start to finish, deciding which step comes next and remembering what has happened so far. | An orchestration framework that models the workflow as a graph of steps (nodes) with shared state passed between them. It handles routing, retries and branching. |
| **Identify User Intent** · *decision* | Works out what you actually want: a rule answered, a number looked up, a document read, a forecast or a task done. Like a receptionist sending you to the right department. | Intent classification. In this demo it is rule-based; in production it might be an LLM or a trained classifier. Its output picks one of five downstream modules. An unclear result means asking the user to clarify. |

### The five capabilities

| Box | Plain English | Technical |
|---|---|---|
| **Clinical Knowledge Assistant** · *policy answers* | Answers "what does the hospital rule say?" by finding the right policy pages and answering only from them. | A RAG module: embed the question, retrieve the top passages from the vector store, and pass them to the LLM as grounding context. Answers must cite sources. |
| **Agentic Workflow Automation** · *multi-step tasks* | Handles jobs that need several steps, like "find the discharge rules, check this patient's letter, draft a summary". It plans the steps and does them one by one. | An agentic workflow: the request becomes a plan executed by specialised agents, with limits on steps, tools and cost, and a validation step before anything is returned. |
| **Conversational Analytics** · *data questions* | Lets you ask a number question in normal words, like "How many readmissions last month?", and gets the answer from the hospital's data. | Natural-language-to-SQL: the question is turned into a read-only SQL query against governed warehouse views. The resulting rows are summarised by the LLM. |
| **Clinical Document Intelligence** · *extract and summarise* | Reads a medical document, like a discharge letter, and pulls out the important facts: medicines, diagnoses, follow-up dates. | Information extraction: a fine-tuned model identifies entities and fields in clinical text and returns them with their character spans (where in the text each came from). In this demo a rule stands in for the model. |
| **Patient Volume Forecasting** · *next seven days* | Predicts how many patients will arrive in the coming week, so managers can plan staff and beds. Like a weather forecast, but for patients. | Time-series forecasting: a model trained on historical daily arrival counts predicts the next 7 days, with a **prediction interval** (a likely range, not just one number). |

### Where the knowledge and models live

| Box | Plain English | Technical |
|---|---|---|
| **ChromaDB** · *clinical policies* | The policy library, organised by meaning rather than by title, so "medicine check" finds "medication reconciliation" even though the words differ. | A vector database. It stores each policy passage with its embedding (a list of numbers representing meaning) and finds the passages closest to a question vector using cosine similarity. |
| **Retrieval, Reasoning & Validation Agents** · *agent loop* | A small team of AI helpers: one finds information, one thinks it through, one checks the work. They repeat until the job is done or a limit is hit. | Multiple LLM-backed agents in a loop: a retrieval agent calls tools, a reasoning agent plans and drafts, and a validation agent checks the output. Step and time limits prevent runaway loops. |
| **BigQuery / Snowflake** · *governed views* | The hospital's big data store of numbers and records. Each person only sees the slices they're allowed to see. | A cloud data warehouse. Queries run only against **governed views**: pre-defined, permission-filtered, often de-identified tables. Write access is never given to the AI. |
| **Hugging Face / PyTorch** · *self-hosted extractor* | The document-reading AI, run on the hospital's own computers so patient letters never leave the building. | A fine-tuned model (built with PyTorch, often from a Hugging Face base model) served on self-hosted infrastructure, because the input contains identifiable patient data. |
| **Vertex AI / SageMaker** · *managed forecaster* | The forecasting model, run by a cloud company. That's OK because it only sees daily totals, not patients. | A managed ML platform for training and serving the forecasting model. Only aggregated counts are sent, so no PHI crosses into the external service. |
| **Vertex AI / Amazon Bedrock** · *language model* | The AI that writes sentences: it turns found facts and numbers into a readable answer. It's run by a cloud company, so it only ever receives text with private details removed. | A managed large language model (LLM) API. It receives prompts with redacted text, retrieved passages or aggregated rows, and returns drafts with claims for validation. Outside the trust boundary. |

### Checking and finishing

| Box | Plain English | Technical |
|---|---|---|
| **Output Validation** · *safety layer 2* | Checks the answer before anyone sees it. Is every fact backed by a source? Did a private detail sneak in? Is it in the right format? Like a teacher marking homework before it's handed back. | Post-generation checks: citation verification (every claim maps to a retrieved passage), a second PHI scan, schema/format validation and confidence or range checks. Failures block the answer. |
| **Human Review Required?** · *safety layer 3* | Decides if a person must look at the answer first, for example when it affects a patient or the AI isn't sure. | A rule-based gate over risk signals (clinical impact, low confidence, actions that change records). Yes goes to human approval; No goes straight to the final response. |
| **Human Approval** · *a person decides* | A real staff member reads the answer and approves, changes or rejects it. The AI suggests; a human decides. | Human-in-the-loop (HITL) step: the output is queued for an authorised reviewer, whose decision and identity are recorded. |
| **Final Response or Report** · *with sources* | The answer you finally see, always with links to where the facts came from. | The validated (and, if needed, approved) output, returned to the client with citations. It also triggers the audit record. |
| **Audit trail** · *append-only (assumed)* | A permanent diary of who asked what, what the system did and what answer was given. Entries can be added but never changed. | An append-only audit log of request metadata, routing, versions, validation results and reviewer decisions, used for compliance and investigation. Added to the source flowchart as an assumption. |

---

## 3. Zone labels on the map

| Label | Plain English | Technical |
|---|---|---|
| **Untrusted** (Staff, App) | Anything here could be wrong or faked, so the system double-checks it. | Outside the trust boundary: input is validated and authenticated before use. |
| **Restricted data** (Policy store, Warehouse, Private models, Audit) | Locked rooms. Only certain people and parts of the system can get in. | Data stores holding sensitive data, with access controlled by role and network policy. |
| **External** (Managed ML, Managed LLM) | Services run by another company. They only ever get information with private details removed. | Third-party managed services outside the organisation's boundary; only de-identified or aggregated data may be sent. |
| **Trust boundary** (shield icon) | A checkpoint where data crosses from one "room" to another and gets checked. | A point where data moves between zones of different trust, requiring validation, authorisation or redaction. |

---

## 4. Glossary

Underline these words wherever they appear. On hover or tap, show both lines.

| Term | Plain English | Technical |
|---|---|---|
| **AI model** | A computer program that learned patterns from lots of examples, so it can make guesses about new things. | A function with learned parameters, trained on data to map inputs to outputs. |
| **LLM** (large language model) | An AI that has read a huge amount of text and can write sentences, answer questions and summarise. | A neural network trained on large text corpora to predict the next token; used for generation, summarisation and reasoning. |
| **Prompt** | The instructions and information you give the AI. | The full input text sent to an LLM: system instructions, context and the user's question. |
| **Token** | A small piece of a word. AI reads and writes in these pieces. | The unit of text an LLM processes; models have limits on tokens per request. |
| **Hallucination** | When the AI confidently makes something up. | Generated output not supported by the input or by facts; reduced with grounding and validation. |
| **RAG** (retrieval-augmented generation) | "Look it up first, then answer." The AI finds the right pages and answers only from them. | A pattern that retrieves relevant documents and adds them to the prompt so the LLM's output is grounded and citable. |
| **Chunking** | Cutting long documents into small passages, so the search can find the exact part that matters. | Splitting documents into passages (by section, or fixed-size windows with overlap) before embedding. |
| **Embedding** | Turning a sentence into a list of numbers that captures its meaning, like giving it a location on a map where similar ideas sit close together. | A dense vector representation of text produced by an embedding model; semantically similar texts have nearby vectors. |
| **Vector** | The list of numbers that represents a piece of text's meaning. | An ordered array of floats; here, the embedding of a passage or a question. |
| **Vector database** | A library that finds things by meaning, not by exact words. | A database that indexes vectors and returns nearest neighbours for a query vector. |
| **Cosine similarity** | A score for how close two meanings are, from "same direction" to "unrelated". | The cosine of the angle between two vectors: dot product divided by the product of their lengths. |
| **BM25** | A keyword search that gives more weight to rare, specific words. | A ranking function scoring documents by term frequency and inverse document frequency, with length normalisation. |
| **Hybrid search** | Searching by exact words *and* by meaning, then combining the results. | Combining lexical (BM25) and semantic (vector) retrieval. |
| **RRF** (reciprocal rank fusion) | A fair way to merge two ranked lists: things near the top of either list rise to the top. | Score = Σ 1 / (k + rank) across result lists, with k ≈ 60. |
| **Citation** | A link showing exactly where a fact came from. | A reference from a generated claim to the source passage that supports it. |
| **API** | The agreed way for one program to ask another for something. | An application programming interface: defined endpoints, request and response formats. |
| **Authentication** | Proving who you are. | Verifying identity, e.g. via password, SSO or a signed token. |
| **Authorisation** | Deciding what you're allowed to do once we know who you are. | Enforcing permissions on resources for an authenticated identity. |
| **RBAC** (role-based access control) | What you can see depends on your job: nurses, doctors, analysts and managers each see different things. | Permissions are attached to roles, and users get permissions through their role. |
| **PHI** (protected health information) | Anything that could identify a patient together with their health details: name, record number, birth date. | Individually identifiable health information, protected under health privacy law such as HIPAA. |
| **De-identified** | Patient details removed, so nobody can tell who the data is about. | Data with direct and indirect identifiers removed or transformed. |
| **Redaction** | Blacking out private details. | Detecting and masking sensitive spans in text. |
| **Guardrail** | A safety rule that stops the AI from seeing or saying something it shouldn't. | An automated input or output control: filtering, redaction, policy checks. |
| **JWT** | A digital ID badge the app shows with every request. | JSON Web Token: a signed token carrying identity claims. |
| **TLS / HTTPS** | The padlock in your browser: the connection is private. | Transport Layer Security, which encrypts traffic between client and server. |
| **Rate limit** | A cap on how many requests one person can make, so nobody overloads the system. | Throttling requests per client per time window. |
| **Orchestrator** | The manager that decides which step runs next. | A component that coordinates multi-step workflows, state and routing. |
| **State graph** (LangGraph) | A flowchart the computer follows, carrying a notebook of what's happened so far. | A workflow modelled as nodes and edges with shared, typed state. |
| **Intent** | What the person actually wants. | The classified goal of a request, used for routing. |
| **Agent** | An AI that can plan, use tools and take several steps on its own, within limits. | An LLM in a loop that chooses actions (tool calls) based on observations until a stop condition. |
| **Agentic workflow** | A job done by AI helpers step by step, not in a single answer. | Multi-step task execution by one or more agents with planning, tool use and validation. |
| **Data warehouse** | A giant, organised store of the organisation's numbers and records. | A central analytical database optimised for large read-only queries. |
| **SQL** | The language used to ask a database questions. | Structured Query Language. |
| **Governed view** | A pre-approved window into the data that only shows what you're allowed to see. | A permission-controlled database view exposing filtered or de-identified data. |
| **Aggregate** | A total or average instead of individual records. | A summary statistic (count, sum, mean) over many rows. |
| **Fine-tuned model** | A general AI given extra training for one specific job. | A pre-trained model further trained on task-specific labelled data. |
| **Extraction** | Pulling specific facts out of a document. | Identifying entities and fields in unstructured text and returning structured output. |
| **Training** | Teaching a model with past examples. | Fitting model parameters on a dataset. |
| **Inference** | Using the trained model to make a new guess. | Running a trained model on new input to produce output. |
| **Forecast** | A prediction of future numbers, like next week's patient arrivals. | A time-series model's prediction of future values. |
| **Prediction interval** | A likely range ("between 180 and 220"), not just one number. | The range expected to contain a future value with a given probability. |
| **Self-hosted** | Running on the organisation's own computers. | Infrastructure operated by the organisation itself. |
| **Managed service** | Rented from a cloud company that runs it for you. | A cloud provider-operated service (e.g. Vertex AI, SageMaker, Bedrock). |
| **Human-in-the-loop** | A person checks or approves before anything important happens. | A workflow step requiring human review or approval of model output. |
| **Audit trail / append-only** | A permanent diary that can be added to but never edited. | An immutable log of events for compliance and investigation. |
| **Trace** | The step-by-step record of one request's journey. | A set of timed spans linked by a request ID. |
| **Latency** | How long you wait for an answer. | Time from request to response. |
| **Threshold** | A cut-off line: above it do one thing, below it another. | A numeric boundary used in a decision rule. |
