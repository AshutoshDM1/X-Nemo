import { and, asc, chatMessages, conversations, db, desc, eq } from "../../db/index.js";
import { AppError } from "../../middleware/error-handler.js";

const DEFAULT_TITLE = "New Chat";

function deriveTitleFromPrompt(content: string): string {
  const normalized = content.replace(/\s+/g, " ").trim();
  if (!normalized) return DEFAULT_TITLE;
  return normalized.length > 48 ? `${normalized.slice(0, 48).trimEnd()}...` : normalized;
}

export async function listUserConversations(userId: string) {
  return db
    .select()
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(desc(conversations.updatedAt));
}

export async function createUserConversation(userId: string, title?: string) {
  const [created] = await db
    .insert(conversations)
    .values({
      userId,
      title: title?.trim() || DEFAULT_TITLE,
    })
    .returning();

  return created;
}

export async function getUserConversation(userId: string, conversationId: string) {
  const [found] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)));

  if (!found) {
    throw new AppError(404, "NOT_FOUND", "Conversation not found");
  }

  return found;
}

export async function getUserConversationWithMessages(userId: string, conversationId: string) {
  const conversation = await getUserConversation(userId, conversationId);
  const messages = await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.conversationId, conversationId))
    .orderBy(asc(chatMessages.createdAt));

  return { conversation, messages };
}

export async function deleteUserConversation(userId: string, conversationId: string) {
  const [deleted] = await db
    .delete(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .returning({ id: conversations.id });

  if (!deleted) {
    throw new AppError(404, "NOT_FOUND", "Conversation not found");
  }

  return deleted;
}

export async function appendConversationMessage(params: {
  userId: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
}) {
  const conversation = await getUserConversation(params.userId, params.conversationId);

  // Deduplicate consecutive identical user messages (e.g. when user clicks Retry).
  if (params.role === "user") {
    const [latest] = await db
      .select({
        id: chatMessages.id,
        role: chatMessages.role,
        content: chatMessages.content,
        createdAt: chatMessages.createdAt,
        conversationId: chatMessages.conversationId,
      })
      .from(chatMessages)
      .where(eq(chatMessages.conversationId, params.conversationId))
      .orderBy(desc(chatMessages.createdAt))
      .limit(1);

    if (latest && latest.role === "user" && latest.content.trim() === params.content.trim()) {
      return latest;
    }
  }

  const [inserted] = await db
    .insert(chatMessages)
    .values({
      conversationId: params.conversationId,
      role: params.role,
      content: params.content,
    })
    .returning();

  const shouldUpdateTitle = params.role === "user" && conversation.title === DEFAULT_TITLE;

  await db
    .update(conversations)
    .set({
      updatedAt: new Date(),
      ...(shouldUpdateTitle ? { title: deriveTitleFromPrompt(params.content) } : {}),
    })
    .where(eq(conversations.id, params.conversationId));

  return inserted;
}

export async function clearUserConversations(userId: string): Promise<number> {
  const deleted = await db
    .delete(conversations)
    .where(eq(conversations.userId, userId))
    .returning({ id: conversations.id });
  return deleted.length;
}
