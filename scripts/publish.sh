#!/usr/bin/env bash
# Pousse la branche main vers GitHub sans enregistrer le token.
# Usage : GITHUB_TOKEN=xxx ./scripts/publish.sh
set -euo pipefail

if [ -z "${GITHUB_TOKEN:-}" ]; then
  echo "Erreur : définis GITHUB_TOKEN avant de lancer le script." >&2
  exit 1
fi

REPO="${GITHUB_REPO:-nazaprox/dev}"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"

if [ "$BRANCH" != "main" ]; then
  echo "Erreur : tu es sur la branche '$BRANCH', passe sur 'main' avant de publier." >&2
  exit 1
fi

if [ -n "$(git status --porcelain)" ]; then
  echo "Erreur : des modifications non commitées existent. Commit-les d'abord." >&2
  exit 1
fi

# Le token n'est pas écrit dans la configuration : on pousse vers une URL explicite,
# sans -u, donc rien n'est enregistré dans .git/config.
GIT_TERMINAL_PROMPT=0 git push "https://x-access-token:${GITHUB_TOKEN}@github.com/${REPO}.git" "$BRANCH:$BRANCH" 2>&1 \
  | sed "s/${GITHUB_TOKEN}/***/g"

echo "Publication terminée : https://github.com/${REPO}"
