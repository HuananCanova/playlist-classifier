# syntax=docker/dockerfile:1

# ---- deps -----------------------------------------------------------------
FROM node:22-alpine AS deps

WORKDIR /srv

COPY package*.json ./
RUN npm ci

# ---- dev ------------------------------------------------------------------
# Servidor do Vite com HMR. É o alvo usado pelo docker-compose: o
# `docker compose watch` sincroniza src/ para dentro do container e o Vite
# recarrega o navegador na hora.
FROM deps AS dev

COPY . .

ENV VITE_API_URL=http://127.0.0.1:8000
EXPOSE 5173
# --host 0.0.0.0: o vite.config fixa 127.0.0.1, que dentro do container não é
# alcançável pela porta publicada.
CMD ["npx", "vite", "--host", "0.0.0.0", "--port", "5173", "--strictPort"]

# ---- build ----------------------------------------------------------------
FROM deps AS build

COPY . .

# O Vite embute a URL da API no bundle, então ela é um argumento de build e não
# uma variável de runtime: mudar de backend exige reconstruir a imagem.
ARG VITE_API_URL=http://127.0.0.1:8000
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ---- runtime (produção) ---------------------------------------------------
# Estágio final, então continua sendo o padrão de um `docker build` sem --target.
FROM nginx:alpine

COPY --from=build /srv/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
