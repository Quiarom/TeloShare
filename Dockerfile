# syntax=docker/dockerfile:1

FROM public.ecr.aws/docker/library/node:26-alpine AS base
WORKDIR /app
# Node 26 images do not ship Corepack (`corepack: not found`). Install the
# version declared in package.json "packageManager" directly.
RUN apk add --no-cache python3 make g++ git linux-headers libusb-dev eudev-dev \
 && npm install -g pnpm@11.15.1

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/sdk/package.json packages/sdk/package.json
RUN pnpm install --frozen-lockfile

FROM deps AS build
ARG VITE_SOLANA_RPC_URL
ARG VITE_PROOFDROP_PROGRAM_ID
ENV VITE_SOLANA_RPC_URL=$VITE_SOLANA_RPC_URL
ENV VITE_PROOFDROP_PROGRAM_ID=$VITE_PROOFDROP_PROGRAM_ID
COPY . .
RUN pnpm build

FROM base AS runner
ENV NODE_ENV=production
COPY --from=build /app/package.json /app/pnpm-lock.yaml /app/pnpm-workspace.yaml ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/vite.config.ts ./vite.config.ts
COPY --from=build /app/server ./server
COPY --from=build /app/shared ./shared
EXPOSE 4173
CMD ["node", "node_modules/vite/bin/vite.js", "preview", "--host", "0.0.0.0", "--port", "4173"]
