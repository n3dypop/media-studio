# Engineering Contract — n3dypop/media-studio

> Stored on the remote-only `autopilot-config` branch (`engineering.md`) and read in CI by `repo-autopilot`
> (Layers 1–5). Keeping this file off the default branch ensures interactive local coding agents never treat CI bot
> constraints as local workspace instructions.

---

## 1. Tech Stack & Runtime

```autopilot
runtime: node
language: JavaScript
framework: Node.js (ESM)
package_manager: npm
node_version: 24
```

- Source code lives in: `apps/`
- Tests live in: `tests/*.test.mjs` (flat `tests/` directory)
- Repository agent rules: honor architectural/documentation rules in root `AGENTS.md` (never modify `AGENTS.md`).

---

## 2. Canonical Commands

```autopilot
install: none
typecheck: npm run check
lint: npm run check
test: npm test
test_single: node --test <file>
test_coverage: node --test --experimental-test-coverage --test-reporter=lcov --test-reporter-destination=/tmp/ai-work/cov-out/lcov.info --test-concurrency=1 tests/*.test.mjs
coverage_output: /tmp/ai-work/cov-out/lcov.info
```

```autopilot
coverage_exclude:
  - "**/*.generated.*"
  - "**/dist/**"
  - "**/vendor/**"
```

---

## 3. Test File Conventions & Gate 1 (Test-Files-Only) Regex

```autopilot
test_file_regex: ^tests/[^/]+\.test\.mjs$
```

- Follow existing assertion and fixture conventions in the repository.
- Run every test or typecheck command as a standalone `node /tmp/repo-autopilot/scripts/run-child-cmd.mjs <cmd>` call from the repository root.

---

## 4. Mocking & Determinism Policy

- **Offline deterministic tests ONLY:** no live external network calls, real cloud APIs, or unseeded randomness in tests.
- Stub clocks, timers, and external HTTP boundaries with local fakes/mocks.
- Clean up temporary directories and environment overrides in `afterEach` / `finally`.

---

## 5. Security-Critical Paths

```autopilot
security_critical_paths:
  - "**/migrations/**"
  - "**/auth*"
  - ".github/**"
  - "**/selfupdate*"
  - "**/update*"
  - "**/*.pem"
  - "AGENTS.md"
```

Changes touching `security_critical_paths` require human review and are rejected by automated fix/prototype gates.

---

## 6. Per-Layer Bot Constraints

### Layer 2 (`ai-nightly-tests`)
- **Test files ONLY** matching `test_file_regex`; **never modify production code** and **never weaken assertions**.
- Every target file's line coverage must strictly increase with zero regressions across existing covered files.

### Layer 4 (`ai-fix`)
- **Minimal diff** directly addressing the labeled Issue/PR; add or update a regression test proving the fix.
- **Never touch** migrations, auth, billing, secrets, or workflow definitions without human review.

### Layer 5 (`ai-prototype`)
- Respect **Strict Non-Goals** in `product.md`, keep operational footprint zero-cost unless explicitly requested, and open as a **Draft PR** with behavior-verifying tests.
