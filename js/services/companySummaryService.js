import { formatINR } from "./financialService.js";

export function buildCompanySummary(processed, financial) {
    const sections = [];

    const accounts = processed.accounts;

    const incorporation = processed.filings.find(
        filing => filing.form === "incorporation"
    );

    // Business journey

    const journey = [];

    if (incorporation) {
        journey.push(
            `Established in ${incorporation.filed.slice(0, 4)} ` +
            `with initial capital of ` +
            `${formatINR(incorporation.capital_inr)}.`
        );
    }

    if (accounts.length > 1) {
        const first = accounts[0];
        const latest = accounts.at(-1);

        journey.push(
            `Reported revenue moved from ` +
            `${formatINR(first.revenue_inr)} ` +
            `in FY ${first.financial_year} to ` +
            `${formatINR(latest.revenue_inr)} ` +
            `in FY ${latest.financial_year}.`
        );
    }

    if (journey.length > 0) {
        sections.push({
            title: "Business journey",
            description: journey.join(" ")
        });
    }

    // Profitability

    if (accounts.length > 0) {
        const profitableYears = accounts.filter(
            account => account.profit_inr > 0
        ).length;

        const lossYears = accounts.filter(
            account => account.profit_inr < 0
        ).length;

        let description =
            `Profitable in ${profitableYears} of ` +
            `${accounts.length} reported financial years, ` +
            `with losses in ${lossYears} years.`;

        if (financial.profitMargin !== null) {
            description +=
                ` Latest reported profit margin: ` +
                `${financial.profitMargin.toFixed(2)}%.`;
        }

        sections.push({
            title: "Profitability",
            description
        });
    }

    // Corporate developments

    const allotments = processed.filings.filter(
        filing => filing.form === "share allotment"
    );

    const directorChanges = processed.filings.filter(
        filing =>
            filing.form === "director joined" ||
            filing.form === "director left"
    );

    const developments = [];

    if (allotments.length > 0) {
        const raised = allotments.reduce(
            (total, filing) => total + filing.raised_inr,
            0
        );

        developments.push(
            `${formatINR(raised)} raised through ` +
            `${allotments.length} reported share allotment(s).`
        );
    }

    if (directorChanges.length > 0) {
        developments.push(
            `${directorChanges.length} director-change ` +
            `events recorded.`
        );
    }

    if (developments.length > 0) {
        sections.push({
            title: "Corporate developments",
            description: developments.join(" ")
        });
    }

    // Important data-quality observations

    const missingYears = processed.issues.filter(
        issue => issue.type === "missing_year"
    );

    const anomalies = processed.issues.filter(
        issue => issue.type === "revenue_anomaly"
    );

    const loanIssues = processed.issues.filter(
        issue =>
            issue.type === "loan_chronology" ||
            issue.type === "unmatched_repayment"
    );

    const concerns = [];

    if (missingYears.length > 0) {
        concerns.push(
            `Missing accounts for FY ` +
            missingYears.map(issue =>
                issue.financialYear
            ).join(", ") + "."
        );
    }

    if (anomalies.length > 0) {
        concerns.push(
            `${anomalies.length} unusually large revenue ` +
            `changes require verification.`
        );
    }

    if (loanIssues.length > 0) {
        concerns.push(
            "Loan records contain unresolved inconsistencies."
        );
    }

    const otherWarnings = processed.issues.filter(
        issue =>
            issue.severity === "warning" &&
            ![
                "missing_year",
                "revenue_anomaly",
                "loan_chronology",
                "unmatched_repayment"
            ].includes(issue.type)
    );

    if (otherWarnings.length > 0) {
        concerns.push(
            `${otherWarnings.length} additional data-quality ` +
            `warnings are available in the report.`
        );
    }

    if (concerns.length > 0) {
        sections.push({
            title: "Points requiring verification",
            description: concerns.join(" "),
            warning: true
        });
    }

    return sections;
}