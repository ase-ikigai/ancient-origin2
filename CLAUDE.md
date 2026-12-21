# Ancient Origin

## Git Workflow
- After completing any requested code changes and verifying tests pass, automatically stage, commit with a descriptive message, and push to `main` on origin. No feature branches: `main` is what Render deploys.

## Tests
- Run `scripts/test-report.sh` after every change (backend pytest + frontend jest). Every test must pass with at least 95% coverage (lines, statements, functions and branches); the same gate runs in `.github/workflows/deploy.yml` and blocks the deploy if it fails.
- Add tests for new code in `backend/unit/` or `frontend/src/__tests__/`, and include the coverage summary in the reply.
- `backend/tests/` is a separate integration suite that runs against a live site; leave its `pytest.ini` alone.
