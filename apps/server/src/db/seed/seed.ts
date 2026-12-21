import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { and, db, eq, pool } from "../index.js";
import {
  account,
  budgets,
  chatMessages,
  conversations,
  financialProfiles,
  incomes,
  notifications,
  savingsGoals,
  transactions,
  user,
  userMemories,
  userPreferences,
} from "../schema/index.js";

const SEED_USER = {
  name: "Ashutosh",
  email: "ashutosh@nemo.app",
  password: "codecode",
};

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

/**
 * Minimal database seeder demonstrating Nemo's core features (INR persona).
 */
export async function seed() {
  console.log("🌱 [Seed] Starting database seeding...\n");

  try {
    let [existingUser] = await db.select().from(user).where(eq(user.email, SEED_USER.email));
    const passwordHash = await hashPassword(SEED_USER.password);

    if (!existingUser) {
      console.log(`👤 [Seed] Creating user ${SEED_USER.name} (${SEED_USER.email})...`);
      const userId = randomUUID();
      const [createdUser] = await db
        .insert(user)
        .values({
          id: userId,
          name: SEED_USER.name,
          email: SEED_USER.email,
          emailVerified: true,
        })
        .returning();
      existingUser = createdUser;
    } else {
      console.log(
        `👤 [Seed] User ${SEED_USER.email} already exists, ensuring credential account...`,
      );
    }

    const userId = existingUser.id;

    const [existingAccount] = await db
      .select()
      .from(account)
      .where(and(eq(account.userId, userId), eq(account.providerId, "credential")));

    if (!existingAccount) {
      await db.insert(account).values({
        id: randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password: passwordHash,
      });
    } else {
      await db
        .update(account)
        .set({ password: passwordHash, updatedAt: new Date() })
        .where(eq(account.id, existingAccount.id));
    }

    const [existingTx] = await db
      .select({ id: transactions.id })
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .limit(1);

    if (existingTx) {
      console.log("✅ [Seed] Sample finance data already exists, skipping duplicate inserts.");
      console.log(`   Email:    ${SEED_USER.email}`);
      console.log(`   Password: ${SEED_USER.password}\n`);
      return;
    }

    // 1. Financial Profile & Preferences (INR persona, minimal major expenses)
    await db
      .insert(financialProfiles)
      .values({
        userId,
        ageRange: "18-24",
        employmentStatus: "Employed",
        occupation: "Software Engineer",
        currency: "INR",
        monthlyIncome: 25000,
        primaryIncomeSource: "Salary",
        additionalIncomeSources: [{ source: "Freelance", amount: 5000 }],
        payFrequency: "monthly",
        monthlyExpenses: {
          housing: 8500,
          utilities: 1200,
          groceries: 3000,
        },
        currentSavings: 42000,
        existingDebt: 0,
        monthlyDebtRepayment: 0,
        otherCommitments: 0,
        financialGoals: ["Build savings", "Save for a major purchase"],
        financialChallenges: ["Spending more than planned"],
        onboardingStep: 5,
        onboardingCompleted: true,
      })
      .onConflictDoNothing();

    await db
      .insert(userPreferences)
      .values({
        userId,
        notificationsEnabled: true,
        budgetReminders: true,
        goalReminders: true,
        spendingAlerts: true,
        monthlySummary: true,
        aiTipsEnabled: true,
        currency: "INR",
      })
      .onConflictDoNothing();

    // 2. Recurring Income Sources (₹30,000/month)
    await db.insert(incomes).values([
      {
        userId,
        source: "Salary",
        amount: 25000,
        frequency: "monthly",
        isEstimated: false,
      },
      {
        userId,
        source: "Freelance",
        amount: 5000,
        frequency: "monthly",
        isEstimated: false,
      },
    ]);

    // 3. Budgets (lowercase categories matching transactions)
    await db.insert(budgets).values([
      { userId, category: "overall", monthlyLimit: 22000 },
      { userId, category: "groceries", monthlyLimit: 4000 },
      { userId, category: "shopping", monthlyLimit: 3000 },
    ]);

    // 4. Minimal Transactions (manual + statement debits & credit)
    await db.insert(transactions).values([
      {
        userId,
        type: "expense",
        amount: 8500,
        category: "housing",
        description: "PG Room Rent",
        date: daysAgo(5),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 1850,
        category: "groceries",
        description: "DMart Groceries",
        date: daysAgo(3),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 1200,
        category: "utilities",
        description: "Electricity & Wi-Fi",
        date: daysAgo(2),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 1450,
        category: "shopping",
        description: "Amazon Order",
        date: daysAgo(1),
        source: "statement",
      },
      {
        userId,
        type: "income",
        amount: 1200,
        category: "income",
        description: "UPI Credit Received",
        date: daysAgo(1),
        source: "statement",
      },
    ]);

    // 5. Savings Goals (2 minimal goals)
    await db.insert(savingsGoals).values([
      {
        userId,
        title: "Emergency Fund",
        targetAmount: 60000,
        currentAmount: 42000,
      },
      {
        userId,
        title: "New Phone",
        targetAmount: 35000,
        currentAmount: 18500,
      },
    ]);

    // 6. Notifications (2 minimal items)
    await db.insert(notifications).values([
      {
        userId,
        type: "goal_milestone",
        title: "Halfway to New Phone",
        body: "You're 53% of the way toward your ₹35,000 New Phone savings goal.",
        tone: "positive",
        route: "/(tabs)/transactions",
        isRead: false,
      },
      {
        userId,
        type: "system",
        title: "Welcome to Nemo, Ashutosh!",
        body: "Your financial workspace is ready. Ask Nemo AI anything about your spending.",
        tone: "info",
        route: "/(tabs)/ai",
        isRead: true,
        readAt: daysAgo(1),
      },
    ]);

    // 7. Sample AI Conversation & Memories
    const [conv] = await db
      .insert(conversations)
      .values({
        userId,
        title: "Monthly budget check-in",
      })
      .returning();

    await db.insert(chatMessages).values([
      {
        conversationId: conv.id,
        role: "user",
        content: "How is my spending looking this month?",
      },
      {
        conversationId: conv.id,
        role: "assistant",
        content:
          "You're in great shape! With ₹30,000 in recurring income plus ₹1,200 in monthly credits, you've spent ₹13,000 so far (59.1% of your ₹22,000 budget), leaving ₹18,200 available.",
      },
    ]);

    await db.insert(userMemories).values([
      {
        userId,
        content: "Prefers tracking finances in INR (₹) with a ₹25,000 monthly salary.",
        category: "preference",
        importance: 4,
        sourceConversationId: conv.id,
      },
      {
        userId,
        content: "Saving toward a ₹60,000 emergency fund and a new phone.",
        category: "goal",
        importance: 5,
        sourceConversationId: conv.id,
      },
    ]);

    console.log("🎉 [Seed] Seeding completed successfully!");
    console.log(`   Email:    ${SEED_USER.email}`);
    console.log(`   Password: ${SEED_USER.password}\n`);
  } catch (error) {
    console.error("❌ [Seed] Error occurred during database seeding:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

// Execute seed script if run directly
seed().catch((err) => {
  console.error("Fatal seed error:", err);
  process.exit(1);
});
