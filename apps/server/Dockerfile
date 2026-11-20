FROM node:22-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
COPY apps/client/package.json apps/client/

FROM base AS build
RUN npm ci -w apps/server -w packages/shared
COPY packages/shared packages/shared
COPY apps/server apps/server
RUN npm run build -w packages/shared && npm run build -w apps/server

FROM base AS runtime
ENV NODE_ENV=production
RUN npm ci --omit=dev -w apps/server -w packages/shared
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/server/dist apps/server/dist
USER node
WORKDIR /app/apps/server
EXPOSE 3000
CMD ["node", "dist/main"]
