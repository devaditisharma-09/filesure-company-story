import {
    buildCompanySummary
} from "../js/services/companySummaryService.js";
import {
    normalizeAmount,
    normalizeDate
} from "../js/core/normalization.js";

import {
    processFilings
} from "../js/core/processFilings.js";

import {
    buildFinancialSummary
} from "../js/services/financialService.js";

import {
    buildTimeline
} from "../js/services/timelineService.js";
import { validateDataset } from "../js/core/validation.js";


import {
    test,
    assertEqual,
    runTests
} from "./testRunner.js";

// Reusable synthetic filing
function createAccount(overrides = {}) {
    return {
        id: "TEST-001",
        form: "Accounts",
        filed: "2024-10-25",
        financial_year: "2023-24",
        unit: "lakhs",
        revenue: 100,
        profit: 15,
        ...overrides
    };
}

// Reusable synthetic company
function createDataset(filings) {
    return {
        company: "Independent Test Company",
        filings
    };
}

// Test the supplied FileSure dataset
test("Original FileSure dataset", async () => {
    const response = await fetch("../data/filings.json");

    if (!response.ok) {
        throw new Error("Unable to load dataset.");
    }

    const data = await response.json();
    const original = JSON.stringify(data);

    const result = validateDataset(data);

    assertEqual(result.status, "valid");
    assertEqual(result.validFilings.length, 19);
    assertEqual(result.invalidFilings.length, 0);
    assertEqual(JSON.stringify(data), original);
});

test("Valid dataset from another company", () => {
    const result = validateDataset(
        createDataset([createAccount()])
    );

    assertEqual(result.status, "valid");
    assertEqual(result.validFilings.length, 1);
});

test("Missing company name", () => {
    const result = validateDataset({
        filings: []
    });

    assertEqual(result.status, "invalid");
});

test("Invalid filings structure", () => {
    const result = validateDataset({
        company: "Test Company",
        filings: {}
    });

    assertEqual(result.status, "invalid");
});

test("Empty dataset", () => {
    const result = validateDataset(
        createDataset([])
    );

    assertEqual(result.status, "empty");
});

test("Mixed valid and invalid records", () => {
    const result = validateDataset(
        createDataset([createAccount(), null])
    );

    assertEqual(result.status, "partial");
    assertEqual(result.validFilings.length, 1);
    assertEqual(result.invalidFilings.length, 1);
});

// Test individual invalid field values
const invalidCases = [
    [
        "Invalid calendar date",
        { filed: "2023-02-29" },
        "filed"
    ],
    [
        "Invalid financial year",
        { financial_year: "2023-25" },
        "financial_year"
    ],
    [
        "Unsupported monetary unit",
        { unit: "dollars" },
        "unit"
    ],
    [
        "Revenue supplied as text",
        { revenue: "100" },
        "revenue"
    ],
    [
        "Negative revenue",
        { revenue: -100 },
        "revenue"
    ]
];

for (const [name, overrides, field] of invalidCases) {
    test(name, () => {
        const result = validateDataset(
            createDataset([createAccount(overrides)])
        );

        assertEqual(result.status, "invalid");
        assertEqual(
            result.errors.some(error => error.field === field),
            true
        );
    });
}

test("Indian date format is valid", () => {
    const result = validateDataset(
        createDataset([
            createAccount({ filed: "25/10/2024" })
        ])
    );

    assertEqual(result.status, "valid");
});

test("Negative profit represents a valid loss", () => {
    const result = validateDataset(
        createDataset([
            createAccount({ profit: -20 })
        ])
    );

    assertEqual(result.status, "valid");
});

test("Non-financial event allows null financial year", () => {
    const result = validateDataset(createDataset([
        {
            id: "DIRECTOR-001",
            form: "Director joined",
            filed: "2024-05-10",
            financial_year: null,
            name: "Test Director"
        }
    ]));

    assertEqual(result.status, "valid");
});

test("Unknown form generates a warning", () => {
    const result = validateDataset(createDataset([
        {
            id: "UNKNOWN-001",
            form: "New Filing Type",
            filed: "2024-05-10"
        }
    ]));

    assertEqual(result.status, "valid");
    assertEqual(result.warnings.length, 1);
});

test("Duplicate IDs retained for later processing", () => {
    const result = validateDataset(
        createDataset([
            createAccount(),
            createAccount()
        ])
    );

    assertEqual(result.validFilings.length, 2);
});

test("Missing director name", () => {
    const result = validateDataset(createDataset([
        {
            id: "DIRECTOR-002",
            form: "Director joined",
            filed: "2024-05-10"
        }
    ]));

    assertEqual(result.status, "invalid");
});
test("Normalize rupees correctly", () => {
    assertEqual(normalizeAmount(1840000, "rupees"), 1840000);
});

test("Normalize lakhs correctly", () => {
    assertEqual(normalizeAmount(96.4, "lakhs"), 9640000);
});

test("Normalize crores correctly", () => {
    assertEqual(normalizeAmount(6.38, "crores"), 63800000);
});

test("Normalize equivalent date formats", () => {
    assertEqual(
        normalizeDate("29/10/2019"),
        normalizeDate("2019-10-29")
    );
});

test("Unsupported amount unit returns null", () => {
    assertEqual(normalizeAmount(100, "unknown"), null);
});

test("Complete FileSure processing pipeline", async () => {
    const response = await fetch("../data/filings.json");
    const raw = await response.json();

    const original = JSON.stringify(raw);

    const processed = processFilings(raw);

    assertEqual(processed.rawCount, 19);
    assertEqual(processed.uniqueCount, 18);
    assertEqual(processed.accounts.length, 8);

    assertEqual(JSON.stringify(raw), original);
});

