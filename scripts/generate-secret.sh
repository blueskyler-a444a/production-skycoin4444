#!/usr/bin/env bash
# Print a new secret to stdout. Does not write files or commit anything.
set -euo pipefail
openssl rand -hex 32
