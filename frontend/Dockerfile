# ---- build the CRA bundle ----
FROM node:24-bookworm AS build

WORKDIR /app

# CRA bakes these in at build time, so they must be present before the build runs.
# Empty REACT_APP_BACKEND_URL keeps API calls same-origin, proxied by nginx below.
ARG REACT_APP_BACKEND_URL=""
ARG REACT_APP_GOOGLE_CLIENT_ID=""
ENV REACT_APP_BACKEND_URL=$REACT_APP_BACKEND_URL \
    REACT_APP_GOOGLE_CLIENT_ID=$REACT_APP_GOOGLE_CLIENT_ID \
    DISABLE_EMERGENT_OVERLAY=true \
    GENERATE_SOURCEMAP=false \
    CI=false \
    NODE_OPTIONS=--max-old-space-size=2048

# Exactly the versions in the lockfile, which are the ones the tests ran with
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps --no-audit --no-fund --fetch-retries 5

COPY . .
# What webpack worked out last time is kept between builds, so only what changed is built again
RUN --mount=type=cache,target=/app/node_modules/.cache npm run build

# ---- serve it ----
FROM nginx:1.27-alpine

COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
