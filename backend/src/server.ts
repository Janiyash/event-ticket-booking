import { createApp } from "./app.ts";
import { createDb } from "./db.ts";

const secret = process.env.JWT_SECRET;
if (!secret) throw new Error("Set JWT_SECRET");
const port = Number(process.env.PORT ?? 4000);
createApp(createDb(process.env.DB_FILE ?? "tickets.db"), secret).listen(port, () => console.log(`API on :${port}`));
