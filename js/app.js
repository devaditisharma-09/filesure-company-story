import { processFilings } from "./core/processFilings.js";

import {
    buildFinancialSummary
} from "./services/financialService.js";

import {
    buildTimeline
} from "./services/timelineService.js";

import { renderOverview } from "./ui/overview.js";
import { renderCharts } from "./ui/charts.js";
import { renderTimeline } from "./ui/timeline.js";
import { renderQualityReport } from "./ui/qualityReport.js";
import { renderFilingExplorer } from "./ui/filingExplorer.js";

const status = document.getElementById("app-status");
const dashboard = document.getElementById("dashboard");

const timelineFilter =
    document.getElementById("timeline-filter");

const filingSearch =
    document.getElementById("filing-search");

let processed = null;
let events = [];
let filingLimit = 20;

function showError(message) {
    dashboard.hidden = true;
    status.hidden = false;
    status.className = "error-text";
    status.textContent = message;
}

function renderApplication(rawData) {
    processed = processFilings(rawData);

    if (processed.status === "invalid") {
        showError(
            "The dataset is invalid. " +
            (processed.issues[0]?.message ?? "")
        );

        return;
    }

    if (processed.status === "empty") {
        showError("This company has no filing records.");
        return;
    }

    const financial = buildFinancialSummary(processed.accounts);

    events = buildTimeline(processed);

    timelineFilter.value = "all";
    filingSearch.value = "";
    filingLimit = 20;

    dashboard.hidden = false;

    renderOverview(processed, financial);
    renderCharts(financial);
    renderTimeline(events);
    renderQualityReport(processed.issues);

    renderFilingExplorer(
        processed.rawFilings,
        "",
        filingLimit
    );

    status.hidden = processed.status !== "partial";

    if (processed.status === "partial") {
        status.className = "warning-text";
        status.textContent =
            "Some records were invalid. Usable records are displayed.";
    }

    console.log("Processed data:", processed);
    console.log("Financial summary:", financial);
    console.log("Timeline:", events);
}

async function loadDefaultDataset() {
    status.hidden = false;
    status.className = "";
    status.textContent = "Loading company filings...";

    try {
        const response = await fetch("./data/filings.json");

        if (!response.ok) {
            throw new Error("Unable to load the original dataset.");
        }

        renderApplication(await response.json());

    } catch (error) {
        showError(error.message);
        console.error(error);
    }
}

document.getElementById("json-upload")
    .addEventListener("change", async event => {
        const file = event.target.files[0];

        if (!file) {
            return;
        }

        try {
            if (file.size > 5 * 1024 * 1024) {
                throw new Error(
                    "File exceeds the 5 MB upload limit."
                );
            }

            const text = await file.text();
            const rawData = JSON.parse(text);

            renderApplication(rawData);

        } catch (error) {
            showError(`Unable to open JSON: ${error.message}`);
        } finally {
            event.target.value = "";
        }
    });

document.getElementById("reset-button")
    .addEventListener("click", loadDefaultDataset);

timelineFilter.addEventListener("change", () => {
    renderTimeline(events, timelineFilter.value);
});

filingSearch.addEventListener("input", () => {
    if (!processed) {
        return;
    }

    filingLimit = 20;

    renderFilingExplorer(
        processed.rawFilings,
        filingSearch.value,
        filingLimit
    );
});

document.getElementById("load-more")
    .addEventListener("click", () => {
        if (!processed) {
            return;
        }

        filingLimit += 20;

        renderFilingExplorer(
            processed.rawFilings,
            filingSearch.value,
            filingLimit
        );
    });

loadDefaultDataset();