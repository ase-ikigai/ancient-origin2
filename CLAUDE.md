# Ancient Origin

## Git Workflow
- After completing any requested code changes and verifying tests pass, automatically stage and commit with a descriptive message.
- Every push to `main` deploys, so group them: push once after a few prompts (small or big) are finished, not after each one. Push straight away if asked, or for an urgent fix to the live site, and say in the reply when finished work is waiting to be deployed.
- No feature branches: `main` is what Render deploys.

## Tests
- Run `scripts/test-report.sh` after every change (backend pytest + frontend jest). Every test must pass with at least 95% coverage (lines, statements, functions and branches); a push goes live without waiting for tests (the owner wants the quickest deploy), and `.github/workflows/deploy.yml` only reports a failure, so this run is the gate.
- Add tests for new code in `backend/unit/` or `frontend/src/__tests__/`, and include the coverage summary in the reply.
- `backend/tests/` is a separate integration suite that runs against a live site; leave its `pytest.ini` alone.
