import { useFocusEffect, useRouter } from "expo-router";
import { Button, Chip, Dialog, PressableFeedback, Spinner } from "heroui-native";
import { useCallback, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, Edit2, Plus, Trash9 } from "reicon-react-native";
import {
  clearMemories,
  createMemory,
  deleteMemory,
  listMemories,
  type MemoryCategory,
  type UserMemoryItem,
  updateMemory,
} from "@/modules/dashboard/api/memories";

const CATEGORY_OPTIONS: { value: MemoryCategory; label: string; bg: string; text: string }[] = [
  { value: "fact", label: "Fact", bg: "bg-[#EEF2FF]", text: "text-[#0047FF]" },
  { value: "preference", label: "Preference", bg: "bg-[#F3E8FF]", text: "text-[#7E22CE]" },
  { value: "goal", label: "Goal", bg: "bg-[#DCFCE7]", text: "text-[#15803D]" },
  { value: "financial_habit", label: "Habit", bg: "bg-[#FEF3C7]", text: "text-[#B45309]" },
  { value: "constraint", label: "Constraint", bg: "bg-[#FEE2E2]", text: "text-[#B91C1C]" },
];

function getCategoryMeta(category: MemoryCategory) {
  return CATEGORY_OPTIONS.find((opt) => opt.value === category) ?? CATEGORY_OPTIONS[0];
}

