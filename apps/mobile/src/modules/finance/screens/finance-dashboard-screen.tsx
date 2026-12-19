import { useRouter } from "expo-router";
import { Avatar, Button, Card, Chip, Separator } from "heroui-native";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Card as CardIcon,
  FaceScanCircle,
  Plus,
} from "reicon-react-native";
import { Mascot } from "@/components/mascot";
import { BrandLockup, useAuth } from "@/modules/auth";

const QUICK_CONTACTS = [
  { id: "1", name: "Rijal S", initials: "RS", bg: "bg-[#DBEAFE]", text: "text-[#0047FF]" },
  { id: "2", name: "Ferina C", initials: "FC", bg: "bg-[#FCE7F3]", text: "text-[#DB2777]" },
  { id: "3", name: "Daffa T", initials: "DT", bg: "bg-[#D1FAE5]", text: "text-[#059669]" },
  { id: "4", name: "Bayu S", initials: "BS", bg: "bg-[#FEF3C7]", text: "text-[#D97706]" },
  { id: "5", name: "Chris K", initials: "CK", bg: "bg-[#EDE9FE]", text: "text-[#7C3AED]" },
];

const RECENT_TRANSACTIONS = [
  {
    id: "tx-1",
    title: "Dribbble Pro",
    date: "Today · 09:40 AM",
    amount: "- $573.00",
    isIncome: false,
    initials: "DP",
  },
  {
    id: "tx-2",
    title: "Freelance Payout",
    date: "Yesterday · 05:20 PM",
    amount: "+ $1,000.00",
    isIncome: true,
    initials: "FP",
  },
  {
    id: "tx-3",
    title: "Cloud Hosting",
    date: "Dec 16 · 07:20 AM",
    amount: "- $200.00",
    isIncome: false,
    initials: "CH",
  },
];

