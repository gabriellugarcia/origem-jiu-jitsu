# Imagem do app ORIGEM para qualquer hospedagem com Docker (Railway, Render, Fly.io, VPS).
FROM node:22-alpine

# Fuso horário do Brasil: vencimentos, chamada e "hoje" seguem o horário de São Paulo.
RUN apk add --no-cache tzdata
ENV TZ=America/Sao_Paulo \
    NODE_ENV=production \
    TRUST_PROXY=1 \
    DATA_DIR=/data \
    PORT=3000

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY public ./public

# /data deve ser um VOLUME/DISCO persistente: é onde fica o banco (origem.db).
RUN mkdir -p /data
VOLUME ["/data"]

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:${PORT}/api/saude || exit 1
CMD ["node", "src/server.js"]