test("Revised account is selected", async () => {
    const response = await fetch("../data/filings.json");
    const processed = processFilings(await response.json());

    const account = processed.accounts.find(
        item => item.financial_year === "2021-22"
    );

    assertEqual(account.id, "S1171");
    assertEqual(account.revenue_inr, 41290000);
    assertEqual(account.profit_inr, 2980000);
});

test("Missing financial year is not zero", async () => {
    const response = await fetch("../data/filings.json");
    const processed = processFilings(await response.json());

    const summary = buildFinancialSummary(processed.accounts);

    const missing = summary.series.find(
        row => row.year === "2020-21"
    );

    assertEqual(missing.revenue, null);
    assertEqual(missing.profit, null);
});

test("Loan chronology issue detected", async () => {
    const response = await fetch("../data/filings.json");
    const processed = processFilings(await response.json());

    assertEqual(
        processed.issues.some(
            issue => issue.type === "loan_chronology"
        ),
        true
    );
});

test("Suspicious revenue remains unchanged", async () => {
    const response = await fetch("../data/filings.json");
    const processed = processFilings(await response.json());

    const account = processed.accounts.find(
        item => item.financial_year === "2023-24"
    );

    assertEqual(account.revenue_inr, 891000);

    assertEqual(
        processed.issues.some(issue =>
            issue.type === "revenue_anomaly" &&
            issue.financialYear === "2023-24"
        ),
        true
    );
});

test("Latest financial summary is accurate", async () => {
    const response = await fetch("../data/filings.json");
    const processed = processFilings(await response.json());

    const summary = buildFinancialSummary(processed.accounts);

    assertEqual(summary.revenue, 112460000);
    assertEqual(summary.profit, 10230000);
    assertEqual(summary.profitMargin.toFixed(2), "9.10");
    assertEqual(summary.series.length, 9);
});

test("Timeline sorted chronologically", async () => {
    const response = await fetch("../data/filings.json");
    const processed = processFilings(await response.json());

    const timeline = buildTimeline(processed);

    const sorted = timeline.every(
        (event, index) =>
            index === 0 ||
            event.date >= timeline[index - 1].date
    );

    assertEqual(sorted, true);
});

test("Conflicting duplicate excluded safely", () => {
    const raw = createDataset([
        createAccount(),
        createAccount({ revenue: 200 })
    ]);

    const processed = processFilings(raw);

    assertEqual(processed.uniqueCount, 0);

    assertEqual(
        processed.issues.some(
            issue => issue.type === "conflicting_duplicate"
        ),
        true
    );
});

test("Complete pipeline handles empty input", () => {
    const processed = processFilings(
        createDataset([])
    );

    assertEqual(processed.status, "empty");
    assertEqual(processed.accounts.length, 0);
});

test("Complete pipeline handles invalid input", () => {
    const processed = processFilings(null);

    assertEqual(processed.status, "invalid");
    assertEqual(processed.accounts.length, 0);
});

test("Pipeline works with another company", () => {
    const raw = createDataset([
        createAccount({
            id: "OTHER-001",
            revenue: 250,
            profit: 50
        })
    ]);

    const processed = processFilings(raw);
    const summary = buildFinancialSummary(processed.accounts);

    assertEqual(processed.company, "Independent Test Company");
    assertEqual(summary.revenue, 25000000);
    assertEqual(summary.profitMargin, 20);
});
test("Revenue warning appears only on affected financial year", () => {
    const raw = createDataset([
        createAccount({
            id: "PREVIOUS",
            financial_year: "2022-23",
            filed: "2023-10-20",
            revenue: 100
        }),

        createAccount({
            id: "CURRENT",
            financial_year: "2023-24",
            filed: "2024-10-20",
            revenue: 5
        })
    ]);

    const processed = processFilings(raw);
    const timeline = buildTimeline(processed);

    const previous = timeline.find(
        event => event.id === "PREVIOUS"
    );

    const current = timeline.find(
        event => event.id === "CURRENT"
    );

    assertEqual(
        previous.warnings.some(
            issue => issue.type === "revenue_anomaly"
        ),
        false
    );

    assertEqual(
        current.warnings.some(
            issue => issue.type === "revenue_anomaly"
        ),
        true
    );
});

test("Revenue warning preserves both source references", () => {
    const raw = createDataset([
        createAccount({
            id: "A",
            financial_year: "2022-23",
            filed: "2023-10-20",
            revenue: 100
        }),

        createAccount({
            id: "B",
            financial_year: "2023-24",
            filed: "2024-10-20",
            revenue: 5
        })
    ]);

    const processed = processFilings(raw);

    const issue = processed.issues.find(
        item => item.type === "revenue_anomaly"
    );

    assertEqual(issue.filingIds.includes("A"), true);
    assertEqual(issue.filingIds.includes("B"), true);
});

test("Company summary uses actual reported financial years", async () => {
    const response = await fetch("../data/filings.json");
    const processed = processFilings(await response.json());

    const financial = buildFinancialSummary(
        processed.accounts
    );

    const summary = buildCompanySummary(
        processed,
        financial
    );

    const profitability = summary.find(
        section => section.title === "Profitability"
    );

    assertEqual(
        profitability.description.includes(
            "Profitable in 6 of 8"
        ),
        true
    );
});

test("Company summary handles empty financial data", () => {
    const processed = processFilings(createDataset([]));

    const financial = buildFinancialSummary(
        processed.accounts
    );

    const summary = buildCompanySummary(
        processed,
        financial
    );

    assertEqual(Array.isArray(summary), true);
    assertEqual(summary.length, 0);
});
await runTests();