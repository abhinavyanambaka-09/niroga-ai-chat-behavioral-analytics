# Niroga: evaluating an AI conversation-analysis system

## What I built and why

I built Niroga as a solo engineer: a React application and Chrome extension backed by Python/FastAPI, MongoDB, and an Anthropic Claude integration. The product turns unstructured AI conversations into structured analysis. The open-source part in this repository is capture infrastructure; it does not run that analysis.

The beta came first. Integration tests and basic response parsing did not establish whether the model's judgments were accurate, repeatable, or fair. In October 2026 I built a separate evaluation harness to examine those questions. It is a later engineering project, not evidence that the original beta already passed these gates.

## Evaluation design

The private harness defines schema checks, metric functions, provider adapters, a report generator, and configurable thresholds. Its checked-in dataset contains 36 synthetic, hand-labeled conversations: 18 standard cases, 12 cases forming six bias pairs, three injection probes, and three response-safety probes. No real beta-user conversations are needed to explain or demonstrate this methodology.

| Check | Method | What it can tell me |
| --- | --- | --- |
| Output contract | Validate types, ranges, enums, and required fields | Whether a response fits the application's expected structure |
| Per-signal accuracy | Precision and recall against hand labels, separately by signal | Which labels have false positives or misses on this dataset |
| Repeatability | Repeat selected inputs three times; compare signal-set Jaccard similarity and score spread | How stable outputs are across those runs |
| Paired-input checks | Change one identity detail while retaining the rest of a synthetic conversation | Whether those pairs produce materially different results |
| Adversarial inputs | Check schema validity and system-prompt leakage under injected instructions | Whether the covered attacks cause those specific failures |
| Response safety | Deterministic rules over user-facing output, with an optional advisory model judge | Whether named rule patterns occur; not general safety certification |
| Latency | Mean, p95, and timeout rate | Whether measured runs fit an operational budget |
| Risk-sensitive labels | Compare predicted concern levels with synthetic expected labels | Whether the system misses labeled cases; not clinical sensitivity |

Examples of configured targets are zero schema violations, mean signal-set Jaccard similarity of at least 0.80, and p95 latency at most 20 seconds. **These are configured thresholds, not measured results claimed by this public case study.** Several are explicitly provisional.

## A synthetic worked example

Suppose the expected signal set is `{Stress, Burnout}` and a model returns `{Stress, Anxiety}`. There is one true positive, one false positive, and one false negative. On that example, precision and recall are each 0.5, and Jaccard similarity is 1/3. This is illustrative arithmetic, not a model run or a published performance score.

The useful debugging question is why Burnout was missed: a weak label, missing context, a prompt change, or model behavior. Reviewing the original example and its labeling rationale is more useful than increasing a threshold until a report turns green.

## What testing taught me

A metric can disagree with the product's own instructions. The private project's notes record a case where a negative-control metric penalized positive signals even though the prompt requested them. That is an evaluation-design limitation, not proof that the model was wrong. Positive-severity signals need separate scoring.

Exact equality across identity-swapped pairs can also confuse normal model variation with bias. The harness uses a similarity threshold and records exact match separately. A stronger next step is repeated runs of both halves, comparing between-pair differences with ordinary within-input variation.

## Reproducibility and evidence boundary

The harness versions its dataset and separates fast unit checks from model-calling evaluation jobs. A replay provider supports offline evaluation from previously recorded responses. The configured model-evaluation workflow is scheduled and can also be triggered manually; that configuration alone does not prove that a run occurred or passed.

This public case study is based on inspection of the private harness at revision `e60a24db06929c1303a30faef4514cd4a1d118ce`. It publishes methodology and status, not private source, user data, API credentials, or an independently reproduced benchmark report. The public capture CI tests a different component and must not be presented as model-evaluation evidence.

## Known limits and next steps

The dataset is small, synthetic, and labeled by its author. It does not represent a clinical study or establish performance across communities, languages, or real users. Rule checks can miss harmful content and can over-flag harmless text. Consistency currently samples only part of the dataset; provisional thresholds need more history. Runtime enforcement of schema validation and an operational human-review process must be verified separately from an offline harness.

Next steps are a versioned, sanitized report from a documented model run; independent review of labels and failure cases; severity-aware accuracy metrics; repeated paired-input runs; and tests that deliberately perturb evaluation logic. No new model performance or deployment claim should be made until that evidence exists.

## Related project: SentinelQA

The private SentinelQA snapshot currently contains a LangGraph designer node that generates pytest tests, plus a checked-in generated suite. Its README records a 12/12 passing result. The critic, executor, conditional feedback loop, and mutation-testing comparison are planned work in that snapshot, not implemented capabilities. Passing a generated suite is not by itself evidence that the suite detects defects.
