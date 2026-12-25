#!/usr/bin/env bash
# Attaches the packages of a build to the draft release of the version in
# package.json. Called by .github/workflows/ci.yml for every build on main:
#
#   * there is no such release yet: creates a draft
#   * there is a draft: replaces its packages and keeps its notes
#   * the version is published already: does nothing
#
# It never publishes a release. That stays a manual step.
#
# Usage: draft-release.sh <directory with the packages> <commit they are built from>
set -euo pipefail

directory=$1
commit=$2
version=$(node -p "require('./package.json').version")
tag="v$version"

# Prints true for a draft, false for a published release and nothing if there is
# none. Any other failure must not look like a missing release.
draft_state() {
  local output
  if output=$(gh release view "$tag" --json isDraft --jq .isDraft 2>&1); then
    echo "$output"
  elif [[ $output != *'release not found'* ]]; then
    echo "$output" >&2
    return 1
  fi
}

state=$(draft_state)
if [[ $state == false ]]; then
  echo "$tag is published already, nothing to do."
  exit 0
fi

# Two builds can overtake each other. Only the latest one may fill the draft.
if [[ $(gh api "repos/{owner}/{repo}/commits/main" --jq .sha) != "$commit" ]]; then
  echo "main has moved on, the build of the latest commit takes care of $tag."
  exit 0
fi

# Everything a release consists of. The app finds updates through RELEASES and
# the .nupkg, so a release without them would break the installation of updates.
patterns=(
  "*-$version Setup.exe"
  "*-win32-x64-$version.zip"
  "RELEASES"
  "*-$version-full.nupkg"
  "*-$version-arm64.dmg"
  "*_${version}_amd64.deb"
  "*-$version-*.x86_64.rpm"
)

packages=()
for pattern in "${patterns[@]}"; do
  matches=()
  while IFS= read -r file; do matches+=("$file"); done < <(find "$directory" -type f -name "$pattern")
  if [[ ${#matches[@]} -ne 1 ]]; then
    echo "Expected one file for '$pattern', found ${#matches[@]}." >&2
    exit 1
  fi

  # GitHub replaces spaces in file names by dots. Doing it here keeps the names
  # the same on both sides, which replacing a package relies on.
  name=$(basename "${matches[0]}")
  package="$(dirname "${matches[0]}")/${name// /.}"
  [[ ${matches[0]} == "$package" ]] || mv "${matches[0]}" "$package"
  packages+=("$package")
done

if ! grep -qF "$(basename "${packages[3]}")" "${packages[2]}"; then
  echo "RELEASES does not name $(basename "${packages[3]}")." >&2
  exit 1
fi

# The tag is only created when the release is published. It has to point to the
# commit the packages are built from, whatever main looks like by then.
if [[ $state == true ]]; then
  gh release edit "$tag" --target "$commit"
else
  gh release create "$tag" --draft --title "$tag" --target "$commit" --generate-notes
fi
gh release upload "$tag" "${packages[@]}" --clobber
echo "The draft of $tag contains the packages of $commit."
