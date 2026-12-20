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
  password: "code code",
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
 * Database seeder for local development and testing.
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

    // 1. Financial Profile & Preferences
    await db
      .insert(financialProfiles)
      .values({
        userId,
        ageRange: "25-34",
        employmentStatus: "Full-time",
        occupation: "Software Engineer",
        currency: "INR",
        monthlyIncome: 95000,
        primaryIncomeSource: "TechCorp Salary",
        additionalIncomeSources: [{ source: "Freelance UI Project", amount: 15000 }],
        payFrequency: "monthly",
        monthlyExpenses: {
          housing: 18000,
          groceries: 6000,
          transportation: 3500,
          utilities: 2800,
          shopping: 4000,
          entertainment: 2500,
          subscriptions: 1650,
          healthcare: 1200,
          other: 1500,
        },
        currentSavings: 240000,
        existingDebt: 18000,
        monthlyDebtRepayment: 3000,
        otherCommitments: 2500,
        financialGoals: [
          "Build 6-month emergency fund",
          "Save for MacBook Pro M4",
          "Invest monthly in index funds",
        ],
        financialChallenges: ["Impulse snack & food orders", "Tracking recurring subscriptions"],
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

    // 2. Incomes
    await db.insert(incomes).values([
      {
        userId,
        source: "TechCorp Monthly Salary",
        amount: 95000,
        frequency: "monthly",
        isEstimated: false,
      },
      {
        userId,
        source: "Freelance Design Retainer",
        amount: 15000,
        frequency: "monthly",
        isEstimated: false,
      },
    ]);

    // 3. Budgets
    await db.insert(budgets).values([
      { userId, category: "overall", monthlyLimit: 55000 },
      { userId, category: "groceries", monthlyLimit: 8000 },
      { userId, category: "food", monthlyLimit: 7000 },
      { userId, category: "subscriptions", monthlyLimit: 2500 },
      { userId, category: "transportation", monthlyLimit: 4500 },
    ]);

    // 4. Transactions (this month + last month)
    await db.insert(transactions).values([
      {
        userId,
        type: "expense",
        amount: 100,
        category: "Snacks",
        description: "Chips",
        date: daysAgo(0),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 500,
        category: "Snacks",
        description: "Biscuits",
        date: daysAgo(0),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 2400,
        category: "Groceries",
        description: "Fresh Market",
        date: daysAgo(1),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 200,
        category: "Snacks",
        description: "Cakes",
        date: daysAgo(1),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 1650,
        category: "Subscriptions",
        description: "Spotify & Netflix",
        date: daysAgo(2),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 2100,
        category: "Transportation",
        description: "Metro & Uber",
        date: daysAgo(3),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 3200,
        category: "Food",
        description: "Dinner with friends",
        date: daysAgo(4),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 2850,
        category: "Utilities",
        description: "Electricity & Wi-Fi",
        date: daysAgo(5),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 4200,
        category: "Shopping",
        description: "Running Shoes",
        date: daysAgo(6),
        source: "manual",
      },
      {
        userId,
        type: "expense",
        amount: 18000,
        category: "Housing",
        description: "Monthly Rent",
        date: daysAgo(7),
        source: "manual",
      },
      {
        userId,
        type: "income",
        amount: 95000,
        category: "Income",
        description: "TechCorp Salary",
        date: daysAgo(8),
        source: "manual",
      },
      {
        userId,
        type: "income",
        amount: 15000,
        category: "Income",
        description: "Freelance Retainer",
        date: daysAgo(6),
        source: "manual",
      },
      // Last month sample transactions
      {
        userId,
        type: "expense",
        amount: 18000,
        category: "Housing",
        description: "Monthly Rent",
        date: lastMonthDay(5),
        source: "statement",
      },
      {
        userId,
        type: "expense",
        amount: 5400,
        category: "Groceries",
        description: "Supermarket Run",
        date: lastMonthDay(12),
        source: "statement",
      },
      {
        userId,
        type: "expense",
        amount: 6800,
        category: "Transportation",
        description: "Flight Booking",
        date: lastMonthDay(18),
        source: "statement",
      },
    ]);

    // 5. Savings Goals
    await db.insert(savingsGoals).values([
      {
        userId,
        title: "Emergency Fund",
        targetAmount: 300000,
        currentAmount: 240000,
      },
      {
        userId,
        title: "MacBook Pro M4",
        targetAmount: 180000,
        currentAmount: 95000,
      },
      {
        userId,
        title: "Goa Trip",
        targetAmount: 45000,
        currentAmount: 12000,
      },
    ]);

    // 6. Notifications (2 unread, 2 read)
    await db.insert(notifications).values([
      {
        userId,
        type: "goal_milestone",
        title: "Halfway to MacBook Pro M4",
        body: "You're 53% of the way toward your MacBook Pro M4 savings goal.",
        tone: "positive",
        route: "/(tabs)/transactions",
        isRead: false,
      },
      {
        userId,
        type: "budget_alert",
        title: "Subscriptions at 66%",
        body: "You've spent ₹1,650 of your ₹2,500 subscriptions budget this month.",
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
        title: "Monthly budget & savings check-in",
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
          "You're in great shape! With ₹1,10,000 in monthly income and ₹35,200 spent so far, you still have healthy room to allocate toward your MacBook Pro M4 and Emergency Fund goals.",
      },
    ]);

    await db.insert(userMemories).values([
      {
        userId,
        content: "Prefers tracking expenses in INR (₹).",
        category: "preference",
        importance: 4,
        sourceConversationId: conv.id,
      },
      {
        userId,
        content: "Saving toward a MacBook Pro M4 and a 6-month emergency fund.",
        category: "goal",
        importance: 5,
        sourceConversationId: conv.id,
      },
      {
        userId,
        content: "Wants to reduce impulse snack and food delivery spending.",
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
