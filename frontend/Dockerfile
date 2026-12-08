# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS build
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/index.html frontend/vite.config.ts frontend/tsconfig*.json ./
COPY frontend/src/ ./src/
# The browser receives these two public build-time values.
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
RUN test -n "$VITE_SUPABASE_URL" \
    && case "$VITE_SUPABASE_PUBLISHABLE_KEY" in sb_publishable_?*) true ;; *) exit 1 ;; esac \
    && VITE_API_URL=/api VITE_PREDICTION_MODE=api npm run build

FROM nginx:stable-alpine AS runtime
RUN apk upgrade --no-cache
COPY frontend/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /src/dist/ /usr/share/nginx/html/
USER nginx
EXPOSE 8080
ENTRYPOINT ["nginx", "-g", "daemon off;"]
