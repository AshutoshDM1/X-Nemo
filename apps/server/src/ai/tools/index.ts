import { scrapeUrlTool, webSearchTool } from "./tavily.tool.js";

/**
 * All default AI tools available to Nemo's language model.
 */
export const aiTools = {
  webSearch: webSearchTool,
  scrapeUrl: scrapeUrlTool,
};

export { createFinanceTools } from "./finance.tool.js";
export { scrapeUrlTool, webSearchTool };
