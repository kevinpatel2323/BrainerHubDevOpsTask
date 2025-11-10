#!/bin/sh
set -e

# Clean up
rm -rf .next

# Build with memory optimizations
export NODE_OPTIONS=--max-old-space-size=2048

# Install dependencies with cache
npm ci --prefer-offline --no-audit

# Build the application
npx next build --no-lint

# Clean up development dependencies
rm -rf node_modules/.cache
npm ci --only=production --prefer-offline --no-audit