export function FinanceDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0] || "Your";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F8FAFC" }} edges={["top"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 96 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between px-5 pt-2 pb-4">
          <View className="flex-row items-center gap-2">
            <BrandLockup size="md" />
            <Text className="font-sans text-[20px] font-bold tracking-tight text-[#111827]">
              Nemo
            </Text>
          </View>

          <Button
            variant="primary"
            size="sm"
            onPress={() => router.push("/ai")}
            accessibilityLabel="Ask AI"
            className="h-9 rounded-full bg-[#0047FF] px-3.5"
          >
            <FaceScanCircle size={17} color="#FFFFFF" weight="Filled" />
            <Button.Label className="font-sans text-[13px] font-semibold text-white">
              Ask AI
            </Button.Label>
          </Button>
        </View>

        <View className="items-center px-5 pt-2 pb-5">
          <View className="flex-row items-center gap-1.5">
            <Text className="font-sans text-[13px] font-medium text-[#6B7280]">
              {`${firstName}'s card balance`}
            </Text>
            <CardIcon size={16} color="#0047FF" weight="Filled" />
          </View>

          <Text className="font-sans mt-1.5 text-[38px] font-bold tracking-tight text-[#111827]">
            $12,480.50
          </Text>

          <Chip size="sm" variant="soft" className="mt-2 rounded-full bg-[#E5E7EB]/70 px-3 py-1">
            <Chip.Label className="font-sans text-[12px] font-medium text-[#4B5563]">
              Money hold $2,500
            </Chip.Label>
          </Chip>

          <View className="mt-5 w-full flex-row gap-3">
            <Button
              variant="outline"
              size="lg"
              onPress={() => router.push("/transactions")}
              accessibilityLabel="Send money"
              className="h-12 flex-1 rounded-full border-[#E5E7EB] bg-white"
            >
              <ArrowUpRight size={18} color="#111827" />
              <Button.Label className="font-sans text-[14px] font-semibold text-[#111827]">
                Send
              </Button.Label>
            </Button>

            <Button
              variant="outline"
              size="lg"
              onPress={() => router.push("/transactions")}
              accessibilityLabel="Receive money"
              className="h-12 flex-1 rounded-full border-[#E5E7EB] bg-white"
            >
              <ArrowDownLeft size={18} color="#111827" />
              <Button.Label className="font-sans text-[14px] font-semibold text-[#111827]">
                Receive
              </Button.Label>
            </Button>
          </View>
        </View>

        <View className="gap-4 px-5">
          <Card
            variant="default"
            style={{ shadowOpacity: 0, elevation: 0 }}
            className="overflow-hidden rounded-2xl border-0 bg-[#0047FF] shadow-none"
          >
            <Card.Body className="flex-row items-center justify-between gap-3 p-4">
              <View className="flex-1 gap-1">
                <Text className="font-sans text-[15px] font-bold text-white">
                  Smart cashflow insights
                </Text>
                <Text className="font-sans text-[12px] leading-4 text-[#DBEAFE]">
                  Ask Nemo AI to track spending, budgets, and savings goals in real time.
                </Text>
              </View>
              <Mascot size={52} state="happy" onPress={() => router.push("/ai")} />
            </Card.Body>
          </Card>

          <Card
            variant="default"
            style={{ shadowOpacity: 0, elevation: 0 }}
            className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
          >
            <Card.Body className="gap-3.5 p-4">
              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-[15px] font-bold text-[#111827]">Send again</Text>
                <Button
                  variant="outline"
                  size="sm"
                  onPress={() => router.push("/transactions")}
                  className="h-7 rounded-full border-[#E5E7EB] bg-[#F8FAFC] px-2.5"
                >
                  <Plus size={13} color="#111827" />
                  <Button.Label className="font-sans text-[12px] font-medium text-[#111827]">
                    Add
                  </Button.Label>
                </Button>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 14 }}
              >
                {QUICK_CONTACTS.map((contact) => (
                  <View key={contact.id} className="items-center gap-1.5">
                    <Avatar
                      size="md"
                      alt={contact.name}
                      className={`h-12 w-12 ${contact.bg} border border-[#F1F5F9]`}
                    >
                      <Avatar.Fallback>
                        <Text className={`font-sans text-[13px] font-bold ${contact.text}`}>
                          {contact.initials}
                        </Text>
                      </Avatar.Fallback>
                    </Avatar>
                    <Text className="font-sans text-[11px] font-medium text-[#4B5563]">
                      {contact.name}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </Card.Body>
          </Card>

          <Card
            variant="default"
            style={{ shadowOpacity: 0, elevation: 0 }}
            className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
          >
            <Card.Body className="gap-3 p-4">
              <View className="flex-row items-center justify-between">
                <Text className="font-sans text-[15px] font-bold text-[#111827]">
                  Recent transactions
                </Text>
                <Button
                  variant="ghost"
                  size="sm"
                  onPress={() => router.push("/transactions")}
                  className="h-7 px-2"
                >
                  <Button.Label className="font-sans text-[12px] font-medium text-[#0047FF]">
                    see more
                  </Button.Label>
                </Button>
              </View>

              <View className="gap-3">
                {RECENT_TRANSACTIONS.map((tx, idx) => (
                  <View key={tx.id} className="gap-3">
                    {idx > 0 ? <Separator className="bg-[#F1F5F9]" /> : null}
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-3">
                        <Avatar
                          size="sm"
                          alt={tx.title}
                          className="h-10 w-10 border border-[#E5E7EB] bg-[#F8FAFC]"
                        >
                          <Avatar.Fallback>
                            <Text className="font-sans text-[12px] font-bold text-[#374151]">
                              {tx.initials}
                            </Text>
                          </Avatar.Fallback>
                        </Avatar>
                        <View>
                          <Text className="font-sans text-[14px] font-semibold text-[#111827]">
                            {tx.title}
                          </Text>
                          <Text className="font-sans text-[11px] text-[#9CA3AF]">{tx.date}</Text>
                        </View>
                      </View>

                      <Text
                        className={`font-sans text-[14px] font-bold ${
                          tx.isIncome ? "text-[#10B981]" : "text-[#EF4444]"
                        }`}
                      >
                        {tx.amount}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </Card.Body>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
