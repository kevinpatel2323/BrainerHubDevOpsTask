# Stage 1: Base with build tools
FROM node:18-alpine AS base
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copy package files first for better layer caching
COPY package.json package-lock.json* ./

# Stage 2: Dependencies
FROM base AS deps
RUN npm ci --only=production --prefer-offline --no-audit

# Stage 3: Builder
FROM base AS builder

# Copy the build script
COPY scripts/build-optimized.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/build-optimized.sh

# Copy necessary files for dependency installation
COPY package.json package-lock.json* ./
COPY --from=deps /app/node_modules ./node_modules

# Copy the rest of the files
COPY . .

# Set environment variables
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1

# Run the optimized build script
RUN /usr/local/bin/build-optimized.sh

# Stage 3: Runner
FROM node:18-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy only necessary files for production
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]

