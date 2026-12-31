function canonicalize(value) {
    if (Array.isArray(value)) {
        return value.map(canonicalize);
    }

    if (value !== null && typeof value === "object") {
        return Object.fromEntries(
            Object.keys(value)
                .sort()
                .map(key => [
                    key,
                    canonicalize(value[key])
                ])
        );
    }

    return value;
}

function filingSignature(filing) {
    const comparable = { ...filing };

    if (filing.form === "accounts") {
        delete comparable.revenue;
        delete comparable.profit;
        delete comparable.unit;
    }

    return JSON.stringify(canonicalize(comparable));
}

export function removeDuplicates(filings) {
    const groups = new Map();
    const issues = [];
    const uniqueFilings = [];

    for (const filing of filings) {
        if (!groups.has(filing.id)) {
            groups.set(filing.id, []);
        }

        groups.get(filing.id).push(filing);
    }

    for (const [id, records] of groups) {
        const signatures = new Set(
            records.map(filingSignature)
        );

        if (signatures.size > 1) {
            issues.push({
                type: "conflicting_duplicate",
                severity: "warning",
                filingIds: [id],
                message: `Conflicting records share ID ${id}.`,
                action: "Excluded from calculations pending verification."
            });

            continue;
        }

        uniqueFilings.push(records[0]);

        if (records.length > 1) {
            issues.push({
                type: "duplicate",
                severity: "info",
                filingIds: [id],
                message: `${records.length} equivalent records found for ${id}.`,
                action: "Retained one record to prevent double counting."
            });
        }
    }

    return {
        filings: uniqueFilings,
        issues
    };
}
export function resolveAccounts(filings) {
    const groups = new Map();
    const accounts = [];
    const issues = [];

    for (const filing of filings) {
        if (filing.form !== "accounts") {
            continue;
        }

        if (
            filing.revenue_inr === null ||
            filing.profit_inr === null
        ) {
            issues.push({
                type: "invalid_amount",
                severity: "warning",
                filingIds: [filing.id],
                message: "Financial amount could not be normalized.",
                action: "Excluded from financial calculations."
            });

            continue;
        }

        const year = filing.financial_year;

        if (!groups.has(year)) {
            groups.set(year, []);
        }

        groups.get(year).push(filing);
    }

    for (const [year, records] of groups) {
        if (records.length === 1) {
            accounts.push(records[0]);
            continue;
        }

        const sorted = [...records].sort(
            (a, b) => b.filed.localeCompare(a.filed)
        );

        const latest = sorted[0];

        const isRevised =
            typeof latest.note === "string" &&
            latest.note.trim().toLowerCase() === "revised";

        const uniqueLatest =
            latest.filed !== sorted[1].filed;

        if (isRevised && uniqueLatest) {
            accounts.push(latest);

            issues.push({
                type: "revised_accounts",
                severity: "info",
                financialYear: year,
                filingIds: records.map(record => record.id),
                message: `Revised accounts found for FY ${year}.`,
                action: `Used ${latest.id}; retained earlier filings for reference.`
            });
        } else {
            issues.push({
                type: "ambiguous_accounts",
                severity: "warning",
                financialYear: year,
                filingIds: records.map(record => record.id),
                message: `Multiple unresolved accounts for FY ${year}.`,
                action: "Excluded from financial charts pending verification."
            });
        }
    }

    accounts.sort(
        (a, b) => a.financial_year.localeCompare(b.financial_year)
    );

    return { accounts, issues };
}
export function formatFinancialYear(startYear) {
    return `${startYear}-${String(
        (startYear + 1) % 100
    ).padStart(2, "0")}`;
}

export function detectMissingYears(filings) {
    const reportedYears = new Set(
        filings
            .filter(filing => filing.form === "accounts")
            .map(filing => filing.financial_year)
    );

    if (reportedYears.size < 2) {
        return [];
    }

    const years = [...reportedYears].map(
        year => Number(year.slice(0, 4))
    );

    const firstYear = Math.min(...years);
    const lastYear = Math.max(...years);

    const issues = [];

    for (let year = firstYear; year <= lastYear; year++) {
        const financialYear = formatFinancialYear(year);

        if (!reportedYears.has(financialYear)) {
            issues.push({
                type: "missing_year",
                severity: "warning",
                financialYear,
                filingIds: [],
                message: `No usable account filing found for FY ${financialYear}.`,
                action: "Displayed as unavailable, not zero."
            });
        }
    }

    return issues;
}
export function detectFinancialAnomalies(
    accounts,
    threshold = 90
) {
    const issues = [];

    for (let index = 1; index < accounts.length; index++) {
        const previous = accounts[index - 1];
        const current = accounts[index];

        const previousYear = Number(
            previous.financial_year.slice(0, 4)
        );

        const currentYear = Number(
            current.financial_year.slice(0, 4)
        );

        // Only compare consecutive financial years.
        if (currentYear - previousYear !== 1) {
            continue;
        }

        if (previous.revenue_inr <= 0) {
            continue;
        }

        const change = (
            (current.revenue_inr - previous.revenue_inr) /
            previous.revenue_inr
        ) * 100;

        if (Math.abs(change) >= threshold) {
            issues.push({
                type: "revenue_anomaly",
                severity: "warning",
                financialYear: current.financial_year,
                filingIds: [previous.id, current.id],
                message:
                    `Revenue changed by ${change.toFixed(1)}% ` +
                    `in FY ${current.financial_year}.`,
                action: "Reported figures preserved. Verify the amount and unit."
            });
        }
    }

    return issues;
}
export function detectLoanIssues(filings) {
    const registrations = filings.filter(
        filing => filing.form === "loan registered"
    );

    const repayments = filings.filter(
        filing => filing.form === "loan repaid"
    );

    const issues = [];

    for (const repayment of repayments) {
        const matches = registrations.filter(
            registration =>
                registration.lender.trim().toLowerCase() ===
                repayment.lender.trim().toLowerCase() &&
                registration.amount_inr === repayment.amount_inr
        );

        const earlierRegistration = matches.some(
            registration =>
                registration.filed <= repayment.filed
        );

        if (earlierRegistration) {
            continue;
        }

        if (matches.length > 0) {
            issues.push({
                type: "loan_chronology",
                severity: "warning",
                filingIds: [
                    repayment.id,
                    ...matches.map(record => record.id)
                ],
                message:
                    "A possible matching loan repayment predates registration.",
                action:
                    "Preserved both events. Loan status remains unverified."
            });
        } else {
            issues.push({
                type: "unmatched_repayment",
                severity: "warning",
                filingIds: [repayment.id],
                message:
                    "No matching loan registration found for repayment.",
                action:
                    "Retained repayment without inferring loan status."
            });
        }
    }

    return issues;
}