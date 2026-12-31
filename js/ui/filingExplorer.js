export function renderFilingExplorer(
    filings,
    query = "",
    limit = 20
) {
    const container = document.getElementById("filing-explorer");
    const loadMore = document.getElementById("load-more");

    container.replaceChildren();

    const search = query.trim().toLowerCase();

    const filtered = filings.filter(filing => {
        const text = [
            filing?.id,
            filing?.form,
            filing?.filed,
            filing?.financial_year
        ].join(" ").toLowerCase();

        return text.includes(search);
    });

    const count = document.createElement("p");
    count.className = "muted";

    count.textContent =
        `Showing ${Math.min(limit, filtered.length)} ` +
        `of ${filtered.length} filings`;

    container.append(count);

    for (const filing of filtered.slice(0, limit)) {
        const details = document.createElement("details");
        const summary = document.createElement("summary");

        summary.textContent =
            `${filing?.id ?? "Unknown ID"} — ` +
            `${filing?.form ?? "Invalid record"}`;

        const content = document.createElement("pre");
        content.textContent = JSON.stringify(filing, null, 2);

        details.append(summary, content);
        container.append(details);
    }

    loadMore.hidden = filtered.length <= limit;
}