import app from "./app";
import config from "./config/env";
import { initDB } from "./config/db";

const main = async () => {
  await initDB();

  app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
  });
};

main();


