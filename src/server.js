const http = require("http");
const createApp = require("./app");
const config = require("./config/env");

const app = createApp();
const server = http.createServer(app);

if (require.main === module) {
  server.listen(config.port, () => {
    process.stdout.write(`Server listening on ${config.port}\n`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

module.exports = { app, server };
