FROM node:26-trixie-slim AS build
WORKDIR /app
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# Les seules dépendances utiles en production. « npm prune » était trop lent ici, parfois figé.
FROM node:26-trixie-slim AS production
WORKDIR /app
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --no-audit --no-fund

# Voix neuronale : programme et voix aux versions figées. Crédits et licences : README.md.
# Même Debian que l'image finale, qui reprend ce Python tel quel, sans ses propres tests.
FROM python:3.13-slim-trixie AS piper
RUN rm -rf /usr/local/lib/python3.13/test /usr/local/lib/python3.13/idlelib
COPY piper.requirements.txt /tmp/
RUN python3 -m venv /opt/piper \
    && /opt/piper/bin/pip install --no-cache-dir --only-binary :all: -r /tmp/piper.requirements.txt \
    && /opt/piper/bin/pip uninstall -y pip \
    && mkdir /opt/piper/voix
ADD --chmod=644 --checksum=sha256:b1d946fd68d0347155fa59bce0a018924abbef3c1561181db45ca463d83963ef \
    https://huggingface.co/rhasspy/piper-voices/resolve/6992629d6fdfcf57cbf19cae34e747a532a390f6/fr/fr_FR/siwis/medium/fr_FR-siwis-medium.onnx \
    /opt/piper/voix/
ADD --chmod=644 --checksum=sha256:3b3efdbcdcae930c40d8255527170ec5c87bf05e510b67f53d75fd028df40f43 \
    https://huggingface.co/rhasspy/piper-voices/resolve/6992629d6fdfcf57cbf19cae34e747a532a390f6/fr/fr_FR/siwis/medium/fr_FR-siwis-medium.onnx.json \
    /opt/piper/voix/

FROM node:26-trixie-slim
# Synthèse vocale des chapitres.
RUN apt-get update && apt-get install -y --no-install-recommends espeak-ng \
    && rm -rf /var/lib/apt/lists/*
COPY --from=piper /usr/local/bin/python3.13 /usr/local/bin/python3 /usr/local/bin/
COPY --from=piper /usr/local/lib/libpython3.13.so.1.0 /usr/local/lib/
COPY --from=piper /usr/local/lib/python3.13 /usr/local/lib/python3.13
COPY --from=piper /opt/piper /opt/piper
RUN ldconfig
ENV NODE_ENV=production
ENV ORT_DISABLE_TELEMETRY=1
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=production /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
# Une vraie phrase, avec les droits du service : arrête la construction si Piper ne peut pas parler.
RUN echo 'Bonjour.' | /opt/piper/bin/piper --model /opt/piper/voix/fr_FR-siwis-medium.onnx \
        --output-file /tmp/essai.wav \
    && rm /tmp/essai.wav
CMD ["node", "dist/main.js"]
