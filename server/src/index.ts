import { config } from "./config";
import { createApp } from "./app";

const app = createApp();

app.listen(config.port, () => {
  console.log(
    `[server] GraphAbstract API listening on http://localhost:${config.port} ` +
      `(AUTH_MODE=${config.authMode}, DB_MODE=${config.dbMode}, AI_MODE=${config.aiMode})`,
  );
});
