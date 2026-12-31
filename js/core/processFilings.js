import { validateDataset } from "./validation.js";
import { normalizeFiling } from "./normalization.js";

import {
    removeDuplicates,
    resolveAccounts,
    detectMissingYears,
    detectFinancialAnomalies,
    detectLoanIssues
} from "./dataQuality.js";

export function processFilings(rawData) {
    const validation = validateDataset(rawData);

    const normalized = validation.validFilings.map(
        normalizeFiling
    );

    const deduplicated = removeDuplicates(normalized);

    const filings = [...deduplicated.filings].sort(
        (a, b) => a.filed.localeCompare(b.filed)
    );

    const resolved = resolveAccounts(filings);

    const validationIssues = [
        ...validation.errors.map(error => ({
            type: "validation_error",
            severity: "warning",
            filingIds: error.filingId ? [error.filingId] : [],
            message: `${error.field}: ${error.message}`,
            action: "Invalid input excluded from processing."
        })),

        ...validation.warnings.map(warning => ({
            type: "validation_warning",
            severity: "warning",
            filingIds: warning.filingId ? [warning.filingId] : [],
            message: warning.message,
            action: "Record retained for review."
        }))
    ];

    const issues = [
        ...validationIssues,
        ...deduplicated.issues,
        ...resolved.issues,
        ...detectMissingYears(filings),
        ...detectFinancialAnomalies(resolved.accounts),
        ...detectLoanIssues(filings)
    ];

    return {
        company: rawData?.company ?? "",
        note: rawData?.note ?? "",
        status: validation.status,

        rawCount: Array.isArray(rawData?.filings)
            ? rawData.filings.length
            : 0,

        uniqueCount: filings.length,

        rawFilings: Array.isArray(rawData?.filings)
            ? rawData.filings
            : [],

        filings,
        accounts: resolved.accounts,
        invalidFilings: validation.invalidFilings,
        issues
    };
}