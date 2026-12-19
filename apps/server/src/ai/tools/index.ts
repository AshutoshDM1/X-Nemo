import { scrapeUrlTool, webSearchTool } from "./tavily.tool.js";

/**
 * All AI tools available to Nemo's language model.
 */
export const aiTools = {
  webSearch: webSearchTool,
  scrapeUrl: scrapeUrlTool,
};

export { scrapeUrlTool, webSearchTool };
