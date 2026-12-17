FROM node:22-alpine AS build
WORKDIR /src
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
FROM nginx:1.27-alpine AS base
COPY nginx/site.conf /etc/nginx/conf.d/default.conf
FROM base AS website
COPY --from=build /src/dist/site /usr/share/nginx/html
FROM base AS admin
COPY --from=build /src/dist/admin /usr/share/nginx/html
FROM base AS portal
COPY --from=build /src/dist/portal /usr/share/nginx/html
