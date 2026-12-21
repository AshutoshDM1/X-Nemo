import { useFocusEffect, useRouter } from "expo-router";
import { Button, Chip, Dialog, Input, PressableFeedback, Spinner, useToast } from "heroui-native";
import { useCallback, useMemo, useState } from "react";
import { Clipboard, Platform, ScrollView, Share, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, Check, Copy, Cpu, Key, Link, Plus, Shield, Trash9 } from "reicon-react-native";
import {
  buildMcpSetupPrompt,
  createMcpKey,
  getMcpInfo,
  getMcpServerUrl,
  listMcpKeys,
  type McpKeyRecord,
  type McpServerInfo,
  revokeMcpKey,
} from "../api/mcp.api";

async function copyToClipboard(value: string): Promise<"copied" | "shared" | "failed"> {
  try {
    if (
      Platform.OS === "web" &&
      typeof navigator !== "undefined" &&
      navigator.clipboard?.writeText
    ) {
      await navigator.clipboard.writeText(value);
      return "copied";
    }
    Clipboard.setString(value);
    return "copied";
  } catch {
    try {
      await Share.share({ message: value });
      return "shared";
    } catch {
      return "failed";
    }
  }
}

function formatDate(iso: string | null): string {
  if (!iso) return "Never used";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function McpScreen() {
  const router = useRouter();
  const { toast } = useToast();

  const [info, setInfo] = useState<McpServerInfo | null>(null);
  const [keys, setKeys] = useState<McpKeyRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const [newlyCreatedKey, setNewlyCreatedKey] = useState<{ name: string; apiKey: string } | null>(
    null,
  );
  const [dialogCreatedKey, setDialogCreatedKey] = useState<{ name: string; apiKey: string } | null>(
    null,
  );
  const [revokeTarget, setRevokeTarget] = useState<McpKeyRecord | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);
  const [showTools, setShowTools] = useState(false);
  const [copiedTag, setCopiedTag] = useState<string | null>(null);

  const mcpUrl = useMemo(() => getMcpServerUrl(info?.endpoint ?? "/mcp"), [info?.endpoint]);
  const activeBearerHeader = useMemo(
    () => `Authorization: Bearer ${newlyCreatedKey?.apiKey ?? "<YOUR_NEMO_MCP_API_KEY>"}`,
    [newlyCreatedKey?.apiKey],
  );
  const setupPrompt = useMemo(
    () =>
      buildMcpSetupPrompt({
        mcpUrl,
        apiKey: newlyCreatedKey?.apiKey,
        toolNames: info?.tools.map((t) => t.name),
      }),
    [info?.tools, mcpUrl, newlyCreatedKey?.apiKey],
  );

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [serverInfo, keyList] = await Promise.all([getMcpInfo(), listMcpKeys()]);
      setInfo(serverInfo);
      setKeys(keyList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load MCP configuration.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );

  const showToast = useCallback(
    (label: string, description: string, variant: "default" | "success" | "danger" = "default") => {
      toast.show({ label, description, variant });
    },
    [toast],
  );

  const handleCopy = useCallback(
    async (tag: string, value: string, label: string) => {
      const outcome = await copyToClipboard(value);
      if (outcome === "copied") {
        setCopiedTag(tag);
        showToast("Copied", `${label} copied to clipboard.`, "success");
        setTimeout(() => {
          setCopiedTag((prev) => (prev === tag ? null : prev));
        }, 1800);
        return;
      }
      if (outcome === "shared") {
        showToast("Ready to share", `${label} opened in share sheet.`, "default");
        return;
      }
      showToast("Copy failed", `Could not copy ${label.toLowerCase()}.`, "danger");
    },
    [showToast],
  );

  const handleSharePrompt = useCallback(async () => {
    try {
      await Share.share({ message: setupPrompt });
    } catch {
      showToast("Share failed", "Could not open the share sheet.", "danger");
    }
  }, [setupPrompt, showToast]);

  const handleCreateKey = async () => {
    const trimmed = keyName.trim();
    if (!trimmed || isCreating) return;

    setIsCreating(true);
    try {
      const created = await createMcpKey(trimmed);
      const createdEntry = { name: created.key.name, apiKey: created.apiKey };
      setKeys((prev) => [created.key, ...prev]);
      setNewlyCreatedKey(createdEntry);
      setDialogCreatedKey(createdEntry);
      setKeyName("");
      showToast("API key created", "Copy your key and setup prompt now.", "success");
    } catch (err) {
      showToast(
        "Could not create key",
        err instanceof Error ? err.message : "Please try again.",
        "danger",
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget || isRevoking) return;
    setIsRevoking(true);
    try {
      await revokeMcpKey(revokeTarget.id);
      setKeys((prev) => prev.filter((k) => k.id !== revokeTarget.id));
      if (newlyCreatedKey && newlyCreatedKey.name === revokeTarget.name) {
        setNewlyCreatedKey(null);
      }
      setRevokeTarget(null);
      showToast("API key revoked", "External clients using this key were disconnected.", "default");
    } catch (err) {
      showToast(
        "Revoke failed",
        err instanceof Error ? err.message : "Could not revoke API key.",
        "danger",
      );
    } finally {
      setIsRevoking(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/settings");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top"]}>
      {/* Top Bar */}
      <View className="flex-row items-center justify-between bg-white px-5 pt-2 pb-3">
        <View className="flex-row items-center gap-3">
          <Button
            isIconOnly
            variant="secondary"
            size="sm"
            onPress={handleBack}
            accessibilityLabel="Back to settings"
            className="h-10 w-10 rounded-full bg-[#F3F4F6]"
          >
            <ArrowLeft size={18} color="#111827" />
          </Button>

          <Text className="font-sans text-[20px] font-bold tracking-tight text-[#111827]">
            MCP Server
          </Text>
        </View>

        <Button
          isIconOnly
          variant="primary"
          size="sm"
          onPress={() => setCreateDialogOpen(true)}
          accessibilityLabel="Create MCP API key"
          className="h-10 w-10 rounded-full bg-[#111827]"
        >
          <Plus size={18} color="#FFFFFF" />
        </Button>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 14, paddingTop: 6, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {error ? (
          <View className="rounded-2xl bg-[#FEE2E2] px-4 py-3">
            <Text className="font-sans text-[12.5px] font-medium text-[#DC2626]">{error}</Text>
          </View>
        ) : null}

        {isLoading && !info ? (
          <View className="items-center py-14">
            <Spinner size="lg" />
          </View>
        ) : (
          <>
            {/* Overview Hero */}
            <View className="flex-row items-center gap-3.5 rounded-3xl bg-[#BFE3FF] p-5">
              <View className="h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/75">
                <Cpu size={22} color="#111827" />
              </View>
              <View className="flex-1">
                <Text className="font-sans text-[16px] font-bold text-[#111827]">
                  Nemo Finance MCP
                </Text>
                <View className="mt-1.5 flex-row flex-wrap gap-1.5">
                  <Chip
                    size="sm"
                    variant="soft"
                    className="rounded-full bg-[#111827] px-2.5 py-0.5"
                  >
                    <Chip.Label className="font-sans text-[11px] font-semibold text-white">
                      {info?.toolCount ?? 0} tools
                    </Chip.Label>
                  </Chip>
                  <Chip size="sm" variant="soft" className="rounded-full bg-white/85 px-2.5 py-0.5">
                    <Chip.Label className="font-sans text-[11px] font-semibold text-[#111827]">
                      {info?.resourceCount ?? 0} resources
                    </Chip.Label>
                  </Chip>
                </View>
              </View>
            </View>

            {/* Newly Created Key Banner */}
            {newlyCreatedKey ? (
              <View className="gap-3 rounded-3xl bg-[#B3F7D0] p-5">
                <View className="flex-row items-start justify-between gap-3">
                  <View className="flex-1">
                    <Text className="font-sans text-[15px] font-bold text-[#065F46]">
                      New Key: {newlyCreatedKey.name}
                    </Text>
                    <Text className="font-sans mt-0.5 text-[12px] leading-4 text-[#065F46]/85">
                      Shown once — save it now.
                    </Text>
                  </View>
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-white/70">
                    <Key size={17} color="#065F46" />
                  </View>
                </View>

                <View className="rounded-2xl bg-white/90 px-3.5 py-3">
                  <Text
                    selectable
                    className="font-mono text-[12px] font-semibold leading-5 text-[#111827]"
                  >
                    {newlyCreatedKey.apiKey}
                  </Text>
                </View>

                <View className="flex-row gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => void handleCopy("newKey", newlyCreatedKey.apiKey, "API key")}
                    className="h-10 flex-1 rounded-full bg-white"
                  >
                    {copiedTag === "newKey" ? (
                      <Check size={14} color="#065F46" />
                    ) : (
                      <Copy size={14} color="#111827" />
                    )}
                    <Button.Label
                      numberOfLines={1}
                      className="font-sans text-[12.5px] font-semibold text-[#111827]"
                    >
                      {copiedTag === "newKey" ? "Copied" : "Copy Key"}
                    </Button.Label>
                  </Button>

                  <Button
                    variant="primary"
                    size="sm"
                    onPress={() => void handleCopy("promptTop", setupPrompt, "MCP setup prompt")}
                    className="h-10 flex-1 rounded-full bg-[#111827]"
                  >
                    {copiedTag === "promptTop" ? (
                      <Check size={14} color="#FFFFFF" />
                    ) : (
                      <Copy size={14} color="#FFFFFF" />
                    )}
                    <Button.Label
                      numberOfLines={1}
                      className="font-sans text-[12.5px] font-semibold text-white"
                    >
                      {copiedTag === "promptTop" ? "Copied" : "Copy Prompt"}
                    </Button.Label>
                  </Button>
                </View>
              </View>
            ) : null}

            {/* Connection Details */}
            <View className="gap-3 rounded-3xl bg-[#F5F5F7] p-5">
              <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Connection Details
              </Text>

              {/* MCP URL */}
              <View className="gap-1.5 rounded-2xl bg-white p-3.5">
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-row items-center gap-1.5">
                    <Link size={14} color="#6B7280" />
                    <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">
                      MCP URL
                    </Text>
                  </View>
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => void handleCopy("url", mcpUrl, "MCP URL")}
                    className="h-7 rounded-full bg-[#F3F4F6] px-2.5"
                  >
                    {copiedTag === "url" ? (
                      <Check size={12} color="#065F46" />
                    ) : (
                      <Copy size={12} color="#111827" />
                    )}
                    <Button.Label className="font-sans text-[11px] font-semibold text-[#111827]">
                      {copiedTag === "url" ? "Copied" : "Copy"}
                    </Button.Label>
                  </Button>
                </View>
                <Text selectable className="font-mono text-[12px] text-[#111827]">
                  {mcpUrl}
                </Text>
              </View>

              {/* Auth Header */}
              <View className="gap-1.5 rounded-2xl bg-white p-3.5">
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-row items-center gap-1.5">
                    <Shield size={14} color="#6B7280" />
                    <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">
                      Auth Header
                    </Text>
                  </View>
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() =>
                      void handleCopy("header", activeBearerHeader, "Authorization header")
                    }
                    className="h-7 rounded-full bg-[#F3F4F6] px-2.5"
                  >
                    {copiedTag === "header" ? (
                      <Check size={12} color="#065F46" />
                    ) : (
                      <Copy size={12} color="#111827" />
                    )}
                    <Button.Label className="font-sans text-[11px] font-semibold text-[#111827]">
                      {copiedTag === "header" ? "Copied" : "Copy"}
                    </Button.Label>
                  </Button>
                </View>
                <Text selectable className="font-mono text-[11.5px] leading-4 text-[#111827]">
                  {activeBearerHeader}
                </Text>
              </View>
            </View>

            {/* Copy AI Setup Prompt */}
            <View className="gap-3 rounded-3xl bg-[#FEF09C] p-5">
              <Text className="font-sans text-[15px] font-bold text-[#111827]">
                AI Setup Prompt
              </Text>

              <View className="rounded-2xl bg-white/85 p-3">
                <Text numberOfLines={4} className="font-mono text-[11px] leading-4 text-[#1F2937]">
                  {setupPrompt}
                </Text>
              </View>

              <View className="flex-row gap-2">
                <Button
                  variant="primary"
                  size="md"
                  onPress={() => void handleCopy("prompt", setupPrompt, "MCP setup prompt")}
                  className="h-11 flex-1 rounded-full bg-[#111827]"
                >
                  {copiedTag === "prompt" ? (
                    <Check size={15} color="#FFFFFF" />
                  ) : (
                    <Copy size={15} color="#FFFFFF" />
                  )}
                  <Button.Label
                    numberOfLines={1}
                    className="font-sans text-[13px] font-semibold text-white"
                  >
                    {copiedTag === "prompt" ? "Prompt Copied" : "Copy Prompt"}
                  </Button.Label>
                </Button>

                <Button
                  variant="secondary"
                  size="md"
                  onPress={() => void handleSharePrompt()}
                  className="h-11 rounded-full bg-white px-4"
                >
                  <Button.Label
                    numberOfLines={1}
                    className="font-sans text-[13px] font-semibold text-[#111827]"
                  >
                    Share
                  </Button.Label>
                </Button>
              </View>
            </View>

            {/* API Keys List */}
            <View className="gap-3 rounded-3xl bg-[#F5F5F7] p-5">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  API Keys ({keys.length})
                </Text>
                <Button
                  variant="primary"
                  size="sm"
                  onPress={() => setCreateDialogOpen(true)}
                  className="h-8 rounded-full bg-[#111827] px-3"
                >
                  <Plus size={13} color="#FFFFFF" />
                  <Button.Label
                    numberOfLines={1}
                    className="font-sans text-[12px] font-semibold text-white"
                  >
                    Create Key
                  </Button.Label>
                </Button>
              </View>

              {keys.length === 0 ? (
                <View className="items-center rounded-2xl bg-white px-5 py-5">
                  <Text className="font-sans text-[13.5px] font-semibold text-[#6B7280]">
                    No API keys yet
                  </Text>
                </View>
              ) : (
                <View className="gap-2.5">
                  {keys.map((item) => (
                    <View
                      key={item.id}
                      className="flex-row items-center justify-between gap-3 rounded-2xl bg-white px-3.5 py-3"
                    >
                      <View className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3BAFF]">
                        <Key size={17} color="#111827" />
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text
                          numberOfLines={1}
                          className="font-sans text-[14px] font-semibold text-[#111827]"
                        >
                          {item.name}
                        </Text>
                        <Text className="font-mono text-[11px] text-[#6B7280]">
                          {item.keyPrefix}
                        </Text>
                        <Text className="font-sans mt-0.5 text-[11px] text-[#9CA3AF]">
                          {item.lastUsedAt
                            ? `Used ${formatDate(item.lastUsedAt)}`
                            : formatDate(item.createdAt)}
                        </Text>
                      </View>
                      <Button
                        isIconOnly
                        variant="secondary"
                        size="sm"
                        onPress={() => setRevokeTarget(item)}
                        accessibilityLabel={`Revoke ${item.name}`}
                        className="h-9 w-9 rounded-full bg-[#FEE2E2]"
                      >
                        <Trash9 size={15} color="#DC2626" />
                      </Button>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Available Tools */}
            {info?.tools.length ? (
              <View className="rounded-3xl bg-[#F5F5F7] p-5">
                <PressableFeedback
                  onPress={() => setShowTools((prev) => !prev)}
                  className="overflow-hidden rounded-xl py-0.5"
                >
                  <PressableFeedback.Highlight />
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="font-sans text-[12px] font-semibold uppercase tracking-wider text-[#6B7280]">
                      Available Tools ({info.tools.length})
                    </Text>
                    <Text className="font-sans text-[12px] font-semibold text-[#111827]">
                      {showTools ? "Hide" : "Show"}
                    </Text>
                  </View>
                </PressableFeedback>

                {showTools ? (
                  <View className="mt-3 flex-row flex-wrap gap-1.5">
                    {info.tools.map((tool) => (
                      <View key={tool.name} className="rounded-full bg-white px-3 py-1.5">
                        <Text className="font-mono text-[11px] font-semibold text-[#111827]">
                          {tool.name}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      {/* Create Key Dialog (2-step: input -> copy created key) */}
      <Dialog
        isOpen={createDialogOpen}
        onOpenChange={(open) => {
          setCreateDialogOpen(open);
          if (!open) {
            setDialogCreatedKey(null);
            setKeyName("");
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="rounded-3xl bg-white p-5">
            {dialogCreatedKey ? (
              <View className="gap-3.5">
                <View className="flex-row items-center justify-between">
                  <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
                    API Key Created
                  </Dialog.Title>
                  <Dialog.Close />
                </View>

                <Dialog.Description className="font-sans text-[13px] leading-5 text-[#4B5563]">
                  Shown once — save it now.
                </Dialog.Description>

                <View className="rounded-2xl border border-[#E5E7EB] bg-[#F5F5F7] px-3.5 py-3">
                  <Text
                    selectable
                    className="font-mono text-[12px] font-semibold leading-5 text-[#111827]"
                  >
                    {dialogCreatedKey.apiKey}
                  </Text>
                </View>

                <View className="flex-row gap-2">
                  <Button
                    variant="secondary"
                    size="md"
                    onPress={() => void handleCopy("dialogKey", dialogCreatedKey.apiKey, "API key")}
                    className="h-11 flex-1 rounded-full bg-[#F3F4F6]"
                  >
                    {copiedTag === "dialogKey" ? (
                      <Check size={14} color="#065F46" />
                    ) : (
                      <Copy size={14} color="#111827" />
                    )}
                    <Button.Label
                      numberOfLines={1}
                      className="font-sans text-[13px] font-semibold text-[#111827]"
                    >
                      {copiedTag === "dialogKey" ? "Copied" : "Copy Key"}
                    </Button.Label>
                  </Button>

                  <Button
                    variant="secondary"
                    size="md"
                    onPress={() =>
                      void handleCopy(
                        "dialogHeader",
                        `Authorization: Bearer ${dialogCreatedKey.apiKey}`,
                        "Authorization header",
                      )
                    }
                    className="h-11 flex-1 rounded-full bg-[#F3F4F6]"
                  >
                    {copiedTag === "dialogHeader" ? (
                      <Check size={14} color="#065F46" />
                    ) : (
                      <Copy size={14} color="#111827" />
                    )}
                    <Button.Label
                      numberOfLines={1}
                      className="font-sans text-[13px] font-semibold text-[#111827]"
                    >
                      {copiedTag === "dialogHeader" ? "Copied" : "Copy Header"}
                    </Button.Label>
                  </Button>
                </View>

                <Button
                  variant="primary"
                  size="md"
                  onPress={() =>
                    void handleCopy(
                      "dialogPrompt",
                      buildMcpSetupPrompt({
                        mcpUrl,
                        apiKey: dialogCreatedKey.apiKey,
                        toolNames: info?.tools.map((t) => t.name),
                      }),
                      "MCP setup prompt",
                    )
                  }
                  className="h-11 rounded-full bg-[#111827]"
                >
                  {copiedTag === "dialogPrompt" ? (
                    <Check size={15} color="#FFFFFF" />
                  ) : (
                    <Copy size={15} color="#FFFFFF" />
                  )}
                  <Button.Label
                    numberOfLines={1}
                    className="font-sans text-[13px] font-semibold text-white"
                  >
                    {copiedTag === "dialogPrompt" ? "Prompt Copied" : "Copy Setup Prompt"}
                  </Button.Label>
                </Button>

                <Button
                  variant="outline"
                  size="md"
                  onPress={() => {
                    setCreateDialogOpen(false);
                    setDialogCreatedKey(null);
                  }}
                  className="h-10 rounded-full border-[#E5E7EB]"
                >
                  <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                    Done
                  </Button.Label>
                </Button>
              </View>
            ) : (
              <View className="gap-3.5">
                <View className="flex-row items-center justify-between">
                  <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
                    Create API Key
                  </Dialog.Title>
                  <Dialog.Close />
                </View>

                <View className="gap-1.5">
                  <Text className="font-sans text-[12px] font-semibold text-[#6B7280]">
                    Key Name
                  </Text>
                  <Input
                    value={keyName}
                    onChangeText={setKeyName}
                    placeholder="e.g. Claude Desktop, Cursor, Antigravity"
                    style={{ shadowOpacity: 0, elevation: 0 }}
                    className="h-11 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 font-sans text-[14px] text-[#111827] shadow-none"
                  />
                </View>

                <View className="flex-row gap-2.5 pt-1">
                  <Button
                    variant="outline"
                    size="md"
                    onPress={() => setCreateDialogOpen(false)}
                    className="h-11 flex-1 rounded-full border-[#E5E7EB]"
                  >
                    <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                      Cancel
                    </Button.Label>
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    isDisabled={!keyName.trim() || isCreating}
                    onPress={() => void handleCreateKey()}
                    className="h-11 flex-1 rounded-full bg-[#111827]"
                  >
                    <Button.Label
                      numberOfLines={1}
                      className="font-sans text-[13px] font-semibold text-white"
                    >
                      {isCreating ? "Creating..." : "Create Key"}
                    </Button.Label>
                  </Button>
                </View>
              </View>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>

      {/* Revoke Confirmation Dialog */}
      <Dialog
        isOpen={Boolean(revokeTarget)}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="rounded-3xl bg-white p-5">
            <View className="gap-4">
              <View className="flex-row items-center justify-between">
                <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
                  Revoke API Key?
                </Dialog.Title>
                <Dialog.Close />
              </View>

              <Dialog.Description className="font-sans text-[13px] leading-5 text-[#4B5563]">
                Disconnect "{revokeTarget?.name}"? This cannot be undone.
              </Dialog.Description>

              <View className="flex-row gap-2.5 pt-1">
                <Button
                  variant="outline"
                  size="md"
                  onPress={() => setRevokeTarget(null)}
                  className="h-11 flex-1 rounded-full border-[#E5E7EB]"
                >
                  <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                    Cancel
                  </Button.Label>
                </Button>
                <Button
                  variant="danger"
                  size="md"
                  isDisabled={isRevoking}
                  onPress={() => void handleConfirmRevoke()}
                  className="h-11 flex-1 rounded-full bg-[#EB3B3B]"
                >
                  <Button.Label
                    numberOfLines={1}
                    className="font-sans text-[13px] font-semibold text-white"
                  >
                    {isRevoking ? "Revoking..." : "Revoke"}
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
