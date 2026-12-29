# The software that the archived experiments name, as it was on 20 December 2026. The images are
# pinned by their digest, the Debian packages by the day of the archive, and the rest by version.
FROM node:24.24.0-trixie@sha256:d1ad65ef0c4244223de9fb5fb5752cf756231585484fd1de67e1d66e156ca4c5 AS node
FROM golang:1.26.12-trixie@sha256:b2c8c53becd3d01a624909c470eb30447fd04bbdd6785b24dfc6ec9842f73045 AS go
FROM python:3.12.16-trixie@sha256:6a5147c10864953ec4f0bfb231392018cf6eef451f6226a1355f8009864d4a31

COPY --from=go /usr/local/go /usr/local/go
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/include/node /usr/local/include/node
COPY --from=node /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/npm
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm
ENV PATH=/usr/local/go/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

# The second list is what the archived Chromium needs.
RUN day=20261220T000000Z && rm /etc/apt/sources.list.d/* \
 && for from in "debian/$day trixie" "debian/$day trixie-updates" "debian-security/$day trixie-security"; do \
      echo "deb [check-valid-until=no] https://snapshot.debian.org/archive/$from main"; \
    done > /etc/apt/sources.list \
 && echo 'Acquire::Retries "8";' > /etc/apt/apt.conf.d/80-retries \
 && apt-get update \
 && apt-get install -y --no-install-recommends \
    ffmpeg gstreamer1.0-libav gstreamer1.0-plugins-bad gstreamer1.0-plugins-base gstreamer1.0-plugins-good gstreamer1.0-tools \
    libegl-mesa0 libegl1 libgl1 libgl1-mesa-dri libgles2 \
    fonts-dejavu-core fonts-liberation gir1.2-gstreamer-1.0 gir1.2-pango-1.0 libpangocairo-1.0-0 \
    libjavascriptcoregtk-4.1-0 python3 python3-cairo python3-gi python3-gi-cairo \
 && apt-get install -y --no-install-recommends \
    libasound2t64 libatk-bridge2.0-0t64 libatk1.0-0t64 libatspi2.0-0t64 libcups2t64 libdrm2 libgbm1 libnspr4 libnss3 \
    libxcomposite1 libxdamage1 libxfixes3 libxkbcommon0 libxrandr2 \
 && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir --root-user-action=ignore numpy==2.3.5 pillow==13.0.0 playwright==1.62.0
