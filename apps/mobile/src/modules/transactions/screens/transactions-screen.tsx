import { useRouter } from "expo-router";
import { Button, Card, Chip } from "heroui-native";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowDownLeft, ArrowUpRight, ChartBarTrendUp } from "reicon-react-native";

export function TransactionsScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F8FAFC" }} edges={["top"]}>
      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 16, paddingTop: 12, paddingBottom: 96 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="font-sans text-[22px] font-bold text-[#111827]">
              Income & Expenses
            </Text>
            <Text className="font-sans text-[13px] text-[#6B7280]">
              Cashflow tracking & categories
            </Text>
          </View>

          <Chip size="sm" variant="soft" className="rounded-full bg-[#EEF2FF] px-3 py-1">
            <Chip.Label className="font-sans text-[11px] font-semibold text-[#0047FF]">
              Coming Soon
            </Chip.Label>
          </Chip>
        </View>

        <View className="flex-row gap-3">
          <Card
            variant="default"
            style={{ shadowOpacity: 0, elevation: 0 }}
            className="flex-1 rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
          >
            <Card.Body className="gap-1.5 p-4">
              <View className="h-8 w-8 items-center justify-center rounded-full bg-[#D1FAE5]">
                <ArrowDownLeft size={16} color="#059669" />
              </View>
              <Text className="font-sans mt-1 text-[12px] text-[#6B7280]">Total Income</Text>
              <Text className="font-sans text-[20px] font-bold text-[#111827]">$4,250.00</Text>
            </Card.Body>
          </Card>

          <Card
            variant="default"
            style={{ shadowOpacity: 0, elevation: 0 }}
            className="flex-1 rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
          >
            <Card.Body className="gap-1.5 p-4">
              <View className="h-8 w-8 items-center justify-center rounded-full bg-[#FEE2E2]">
                <ArrowUpRight size={16} color="#DC2626" />
              </View>
              <Text className="font-sans mt-1 text-[12px] text-[#6B7280]">Total Expenses</Text>
              <Text className="font-sans text-[20px] font-bold text-[#111827]">$1,840.00</Text>
            </Card.Body>
          </Card>
        </View>

        <Card
          variant="default"
          style={{ shadowOpacity: 0, elevation: 0 }}
          className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
        >
          <Card.Body className="items-center gap-3 px-5 py-10">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-[#EFF6FF]">
              <ChartBarTrendUp size={28} color="#0047FF" weight="Filled" />
            </View>
            <Text className="font-sans text-center text-[17px] font-bold text-[#111827]">
              Expense & Income Ledger
            </Text>
            <Text className="font-sans text-center text-[13px] leading-5 text-[#6B7280]">
              Full income, expense categories, recurring bills, and bank sync will be added here
              soon. Meanwhile, you can ask Nemo AI to analyze any spending question.
            </Text>
            <Button
              variant="primary"
              size="md"
              onPress={() => router.push("/ai")}
              className="mt-2 h-11 rounded-full bg-[#0047FF] px-6"
            >
              <Button.Label className="font-sans text-[14px] font-semibold text-white">
                Ask Nemo AI
              </Button.Label>
            </Button>
          </Card.Body>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
