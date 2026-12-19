import { Button, Card, Chip, Separator, Spinner } from "heroui-native";
import { useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import type { ToolExecutionStep } from "../api/ai-chat";

function formatToolLabel(toolName: string): string {
  switch (toolName) {
    case "webSearch":
      return "Web Search";
    case "scrapeUrl":
      return "Page Scrape";
    case "getFinancialSummary":
      return "Financial Summary";
    case "getTransactions":
      return "Transactions Lookup";
    case "getBudgetStatus":
      return "Budget Check";
    case "getSavingsGoals":
      return "Savings Goals";
    default:
      return toolName;
  }
}

function formatHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function ToolExecutionCard({ steps }: { steps: ToolExecutionStep[] }) {
  const [expanded, setExpanded] = useState(false);

  if (steps.length === 0) {
    return null;
  }

  const isRunning = steps.some((step) => step.status === "running");
  const hasError = steps.some((step) => step.status === "error");
  const stepLabel = steps.length === 1 ? "1 step" : `${steps.length} steps`;

  return (
    <Card
      variant="default"
      style={{ shadowOpacity: 0, elevation: 0 }}
      className="mb-2.5 rounded-xl border border-[#E5E7EB] bg-white shadow-none"
    >
      <Card.Body className="px-3 py-2.5">
        <View className="flex-row items-center justify-between gap-2">
          <Pressable
            onPress={() => setExpanded((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel="Toggle tool execution steps"
            className="flex-1 flex-row items-center gap-2"
          >
            {isRunning ? (
              <Spinner size="sm" color="#0047FF" />
            ) : (
              <View
                className={`h-2 w-2 rounded-full ${hasError ? "bg-[#DC2626]" : "bg-[#10B981]"}`}
              />
            )}
            <Text className="font-sans text-[12px] font-semibold text-[#111827]" numberOfLines={1}>
              {isRunning ? `Running tools · ${stepLabel}` : `Used tools · ${stepLabel}`}
            </Text>
          </Pressable>

          <Button
            variant="ghost"
            size="sm"
            onPress={() => setExpanded((prev) => !prev)}
            accessibilityLabel={expanded ? "Hide tool details" : "Show tool details"}
            className="h-6 px-2"
          >
            <Button.Label className="font-sans text-[11px] font-medium text-[#6B7280]">
              {expanded ? "Hide" : "Details"}
            </Button.Label>
          </Button>
        </View>

        <View className="mt-2 gap-1.5">
          {steps.map((step) => (
            <View key={step.toolCallId} className="rounded-lg bg-[#F9FAFB] px-2.5 py-2">
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-1 flex-row items-center gap-1.5">
                  <Chip size="sm" variant="soft" className="rounded bg-[#EEF2FF] px-1.5 py-0.5">
                    <Chip.Label className="font-sans text-[10px] font-semibold text-[#0047FF]">
                      Step {step.stepNumber}
                    </Chip.Label>
                  </Chip>
                  <Text className="font-sans text-[12px] font-medium text-[#111827]">
                    {formatToolLabel(step.toolName)}
                  </Text>
                </View>

                {step.status === "running" ? (
                  <Text className="font-sans text-[11px] text-[#0047FF]">Running...</Text>
                ) : step.status === "error" ? (
                  <Text className="font-sans text-[11px] font-medium text-[#DC2626]">Failed</Text>
                ) : (
                  <Text className="font-sans text-[11px] font-medium text-[#059669]">
                    {typeof step.resultCount === "number" ? `${step.resultCount} results` : "Done"}
                  </Text>
                )}
              </View>

              {step.queryOrTarget ? (
                <Text
                  className="font-sans mt-1 text-[11px] text-[#6B7280]"
                  numberOfLines={expanded ? 3 : 1}
                >
                  {step.queryOrTarget}
                </Text>
              ) : null}

              {expanded && step.errorText ? (
                <Text className="font-sans mt-1 text-[11px] text-[#DC2626]">{step.errorText}</Text>
              ) : null}

              {expanded && step.sources && step.sources.length > 0 ? (
                <View className="mt-1.5 gap-1 pt-1.5">
                  <Separator className="mb-1 bg-[#E5E7EB]" />
                  {step.sources.map((source) => (
                    <Pressable
                      key={source.url}
                      onPress={() => void Linking.openURL(source.url)}
                      className="active:opacity-70"
                    >
                      <Text className="font-sans text-[11px] text-[#0047FF]" numberOfLines={1}>
                        {source.title
                          ? `${source.title} (${formatHostname(source.url)})`
                          : source.url}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          ))}
        </View>
      </Card.Body>
    </Card>
  );
}
