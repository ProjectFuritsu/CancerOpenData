#!/usr/bin/env bash
# Checks the public URL after a deploy, the way a browser app would see it.
# For every JSON file in data/ (and data-v2/, served at /v2/) and every image in images/<Folder>/:
#   - GET returns 200
#   - the body is byte-for-byte the same as the repo file
#   - Access-Control-Allow-Origin is sent (CORS works for other sites)
#   - Content-Type is application/json (data) or image/* (images)
# Plus one CORS preflight (OPTIONS) check.
# Retries for up to ~2 minutes, because a new upload can take a moment to show.
#
#   PUBLIC_URL   e.g. https://cancer-open-data.capillanesjohnfritz.workers.dev   (no trailing slash)
set -uo pipefail

: "${PUBLIC_URL:?PUBLIC_URL is not set}"
PUBLIC_URL="${PUBLIC_URL%/}"
ORIGIN="https://smoke-test.example"
TRIES="${SMOKE_TRIES:-8}"
WAIT="${SMOKE_WAIT:-15}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

url_path() {     # local path -> path in the API: data/X -> X, data-v2/X -> v2/X, images/X -> images/X
  case "$1" in data-v2/*) echo "v2/${1#data-v2/}" ;; data/*) echo "${1#data/}" ;; *) echo "$1" ;; esac
}

check_file() {   # $1 = local path; prints a reason and returns 1 on failure
  local file="$1" key headers code acao ctype
  key=$(url_path "$1")
  headers=$(curl -sS -m 20 -D - -o "$TMP/body" -H "Origin: $ORIGIN" -H "Cache-Control: no-cache" \
    "$PUBLIC_URL/$key?smoke=${GITHUB_SHA:-local}" 2>&1) || { echo "request failed: $headers"; return 1; }
  code=$(printf '%s\n' "$headers" | awk 'toupper($1) ~ /^HTTP/ {c=$2} END {print c}')
  acao=$(printf '%s\n' "$headers" | grep -i '^access-control-allow-origin:' | tr -d '\r' | cut -d' ' -f2-)
  ctype=$(printf '%s\n' "$headers" | grep -i '^content-type:' | tr -d '\r' | cut -d' ' -f2-)
  [[ "$code" == "200" ]] || { echo "status $code"; return 1; }
  cmp -s "$TMP/body" "$file" || { echo "content differs from repo"; return 1; }
  [[ "$acao" == "*" || "$acao" == "$ORIGIN" ]] || { echo "no CORS header (Access-Control-Allow-Origin: '${acao}')"; return 1; }
  if [[ "$file" == *.json ]]; then
    [[ "$ctype" == application/json* ]] || { echo "content-type is '$ctype'"; return 1; }
  else
    [[ "$ctype" == image/* ]] || { echo "content-type is '$ctype', expected image/*"; return 1; }
  fi
  return 0
}

# Data files, plus images that follow the naming rules in scripts/images.mjs
# (validate.mjs fails the build for anything else, so those are never deployed).
mapfile -d '' FILES < <(
  {
    find data -type f -name '*.json' -print0
    [[ -d data-v2 ]] && find data-v2 -type f -name '*.json' -print0
    [[ -d images ]] && find images -mindepth 2 -maxdepth 2 -type f -size -5121k -regextype posix-extended \
      -regex 'images/[A-Za-z0-9_-]+/[a-z0-9][a-z0-9._-]*\.(webp|avif|png|jpg|jpeg|gif)' -print0
  } | sort -z
)
pending=("${FILES[@]}")

for ((try = 1; try <= TRIES; try++)); do
  failed=()
  for file in "${pending[@]}"; do
    if reason=$(check_file "$file"); then
      echo "PASS $(url_path "$file")"
    else
      failed+=("$file")
      echo "wait $(url_path "$file"): $reason"
    fi
  done
  pending=("${failed[@]}")
  [[ ${#pending[@]} -eq 0 ]] && break
  if (( try < TRIES )); then
    echo "-- ${#pending[@]} not ready, retry $try/$((TRIES - 1)) in ${WAIT}s"
    sleep "$WAIT"
  fi
done

# CORS preflight, as a browser sends before some cross-site requests.
pre=$(curl -sS -m 20 -o /dev/null -D - -X OPTIONS -H "Origin: $ORIGIN" \
  -H "Access-Control-Request-Method: GET" "$PUBLIC_URL/$(url_path "${FILES[0]}")" 2>&1)
pre_code=$(printf '%s\n' "$pre" | awk 'toupper($1) ~ /^HTTP/ {c=$2} END {print c}')
pre_acao=$(printf '%s\n' "$pre" | grep -ic '^access-control-allow-origin:')
# Static assets on Workers answer OPTIONS with 405. Plain GET requests (no custom
# headers) never send a preflight, so this is only a warning unless required.
if [[ "$pre_code" =~ ^20[04]$ && "$pre_acao" -ge 1 ]]; then
  echo "PASS CORS preflight ($pre_code)"; pre_ok=1
elif [[ "${SMOKE_REQUIRE_PREFLIGHT:-0}" == "1" ]]; then
  echo "FAIL CORS preflight (status $pre_code, allow-origin header: $pre_acao)"; pre_ok=0
else
  echo "WARN CORS preflight not supported (status $pre_code). Plain GET without custom headers still works."
  [[ -n "${GITHUB_ACTIONS:-}" ]] && echo "::warning title=No CORS preflight::OPTIONS returns $pre_code. Apps must use plain GET without custom headers."
  pre_ok=2
fi

# Documentation: /openapi.json is an OpenAPI 3.1 spec, /docs/ is the Swagger UI page.
docs_ok=1
spec_code=$(curl -sS -m 20 -o "$TMP/spec" -w '%{http_code}' "$PUBLIC_URL/openapi.json" 2>/dev/null || echo 000)
if [[ "$spec_code" == "200" ]] && grep -q '"openapi": *"3\.1' "$TMP/spec"; then
  echo "PASS openapi.json"
else
  echo "FAIL openapi.json (status $spec_code)"; docs_ok=0
fi
if [[ -d data-v2 ]]; then
  v2_code=$(curl -sS -m 20 -o "$TMP/spec2" -w '%{http_code}' "$PUBLIC_URL/v2/openapi.json" 2>/dev/null || echo 000)
  if [[ "$v2_code" == "200" ]] && grep -q '"openapi": *"3.1' "$TMP/spec2"; then
    echo "PASS v2/openapi.json"
  else
    echo "FAIL v2/openapi.json (status $v2_code)"; docs_ok=0
  fi
fi
docs_code=$(curl -sS -m 20 -o "$TMP/docs" -w '%{http_code}' "$PUBLIC_URL/docs/" 2>/dev/null || echo 000)
if [[ "$docs_code" == "200" ]] && grep -q 'swagger-ui-bundle.js' "$TMP/docs"; then
  echo "PASS docs/"
else
  echo "FAIL docs/ (status $docs_code)"; docs_ok=0
fi

# Reports from users must never be readable here.
if [[ -d data-v2 ]]; then
  rep_code=$(curl -sS -m 20 -o /dev/null -w '%{http_code}' "$PUBLIC_URL/v2/reports" 2>/dev/null || echo 000)
  if [[ "$rep_code" == "401" ]]; then
    echo "PASS v2/reports is private"
  else
    echo "FAIL v2/reports (status $rep_code, expected 401)"; docs_ok=0
  fi
fi

total=${#FILES[@]}; bad=${#pending[@]}
pre_text=$([[ $pre_ok == 1 ]] && echo OK || { [[ $pre_ok == 2 ]] && echo "not supported (warning)" || echo FAILED; })
summary="**Smoke test** on \`$PUBLIC_URL\`: $((total - bad))/$total files OK, docs $([[ $docs_ok == 1 ]] && echo OK || echo FAILED), preflight $pre_text."
echo; echo "$summary"
[[ -n "${GITHUB_STEP_SUMMARY:-}" ]] && echo "$summary" >> "$GITHUB_STEP_SUMMARY"

if (( bad > 0 || pre_ok == 0 || docs_ok == 0 )); then
  for file in "${pending[@]}"; do echo "::error title=Smoke test failed::$(url_path "$file")"; done
  (( docs_ok == 0 )) && echo "::error title=Smoke test failed::docs/, an openapi.json or v2/reports"
  exit 1
fi
