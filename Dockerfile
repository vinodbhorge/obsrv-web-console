
# Stage 1 - Build the React client v2
FROM --platform=linux/amd64 node:24.13.1-slim AS clientv2-build
RUN apt-get update \
 && apt-get upgrade -y \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/app/web-console-v2
COPY ./web-console-v2/package.json .
RUN npm install --legacy-peer-deps
COPY ./web-console-v2/ .
RUN npm run build

# Stage 2 - Run the Node.js server
FROM --platform=linux/amd64 node:24.13.1-slim AS server-build
RUN npm install -g npm@11.10.0 \
 && npm pack tar@7.5.8 \
 && tar -xzf tar-7.5.8.tgz -C /usr/local/lib/node_modules/npm/node_modules/tar --strip-components=1 \
 && rm tar-7.5.8.tgz \
 && npm cache clean --force
RUN apt-get update \
 && apt-get upgrade -y \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/app/server
COPY ./package.json .
RUN npm install
COPY . .
COPY LICENSE /opt/app/LICENSE
COPY --from=clientv2-build /opt/app/web-console-v2/build ./src/build
RUN rm -rf /opt/app/server/web-console-v2
CMD ["npm", "run", "start"]
