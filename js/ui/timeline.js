export function renderTimeline(events, filter = "all") {
    const container = document.getElementById("timeline");

    container.replaceChildren();

    const filtered = events.filter(event => {
        if (filter === "all") {
            return true;
        }

        if (filter === "directors") {
            return event.category.startsWith("director ");
        }

        if (filter === "loans") {
            return event.category.startsWith("loan ");
        }

        return event.category === filter;
    });

    if (filtered.length === 0) {
        container.textContent = "No matching company events.";
        return;
    }

    const groups = new Map();

    for (const event of filtered) {
        if (!groups.has(event.year)) {
            groups.set(event.year, []);
        }

        groups.get(event.year).push(event);
    }

    const years = [...groups.keys()].sort(
        (a, b) => a.localeCompare(b)
    );

    const latestYear = years.at(-1);

    for (const year of years) {
        const yearEvents = groups.get(year);

        const group = document.createElement("details");
        group.className = "timeline-group";

        // Show the latest year by default.
        // Expand matching groups when a filter is applied.
        group.open =
            year === latestYear || filter !== "all";

        const summary = document.createElement("summary");
        summary.className = "timeline-summary";

        const yearLabel = document.createElement("strong");
        yearLabel.textContent = year;

        const eventCount = document.createElement("span");
        eventCount.className = "event-count";

        eventCount.textContent =
            `${yearEvents.length} ` +
            `${yearEvents.length === 1 ? "event" : "events"}`;

        summary.append(yearLabel, eventCount);

        const warningCount = yearEvents.filter(
            event => event.warnings.length > 0
        ).length;

        if (warningCount > 0) {
            const warning = document.createElement("span");
            warning.className = "timeline-warning";

            warning.textContent =
                `${warningCount} flagged`;

            summary.append(warning);
        }

        group.append(summary);

        const content = document.createElement("div");
        content.className = "timeline-content";

        for (const event of yearEvents) {
            const article = document.createElement("article");
            article.className = "timeline-event";

            const date = document.createElement("small");
            date.textContent = `${event.date} · ${event.id}`;

            const title = document.createElement("h3");
            title.textContent = event.title;

            const description = document.createElement("p");
            description.textContent = event.description;

            article.append(date, title, description);

            if (event.accountSelected === false) {
                const note = document.createElement("small");

                note.className = "muted";

                note.textContent =
                    "Not selected for financial calculations.";

                article.append(note);
            }

            for (const warning of event.warnings) {
                const note = document.createElement("p");

                note.className = "warning-text event-warning";
                note.textContent = warning.message;

                article.append(note);
            }

            content.append(article);
        }

        group.append(content);
        container.append(group);
    }
}