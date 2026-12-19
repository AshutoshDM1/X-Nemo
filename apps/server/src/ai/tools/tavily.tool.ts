import { tavily } from "@tavily/core";
import { tool } from "ai";
import { z } from "zod";
import { getTavilyApiKey } from "../config.js";

const MAX_EXTRACTED_CHARS_PER_URL = 6000;

function getTavilyClient() {
  return tavily({ apiKey: getTavilyApiKey() });
}

function truncateContent(content: string, maxLength: number): string {
  if (content.length <= maxLength) {
    return content;
  }
  return `${content.slice(0, maxLength)}... [truncated]`;
}

/**
 * Real-time web search tool powered by Tavily.
 */
export const webSearchTool = tool({
  description:
    "Search the web in real time for current information, prices, exchange rates, financial news, facts, or recent events. Use this whenever the user asks about up-to-date data or things that may have changed.",
  inputSchema: z.object({
    query: z.string().min(1).describe("The search query to look up on the web."),
    maxResults: z
      .number()
      .int()
      .min(1)
      .max(10)
      .optional()
      .default(5)
      .describe("Maximum number of web results to return (1-10)."),
    searchDepth: z
      .enum(["basic", "advanced"])
      .optional()
      .default("basic")
      .describe("Use 'basic' for quick lookups or 'advanced' for deeper research."),
    topic: z
      .enum(["general", "news", "finance"])
      .optional()
      .default("general")
      .describe("Topic category for better search relevance."),
  }),
  execute: async ({ query, maxResults, searchDepth, topic }) => {
    const client = getTavilyClient();
    const response = await client.search(query, {
      maxResults,
      searchDepth,
      topic,
      includeAnswer: true,
    });

    return {
      query: response.query,
      answer: response.answer ?? null,
      results: response.results.map((item) => ({
        title: item.title,
        url: item.url,
        content: truncateContent(item.content, 1500),
        score: item.score,
        publishedDate: item.publishedDate || null,
      })),
    };
  },
});

/**
 * Real-time webpage scraping & content extraction tool powered by Tavily Extract.
 */
export const scrapeUrlTool = tool({
  description:
    "Scrape and extract the live readable content from one or more specific webpage URLs. Use this when the user provides a URL or when you need full details from a search result link.",
  inputSchema: z.object({
    urls: z
      .array(z.string().url())
      .min(1)
      .max(5)
      .describe("One or more valid http/https URLs to scrape in real time."),
    extractDepth: z
      .enum(["basic", "advanced"])
      .optional()
      .default("basic")
      .describe("Use 'basic' for standard pages or 'advanced' for complex/JS-heavy pages."),
  }),
  execute: async ({ urls, extractDepth }) => {
    const client = getTavilyClient();
    const response = await client.extract(urls, {
      extractDepth,
    });

    return {
      results: response.results.map((item) => ({
        url: item.url,
        content: truncateContent(item.rawContent, MAX_EXTRACTED_CHARS_PER_URL),
      })),
      failedResults: response.failedResults.map((failed) => ({
        url: failed.url,
        error: failed.error,
      })),
    };
  },
});
