# One image, one service, one URL (ADR 0001).
# Stage 1 builds the SPA from the pnpm workspace; stage 2 serves it and the API
# from the same FastAPI process, so the browser never crosses an origin.

FROM node:24-alpine AS web
WORKDIR /repo
ENV CI=1
RUN npm install --global pnpm@12.14.0
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY web/package.json ./web/
RUN pnpm install --frozen-lockfile --filter @enolyze/web
COPY web ./web
RUN pnpm --filter @enolyze/web build

FROM python:3.12-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000 \
    MOCK_MODE=0
WORKDIR /srv
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY api ./api
COPY artifacts ./artifacts
COPY --from=web /repo/web/dist ./web/dist
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD python -c "import urllib.request;urllib.request.urlopen('http://127.0.0.1:8000/api/health')"
CMD ["sh", "-c", "uvicorn api.main:app --host 0.0.0.0 --port ${PORT}"]
