# Release Process

## Purpose

This document defines the release lifecycle of the Oeja Swasth Setu project.

The goal is to ensure that only reviewed, tested, and approved code reaches production.

---

# Release Flow

feature/*

↓

Pull Request

↓

dev

↓

Testing Complete

↓

Pull Request

↓

rel

↓

QA Verification

↓

Pull Request

↓

main

↓

Production

---

# Development Stage

Branch

dev

Purpose

Active development.

Responsibility

Developers.

Rules

- Developers create feature branches from `dev`.
- Developers create Pull Requests into `dev`.
- Developers may merge approved work into `dev`.

---

# Testing Stage

Branch

rel

Purpose

Release candidate.

Responsibility

Project Maintainer.

Rules

- Only the Project Maintainer creates Pull Requests from `dev` to `rel`.
- QA testing is performed on this branch.
- No direct feature development.
- Bug fixes must go through `dev`.

---

# Production Stage

Branch

main

Purpose

Production environment.

Responsibility

Project Maintainer.

Rules

- Only production-ready code.
- Only the Project Maintainer creates Pull Requests from `rel` to `main`.
- No direct commits.
- No experimental code.

---

# Release Checklist

Before merging to `rel`

- All planned features completed.
- Build succeeds.
- No critical bugs.
- Pull Requests merged into `dev`.

Before merging to `main`

- QA testing completed.
- Regression testing passed.
- Critical issues resolved.
- Release approved by the Project Maintainer.

---

# Responsibilities

Developer

- Implement features.
- Fix bugs.
- Merge work into `dev`.

Project Maintainer

- Review release readiness.
- Merge `dev` → `rel`.
- Coordinate testing.
- Merge `rel` → `main`.
- Publish production releases.

---

# Emergency Hotfix

Production Issue

↓

Create hotfix/*

↓

Fix

↓

Merge to main

↓

Back-merge to rel

↓

Back-merge to dev

This keeps all branches synchronized after a production fix.
