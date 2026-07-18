# OmniCowork — server + web in one image.
FROM node:20-slim AS build
WORKDIR /app
COPY package*.json ./
COPY packages/core/package.json packages/core/
COPY apps/server/package.json apps/server/
COPY apps/cli/package.json apps/cli/
COPY apps/web/package.json apps/web/
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app ./
# 4400 = API/WS · 3000 = web
EXPOSE 4400 3000
CMD ["sh", "-c", "node apps/server/dist/index.js --port=4400 ${OC_ENGINE:+--engine=$OC_ENGINE} & npx --prefix apps/web next start apps/web -p 3000 & wait"]
