#!/bin/sh
# Downloads the recordings listed in $1 into $2, each checked, and opens the archives in folders of their own.
set -eu
while read -r sum url; do
  file="$2/$(basename "$url")"
  curl -fsSL --create-dirs -o "$file" "$url"
  echo "$sum  $file" | sha256sum -c -
  case "$file" in
    *.7z | *.zip) mkdir "${file%.*}" && bsdtar -xf "$file" -C "${file%.*}" ;;
  esac
done < "$1"
