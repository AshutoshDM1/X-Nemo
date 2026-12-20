import { useFocusEffect, useRouter } from "expo-router";
import { Button, Dialog, PressableFeedback, Spinner } from "heroui-native";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  ChartTrend,
  Edit2,
  MemoCheck,
  Plus,
  Shield,
  Sparkles,
  Trash9,
} from "reicon-react-native";
import { Mascot } from "@/components/mascot";
import {
  clearMemories,
  createMemory,
  deleteMemory,
  listMemories,
  type MemoryCategory,
  type UserMemoryItem,
  updateMemory,
} from "@/modules/dashboard/api/memories";

const CATEGORY_OPTIONS: {
  value: MemoryCategory;
  label: string;
  filterLabel: string;
  badgeBg: string;
  iconColor: string;
}[] = [
  {
    value: "goal",
    label: "Goal",
    filterLabel: "Goals",
    badgeBg: "#DCFCE7",
    iconColor: "#15803D",
  },
  {
    value: "preference",
    label: "Preference",
    filterLabel: "Preferences",
    badgeBg: "#F3E8FF",
    iconColor: "#7E22CE",
  },
  {
    value: "financial_habit",
    label: "Habit",
    filterLabel: "Habits",
    badgeBg: "#FEF3C7",
    iconColor: "#B45309",
  },
  {
    value: "fact",
    label: "Fact",
    filterLabel: "Facts",
    badgeBg: "#FCEBFF",
    iconColor: "#9D174D",
  },
  {
    value: "constraint",
    label: "Constraint",
    filterLabel: "Constraints",
    badgeBg: "#FEE2E2",
    iconColor: "#B91C1C",
  },
];

function getCategoryMeta(category: MemoryCategory) {
  return CATEGORY_OPTIONS.find((opt) => opt.value === category) ?? CATEGORY_OPTIONS[3];
}

function renderCategoryIcon(category: MemoryCategory, size: number, color: string) {
  switch (category) {
    case "goal":
      return <ChartTrend size={size} color={color} />;
    case "preference":
      return <Sparkles size={size} color={color} />;
    case "financial_habit":
      return <MemoCheck size={size} color={color} />;
    case "constraint":
      return <Shield size={size} color={color} />;
    default:
      return <MemoCheck size={size} color={color} />;
  }
}

