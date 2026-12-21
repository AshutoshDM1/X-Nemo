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

function lastMonthDay(day: number): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, day, 12, 0, 0));
}

/**
 * Database seeder for local development and testing (₹30,000/month persona).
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

    // 1. Financial Profile & Preferences (₹30,000/month persona)
    await db
      .insert(financialProfiles)
      .values({
        userId,
        ageRange: "18-24",
        employmentStatus: "Full-time",
        occupation: "Junior Developer",
        currency: "INR",
        monthlyIncome: 26000,
        primaryIncomeSource: "Monthly Salary",
        additionalIncomeSources: [{ source: "Freelance Website", amount: 4000 }],
        payFrequency: "monthly",
        monthlyExpenses: {
          housing: 8500,
          groceries: 3000,
          transportation: 1800,
          utilities: 1200,
          shopping: 1800,
          entertainment: 900,
          subscriptions: 600,
          healthcare: 500,
          other: 700,
        },
        currentSavings: 42000,
        existingDebt: 5000,
        monthlyDebtRepayment: 1500,
        otherCommitments: 1000,
        financialGoals: [
          "Build ₹60,000 emergency fund",
          "Save for a new phone",
          "Save ₹5,000 every month",
        ],
        financialChallenges: ["Impulse snack & food orders", "Keeping rent + bills under budget"],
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

    // 2. Incomes (₹30,000 total/month)
    await db.insert(incomes).values([
      {
        userId,
        source: "Junior Developer Salary",
        amount: 26000,
        frequency: "monthly",
        isEstimated: false,
      },
      {
        userId,
        source: "Freelance Website",
        amount: 4000,
        frequency: "monthly",
        isEstimated: false,
      },
    ]);

    // 3. Budgets
    await db.insert(budgets).values([
      { userId, category: "overall", monthlyLimit: 24000 },
      { userId, category: "groceries", monthlyLimit: 4000 },
      { userId, category: "food", monthlyLimit: 3000 },
      { userId, category: "subscriptions", monthlyLimit: 800 },
      { userId, category: "transportation", monthlyLimit: 2000 },
    ]);

    // 4. Transactions (this month + last month)
    await db.insert(transactions).values([
      {
        userId,
        type: "expense",
        amount: 60,
        category: "Snacks",
        description: "Chips & Cold Drink",
        date: daysAgo(0),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 140,
        category: "Snacks",
        description: "Chai & Samosa",
        date: daysAgo(0),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 1850,
        category: "Groceries",
        description: "DMart Monthly Run",
        date: daysAgo(1),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 750,
        category: "Groceries",
        description: "Milk & Vegetables",
        date: daysAgo(2),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 600,
        category: "Subscriptions",
        description: "Spotify & YouTube",
        date: daysAgo(2),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 1650,
        category: "Transportation",
        description: "Metro Pass & Auto",
        date: daysAgo(3),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 2250,
        category: "Food",
        description: "Tiffin & Weekend Dinner",
        date: daysAgo(4),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 1200,
        category: "Utilities",
        description: "Mobile & Wi-Fi Bill",
        date: daysAgo(5),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 1850,
        category: "Shopping",
        description: "T-Shirt & Earphones",
        date: daysAgo(6),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 8500,
        category: "Housing",
        description: "PG Room Rent",
        date: daysAgo(7),
        source: "manual",
      },
      // Last month sample transactions
      {
        userId,
        type: "expense",
        amount: 8500,
        category: "Housing",
        description: "PG Room Rent",
        date: lastMonthDay(5),
        source: "statement",
      },
      {
        userId,
        type: "expense",
        amount: 3100,
        category: "Groceries",
        description: "Supermarket Run",
        date: lastMonthDay(12),
        source: "statement",
      },
      {
        userId,
        type: "expense",
        amount: 1900,
        category: "Transportation",
        description: "Metro & Train Pass",
        date: lastMonthDay(18),
        source: "statement",
      },
    ]);

    // 5. Savings Goals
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
      {
        userId,
        title: "Rishikesh Trip",
        targetAmount: 12000,
        currentAmount: 3500,
      },
    ]);

    // 6. Notifications (2 unread, 2 read)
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
        type: "budget_alert",
        title: "Transportation at 83%",
        body: "You've spent ₹1,650 of your ₹2,000 transportation budget this month.",
        tone: "warning",
        route: "/(tabs)/transactions",
        isRead: false,
      },
      {
        userId,
        type: "statement_imported",
        title: "Bank statement imported",
        body: "3 transactions from last month were added to your activity.",
        tone: "positive",
        route: "/(tabs)/transactions",
        isRead: true,
        readAt: daysAgo(1),
      },
      {
        userId,
        type: "system",
        title: "Welcome to Nemo, Ashutosh!",
        body: "Your financial workspace is ready. Ask Nemo AI anything about your spending.",
        tone: "info",
        route: "/(tabs)/ai",
        isRead: true,
        readAt: daysAgo(2),
      },
    ]);

    // 7. Sample AI Conversation & Memories
    const [conv] = await db
      .insert(conversations)
      .values({
        userId,
        title: "Monthly ₹30k budget check-in",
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
          "You're doing well! Out of your ₹30,000 monthly income, you've spent ₹18,850 so far (78.5% of your ₹24,000 budget), leaving ₹11,150 you can split between your New Phone and Emergency Fund goals.",
      },
    ]);

    await db.insert(userMemories).values([
      {
        userId,
        content: "Earns ₹30,000/month and prefers tracking expenses in INR (₹).",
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
      {
        userId,
        content: "Trying to cut back on impulse chai, snacks, and food delivery.",
        category: "financial_habit",
        importance: 3,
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
