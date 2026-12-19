import { db, user } from "../../db/index.js";

export async function listUsers() {
  return db.select().from(user);
}
