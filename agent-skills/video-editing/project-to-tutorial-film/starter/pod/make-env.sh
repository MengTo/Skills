#!/bin/bash
# The two values the rented machine gets. The token itself never leaves this folder.
cd "$(dirname "$0")"; [ -f token.txt ] || { openssl rand -hex 32 > token.txt; chmod 600 token.txt; }
echo "UPHASH=$(tr -d '\n' < token.txt | shasum -a 256 | cut -d' ' -f1)"; echo "BOOT=$(gzip -9c boot.sh | base64 | tr -d '\n')"
