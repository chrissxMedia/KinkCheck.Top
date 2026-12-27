FROM node:lts-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG GIT_SHA GIT_REF

ENV KCT_DATABASE_FILE=/data/kct_v1.db
ENV NODE_ENV=production
ENV ASTRO_TELEMETRY_DISABLED=1
RUN --mount=type=tmpfs,target=/data npm run build

FROM node:lts-alpine
WORKDIR /app

ENV KCT_DATABASE_FILE=/data/kct_v1.db
ENV NODE_ENV=production
ENV ASTRO_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && rm -rf /root/.npm
COPY --from=build /app/dist ./dist
COPY --from=build /app/migrations ./migrations

USER node:node
ENV HOST=0.0.0.0
ENV PORT=4321
EXPOSE 4321
VOLUME /data
CMD ["node", "dist/server/entry.mjs"]
