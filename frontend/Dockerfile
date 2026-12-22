# Dockerfile — Sentinel IPR Frontend (React + TypeScript + Vite)
# Yeh Dockerfile frontend ki image banata hai jo React app ko serve karein

FROM node:22-alpine AS builder

WORKDIR /app

# Package files copy karein
COPY package*.json ./

# Install all dependencies (dev include build ke liye)
RUN npm install

# Build karein
RUN npm run build

# Stage 2: Serve static files with nginx-lite (minimum size)
# yaad rahein: Production mein static files serve honi chahiye
FROM nginx:alpine AS runtime

# Build se generated static files copy karein
COPY --from=builder /app/dist /usr/share/nginx/html

# Nginx default port expose karein
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:80/ || exit 1

# Nginx serve karein
CMD ["nginx", "-g", "daemon off;"]
