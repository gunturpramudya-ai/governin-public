FROM node:20-alpine AS base
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

FROM base AS deps
COPY package.json ./
RUN npm install --ignore-scripts --no-audit --no-fund \
    && sync \
    && (npm rebuild --foreground-scripts || (sleep 2 && sync && npm rebuild --foreground-scripts))

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN mkdir -p public
RUN if [ -f org-profile.local.json ]; then cp org-profile.local.json src/config/org-profile.local.json; fi \
    && node scripts/prepare-profile.mjs --verbose
RUN npx prisma generate
RUN npx next build

FROM base AS runner
ENV NODE_ENV=production
ENV HOSTNAME="0.0.0.0"
ENV PORT=3000
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/src ./src
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/vitest.config.mjs ./vitest.config.mjs
RUN mkdir -p /app/uploads
EXPOSE 3000
CMD ["node", "server.js"]