export function MemoriesScreen() {
  const router = useRouter();
  const [memories, setMemories] = useState<UserMemoryItem[]>([]);
  const [filter, setFilter] = useState<"all" | MemoryCategory>("all");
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

  const visibleMemories =
    filter === "all" ? memories : memories.filter((item) => item.category === filter);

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
            className="h-10 w-10 rounded-full bg-[#111827]"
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
        contentContainerStyle={{ gap: 14, paddingTop: 6, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Card */}
        <View className="flex-row items-center justify-between overflow-hidden rounded-3xl bg-[#F5F5F7] px-5 py-4">
          <View className="flex-1 pr-3">
            <Text className="font-sans text-[18px] font-bold leading-6 text-[#111827]">
              Your financial memories with Nemo
            </Text>
            <Text className="font-sans mt-1.5 text-[12.5px] leading-4 text-[#4B5563]">
              Preferences, goals, and habits used to give you personalized advice.
            </Text>
          </View>
          <Mascot size={74} state="happy" interactive={false} />
        </View>

        {/* Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          <Pressable
            onPress={() => setFilter("all")}
            className={`h-9 items-center justify-center rounded-full px-4 ${
              filter === "all" ? "bg-[#111827]" : "bg-[#F3F4F6]"
            }`}
          >
            <Text
              className={`font-sans text-[12.5px] font-semibold ${
                filter === "all" ? "text-white" : "text-[#374151]"
              }`}
            >
              All
            </Text>
          </Pressable>

          {CATEGORY_OPTIONS.slice(0, 3).map((opt) => {
            const active = filter === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setFilter(opt.value)}
                className={`h-9 flex-row items-center gap-1.5 rounded-full px-3.5 ${
                  active ? "bg-[#111827]" : "bg-[#F3F4F6]"
                }`}
              >
                {renderCategoryIcon(opt.value, 14, active ? "#FFFFFF" : opt.iconColor)}
                <Text
                  className={`font-sans text-[12.5px] font-semibold ${
                    active ? "text-white" : "text-[#374151]"
                  }`}
                >
                  {opt.filterLabel}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Memory Cards */}
        {isLoading ? (
          <View className="items-center py-14">
            <Spinner size="lg" />
          </View>
        ) : visibleMemories.length === 0 ? (
          <View className="items-center gap-2 rounded-3xl bg-[#F5F5F7] px-6 py-10">
            <Text className="font-sans text-center text-[15px] font-semibold text-[#111827]">
              {filter === "all" ? "No memories stored yet" : "No memories in this category"}
            </Text>
            <Text className="font-sans text-center text-[13px] leading-5 text-[#6B7280]">
              Chat with Nemo about your goals, habits, or preferences, or tap + to add one.
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {visibleMemories.map((item) => {
              const cat = getCategoryMeta(item.category);
              return (
                <View
                  key={item.id}
                  className="flex-row items-center gap-3 rounded-3xl bg-[#F5F5F7] px-3.5 py-3.5"
                >
                  <View
                    style={{ backgroundColor: cat.badgeBg }}
                    className="h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                  >
                    {renderCategoryIcon(item.category, 18, cat.iconColor)}
                  </View>

                  <Text className="flex-1 font-sans text-[13.5px] leading-5 text-[#111827]">
                    {item.content}
                  </Text>

                  <View className="flex-row items-center gap-1.5">
                    <Button
                      isIconOnly
                      variant="secondary"
                      size="sm"
                      onPress={() => openEditModal(item)}
                      accessibilityLabel="Edit memory"
                      className="h-8 w-8 rounded-full bg-white"
                    >
                      <Edit2 size={14} color="#111827" />
                    </Button>
                    <Button
                      isIconOnly
                      variant="secondary"
                      size="sm"
                      onPress={() => void handleDelete(item.id)}
                      accessibilityLabel="Delete memory"
                      className="h-8 w-8 rounded-full bg-white"
                    >
                      <Trash9 size={14} color="#DC2626" />
                    </Button>
                  </View>
                </View>
              );
            })}
          </View>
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
                selectionColor="#BFDBFE"
                cursorColor="#2563EB"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                style={{ color: "#111827" }}
                className="font-sans min-h-[88px] rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-[14px] text-[#111827]"
              />

              <View className="flex-row flex-wrap gap-2">
                {CATEGORY_OPTIONS.map((opt) => {
                  const selected = draftCategory === opt.value;
                  return (
                    <PressableFeedback
                      key={opt.value}
                      onPress={() => setDraftCategory(opt.value)}
                      className={`rounded-full px-3 py-1.5 ${
                        selected ? "bg-[#111827]" : "bg-[#F3F4F6]"
                      }`}
                    >
                      <Text
                        className={`font-sans text-[12px] font-semibold ${
                          selected ? "text-white" : "text-[#4B5563]"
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
              <Button
                variant="secondary"
                size="sm"
                onPress={() => setEditorOpen(false)}
                className="rounded-full bg-[#F3F4F6] px-4"
              >
                <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                  Cancel
                </Button.Label>
              </Button>
              <Button
                variant="primary"
                size="sm"
                isDisabled={draftContent.trim().length < 2 || isSaving}
                onPress={() => void handleSave()}
                className="rounded-full bg-[#111827] px-4"
              >
                <Button.Label className="font-sans text-[13px] font-semibold text-white">
                  {isSaving ? "Saving..." : "Save"}
                </Button.Label>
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
              <Button
                variant="secondary"
                size="sm"
                onPress={() => setClearDialogOpen(false)}
                className="rounded-full bg-[#F3F4F6] px-4"
              >
                <Button.Label className="font-sans text-[13px] font-semibold text-[#111827]">
                  Cancel
                </Button.Label>
              </Button>
              <Button
                variant="danger"
                size="sm"
                isDisabled={isSaving}
                onPress={() => void handleClearAll()}
                className="rounded-full px-4"
              >
                <Button.Label className="font-sans text-[13px] font-semibold text-white">
                  {isSaving ? "Clearing..." : "Clear All"}
                </Button.Label>
              </Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </SafeAreaView>
  );
}
