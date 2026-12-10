# syntax=docker/dockerfile:1
FROM node:24-alpine

# dependencies
RUN apk add --no-cache git
RUN npm install -g pnpm

USER node
WORKDIR /home/node
ENV NODE_ENV=production
ENV ENV_FILE=_set_correct_path_to_.env

# download node deps
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# download react deps
WORKDIR html/react
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
WORKDIR /home/node

# copy app files; must contain bundled files
COPY . .

ENTRYPOINT [ "node", "binary/app.js" ]
