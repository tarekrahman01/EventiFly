import app from "./app";
import config from "./config/env";
import { initDB } from "./config/db";


const main = async () => {
  initDB();
  app.listen(config.port, () => {
    console.log(`Example app listening on port ${config.port}`);
  });
};
main();
