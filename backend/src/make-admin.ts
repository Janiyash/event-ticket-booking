import { createDb } from "./db.ts";
const email = process.argv[2]?.toLowerCase();
const { changes } = createDb(process.env.DB_FILE ?? "tickets.db").prepare("UPDATE users SET role='admin' WHERE email=?").run(email);
console.log(changes ? `${email} is now admin (log in again)` : "No such user: register first");
