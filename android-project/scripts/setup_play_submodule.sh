#!/usr/bin/env bash
set -euo pipefail

# Ensure official Play! repository with all 14 recursive C++ submodules is present in third_party/Play-
PLAY_DIR="third_party/Play-"
PLAY_REPO_URL="https://github.com/jpd002/Play-.git"
PLAY_PINNED_COMMIT="1f27232772e484bfb79364b751b84f41f4c87481"
EXPECTED_SUBMODULE_COUNT=14

if [ ! -e "$PLAY_DIR/.git" ] || [ ! -d "$PLAY_DIR/Source/ui_android" ] || [ ! -d "$PLAY_DIR/deps/Framework" ]; then
  if [ -e "$PLAY_DIR" ]; then
    echo "Notice: $PLAY_DIR is incomplete (missing .git, Source/ui_android, or deps/Framework). Re-cloning official Play! source..."
    rm -rf "$PLAY_DIR"
  fi
  mkdir -p third_party
  git clone --recursive "$PLAY_REPO_URL" "$PLAY_DIR"
  git -C "$PLAY_DIR" checkout --detach "$PLAY_PINNED_COMMIT"
fi

git -C "$PLAY_DIR" submodule sync --recursive
git -C "$PLAY_DIR" submodule update --init --recursive

SUBMODULE_STATUS=$(git -C "$PLAY_DIR" submodule status --recursive)
echo "$SUBMODULE_STATUS"

if echo "$SUBMODULE_STATUS" | grep -qE '^-'; then
  echo "ERROR: One or more Play! submodules failed to initialize." >&2
  exit 1
fi

SUBMODULE_COUNT=$(echo "$SUBMODULE_STATUS" | sed '/^[[:space:]]*$/d' | wc -l | tr -d ' ')
echo "Initialized Play! recursive submodules: $SUBMODULE_COUNT (expected: $EXPECTED_SUBMODULE_COUNT)"

if [ "$SUBMODULE_COUNT" -lt "$EXPECTED_SUBMODULE_COUNT" ]; then
  echo "ERROR: Expected $EXPECTED_SUBMODULE_COUNT Play! recursive submodules, found $SUBMODULE_COUNT." >&2
  exit 1
fi

if [ ! -f "$PLAY_DIR/CMakeLists.txt" ] || [ ! -f "$PLAY_DIR/GameConfig.xml" ] || [ ! -d "$PLAY_DIR/Source/ui_android" ]; then
  echo "ERROR: Official Play! build files (CMakeLists.txt / GameConfig.xml / Source/ui_android) are missing." >&2
  exit 1
fi

echo "Play! source and all $SUBMODULE_COUNT recursive submodules verified at $PLAY_DIR."
