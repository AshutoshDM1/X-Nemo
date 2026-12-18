import { db, users } from "../../db/index.js";

export async function listUsers() {
  return db.select().from(users);
}
