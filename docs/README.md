# SAARTHI documentation

SAARTHI is a **WhatsApp-native AI sales and order-to-cash agent for Indian SMBs**. It combines a self-hosted, multi-tenant CRM and agent platform with an India-first layer: Hinglish and voice intake, UPI collection and reconciliation, GST validation and invoicing, COD/RTO control, human approvals and an 8 PM owner brief.

This folder is the single entry point to the documentation set. Every document states what exists in the repository today and separates targets from measured results.

## Start here

| If you are... | Read first | Then |
|---|---|---|
| **An evaluator or reviewer** | [SUBMISSION.md](SUBMISSION.md) - form fields, Round 2 requirement mapping, 5-minute walkthrough | [../README.md](../README.md), [INDIA-LAYER.md](INDIA-LAYER.md) |
| **A developer setting up locally** | [SETUP.md](SETUP.md) - no-Docker quickstart and full-stack setup | [ARCHITECTURE.md](ARCHITECTURE.md), [TESTING.md](TESTING.md) |
| **An engineer reviewing the India layer** | [INDIA-LAYER.md](INDIA-LAYER.md) - rules, tools, schema, examples, boundaries | [API-MCP.md](API-MCP.md), [ARCHITECTURE.md](ARCHITECTURE.md) |
| **An agent integrator** | [API-MCP.md](API-MCP.md) - REST conventions, MCP server, 11 India tools | [INDIA-LAYER.md](INDIA-LAYER.md) |
| **An operator deploying SAARTHI** | [DEPLOYMENT.md](DEPLOYMENT.md) - live showcase, Vercel notes, VPS self-hosting | [SETUP.md](SETUP.md), [../vps-setup-kit/README.md](../vps-setup-kit/README.md) |
| **A maintainer or designer** | [ARCHITECTURE.md](ARCHITECTURE.md), [BRANDING.md](BRANDING.md) | [TESTING.md](TESTING.md), [../AGENTS.md](../AGENTS.md) |

## Document map

| Document | Kind | What it covers |
|---|---|---|
| [SUBMISSION.md](SUBMISSION.md) | Reference | Hackathon package for UNTHOUGHT 2026 Round 2: snapshot, form-ready text, requirement mapping, film and demo script, evaluator quickstart, tool table, rubric mapping, limitations and checklist |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Reference | System context, application layers, request flows, agent turn and India tool flow, data and tenancy model, security, observability, deployment topology and design decisions |
| [INDIA-LAYER.md](INDIA-LAYER.md) | Reference | India domain modules and rules, 11 MCP tools, order-to-cash flow, GST rules, UPI matching precedence, COD state machine, approval policy, playbooks, persistence schema, test matrix and boundaries |
| [API-MCP.md](API-MCP.md) | Reference | REST API conventions, authentication, error envelope, MCP server setup, tool contracts and an example agent conversation |
| [SETUP.md](SETUP.md) | Runbook | Requirements, no-Docker quickstart, full-stack environment variables, database setup, first run, film rebuild and troubleshooting |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Runbook | Deployment options: GitHub Pages live showcase, Vercel notes for the full app, VPS self-hosting with `vps-setup-kit/`, post-deploy checks, backups and security checklist |
| [TESTING.md](TESTING.md) | Runbook | Test layers, commands, what each suite proves, India layer and schema test coverage, verification status, environment limits, how to add tests and film QA |
| [BRANDING.md](BRANDING.md) | Reference | Brand defaults, palette, typography, components, runtime resolution order, white-label configuration, tests and developer rules |

Outside this folder:

- [../README.md](../README.md) - project overview, film, quickstart, architecture summary, roadmap and verification.
- [../demo-film/README.md](../demo-film/README.md) - deliverables, source map and rebuild instructions for the 2:53 film.
- [../SAARTHI.md](../SAARTHI.md) and [../VISION.md](../VISION.md) - short product statement and product thesis.
- [../AGENTS.md](../AGENTS.md) - repository guide for coding agents and contributors, including conventions and commands.
- [../CHANGELOG.md](../CHANGELOG.md) - release history.

## Live resources

| Resource | URL |
|---|---|
| Live showcase (GitHub Pages) | <https://team-chappal.github.io/saarthi/> |
| Demo film (MP4, 2:53) | <https://team-chappal.github.io/saarthi/demo/saarthi-demo.mp4> |
| GitHub repository | <https://github.com/Team-Chappal/saarthi> |
| Release v0.2.0 | <https://github.com/Team-Chappal/saarthi/releases/tag/v0.2.0> |

## Documentation conventions

- **One fact, one home.** Rules and numbers are defined in their owning document; indexes link to them instead of restating them.
- **Current state only.** Descriptions reflect the code in this repository. Items that are not implemented are listed as boundaries or next steps.
- **Targets are labelled.** Pilot outcomes are 30-day targets. Godavari Masale & Pickles is an illustrative pilot profile.
- **Traceable claims.** Market figures cite their source in the [README business case](../README.md#impact-and-business-case).
- **Plain punctuation.** Documents use commas, colons, semicolons, parentheses and spaced hyphens; headings are sentence case.