export function MemoriesScreen() {
  const router = useRouter();
  const [memories, setMemories] = useState<UserMemoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<UserMemoryItem | null>(null);
  const [draftContent, setDraftContent] = useState("");
  const [draftCategory, setDraftCategory] = useState<MemoryCategory>("fact");
  const [clearDialogOpen, setClearDialogOpen] = useState(false);

  const loadMemories = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const items = await listMemories();
      setMemories(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load memories.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadMemories();
    }, [loadMemories]),
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/settings");
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setDraftContent("");
    setDraftCategory("fact");
    setEditorOpen(true);
  };

  const openEditModal = (item: UserMemoryItem) => {
    setEditingItem(item);
    setDraftContent(item.content);
    setDraftCategory(item.category);
    setEditorOpen(true);
  };

  const handleSave = async () => {
    const content = draftContent.trim();
    if (content.length < 2 || isSaving) return;

    setIsSaving(true);
    setError(null);
    try {
      if (editingItem) {
        const updated = await updateMemory(editingItem.id, {
          content,
          category: draftCategory,
        });
        setMemories((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      } else {
        const created = await createMemory({
          content,
          category: draftCategory,
        });
        setMemories((prev) => [created, ...prev.filter((m) => m.id !== created.id)]);
      }
      setEditorOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save memory.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMemory(id);
      setMemories((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete memory.");
    }
  };

  const handleClearAll = async () => {
    setIsSaving(true);
    try {
      await clearMemories();
      setMemories([]);
      setClearDialogOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to clear memories.");
      setClearDialogOpen(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top"]}>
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

          <View>
            <Text className="font-sans text-[20px] font-bold tracking-tight text-[#111827]">
              Nemo Memories
            </Text>
            <Text className="font-sans text-[12px] text-[#6B7280]">
              {memories.length} {memories.length === 1 ? "memory" : "memories"} saved
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          {memories.length > 0 ? (
            <Button
              isIconOnly
              variant="secondary"
              size="sm"
              onPress={() => setClearDialogOpen(true)}
              accessibilityLabel="Clear all memories"
              className="h-10 w-10 rounded-full bg-[#FEE2E2]"
            >
              <Trash9 size={16} color="#DC2626" />
            </Button>
          ) : null}

          <Button
            isIconOnly
            variant="primary"
            size="sm"
            onPress={openCreateModal}
            accessibilityLabel="Add memory"
            className="h-10 w-10 rounded-full bg-[#0047FF]"
          >
            <Plus size={18} color="#FFFFFF" />
          </Button>
        </View>
      </View>

      {error ? (
        <Text className="font-sans px-5 pb-2 text-[12px] text-[#DC2626]">{error}</Text>
      ) : null}

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 12, paddingTop: 8, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="rounded-2xl bg-[#F5F5F7] px-4 py-3">
          <Text className="font-sans text-[12px] leading-5 text-[#4B5563]">
            Nemo automatically remembers helpful preferences, goals, and habits from your chats so
            advice gets more personalized over time. You can edit or remove anything here.
          </Text>
        </View>

        {isLoading ? (
          <View className="items-center py-14">
            <Spinner size="lg" />
          </View>
        ) : memories.length === 0 ? (
          <View className="items-center gap-3 rounded-3xl bg-[#F5F5F7] px-6 py-10">
            <Text className="font-sans text-center text-[15px] font-semibold text-[#111827]">
              No memories stored yet
            </Text>
            <Text className="font-sans text-center text-[13px] leading-5 text-[#6B7280]">
              Chat with Nemo about your goals, habits, or preferences, or tap + to add one.
            </Text>
          </View>
        ) : (
          memories.map((item) => {
            const cat = getCategoryMeta(item.category);
            return (
              <View
                key={item.id}
                className="gap-2.5 rounded-3xl border border-[#E5E7EB] bg-white p-4"
              >
                <View className="flex-row items-center justify-between gap-2">
                  <Chip size="sm" variant="soft" className={`rounded-full px-2.5 py-0.5 ${cat.bg}`}>
                    <Chip.Label className={`font-sans text-[11px] font-semibold ${cat.text}`}>
                      {cat.label}
                    </Chip.Label>
                  </Chip>

                  <View className="flex-row items-center gap-1">
                    <Button
                      isIconOnly
                      variant="ghost"
                      size="sm"
                      onPress={() => openEditModal(item)}
                      accessibilityLabel="Edit memory"
                      className="h-8 w-8 rounded-full"
                    >
                      <Edit2 size={15} color="#6B7280" />
                    </Button>
                    <Button
                      isIconOnly
                      variant="ghost"
                      size="sm"
                      onPress={() => void handleDelete(item.id)}
                      accessibilityLabel="Delete memory"
                      className="h-8 w-8 rounded-full"
                    >
                      <Trash9 size={15} color="#DC2626" />
                    </Button>
                  </View>
                </View>

                <Text className="font-sans text-[14px] leading-5 text-[#111827]">
                  {item.content}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      <Dialog isOpen={editorOpen} onOpenChange={setEditorOpen}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="mx-4 rounded-3xl bg-white p-5">
            <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
              {editingItem ? "Edit Memory" : "Add Memory"}
            </Dialog.Title>

            <View className="mt-4 gap-3">
              <TextInput
                value={draftContent}
                onChangeText={setDraftContent}
                placeholder="e.g., User pays rent on the 5th of every month"
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                className="font-sans min-h-[88px] rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-[14px] text-[#111827]"
              />

              <View className="flex-row flex-wrap gap-2">
                {CATEGORY_OPTIONS.map((opt) => {
                  const selected = draftCategory === opt.value;
                  return (
                    <PressableFeedback
                      key={opt.value}
                      onPress={() => setDraftCategory(opt.value)}
                      className={`rounded-full border px-3 py-1.5 ${
                        selected ? "border-[#0047FF] bg-[#EEF2FF]" : "border-[#E5E7EB] bg-white"
                      }`}
                    >
                      <Text
                        className={`font-sans text-[12px] font-semibold ${
                          selected ? "text-[#0047FF]" : "text-[#4B5563]"
                        }`}
                      >
                        {opt.label}
                      </Text>
                    </PressableFeedback>
                  );
                })}
              </View>
            </View>

            <View className="mt-5 flex-row justify-end gap-2">
              <Button variant="secondary" size="sm" onPress={() => setEditorOpen(false)}>
                <Button.Label>Cancel</Button.Label>
              </Button>
              <Button
                variant="primary"
                size="sm"
                isDisabled={draftContent.trim().length < 2 || isSaving}
                onPress={() => void handleSave()}
                className="bg-[#0047FF]"
              >
                <Button.Label>{isSaving ? "Saving..." : "Save"}</Button.Label>
              </Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>

      <Dialog isOpen={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="mx-4 rounded-3xl bg-white p-5">
            <Dialog.Title className="font-sans text-[18px] font-bold text-[#111827]">
              Clear All Memories?
            </Dialog.Title>
            <Dialog.Description className="font-sans mt-2 text-[14px] text-[#6B7280]">
              Nemo will forget all saved preferences, facts, and habits. This cannot be undone.
            </Dialog.Description>
            <View className="mt-5 flex-row justify-end gap-2">
              <Button variant="secondary" size="sm" onPress={() => setClearDialogOpen(false)}>
                <Button.Label>Cancel</Button.Label>
              </Button>
              <Button
                variant="danger"
                size="sm"
                isDisabled={isSaving}
                onPress={() => void handleClearAll()}
              >
                <Button.Label>{isSaving ? "Clearing..." : "Clear All"}</Button.Label>
              </Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </SafeAreaView>
  );
}
