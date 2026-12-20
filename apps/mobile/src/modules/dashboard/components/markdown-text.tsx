import type { ReactNode } from "react";
import { Linking, Text, View } from "react-native";

function renderInlineMarkdown(text: string, baseClassName: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex = /(\[[^\]]+\]\(https?:\/\/[^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let keyIndex = 0;

  for (const match of text.matchAll(tokenRegex)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      nodes.push(text.slice(lastIndex, idx));
    }

    const token = match[0];
    if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(token);
      if (linkMatch) {
        const [, label, url] = linkMatch;
        nodes.push(
          <Text
            key={`md-link-${keyIndex++}`}
            onPress={() => void Linking.openURL(url)}
            className="font-semibold text-[#0047FF] underline"
          >
            {label}
          </Text>,
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <Text key={`md-bold-${keyIndex++}`} className={`${baseClassName} font-bold`}>
          {token.slice(2, -2)}
        </Text>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <Text key={`md-italic-${keyIndex++}`} className={`${baseClassName} italic`}>
          {token.slice(1, -1)}
        </Text>,
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <Text
          key={`md-code-${keyIndex++}`}
          className="rounded bg-[#E5E7EB] px-1 font-mono text-[13px] text-[#111827]"
        >
          {token.slice(1, -1)}
        </Text>,
      );
    }

    lastIndex = idx + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function MarkdownText({
  text,
  className = "font-sans text-[14px] leading-5 text-[#111827]",
}: {
  text: string;
  className?: string;
}) {
  const lines = text.split(/\r?\n/);

  return (
    <View className="gap-1">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <View key={`md-sp-${index}`} className="h-1" />;
        }

        const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
        if (headingMatch) {
          const level = headingMatch[1].length;
          const sizeClass =
            level === 1 ? "text-[16px]" : level === 2 ? "text-[15px]" : "text-[14px]";
          return (
            <Text
              key={`md-h-${index}`}
              className={`font-sans ${sizeClass} font-bold leading-5 text-[#111827]`}
            >
              {renderInlineMarkdown(headingMatch[2], `${className} font-bold`)}
            </Text>
          );
        }

        const bulletMatch = /^[-*]\s+(.+)$/.exec(trimmed);
        if (bulletMatch) {
          return (
            <View key={`md-b-${index}`} className="flex-row items-start gap-2 pl-1">
              <Text className={className}>•</Text>
              <Text className={`flex-1 ${className}`}>
                {renderInlineMarkdown(bulletMatch[1], className)}
              </Text>
            </View>
          );
        }

        const orderedMatch = /^(\d+)\.\s+(.+)$/.exec(trimmed);
        if (orderedMatch) {
          return (
            <View key={`md-o-${index}`} className="flex-row items-start gap-1.5 pl-1">
              <Text className={`${className} font-semibold`}>{orderedMatch[1]}.</Text>
              <Text className={`flex-1 ${className}`}>
                {renderInlineMarkdown(orderedMatch[2], className)}
              </Text>
            </View>
          );
        }

        return (
          <Text key={`md-p-${index}`} className={className}>
            {renderInlineMarkdown(line, className)}
          </Text>
        );
      })}
    </View>
  );
}
