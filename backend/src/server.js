import { app } from "./app.js";
import { env } from "./config/environment.js";

app.listen(env.port, () => console.log(`API running on port ${env.port}`));