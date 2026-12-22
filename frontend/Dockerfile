FROM node:24-slim
WORKDIR /app

COPY package*.json ./
RUN npm ci

# o endereco da api fica dentro do site no build, por isso vem aqui
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ARG NEXT_PUBLIC_DEMO_EMAIL=
ARG NEXT_PUBLIC_DEMO_SENHA=
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_DEMO_EMAIL=$NEXT_PUBLIC_DEMO_EMAIL \
    NEXT_PUBLIC_DEMO_SENHA=$NEXT_PUBLIC_DEMO_SENHA \
    NEXT_TELEMETRY_DISABLED=1

COPY . .
RUN npm run build && chown -R node:node /app
USER node

ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "start"]
