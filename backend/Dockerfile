FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production

# primeiro so as dependencias, para o docker as guardar entre builds
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .
RUN mkdir -p uploads anexos copias && chown -R node:node /app
USER node

EXPOSE 3000
CMD ["node", "servidor.js"]
