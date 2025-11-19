FROM --platform=linux/arm64 node:22-alpine as MANIFESTS

WORKDIR /app

ARG WORKSPACE_APP

COPY package.json yarn.lock /app/
# Copy package manifests
COPY ./apps/${WORKSPACE_APP}/package.json ./apps/${WORKSPACE_APP}/

COPY ./packages/shared-lib/package.json /app/packages/shared-lib/

# ------------------------------------------------
FROM --platform=linux/arm64 node:22-alpine as DEPS_RUNTIME

WORKDIR /app
COPY --from=MANIFESTS /app .
RUN yarn install --production --frozen-lockfile --link-duplicates && yarn cache clean

# ------------------------------------------------
FROM --platform=linux/arm64 node:22-alpine as DEPS

WORKDIR /app
COPY --from=MANIFESTS /app .
COPY --from=DEPS_RUNTIME /app .
RUN yarn install --frozen-lockfile && yarn cache clean

# ------------------------------------------------
FROM --platform=linux/arm64 node:22-alpine as BUILD

WORKDIR /app

COPY --from=DEPS /app .
COPY . .
ARG NODE_ENV
ARG APP_ENV
ARG WORKSPACE_APP
ENV NODE_ENV=${NODE_ENV}
ENV APP_ENV=${APP_ENV}

RUN yarn run build:${WORKSPACE_APP}

# ------------------------------------------------
FROM --platform=linux/arm64 node:22-alpine as RUNTIME_TEST

WORKDIR /app

COPY . .
COPY --from=DEPS /app .
ARG NODE_ENV
ARG APP_ENV
ARG WORKSPACE_APP
ENV NODE_ENV=${NODE_ENV}
ENV APP_ENV=${APP_ENV}

RUN yarn run lint:${WORKSPACE_APP} -- --quiet
RUN yarn run test:${WORKSPACE_APP}

# ------------------------------------------------
FROM --platform=linux/arm64 node:22-alpine as RUNTIME

WORKDIR /app
COPY --from=DEPS_RUNTIME /app .
ARG NODE_ENV
ARG APP_ENV
ARG WORKSPACE_APP
COPY ./apps/${WORKSPACE_APP}/.env ./apps/${WORKSPACE_APP}/
ENV NODE_ENV=${NODE_ENV}
ENV APP_ENV=${APP_ENV}

# ------------------------------------------------
FROM --platform=linux/arm64 node:22-alpine as RUNTIME_SIMPLE

WORKDIR /app
COPY --from=RUNTIME /app .
ARG NODE_ENV
ARG APP_ENV
ARG WORKSPACE_APP
COPY --from=BUILD /app/packages/shared-lib/dist ./packages/shared-lib/dist
COPY --from=BUILD /app/apps/${WORKSPACE_APP}/dist ./apps/${WORKSPACE_APP}/dist
ENV NODE_ENV=${NODE_ENV}
ENV APP_ENV=${APP_ENV}
ENV WORKSPACE_APP=${WORKSPACE_APP}
ENV TZ=America/Santiago
USER node

CMD ["/bin/sh", "-c", "yarn run start:${WORKSPACE_APP}"]
# CMD ["tail", "-f", "/dev/null"] # Mantener el contenedor corriendo para debug
