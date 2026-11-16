FROM node:22-alpine
WORKDIR /app
RUN apk update && apk upgrade --no-cache
COPY server ./server
COPY src/utils ./src/utils
RUN addgroup -g 1001 -S appgroup && \
    adduser -u 1001 -S appuser -G appgroup && \
    chown -R appuser:appgroup /app
USER appuser
EXPOSE 3000
CMD ["node", "server/index.cjs"]