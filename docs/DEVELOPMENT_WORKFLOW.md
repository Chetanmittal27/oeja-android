# Oeja Swasth Setu - Development Workflow

## Purpose

This document defines the development workflow for all contributors working on the Oeja Swasth Setu project.

Every contributor must follow these guidelines before pushing code or creating Pull Requests.

---

# Branches

## main

Purpose:
Production environment.

Rules:
- No direct commits.
- No direct pushes.
- Changes only come from the `rel` branch.
- Production releases are merged only by the Project Maintainer.

---

## rel

Purpose:
Testing / QA.

Rules:
- No direct commits.
- No direct pushes.
- Changes only come from the `dev` branch.
- Merge into this branch only after development is complete.
- Release approval is handled by the Project Maintainer.

---

## dev

Purpose:
Development integration branch.

Rules:
- Developers create Pull Requests into `dev`.
- Feature branches are merged into `dev`.
- Keep `dev` stable and buildable.

---

# Branch Naming

Use the following format.

feature/login

feature/patient-dashboard

feature/doctor-module

bugfix/payment

bugfix/api

hotfix/login-crash

refactor/backend

docs/readme

---

# Development Process

1. Pull the latest `dev` branch.
2. Create a new feature branch.
3. Complete development.
4. Commit changes with meaningful commit messages.
5. Push the feature branch.
6. Create a Pull Request into `dev`.
7. Resolve review comments if any.
8. Merge into `dev`.

---

# Release Process

Only the Project Maintainer performs release merges.

Development

feature/*

↓

dev

↓

Testing

rel

↓

Production

main

---

# Responsibilities

Developer

- Develop features
- Fix bugs
- Write clean code
- Create Pull Requests to `dev`

Project Maintainer

- Review completed work
- Merge `dev` → `rel`
- Validate testing
- Merge `rel` → `main`
- Manage releases

---

# Rules

- Never push directly to `main`.
- Never push directly to `rel`.
- Always work from a feature branch.
- Keep Pull Requests focused.
- Never commit secrets or passwords.
- Ensure the project builds successfully before creating a Pull Request.

Following this workflow keeps the repository stable and ensures production code is properly reviewed before release.
