FROM ghcr.io/pnpm/pnpm:12
WORKDIR /usr/src/vrp_mandarin

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm --frozen-lockfile --ignore-scripts install

COPY tsconfig.json ./
COPY src ./src
RUN pnpm build

CMD [ "pnpm", "start" ]