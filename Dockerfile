# Ein Image für alles: Express liefert API und gebauten Client aus.
FROM node:26-alpine AS client
WORKDIR /app
COPY redukt-client/package.json redukt-client/package-lock.json ./
RUN npm ci
COPY redukt-client/ ./
# VITE_API_URL bleibt leer: Client und API teilen sich eine Origin.
RUN npm run build

FROM node:26-alpine AS server
WORKDIR /app
COPY redukt-backend/package.json redukt-backend/package-lock.json ./
RUN npm ci
COPY redukt-backend/ ./
RUN npm run build && npm prune --omit=dev

FROM node:26-alpine
WORKDIR /app
RUN apk add --no-cache python3 ca-certificates
# ADD prüft die URL bei jedem Build: neues yt-dlp-Release → neue Layer.
ADD --chmod=755 https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp /usr/local/bin/yt-dlp
RUN echo '--js-runtimes node' > /etc/yt-dlp.conf && yt-dlp --version
ENV NODE_ENV=production PORT=3000 STATIC_DIR=/app/public
COPY --from=server /app/package.json ./
COPY --from=server /app/node_modules ./node_modules
COPY --from=server /app/dist ./dist
COPY --from=client /app/dist ./public
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
