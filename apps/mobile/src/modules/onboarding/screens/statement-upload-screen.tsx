import * as DocumentPicker from "expo-document-picker";
import { type Href, useRouter } from "expo-router";
import {
  Button,
  Card,
  Chip,
  Dialog,
  Input,
  PressableFeedback,
  Spinner,
  Switch,
} from "heroui-native";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  FileText,
  Trash9,
  Upload,
} from "reicon-react-native";
import { useFinanceStore } from "@/modules/finance";
import { getCurrencySymbol } from "@/modules/transactions/utils/formatters";
import {
  confirmStatementImport,
  type ExtractedTransaction,
  type PickedStatementFile,
  type StatementCategory,
  type StatementSummary,
  type SuggestedIncomeSource,
  uploadAndParseStatement,
} from "../api/statements.api";
import { useOnboardingStore } from "../store/onboarding.store";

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
  const { profile, loadProfile } = useOnboardingStore();
  const { refreshAll } = useFinanceStore();

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const currencySymbol = getCurrencySymbol(profile?.currency);

  const [pickedFile, setPickedFile] = useState<PickedStatementFile | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [transactions, setTransactions] = useState<ExtractedTransaction[] | null>(null);
  const [suggestedIncomes, setSuggestedIncomes] = useState<SuggestedIncomeSource[]>([]);
  const [selectedSuggestedKeys, setSelectedSuggestedKeys] = useState<string[]>([]);
  const [incomePromptOpen, setIncomePromptOpen] = useState(false);
  const [summary, setSummary] = useState<StatementSummary | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [replaceEstimates, setReplaceEstimates] = useState(true);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/onboarding" as Href);
  };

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
      const filteredSuggestions = (parsed.suggestedIncomeSources ?? []).filter(
        (s) => !/\bupi\b|@/i.test(s.source),
      );
      setTransactions(parsed.transactions);
      setSuggestedIncomes(filteredSuggestions);
      setSelectedSuggestedKeys([]);
      setIncomePromptOpen(filteredSuggestions.length > 0);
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
      const confirmedIncomeSources = suggestedIncomes
        .filter((item, idx) => selectedSuggestedKeys.includes(`${item.source}-${idx}`))
        .map(({ source, amount }) => ({ source, amount }));

      await confirmStatementImport({
        transactions,
        replaceOnboardingEstimates: replaceEstimates,
        confirmedIncomeSources,
      });
      await refreshAll();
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
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top", "bottom"]}>
      {/* Top Bar Header */}
      <View className="flex-row items-center gap-3 bg-white px-5 pt-2 pb-3">
        <Button
          isIconOnly
          variant="secondary"
          size="sm"
          onPress={handleBack}
          accessibilityLabel="Back to onboarding"
          className="h-10 w-10 rounded-full bg-[#F3F4F6]"
        >
          <ArrowLeft size={18} color="#111827" />
        </Button>

        <Text className="font-sans text-[22px] font-bold tracking-tight text-[#111827]">
          Bank Statement
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 16, paddingTop: 8, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Processing State */}
        {isParsing ? (
          <Card
            variant="default"
            style={{ shadowOpacity: 0, elevation: 0 }}
            className="rounded-3xl bg-[#F5F5F7] p-0 shadow-none"
          >
            <Card.Body className="items-center gap-3 px-5 py-12">
              <Spinner size="lg" />
              <Text className="font-sans mt-2 text-center text-[17px] font-bold text-[#111827]">
                Reading your statement...
              </Text>
              <Text className="font-sans text-center text-[13px] leading-5 text-[#6B7280]">
                Extracting transaction dates, amounts, and categories from {pickedFile?.name}.
              </Text>
            </Card.Body>
          </Card>
        ) : null}

        {errorMsg ? (
          <View className="rounded-2xl bg-[#FEE2E2] px-4 py-3">
            <Text className="font-sans text-[13px] font-semibold text-[#DC2626]">
              Could not process statement
            </Text>
            <Text className="font-sans mt-0.5 text-[13px] leading-5 text-[#991B1B]">
              {errorMsg}
            </Text>
          </View>
        ) : null}

        {/* Stage 1: Pick & Preview PDF */}
        {!isParsing && !transactions ? (
          <Card
            variant="default"
            style={{ shadowOpacity: 0, elevation: 0 }}
            className="rounded-3xl bg-[#F5F5F7] p-0 shadow-none"
          >
            <Card.Body className="items-center gap-4 p-5">
              <PressableFeedback
                onPress={() => void handlePickPdf()}
                accessibilityRole="button"
                accessibilityLabel="Choose PDF bank statement"
                className="w-full items-center gap-3 overflow-hidden rounded-2xl bg-white p-5"
              >
                <PressableFeedback.Highlight />
                <View className="h-14 w-14 items-center justify-center rounded-2xl bg-[#BFE3FF]">
                  <Upload size={24} color="#111827" />
                </View>

                <View className="items-center gap-1">
                  <Text className="font-sans text-center text-[17px] font-bold text-[#111827]">
                    Upload your latest PDF statement
                  </Text>
                  <Text className="font-sans text-center text-[13px] leading-5 text-[#6B7280]">
                    Nemo extracts transactions you can review before saving.
                  </Text>
                </View>
              </PressableFeedback>

              {pickedFile ? (
                <View className="w-full flex-row items-center justify-between gap-2 rounded-2xl bg-white p-3.5">
                  <View className="flex-1 flex-row items-center gap-3">
                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#BFE3FF]">
                      <FileText size={19} color="#111827" />
                    </View>
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="font-sans text-[14px] font-semibold text-[#111827]"
                      >
                        {pickedFile.name}
                      </Text>
                      <Text className="font-sans text-[12px] text-[#6B7280]">
                        {formatFileSize(pickedFile.size)}
                      </Text>
                    </View>
                  </View>
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => void handlePickPdf()}
                    className="h-8 rounded-full bg-[#F3F4F6] px-3"
                  >
                    <Button.Label className="font-sans text-[12px] font-semibold text-[#111827]">
                      Change
                    </Button.Label>
                  </Button>
                </View>
              ) : null}

              <View className="w-full gap-2.5">
                {pickedFile ? (
                  <Button
                    variant="primary"
                    size="lg"
                    onPress={() => void handleAnalyze()}
                    className="h-[52px] w-full rounded-full bg-[#111827]"
                  >
                    <Button.Label
                      numberOfLines={1}
                      className="font-sans text-[14px] font-semibold text-white"
                    >
                      Analyze Statement
                    </Button.Label>
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    onPress={() => void handlePickPdf()}
                    className="h-[52px] w-full rounded-full bg-[#111827]"
                  >
                    <Button.Label
                      numberOfLines={1}
                      className="font-sans text-[14px] font-semibold text-white"
                    >
                      Choose PDF File
                    </Button.Label>
                  </Button>
                )}

                <Button
                  variant="ghost"
                  size="md"
                  onPress={handleBack}
                  className="h-10 w-full rounded-full"
                >
                  <Button.Label className="font-sans text-[13px] font-semibold text-[#6B7280]">
                    Skip & continue manually
                  </Button.Label>
                </Button>
              </View>
            </Card.Body>
          </Card>
        ) : null}

        {/* Stage 2: Review & Edit Extracted Transactions */}
        {!isParsing && transactions ? (
          <>
            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-3xl bg-[#F5F5F7] p-0 shadow-none"
            >
              <Card.Body className="gap-3.5 p-5">
                <View className="flex-row items-center justify-between gap-2.5">
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                    className="flex-1 font-sans text-[15.5px] font-bold text-[#111827]"
                  >
                    Summary ({pageCount} {pageCount === 1 ? "page" : "pages"})
                  </Text>
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => void handlePickPdf()}
                    className="h-8 shrink-0 rounded-full bg-white px-3"
                  >
                    <Button.Label
                      numberOfLines={1}
                      className="font-sans text-[12px] font-semibold text-[#111827]"
                    >
                      Upload another
                    </Button.Label>
                  </Button>
                </View>

                <View className="flex-row gap-3">
                  <View className="flex-1 rounded-2xl bg-[#86EFAC] px-4 py-3.5">
                    <Text className="font-sans text-[12px] font-semibold text-[#064E3B]">
                      Income
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                      className="font-sans mt-0.5 text-[17px] font-bold text-[#111827]"
                    >
                      {`+${currencySymbol}${totalExtractedIncome.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`}
                    </Text>
                  </View>
                  <View className="flex-1 rounded-2xl bg-[#FCA5A5] px-4 py-3.5">
                    <Text className="font-sans text-[12px] font-semibold text-[#7F1D1D]">
                      Expenses
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                      className="font-sans mt-0.5 text-[17px] font-bold text-[#111827]"
                    >
                      {`-${currencySymbol}${totalExtractedExpenses.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`}
                    </Text>
                  </View>
                </View>

                {summary?.note ? (
                  <Text className="font-sans text-[12px] leading-4 text-[#4B5563]">
                    {summary.note}
                  </Text>
                ) : null}
              </Card.Body>
            </Card>

            <View className="flex-row items-center justify-between rounded-3xl bg-[#F5F5F7] px-5 py-4">
              <Text className="font-sans flex-1 pr-3 text-[14px] font-semibold text-[#111827]">
                Replace onboarding expense estimates
              </Text>
              <Switch isSelected={replaceEstimates} onSelectedChange={setReplaceEstimates} />
            </View>

            {suggestedIncomes.length > 0 ? (
              <Card
                variant="default"
                style={{ shadowOpacity: 0, elevation: 0 }}
                className="rounded-3xl bg-[#F5F5F7] p-0 shadow-none"
              >
                <Card.Body className="gap-3 p-5">
                  <View className="gap-0.5">
                    <Text className="font-sans text-[15px] font-bold text-[#111827]">
                      Suggested Income Sources (Optional)
                    </Text>
                    <Text className="font-sans text-[12px] text-[#6B7280]">
                      Only enable if you want to add a detected payroll credit to your recurring
                      Income Sources.
                    </Text>
                  </View>

                  {suggestedIncomes.map((inc, idx) => {
                    const key = `${inc.source}-${idx}`;
                    const checked = selectedSuggestedKeys.includes(key);
                    return (
                      <View
                        key={key}
                        className="flex-row items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3"
                      >
                        <View className="flex-1">
                          <Text className="font-sans text-[13.5px] font-semibold text-[#111827]">
                            {inc.source} · {currencySymbol}
                            {inc.amount.toLocaleString()}
                          </Text>
                          <Text className="font-sans text-[11.5px] text-[#6B7280]">
                            {inc.reason}
                          </Text>
                        </View>
                        <Switch
                          isSelected={checked}
                          onSelectedChange={(val) => {
                            setSelectedSuggestedKeys((prev) =>
                              val ? [...prev, key] : prev.filter((k) => k !== key),
                            );
                          }}
                        />
                      </View>
                    );
                  })}
                </Card.Body>
              </Card>
            ) : null}

            <Card
              variant="default"
              style={{ shadowOpacity: 0, elevation: 0 }}
              className="rounded-3xl bg-[#F5F5F7] p-0 shadow-none"
            >
              <Card.Body className="gap-3 p-4">
                <View className="gap-0.5 px-1">
                  <Text className="font-sans text-[17px] font-bold text-[#111827]">
                    Review Transactions ({transactions.length})
                  </Text>
                  <Text className="font-sans text-[11.5px] font-medium text-[#6B7280]">
                    Tap Debit/Credit or category chip to change
                  </Text>
                </View>

                {transactions.map((tx, idx) => {
                  const isIncome = tx.type === "income";
                  return (
                    <View
                      key={`${tx.date}-${idx}`}
                      className="gap-2.5 rounded-2xl border border-[#E5E7EB]/70 bg-white p-3.5"
                    >
                      {/* Top Row: Type badge + Date on left, Category + Delete on right */}
                      <View className="flex-row items-center justify-between gap-2">
                        <View className="flex-row items-center gap-2">
                          <Pressable
                            onPress={() =>
                              handleUpdateRow(idx, {
                                type: isIncome ? "expense" : "income",
                              })
                            }
                            accessibilityRole="button"
                            accessibilityLabel="Toggle transaction type"
                            className={`h-8 w-8 items-center justify-center rounded-xl ${
                              isIncome ? "bg-[#86EFAC]" : "bg-[#FCA5A5]"
                            }`}
                          >
                            {isIncome ? (
                              <ArrowDownLeft size={15} color="#064E3B" />
                            ) : (
                              <ArrowUpRight size={15} color="#7F1D1D" />
                            )}
                          </Pressable>

                          <Text className="font-sans text-[11.5px] font-medium text-[#6B7280]">
                            {tx.date}
                          </Text>
                        </View>

                        <View className="flex-row items-center gap-1.5">
                          <Chip
                            size="sm"
                            variant="soft"
                            onPress={() => handleCycleCategory(idx)}
                            className="rounded-full bg-[#F3F4F6] px-2.5"
                          >
                            <Chip.Label className="font-sans text-[11px] font-semibold capitalize text-[#111827]">
                              {tx.category}
                            </Chip.Label>
                          </Chip>

                          <Button
                            isIconOnly
                            variant="ghost"
                            size="sm"
                            onPress={() => handleRemoveRow(idx)}
                            accessibilityLabel="Remove transaction"
                            className="h-7 w-7 rounded-full"
                          >
                            <Trash9 size={15} color="#9CA3AF" />
                          </Button>
                        </View>
                      </View>

                      {/* Full-width Description */}
                      <View className="gap-1">
                        <Text className="font-sans text-[11px] font-semibold text-[#6B7280]">
                          Description
                        </Text>
                        <Input
                          value={tx.description}
                          onChangeText={(val) => handleUpdateRow(idx, { description: val })}
                          multiline
                          placeholder="Transaction description"
                          style={{ shadowOpacity: 0, elevation: 0 }}
                          className="min-h-[42px] w-full rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 font-sans text-[13.5px] font-medium text-[#111827] shadow-none"
                        />
                      </View>

                      {/* Clean Single-Box Amount Row */}
                      <View className="flex-row items-center justify-between gap-3">
                        <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">
                          Amount ({isIncome ? `+${currencySymbol}` : `-${currencySymbol}`})
                        </Text>
                        <Input
                          value={tx.amount > 0 ? String(tx.amount) : ""}
                          onChangeText={(val) => {
                            const parsed = Number.parseFloat(val.replace(/[^0-9.]/g, ""));
                            handleUpdateRow(idx, {
                              amount: Number.isFinite(parsed) ? parsed : 0,
                            });
                          }}
                          keyboardType="numeric"
                          placeholder="0.00"
                          style={{ shadowOpacity: 0, elevation: 0 }}
                          className="h-10 w-36 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-right font-sans text-[14px] font-bold text-[#111827] shadow-none"
                        />
                      </View>
                    </View>
                  );
                })}
              </Card.Body>
            </Card>
          </>
        ) : null}
      </ScrollView>

      {!isParsing && transactions && transactions.length > 0 ? (
        <View className="bg-white px-5 pt-2 pb-4">
          <Button
            variant="primary"
            size="lg"
            onPress={() => void handleConfirmImport()}
            isDisabled={isImporting}
            className="h-[52px] w-full rounded-full bg-[#111827]"
          >
            <Button.Label
              numberOfLines={1}
              className="font-sans text-[14px] font-semibold text-white"
            >
              {isImporting
                ? "Importing..."
                : `Import ${transactions.length} Transaction${transactions.length === 1 ? "" : "s"}`}
            </Button.Label>
          </Button>
        </View>
      ) : null}

      <Dialog isOpen={incomePromptOpen} onOpenChange={setIncomePromptOpen}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="rounded-3xl bg-white p-5">
            <View className="gap-4">
              <View className="flex-row items-center justify-between">
                <Dialog.Title className="font-sans flex-1 pr-2 text-[18px] font-bold text-[#111827]">
                  Confirm Income Source?
                </Dialog.Title>
                <Dialog.Close />
              </View>

              <Text className="font-sans text-[13px] leading-5 text-[#4B5563]">
                We spotted a potential company/payroll deposit in your statement. Should this be
                added to your recurring Income Sources, or kept as a regular transaction only?
              </Text>

              <View className="gap-2.5">
                {suggestedIncomes.map((inc, idx) => {
                  const key = `${inc.source}-${idx}`;
                  const checked = selectedSuggestedKeys.includes(key);
                  return (
                    <View
                      key={key}
                      className="flex-row items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] px-4 py-3"
                    >
                      <View className="flex-1">
                        <Text className="font-sans text-[13.5px] font-bold text-[#111827]">
                          {inc.source} · {currencySymbol}
                          {inc.amount.toLocaleString()}
                        </Text>
                        <Text className="font-sans mt-0.5 text-[11.5px] text-[#6B7280]">
                          {inc.reason}
                        </Text>
                      </View>
                      <Switch
                        isSelected={checked}
                        onSelectedChange={(val) => {
                          setSelectedSuggestedKeys((prev) =>
                            val ? [...prev, key] : prev.filter((k) => k !== key),
                          );
                        }}
                      />
                    </View>
                  );
                })}
              </View>

              <View className="flex-row gap-2.5 pt-1">
                <Button
                  variant="secondary"
                  size="md"
                  onPress={() => {
                    setSelectedSuggestedKeys([]);
                    setIncomePromptOpen(false);
                  }}
                  className="h-11 flex-1 rounded-full bg-[#F3F4F6]"
                >
                  <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                    Keep as Transaction
                  </Button.Label>
                </Button>

                <Button
                  variant="primary"
                  size="md"
                  onPress={() => setIncomePromptOpen(false)}
                  className="h-11 flex-1 rounded-full bg-[#111827]"
                >
                  <Button.Label className="font-sans text-[13px] font-semibold text-white">
                    Confirm Selection
                  </Button.Label>
                </Button>
              </View>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </SafeAreaView>
  );
}
