import {
    formatINR
} from "../services/financialService.js";

import {
    buildCompanySummary
} from "../services/companySummaryService.js";

export function renderOverview(processed, financial) {
    document.getElementById("company-name").textContent =
        processed.company;

    const incorporation = processed.filings.find(
        filing => filing.form === "incorporation"
    );

    const meta = incorporation
        ? `Incorporated ${incorporation.filed}`
        : "Incorporation date unavailable";

    document.getElementById("company-meta").textContent =
        [meta, processed.note].filter(Boolean).join(" · ");

    const latestYear = financial.latest
        ? ` · FY ${financial.latest.financial_year}`
        : "";

    const stats = [
        {
            label: `Revenue${latestYear}`,
            value: formatINR(financial.revenue)
        },

        {
            label: `Profit / Loss${latestYear}`,
            value: formatINR(financial.profit),

            tone: financial.profit === null
                ? ""
                : financial.profit < 0
                    ? "negative"
                    : financial.profit > 0
                        ? "positive"
                        : ""
        },

        {
            label: `Profit margin${latestYear}`,

            value: financial.profitMargin === null
                ? "N/A"
                : `${financial.profitMargin.toFixed(2)}%`
        },

        {
            label: "Unique usable filings",
            value: processed.uniqueCount
        }
    ];

    const container = document.getElementById("overview");

    container.replaceChildren();

    for (const stat of stats) {
        const card = document.createElement("article");
        card.className = "stat-card";

        const label = document.createElement("div");
        label.className = "stat-label";
        label.textContent = stat.label;

        const value = document.createElement("div");

        value.className =
            `stat-value ${stat.tone ?? ""}`.trim();

        value.textContent = stat.value;

        card.append(label, value);
        container.append(card);
    }

    // Render the improved company summary

    const storyContainer =
        document.getElementById("company-story");

    storyContainer.replaceChildren();

    const sections = buildCompanySummary(
        processed,
        financial
    );

    if (sections.length === 0) {
        storyContainer.textContent =
            "Insufficient data for a company summary.";
    }

    for (const section of sections) {
        const article = document.createElement("article");

        article.className = section.warning
            ? "story-item story-warning"
            : "story-item";

        const heading = document.createElement("h3");
        heading.textContent = section.title;

        const description = document.createElement("p");
        description.textContent = section.description;

        article.append(heading, description);
        storyContainer.append(article);
    }
}