export function renderQualityReport(issues) {
    const container =
        document.getElementById("quality-report");

    container.replaceChildren();

    if (issues.length === 0) {
        container.textContent =
            "No issues detected by the current validation rules.";
        return;
    }

    const warnings = issues.filter(
        issue => issue.severity === "warning"
    );

    const information = issues.filter(
        issue => issue.severity !== "warning"
    );

    const summary = document.createElement("p");
    summary.className = "quality-summary";

    summary.textContent =
        `${issues.length} findings · ` +
        `${warnings.length} warnings · ` +
        `${information.length} processing notes`;

    container.append(summary);

    renderGroup(
        container,
        "Requires verification",
        warnings,
        true
    );

    renderGroup(
        container,
        "Processing notes",
        information,
        false
    );
}

function renderGroup(container, title, issues, open) {
    if (issues.length === 0) {
        return;
    }

    const group = document.createElement("details");

    group.className = "quality-group";
    group.open = open;

    const heading = document.createElement("summary");

    heading.textContent =
        `${title} (${issues.length})`;

    group.append(heading);

    for (const issue of issues) {
        const article = document.createElement("details");

        article.className = `issue ${issue.severity}`;

        const title = document.createElement("summary");

        const readableType = issue.type
            .replaceAll("_", " ")
            .replace(/^./, letter => letter.toUpperCase());

        title.textContent = issue.financialYear
            ? `${readableType} — FY ${issue.financialYear}`
            : readableType;

        const message = document.createElement("p");
        message.textContent = issue.message;

        const action = document.createElement("p");
        action.textContent = `Handling: ${issue.action}`;

        article.append(title, message, action);

        if (issue.filingIds.length > 0) {
            const source = document.createElement("small");

            source.textContent =
                `Source filings: ${issue.filingIds.join(", ")}`;

            article.append(source);
        }

        group.append(article);
    }

    container.append(group);
}