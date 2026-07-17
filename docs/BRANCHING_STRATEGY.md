# Branching Strategy

## Overview

The Oeja Swasth Setu project follows a Git Flow–inspired branching strategy to ensure development, testing, and production remain stable.

---

# Branches

## main

Purpose:
Production-ready code.

Rules:

- Only production-ready code is merged.
- Never commit directly.
- Changes only come from the `rel` branch.
- Managed by the Project Maintainer.

---

## rel

Purpose:
Testing and Quality Assurance.

Rules:

- Used for release validation.
- No feature development.
- Only receives changes from the `dev` branch.
- Bugs found during testing are fixed through `dev`.

---

## dev

Purpose:
Main development branch.

Rules:

- All completed features are merged here.
- Developers create Pull Requests into `dev`.
- Keep this branch stable.

---

# Feature Branches

Create feature branches from `dev`.

Examples:

feature/login

feature/patient-dashboard

feature/doctor-module

---

# Bug Fix Branches

bugfix/payment

bugfix/profile

bugfix/api

---

# Hotfix Branches

Used only for urgent production fixes.

Examples:

hotfix/login

hotfix/server-crash

---

# Development Flow

feature/*

↓

Pull Request

↓

dev

↓

Pull Request

↓

rel

↓

Testing

↓

Pull Request

↓

main

↓

Production

---

# Rules

- Never commit directly to `main`.
- Never commit directly to `rel`.
- Always create a feature branch from `dev`.
- Delete feature branches after merging.
- Keep branch names meaningful.
