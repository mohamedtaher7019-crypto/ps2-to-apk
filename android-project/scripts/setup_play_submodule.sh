#!/usr/bin/env bash
set -euo pipefail

# Ensure official Play! repository with all 14 recursive C++ submodules is present in third_party/Play-
PLAY_DIR="third_party/Play-"
EXPECTED_SUBMODULE_COUNT=14

if [ ! -e "$PLAY_DIR/.git" ]; then
  if [ -d "$PLAY_DIR" ] && [ -z "$(ls -A "$PLAY_DIR")" ]; then
    rmdir "$PLAY_DIR"
  fi
  if [ ! -d "$PLAY_DIR" ]; then
    mkdir -p third_party
    git clone --recursive https://github.com/jpd002/Play-.git "$PLAY_DIR"
  else
    echo "ERROR: $PLAY_DIR exists and is non-empty without a .git entry." >&2
    exit 1
  fi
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
