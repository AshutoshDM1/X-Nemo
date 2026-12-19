import * as DocumentPicker from "expo-document-picker";
import { type Href, useRouter } from "expo-router";
import { Button, Card, Chip, Input, Separator, Switch } from "heroui-native";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowDownLeft, ArrowUpRight, FileText, Trash9, Upload } from "reicon-react-native";
import { Mascot } from "@/components/mascot";
import { BackArrowIcon } from "@/modules/dashboard";
import {
  confirmStatementImport,
  type ExtractedTransaction,
  type PickedStatementFile,
  type StatementCategory,
  type StatementSummary,
  uploadAndParseStatement,
} from "../api/statements.api";

const CATEGORIES: StatementCategory[] = [
  "housing",
  "groceries",
  "transportation",
  "utilities",
  "shopping",
  "entertainment",
  "subscriptions",
  "healthcare",
  "income",
  "other",
];

function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "PDF Document";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function StatementUploadScreen() {
  const router = useRouter();

  const [pickedFile, setPickedFile] = useState<PickedStatementFile | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [transactions, setTransactions] = useState<ExtractedTransaction[] | null>(null);
  const [summary, setSummary] = useState<StatementSummary | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [replaceEstimates, setReplaceEstimates] = useState(true);

  const handlePickPdf = async () => {
    setErrorMsg(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf"],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.[0]) {
        return;
      }

      const asset = result.assets[0];
      setPickedFile({
        uri: asset.uri,
        name: asset.name,
        size: asset.size,
        mimeType: asset.mimeType,
        webFile: (asset as { file?: File }).file,
      });
      setTransactions(null);
      setSummary(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not open document picker.");
    }
  };

  const handleAnalyze = async () => {
    if (!pickedFile || isParsing) return;
    setErrorMsg(null);
    setIsParsing(true);

    try {
      const parsed = await uploadAndParseStatement(pickedFile);
      setTransactions(parsed.transactions);
      setSummary(parsed.summary);
      setPageCount(parsed.pageCount);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to analyze bank statement.");
    } finally {
      setIsParsing(false);
    }
  };

  const handleUpdateRow = (index: number, patch: Partial<ExtractedTransaction>) => {
    setTransactions((prev) =>
      prev ? prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)) : prev,
    );
  };

  const handleCycleCategory = (index: number) => {
    if (!transactions) return;
    const current = transactions[index]?.category ?? "other";
    const nextIdx = (CATEGORIES.indexOf(current) + 1) % CATEGORIES.length;
    handleUpdateRow(index, { category: CATEGORIES[nextIdx] });
  };

  const handleRemoveRow = (index: number) => {
    setTransactions((prev) => (prev ? prev.filter((_, idx) => idx !== index) : prev));
  };

  const handleConfirmImport = async () => {
    if (!transactions || transactions.length === 0 || isImporting) return;
    setErrorMsg(null);
    setIsImporting(true);

    try {
      await confirmStatementImport({
        transactions,
        replaceOnboardingEstimates: replaceEstimates,
      });
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)/dashboard");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to import transactions.");
    } finally {
      setIsImporting(false);
    }
  };

  const totalExtractedIncome =
    transactions?.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0) ?? 0;
  const totalExtractedExpenses =
    transactions?.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0) ?? 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F8FAFC" }} edges={["top", "bottom"]}>
      {/* Header */}
      <View className="flex-row items-center justify-between border-b border-[#E5E7EB] bg-white px-5 py-3">
        <Button
          isIconOnly
          variant="outline"
          size="sm"
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/onboarding" as Href)
          }
          accessibilityLabel="Back"
          className="h-10 w-10 rounded-full border-[#E5E7EB] bg-white"
        >
          <BackArrowIcon size={18} color="#111827" />
        </Button>

        <Text className="font-sans text-[16px] font-bold text-[#111827]">
          Bank Statement Import
        </Text>

        <View className="h-10 w-10" />
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 16, paddingTop: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Processing State */}
        {isParsing ? (
          <Card
            variant="default"
            style={{ shadowOpacity: 0, elevation: 0 }}
            className="rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF] shadow-none"
          >
            <Card.Body className="items-center gap-3 px-5 py-10">
              <Mascot size={96} state="working" />
              <Text className="font-sans text-center text-[17px] font-bold text-[#111827]">
                Nemo is reading your statement...
              </Text>
              <Text className="font-sans text-center text-[13px] leading-5 text-[#4B5563]">
                Extracting transaction dates, amounts, and categories from {pickedFile?.name}.
              </Text>
            </Card.Body>
          </Card>
        ) : null}

        {errorMsg ? (
          <View className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4">
            <Text className="font-sans text-[13px] font-semibold text-[#DC2626]">
              Could not process statement
            </Text>
            <Text className="font-sans mt-1 text-[13px] leading-5 text-[#991B1B]">{errorMsg}</Text>
          </View>
        ) : null}

        {/* Stage 1: Pick & Preview PDF */}
        {!isParsing && !transactions ? (
          <Card
            variant="default"
            style={{ shadowOpacity: 0, elevation: 0 }}
            className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
          >
            <Card.Body className="items-center gap-4 p-5">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-[#EFF6FF]">
                <Upload size={26} color="#0047FF" />
              </View>

              <View className="items-center gap-1">
                <Text className="font-sans text-center text-[17px] font-bold text-[#111827]">
                  Upload your latest PDF statement
                </Text>
                <Text className="font-sans text-center text-[13px] leading-5 text-[#6B7280]">
                  Nemo extracts transactions and builds a summary you can review before saving.
                </Text>
              </View>

              {pickedFile ? (
                <View className="w-full flex-row items-center justify-between rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] p-3.5">
                  <View className="flex-1 flex-row items-center gap-3">
                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF]">
                      <FileText size={20} color="#0047FF" />
                    </View>
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="font-sans text-[14px] font-semibold text-[#111827]"
                      >
                        {pickedFile.name}
                      </Text>
                      <Text className="font-sans text-[12px] text-[#6B7280]">
                        {formatFileSize(pickedFile.size)} · Ready to analyze
                      </Text>
                    </View>
                  </View>
                  <Pressable onPress={() => void handlePickPdf()}>
                    <Text className="font-sans text-[12px] font-semibold text-[#0047FF]">
                      Change
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              <View className="w-full gap-2.5">
                {pickedFile ? (
                  <Button
                    variant="primary"
                    size="lg"
                    onPress={() => void handleAnalyze()}
                    className="h-12 w-full rounded-full bg-[#0047FF]"
                  >
                    <Button.Label className="font-sans text-[14px] font-semibold text-white">
                      Analyze Statement with Nemo
                    </Button.Label>
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    onPress={() => void handlePickPdf()}
                    className="h-12 w-full rounded-full bg-[#0047FF]"
                  >
                    <Button.Label className="font-sans text-[14px] font-semibold text-white">
                      Choose PDF File
                    </Button.Label>
                  </Button>
                )}

                <Button
                  variant="ghost"
                  size="md"
                  onPress={() =>
                    router.canGoBack() ? router.back() : router.replace("/onboarding" as Href)
                  }
                  className="h-10 w-full rounded-full"
                >
                  <Button.Label className="font-sans text-[13px] font-medium text-[#6B7280]">
                    Skip & continue manually
                  </Button.Label>
                </Button>
              </View>
            </Card.Body>
          </Card>
        ) : null}

        {/* Stage 3: Review & Edit Extracted Transactions */}
        {!isParsing && transactions ? (
          <>
            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF] shadow-none"
            >
              <Card.Body className="gap-3 p-4">
                <View className="flex-row items-center justify-between">
                  <Text className="font-sans text-[15px] font-bold text-[#111827]">
                    Statement Summary ({pageCount} {pageCount === 1 ? "page" : "pages"})
                  </Text>
                  <Pressable onPress={() => void handlePickPdf()}>
                    <Text className="font-sans text-[12px] font-semibold text-[#0047FF]">
                      Upload another
                    </Text>
                  </Pressable>
                </View>

                <View className="flex-row gap-2.5">
                  <View className="flex-1 rounded-xl bg-white p-3">
                    <Text className="font-sans text-[11px] text-[#6B7280]">Income</Text>
                    <Text className="font-sans mt-0.5 text-[16px] font-bold text-[#059669]">
                      +$
                      {totalExtractedIncome.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </Text>
                  </View>
                  <View className="flex-1 rounded-xl bg-white p-3">
                    <Text className="font-sans text-[11px] text-[#6B7280]">Expenses</Text>
                    <Text className="font-sans mt-0.5 text-[16px] font-bold text-[#DC2626]">
                      -$
                      {totalExtractedExpenses.toLocaleString(undefined, {
                        maximumFractionDigits: 2,
                      })}
                    </Text>
                  </View>
                </View>

                {summary?.note ? (
                  <Text className="font-sans text-[12px] leading-4 text-[#374151]">
                    {summary.note}
                  </Text>
                ) : null}
              </Card.Body>
            </Card>

            <View className="flex-row items-center justify-between rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3">
              <View className="flex-1 pr-3">
                <Text className="font-sans text-[13px] font-semibold text-[#111827]">
                  Replace onboarding estimates
                </Text>
                <Text className="font-sans text-[11px] text-[#6B7280]">
                  Use these actual statement items instead of rough estimates
                </Text>
              </View>
              <Switch isSelected={replaceEstimates} onSelectedChange={setReplaceEstimates} />
            </View>

            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-2xl border border-[#E5E7EB] bg-white shadow-none"
            >
              <Card.Body className="gap-3 p-4">
                <Text className="font-sans text-[14px] font-bold text-[#111827]">
                  Review Transactions ({transactions.length})
                </Text>
                <Text className="font-sans text-[11px] text-[#6B7280]">
                  Tap a category chip to change it, or edit descriptions and amounts below.
                </Text>

                {transactions.map((tx, idx) => (
                  <View key={`${tx.date}-${idx}`} className="gap-2.5">
                    {idx > 0 ? <Separator className="bg-[#F1F5F9]" /> : null}
                    <View className="flex-row items-center justify-between gap-2">
                      <Pressable
                        onPress={() =>
                          handleUpdateRow(idx, {
                            type: tx.type === "income" ? "expense" : "income",
                          })
                        }
                        className={`h-8 w-8 items-center justify-center rounded-full ${
                          tx.type === "income" ? "bg-[#D1FAE5]" : "bg-[#FEE2E2]"
                        }`}
                      >
                        {tx.type === "income" ? (
                          <ArrowDownLeft size={15} color="#059669" />
                        ) : (
                          <ArrowUpRight size={15} color="#DC2626" />
                        )}
                      </Pressable>

                      <Input
                        value={tx.description}
                        onChangeText={(val) => handleUpdateRow(idx, { description: val })}
                        className="h-9 flex-1 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-2.5 font-sans text-[13px] text-[#111827]"
                      />

                      <Input
                        value={String(tx.amount)}
                        onChangeText={(val) => {
                          const parsed = Number.parseFloat(val.replace(/[^0-9.]/g, ""));
                          handleUpdateRow(idx, {
                            amount: Number.isFinite(parsed) ? parsed : 0,
                          });
                        }}
                        keyboardType="numeric"
                        className="h-9 w-20 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-2 text-right font-sans text-[13px] font-semibold text-[#111827]"
                      />

                      <Pressable onPress={() => handleRemoveRow(idx)}>
                        <Trash9 size={16} color="#EF4444" />
                      </Pressable>
                    </View>

                    <View className="flex-row items-center justify-between pl-10">
                      <Text className="font-sans text-[11px] text-[#9CA3AF]">{tx.date}</Text>
                      <Pressable onPress={() => handleCycleCategory(idx)}>
                        <Chip size="sm" variant="soft" className="rounded-full bg-[#F3F4F6] px-2.5">
                          <Chip.Label className="font-sans text-[11px] font-medium capitalize text-[#374151]">
                            {tx.category}
                          </Chip.Label>
                        </Chip>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </Card.Body>
            </Card>
          </>
        ) : null}
      </ScrollView>

      {!isParsing && transactions && transactions.length > 0 ? (
        <View className="border-t border-[#E5E7EB] bg-white px-5 py-3.5">
          <Button
            variant="primary"
            size="lg"
            onPress={() => void handleConfirmImport()}
            isDisabled={isImporting}
            className="h-12 w-full rounded-full bg-[#0047FF]"
          >
            <Button.Label className="font-sans text-[14px] font-semibold text-white">
              {isImporting
                ? "Importing..."
                : `Import ${transactions.length} Transaction${transactions.length === 1 ? "" : "s"}`}
            </Button.Label>
          </Button>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
