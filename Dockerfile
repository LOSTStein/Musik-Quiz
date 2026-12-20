# Build stage: bundle the SPA with Bun
FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile
COPY . .
# Client ID of your Spotify app; Bun inlines it into the bundle at build time
ARG BUN_PUBLIC_SPOTIFY_CLIENT_ID
ENV BUN_PUBLIC_SPOTIFY_CLIENT_ID=$BUN_PUBLIC_SPOTIFY_CLIENT_ID
RUN test -n "$BUN_PUBLIC_SPOTIFY_CLIENT_ID" || (echo "BUN_PUBLIC_SPOTIFY_CLIENT_ID build arg is required" && exit 1)
RUN bun run build

# Runtime stage: serve the static files with nginx
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
