# Dev/test toolbox: Python (uv), Node 22, ffmpeg, git, sqlite, Playwright system deps.
FROM node:22-bookworm

RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg git sqlite3 jq curl ca-certificates rsync \
 && rm -rf /var/lib/apt/lists/*

# uv (official image) + a Python matching HA 2026.12 (3.14)
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /usr/local/bin/
ENV UV_PYTHON_INSTALL_DIR=/opt/uv-python \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT=/opt/venv
RUN uv python install 3.14

# Playwright OS dependencies for Chromium + WebKit (browsers themselves are installed
# into the /ms-playwright volume by the version pinned in e2e/package.json).
RUN npx -y playwright@latest install-deps chromium webkit \
 && rm -rf /var/lib/apt/lists/* /root/.npm

RUN git config --system --add safe.directory /work \
 && git config --system core.autocrlf false

# Font for ffmpeg drawtext in the test-data generator
RUN apt-get update && apt-get install -y --no-install-recommends fonts-dejavu-core \
 && rm -rf /var/lib/apt/lists/*

# Real Google Chrome for the e2e tests (Playwright's Chromium has no H.264)
RUN curl -fsSLo /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb \
 && apt-get update && apt-get install -y --no-install-recommends /tmp/chrome.deb openssh-client \
 && rm -rf /tmp/chrome.deb /var/lib/apt/lists/*

# GitHub's published host key (https://api.github.com/meta), pinned: pushes go over SSH
RUN echo "github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl" \
    >> /etc/ssh/ssh_known_hosts

WORKDIR /work
