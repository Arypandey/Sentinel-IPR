# Dockerfile — Sentinel IPR Backend (Node.js + Express)
# Yeh Dockerfile backend API ki image banati hai jo MongoDB, Redis, aur Python service ke saath chalti hai

# Stage 1: Build dependencies
FROM node:22-alpine AS builder

# Working directory set karein
WORKDIR /app

# Package files copy karein (layer caching ke liye pehle dependency install karein)
COPY package*.json ./

# Production dependencies install karein
RUN npm install --production

# Stage 2: Runtime image
FROM node:22-alpine

WORKDIR /app

# Production dependencies copy karein builder se
COPY --from=builder /app/node_modules ./node_modules

# Source code copy karein
COPY . .

# Port expose karein jisse container ke bahar se access ho sake
EXPOSE 5000

# Environment variables (runtime mein .env se override ho sakte hain)
ENV PORT=5000
ENV NODE_ENV=production
ENV MONGODB_URI=mongodb://mongodb:27017/sentinel-ipr
ENV REDIS_HOST=redis
ENV REDIS_PORT=6379
ENV PYTHON_SERVICE_URL=http://python-service:8000
ENV SESSION_SECRET=change_this_in_production
ENV GITHUB_CLIENT_ID=your_github_client_id
ENV GITHUB_CLIENT_SECRET=your_github_client_secret

# Non-root user banaayein security ke liye
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

# Health check — container running hai ya nahi check karein
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/health || exit 1

# Server start karein
CMD ["node", "src/server.js"]
