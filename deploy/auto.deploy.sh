#!/bin/bash

# Deploy script for GST Desktop App
# Pulls latest changes and recreates app/api containers only if changes are detected
# Usage: ./auto.deploy.sh [--force]

set -e

# Reset any local git changes to avoid conflicts during pull
git reset --hard HEAD

# Parse command line arguments
FORCE_DEPLOY=false
while [[ $# -gt 0 ]]; do
    case $1 in
        --force|-f)
            FORCE_DEPLOY=true
            shift
            ;;
        *)
            echo "Unknown option: $1"
            echo "Usage: $0 [--force|-f]"
            exit 1
            ;;
    esac
done

START_TIME=$(date '+%Y-%m-%d %H:%M:%S')
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
DOCKER_DIR="$REPO_ROOT/docker"

cd "$REPO_ROOT"

# Store current commit hash
OLD_HEAD=$(git rev-parse HEAD)

# Pull latest changes
git reset --hard HEAD && git pull > /tmp/git_pull_output.log 2>&1

# Get new commit hash
NEW_HEAD=$(git rev-parse HEAD)

# Compare commits (skip if --force)
if [ "$FORCE_DEPLOY" = false ] && [ "$OLD_HEAD" = "$NEW_HEAD" ]; then
    exit 0
fi
echo "--------------------------------------------------------------------------"
echo "==> Script execution started at $START_TIME"
if [ "$FORCE_DEPLOY" = true ]; then
    echo "==> Force deploy requested"
else
    echo "==> Changes detected ($OLD_HEAD -> $NEW_HEAD)"
fi
cat /tmp/git_pull_output.log
echo "==> Recreating app and api containers..."

cd "$REPO_ROOT"

# Bring entire cluster down first now
docker compose -f docker/docker-compose.yml down

# Rebuild and recreate entire cluster now
docker compose -f docker/docker-compose.yml up -d --build --force-recreate app api

# Bring entire cluster up now with remaining services included
docker compose -f docker/docker-compose.yml up -d


# Restart nginx to clear stale DNS cache
echo "==> Restarting nginx to refresh DNS..."
docker compose -f docker/docker-compose.yml restart web

echo "==> Deployment complete!"
echo "==> Updated containers:"
docker compose -f docker/docker-compose.yml ps app api

echo "==> Script execution completed at $(date '+%Y-%m-%d %H:%M:%S')"
echo "--------------------------------------------------------------------------"
