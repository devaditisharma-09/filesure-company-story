import { formatINR } from "./financialService.js";

function describeFiling(filing) {
    switch (filing.form) {
        case "incorporation":
            return {
                title: "Company incorporated",
                description:
                    `Initial capital of ${formatINR(filing.capital_inr)}. ` +
                    `Directors: ${filing.directors.join(", ")}.`
            };

        case "accounts":
            return {
                title: `Accounts filed — FY ${filing.financial_year}`,
                description:
                    `Revenue: ${formatINR(filing.revenue_inr)}. ` +
                    `Profit / loss: ${formatINR(filing.profit_inr)}.`
            };

        case "annual return":
            return {
                title: "Annual return filed",
                description:
                    `FY ${filing.financial_year}: ` +
                    `${filing.shareholders} shareholders reported.`
            };

        case "share allotment":
            return {
                title: "Shares allotted",
                description:
                    `${filing.shares.toLocaleString("en-IN")} shares allotted. ` +
                    `${formatINR(filing.raised_inr)} raised.`
            };

        case "loan registered":
            return {
                title: "Loan registered",
                description:
                    `${formatINR(filing.amount_inr)} loan ` +
                    `registered with ${filing.lender}.`
            };

        case "loan repaid":
            return {
                title: "Loan repayment reported",
                description:
                    `${formatINR(filing.amount_inr)} repayment ` +
                    `reported for ${filing.lender}.`
            };

        case "director joined":
            return {
                title: "Director appointed",
                description: `${filing.name} joined the company.`
            };

        case "director left":
            return {
                title: "Director departed",
                description: `${filing.name} left the company.`
            };

        default:
            return {
                title: filing.form,
                description: "Additional filing recorded."
            };
    }
}

export function buildTimeline(processed) {
    const selectedAccounts = new Set(
        processed.accounts.map(account => account.id)
    );

    return processed.filings.map(filing => {
        const details = describeFiling(filing);

        const relatedIssues = processed.issues.filter(issue => {
    if (!issue.filingIds.includes(filing.id)) {
        return false;
    }

    if (issue.type === "revenue_anomaly") {
        return (
            filing.form === "accounts" &&
            selectedAccounts.has(filing.id) &&
            filing.financial_year === issue.financialYear
        );
    }

    return true;
});

        return {
            id: filing.id,
            date: filing.filed,
            year: filing.filed.slice(0, 4),
            category: filing.form,
            title: details.title,
            description: details.description,

            accountSelected:
                filing.form === "accounts"
                    ? selectedAccounts.has(filing.id)
                    : null,

            warnings: relatedIssues.filter(
                issue => issue.severity === "warning"
            )
        };
    });
}