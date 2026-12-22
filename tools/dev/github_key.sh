#!/usr/bin/env bash
# Lasting push access to this one repository (run inside devbox): tools/dev/github_key.sh
# Creates a deploy key once, in the Docker volume "github_key" (never in the repo), and sends pushes
# over SSH. The owner adds the public key on GitHub; removing it there ends the access.
set -euo pipefail
cd /work
key=/root/.ssh/id_ed25519
repo=$(git remote get-url origin | sed -E 's#^https://github.com/##; s#\.git$##')
[ -f "$key" ] || ssh-keygen -q -t ed25519 -N "" -C "vigie devbox" -f "$key"
git remote set-url --push origin "git@github.com:$repo.git"
echo "Add it at https://github.com/$repo/settings/keys/new (tick \"Allow write access\"):"
cat "$key.pub"
