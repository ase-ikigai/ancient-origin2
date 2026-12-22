#!/usr/bin/env bash
# Runs both unit suites with coverage and prints one report. Exits non-zero if either suite
# fails or drops under 95% coverage, which is the same gate that blocks a deploy.
#   scripts/test-report.sh            (uses `python3`; set PYTHON=/path/to/python to choose one)
# Backend needs:  pip install -r backend/unit/requirements.txt
# Frontend needs: npm ci --legacy-peer-deps   (in frontend/)
set -uo pipefail
cd "$(dirname "$0")/.."
PY="${PYTHON:-python3}"

echo "== Backend (pytest) =="
(cd backend && "$PY" -m pytest -c unit/pytest.ini -p no:cacheprovider unit)
backend=$?
(cd backend && "$PY" unit/function_coverage.py) || backend=1

echo
echo "== Frontend (jest) =="
(cd frontend && CI=true npx craco test --watchAll=false --coverage --silent 2>&1 | grep -vE "^\[(emergent-overlay|visual-edits)\]|^Require stack|^- ")
frontend=${PIPESTATUS[0]}

echo
echo "== Summary =="
(cd backend && "$PY" -m coverage report --format=total 2>/dev/null | sed 's/^/Backend total coverage: /; s/$/%/')
node -e '
const t = require("./frontend/coverage/coverage-summary.json").total;
console.log("Frontend coverage: " + ["lines", "statements", "functions", "branches"].map((k) => `${k} ${t[k].pct}%`).join(", "));
' 2>/dev/null
[ $backend -eq 0 ] && echo "Backend: PASS" || echo "Backend: FAIL"
[ $frontend -eq 0 ] && echo "Frontend: PASS" || echo "Frontend: FAIL"
exit $(( backend || frontend ))
