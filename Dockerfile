FROM ghcr.io/pnpm/pnpm:12
WORKDIR /usr/src/vrp_mandarin

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json ./
RUN pnpm --frozen-lockfile --ignore-scripts install

COPY src ./src
RUN pnpm build

CMD [ "pnpm", "start" ]