import { Button, Chip, PressableFeedback, Spinner } from "heroui-native";
import { ScrollView, Text, View } from "react-native";
import { ArrowDownLeft, ArrowUpRight, Plus, Trash9, Wallet } from "reicon-react-native";
import type { FinanceSummary, IncomeRecord, TransactionRecord } from "@/modules/finance";
import { formatMoney, getCategoryBadge } from "../utils/formatters";

type TransactionsFilter = {
  type: "all" | "income" | "expense";
  period: "all" | "this_month" | "last_month";
};

type TransactionsTabViewProps = {
  currency: string;
  summary: FinanceSummary | null;
  transactions: TransactionRecord[];
  incomes: IncomeRecord[];
  filter: TransactionsFilter;
  isLoading: boolean;
  onFilterChange: (next: Partial<TransactionsFilter>) => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onRemoveTransaction: (id: string) => void;
  onOpenAddIncome: () => void;
  onRemoveIncome: (id: string) => void;
};

export function TransactionsTabView({
  currency,
  summary,
  transactions,
  incomes,
  filter,
  isLoading,
  onFilterChange,
  onEditTransaction,
  onRemoveTransaction,
  onOpenAddIncome,
  onRemoveIncome,
}: TransactionsTabViewProps) {
  return (
    <View className="gap-5">
      {/* Pastel Summary Bento */}
      <View className="flex-row gap-3">
        <View className="flex-1 rounded-3xl bg-[#C2F7D9] px-4 py-4">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="font-sans flex-1 text-[12px] font-medium text-[#1F2937]/80">
              Monthly Income
            </Text>
            <View className="h-8 w-8 items-center justify-center rounded-xl bg-white/60">
              <ArrowDownLeft size={15} color="#111827" />
            </View>
          </View>
          <Text
            className="font-sans mt-2 text-[20px] font-bold tracking-tight text-[#111827]"
            numberOfLines={1}
          >
            {formatMoney(summary?.totalMonthlyIncome ?? 0, currency)}
          </Text>
        </View>

        <View className="flex-1 rounded-3xl bg-[#F6C8FF] px-4 py-4">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="font-sans flex-1 text-[12px] font-medium text-[#1F2937]/80">
              Monthly Spend
            </Text>
            <View className="h-8 w-8 items-center justify-center rounded-xl bg-white/60">
              <ArrowUpRight size={15} color="#111827" />
            </View>
          </View>
          <Text
            className="font-sans mt-2 text-[20px] font-bold tracking-tight text-[#111827]"
            numberOfLines={1}
          >
            {formatMoney(summary?.totalMonthlyExpenses ?? 0, currency)}
          </Text>
        </View>
      </View>

      {/* Single-Row Clickable Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ alignItems: "center", gap: 8 }}
      >
        {(["all", "expense", "income"] as const).map((t) => {
          const active = filter.type === t;
          return (
            <Button
              key={t}
              variant={active ? "primary" : "secondary"}
              size="sm"
              onPress={() => onFilterChange({ type: t })}
              className={`h-9 rounded-full px-4 ${active ? "bg-[#111827]" : "bg-[#F5F5F7]"}`}
            >
              <Button.Label
                className={`font-sans text-[12.5px] font-semibold capitalize ${
                  active ? "text-white" : "text-[#374151]"
                }`}
              >
                {t}
              </Button.Label>
            </Button>
          );
        })}

        <View className="mx-0.5 h-5 w-[1px] bg-[#E5E7EB]" />

        {(
          [
            { id: "this_month", label: "This Month" },
            { id: "all", label: "All Time" },
          ] as const
        ).map((p) => {
          const active = filter.period === p.id;
          return (
            <Button
              key={p.id}
              variant={active ? "primary" : "secondary"}
              size="sm"
              onPress={() => onFilterChange({ period: p.id })}
              className={`h-9 rounded-full px-4 ${active ? "bg-[#111827]" : "bg-[#F5F5F7]"}`}
            >
              <Button.Label
                className={`font-sans text-[12.5px] font-semibold ${
                  active ? "text-white" : "text-[#374151]"
                }`}
              >
                {p.label}
              </Button.Label>
            </Button>
          );
        })}
      </ScrollView>

      {/* Transactions List */}
      <View className="gap-2.5">
        <Text className="font-sans text-[17px] font-bold text-[#111827]">
          Transactions ({transactions.length})
        </Text>

        {isLoading && transactions.length === 0 ? (
          <View className="items-center py-8">
            <Spinner size="md" />
          </View>
        ) : transactions.length === 0 ? (
          <View className="rounded-3xl bg-[#F5F5F7] p-5">
            <Text className="font-sans text-center text-[13px] text-[#6B7280]">
              No transactions match this filter. Tap + Add or import a PDF statement.
            </Text>
          </View>
        ) : (
          transactions.map((tx) => {
            const isIncome = tx.type === "income";
            const badge = getCategoryBadge(tx.category, isIncome);
            return (
              <PressableFeedback
                key={tx.id}
                onPress={() => onEditTransaction(tx)}
                className="overflow-hidden rounded-[22px] bg-[#F5F5F7] px-3 py-2.5"
              >
                <PressableFeedback.Highlight />
                <View className="flex-row items-center justify-between gap-2.5">
                  <View className="flex-1 flex-row items-center gap-3">
                    <View
                      className={`h-11 w-11 items-center justify-center rounded-2xl ${badge.bg}`}
                    >
                      {badge.icon}
                    </View>
                    <View className="flex-1">
                      <View className="flex-row items-center gap-1.5">
                        <Text
                          numberOfLines={1}
                          className="font-sans text-[14px] font-semibold text-[#111827]"
                        >
                          {tx.description}
                        </Text>
                        {tx.isEstimated ? (
                          <Chip
                            size="sm"
                            variant="soft"
                            className="rounded-full bg-white px-1.5 py-0"
                          >
                            <Chip.Label className="font-sans text-[9px] text-[#6B7280]">
                              Est.
                            </Chip.Label>
                          </Chip>
                        ) : null}
                      </View>
                      <Text
                        numberOfLines={1}
                        className="font-sans text-[12px] capitalize text-[#6B7280]"
                      >
                        {tx.category}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center gap-1">
                    <Text
                      className={`font-sans text-[14px] font-bold ${
                        isIncome ? "text-[#10B981]" : "text-[#111827]"
                      }`}
                    >
                      {isIncome ? "+" : "-"}
                      {formatMoney(tx.amount, currency)}
                    </Text>

                    <Button
                      isIconOnly
                      variant="ghost"
                      size="sm"
                      onPress={() => onRemoveTransaction(tx.id)}
                      accessibilityLabel={`Delete ${tx.description}`}
                      className="h-8 w-8 rounded-full"
                    >
                      <Trash9 size={15} color="#9CA3AF" />
                    </Button>
                  </View>
                </View>
              </PressableFeedback>
            );
          })
        )}
      </View>

      {/* Recurring Income Sources */}
      <View className="gap-3.5 rounded-3xl bg-[#F5F5F7] p-5">
        <View className="flex-row items-center justify-between">
          <Text className="font-sans text-[17px] font-bold text-[#111827]">
            Income Sources ({incomes.length})
          </Text>
          <Button
            variant="secondary"
            size="sm"
            onPress={onOpenAddIncome}
            className="h-8 rounded-full bg-white px-3"
          >
            <Plus size={13} color="#111827" />
            <Button.Label className="font-sans text-[12px] font-semibold text-[#111827]">
              Add Income
            </Button.Label>
          </Button>
        </View>

        {incomes.length === 0 ? (
          <Text className="font-sans text-[13px] text-[#6B7280]">No income sources added yet.</Text>
        ) : (
          <View className="gap-2.5">
            {incomes.map((inc) => (
              <View
                key={inc.id}
                className="flex-row items-center justify-between gap-2.5 rounded-2xl bg-white px-3 py-2.5"
              >
                <View className="flex-1 flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#FEF09C]">
                    <Wallet size={17} color="#111827" />
                  </View>
                  <View className="flex-1">
                    <Text
                      numberOfLines={1}
                      className="font-sans text-[14px] font-semibold text-[#111827]"
                    >
                      {inc.source}
                    </Text>
                    <Text className="font-sans text-[11px] capitalize text-[#6B7280]">
                      {inc.frequency}
                      {inc.isEstimated ? " · Estimated" : ""}
                    </Text>
                  </View>
                </View>

                <Text className="font-sans text-[14px] font-bold text-[#10B981]">
                  {formatMoney(inc.amount, currency)}
                </Text>

                <Button
                  isIconOnly
                  variant="ghost"
                  size="sm"
                  onPress={() => onRemoveIncome(inc.id)}
                  accessibilityLabel={`Delete ${inc.source}`}
                  className="h-8 w-8 rounded-full"
                >
                  <Trash9 size={15} color="#9CA3AF" />
                </Button>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}
