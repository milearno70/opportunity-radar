FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ENV NODE_ENV=production
EXPOSE 3000
CMD ["sh", "-c", "node backend/src/db/migrate.js && node backend/src/db/seed.js && node backend/src/server.js"]
