FROM node:22-alpine

# ngrok binary, pulled straight from the official image (no extra files needed)
COPY --from=ngrok/ngrok:latest /bin/ngrok /usr/local/bin/ngrok

WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

COPY package.json ./
RUN pnpm install --no-frozen-lockfile

COPY tsconfig.json ./
COPY src ./src

ENV NODE_ENV=production
EXPOSE 4001

# Start worker + ngrok (pinned to static domain) in one container.
# ngrok reads NGROK_AUTHTOKEN / pins to NGROK_DOMAIN from env.
RUN printf '#!/bin/sh\nset -e\nngrok http 4001 --url="$NGROK_DOMAIN" --log=stdout &\nexec pnpm start\n' > /entrypoint.sh \
    && chmod +x /entrypoint.sh

CMD ["/entrypoint.sh"]
