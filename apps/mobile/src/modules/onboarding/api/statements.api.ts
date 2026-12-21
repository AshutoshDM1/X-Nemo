import { Platform } from "react-native";
import { getApiBaseUrl } from "@/config/env";
import { apiJson, buildApiHeaders } from "@/lib/api-client";

export type StatementCategory =
  | "housing"
  | "groceries"
  | "transportation"
  | "utilities"
  | "shopping"
  | "entertainment"
  | "subscriptions"
  | "healthcare"
  | "income"
  | "other";

export type ExtractedTransaction = {
  date: string;
  description: string;
  amount: number;
  type: "income" | "expense";
  category: StatementCategory;
};

export type StatementSummary = {
  totalIncome: number;
  totalExpenses: number;
  netCashflow: number;
  topCategories: string[];
  detectedSubscriptions: string[];
  note: string;
};

export type SuggestedIncomeSource = {
  source: string;
  amount: number;
  reason: string;
};

export type ParsedStatementResponse = {
  fileName: string;
  pageCount: number;
  transactions: ExtractedTransaction[];
  suggestedIncomeSources?: SuggestedIncomeSource[];
  summary: StatementSummary;
};

export type PickedStatementFile = {
  uri: string;
  name: string;
  size?: number | null;
  mimeType?: string | null;
  webFile?: File;
};

export async function uploadAndParseStatement(
  file: PickedStatementFile,
): Promise<ParsedStatementResponse> {
  const baseUrl = getApiBaseUrl();
  const headers = await buildApiHeaders();

  const formData = new FormData();
  if (Platform.OS === "web") {
    if (file.webFile) {
      formData.append("file", file.webFile, file.name);
    } else {
      const blob = await fetch(file.uri).then((r) => r.blob());
      formData.append("file", blob, file.name);
    }

    const response = await fetch(`${baseUrl}/api/v1/statements/parse`, {
      method: "POST",
      headers,
      body: formData,
      credentials: "include",
    });

    const text = await response.text();
    const data = text ? (JSON.parse(text) as unknown) : null;

    if (!response.ok) {
      const errObj = data as { error?: { message?: string }; message?: string } | null;
      throw new Error(
        errObj?.error?.message ??
          errObj?.message ??
          `Failed to parse statement (${response.status})`,
      );
    }

    return data as ParsedStatementResponse;
  }

  formData.append("file", {
    uri: file.uri,
    name: file.name,
    type: file.mimeType || "application/pdf",
  } as unknown as Blob);

  return new Promise<ParsedStatementResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${baseUrl}/api/v1/statements/parse`);

    for (const [key, value] of Object.entries(headers)) {
      xhr.setRequestHeader(key, value);
    }

    xhr.onload = () => {
      let data: unknown = null;
      if (xhr.responseText) {
        try {
          data = JSON.parse(xhr.responseText) as unknown;
        } catch {
          reject(new Error(`Failed to parse statement (${xhr.status})`));
          return;
        }
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        const errObj = data as { error?: { message?: string }; message?: string } | null;
        reject(
          new Error(
            errObj?.error?.message ??
              errObj?.message ??
              `Failed to parse statement (${xhr.status})`,
          ),
        );
        return;
      }

      resolve(data as ParsedStatementResponse);
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading bank statement."));
    };

    xhr.send(formData);
  });
}

export async function confirmStatementImport(payload: {
  transactions: ExtractedTransaction[];
  replaceOnboardingEstimates: boolean;
  confirmedIncomeSources?: { source: string; amount: number }[];
}): Promise<{ importedCount: number }> {
  return apiJson<{ importedCount: number }>("/api/v1/statements/confirm", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
