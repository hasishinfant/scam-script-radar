FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Build the site and bundle the server to plain JavaScript, then drop dev tools.
RUN npm run build && npm prune --omit=dev
ENV NODE_ENV=production
EXPOSE 8080
USER node
CMD ["node", "dist-server/index.js"]
