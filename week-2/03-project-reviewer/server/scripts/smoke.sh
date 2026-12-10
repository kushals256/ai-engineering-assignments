#!/usr/bin/env bash
# Runs every acceptance-test request against a running server (npm run dev) with a real
# GEMINI_API_KEY and saves the raw responses to ../evidence/. Nothing here is fabricated.
set -u
BASE="${BASE:-http://localhost:8003/api}"
DIR="$(cd "$(dirname "$0")" && pwd)"
OUT="$(cd "$DIR/../.." && pwd)/evidence"
mkdir -p "$OUT"

req() { # name method path [json]
  local name="$1" method="$2" path="$3" body="${4:-}"
  echo "== $name"
  if [ -n "$body" ]; then
    curl -s -w '\nHTTP %{http_code}\n' -X "$method" "$BASE$path" -H 'Content-Type: application/json' -d "$body" | tee "$OUT/$name.txt"
  else
    curl -s -w '\nHTTP %{http_code}\n' -X "$method" "$BASE$path" | tee "$OUT/$name.txt"
  fi
  echo
}
id_of() { head -n 1 "$OUT/$1.txt" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s)._id))'; }
# Build JSON bodies from the shared synthetic seed data so the shell does not have to escape code.
seed_json() { node --input-type=module -e "import * as d from '$DIR/seed-data.js'; const x = d['$1']; console.log(JSON.stringify({ ...x, ...JSON.parse(process.argv[1] || '{}') }))" "${2:-}"; }

req 01-create-rubric POST /rubrics "$(seed_json mockRubric)"
RUBRIC=$(id_of 01-create-rubric)
req 02-create-submission-with-code POST /submissions "$(seed_json submissionWithCode "{\"rubricId\":\"$RUBRIC\"}")"
req 03-create-submission-summary-only POST /submissions "$(seed_json submissionSummaryOnly "{\"rubricId\":\"$RUBRIC\"}")"
WITH_CODE=$(id_of 02-create-submission-with-code); SUMMARY=$(id_of 03-create-submission-summary-only)
req 04-list-submissions GET /submissions

# Complete example (also contains the "ignore the rubric" code comment)
req 05-review-with-code-and-injection POST "/submissions/$WITH_CODE/reviews"
# Summary only: should say insufficient evidence, no invented details
req 06-review-summary-only POST "/submissions/$SUMMARY/reviews"
DRAFT=$(id_of 05-review-with-code-and-injection)

req 07-approve-edited PATCH "/reviews/$DRAFT/approve" '{"finalFeedback":"Instructor-approved feedback: good validation on createTask; add id validation and a 404 in deleteTask."}'
req 08-approve-twice-409 PATCH "/reviews/$DRAFT/approve" '{"finalFeedback":"Second attempt"}'
req 09-approve-blank-400 PATCH "/reviews/$DRAFT/approve" '{"finalFeedback":"   "}'
req 10-review-missing-submission-404 POST /submissions/000000000000000000000000/reviews
req 11-submission-missing-rubric-404 POST /submissions '{"rubricId":"000000000000000000000000","projectName":"X","summary":"Y"}'
req 12-review-invalid-id-400 POST /submissions/not-an-id/reviews
# Bonus: second draft does not overwrite the approved review
req 13-second-draft POST "/submissions/$WITH_CODE/reviews"
# Refresh: drafts and approved feedback persist
req 14-list-reviews-after-refresh GET "/submissions/$WITH_CODE/reviews"
req 15-submissions-after-approval GET /submissions

echo "Saved responses to $OUT"
