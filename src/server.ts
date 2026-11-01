import "dotenv/config";
import { app } from "./app";
import { initialiseDatabase } from "./db";

const port = Number(process.env.PORT || 3000);

initialiseDatabase()
  .then(() => app.listen(port, () => console.log(`Support Desk API listening on ${port}`)))
  .catch((error) => {
    console.error("Database initialisation failed", error);
    process.exit(1);
  });
