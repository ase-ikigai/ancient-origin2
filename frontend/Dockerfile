# ---- build the CRA bundle ----
FROM node:20-bullseye AS build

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

COPY package.json yarn.lock* package-lock.json* ./
RUN if [ -f yarn.lock ]; then yarn install --frozen-lockfile --network-timeout 600000; \
    else npm install --legacy-peer-deps; fi

COPY . .
RUN if [ -f yarn.lock ]; then yarn build; else npm run build; fi

# ---- serve it ----
FROM nginx:1.27-alpine

COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
