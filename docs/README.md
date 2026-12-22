# Project Discovery and Product Planning

This documentation records the repository state inspected on 21 December 2026. Code references are repository-relative. “Verified in code” describes implementation evidence; it does not prove that the deployed VHD services, credentials, D365 permissions, or live company processes are accessible or correct. Recommendations are proposals and require business/data validation.

## Contents

- [Existing system and feature inventory](existing-system.md)
- [Architecture and data flows](architecture.md)
- [API reference](api-reference.md)
- [Dynamics 365 and AI assessment](integrations.md)
- [Security, reliability, performance, and testing](quality-and-migration.md)
- [Company and industry research](research.md)
- [Feature recommendation register](feature-recommendations.md)
- [Detailed feature specifications (full template)](feature-specifications.md)
- [Practicality checks for proposed features](feature-decision-checks.md)
- [Security, reliability and performance findings register](findings-register.md)
- [Configuration and environment reference](configuration-reference.md)
- [Product Vision: Touch El Zenouki – Intelligent Manufacturing & Decision Support Platform](product-vision.md)
- [Discovery quality report and open questions](quality-report.md)
- [Final discovery and assessment report](final-report.md)

The root [README.md](../README.md) remains the fuller operational quick start. It predates some of the current UI and has a few statements that should be reconciled (notably model selection and test counts); this discovery set does not replace deployment instructions.

## Evidence labels

- **Implemented, source verified** — a code path and its boundaries were inspected.
- **Tested in repository** — a corresponding automated test exists; tests were not run for this assignment.
- **Live verified** — validated against an accessible running system. No live D365, Ollama, VHD, or internal company process was accessed for this review.
- **Proposed** — roadmap item, not current behavior.
- **Unknown** — requires live infrastructure, metadata, or stakeholder confirmation.

## Scope and handling

Repository inspection and public-web research only. No application code, ERP data, infrastructure, or configuration was changed. Secret values and employee/customer records are intentionally excluded. The existing `.env.example` includes credential-like setup notes; do not reproduce them in documentation or treat sample credentials as safe deployment guidance.
