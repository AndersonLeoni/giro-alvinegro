FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/database/package.json packages/database/package.json
RUN npm ci

COPY . .

RUN DATABASE_URL="postgresql://giro_app:build_only@localhost:5432/giro_app?schema=public" npm run db:generate \
    && npm run build --workspace @giro-alvinegro/database

ENV NODE_ENV=development

CMD ["npm", "run", "dev:api"]
