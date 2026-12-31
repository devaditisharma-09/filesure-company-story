import { formatINR } from "../services/financialService.js";

let chart = null;

export function renderCharts(financial) {
    const canvas = document.getElementById("financial-chart");
    const status = document.getElementById("chart-status");

    if (chart) {
        chart.destroy();
        chart = null;
    }

    renderFinancialTable(financial.series);

    status.textContent = "";

    if (financial.series.length === 0) {
        canvas.hidden = true;
        status.textContent = "No usable financial accounts available.";
        return;
    }

    if (typeof window.Chart !== "function") {
        canvas.hidden = true;
        status.textContent =
            "Chart unavailable. Financial data remains accessible below.";
        return;
    }

    canvas.hidden = false;

    chart = new window.Chart(canvas, {
        type: "bar",

        data: {
            labels: financial.series.map(row => row.year),

            datasets: [
                {
                    label: "Revenue",

                    data: financial.series.map(row =>
                        row.revenue === null
                            ? null
                            : row.revenue / 100000
                    ),

                    backgroundColor: "#8548a6",
                    borderRadius: 4,
                    stack: "revenue"
                },

                {
                    label: "Profit",

                    data: financial.series.map(row =>
                        row.profit !== null && row.profit >= 0
                            ? row.profit / 100000
                            : null
                    ),

                    backgroundColor: "#31936d",
                    borderRadius: 4,
                    stack: "earnings"
                },

                {
                    label: "Loss",

                    data: financial.series.map(row =>
                        row.profit !== null && row.profit < 0
                            ? row.profit / 100000
                            : null
                    ),

                    backgroundColor: "#c45151",
                    borderRadius: 4,
                    stack: "earnings"
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                x: {
                    stacked: true,

                    grid: {
                        display: false
                    }
                },

                y: {
                    stacked: true,

                    title: {
                        display: true,
                        text: "Amount (₹ lakh)"
                    },

                    grid: {
                        color: "#edf0f4"
                    }
                }
            },

            plugins: {
                legend: {
                    position: "top",

                    labels: {
                        usePointStyle: true,
                        pointStyle: "circle",
                        padding: 20
                    }
                },

                tooltip: {
                    callbacks: {
                        label(context) {
                            if (context.parsed.y === null) {
                                return `${context.dataset.label}: Not available`;
                            }

                            return `${context.dataset.label}: ` +
                                formatINR(context.parsed.y * 100000);
                        }
                    }
                }
            }
        }
    });

    if (financial.series.some(row => row.revenue === null)) {
        status.textContent =
            "Blank years indicate unavailable or unresolved financial data.";
    }
}

function renderFinancialTable(series) {
    const container = document.getElementById("financial-table");

    container.replaceChildren();

    const table = document.createElement("table");

    const head = table.createTHead().insertRow();

    for (const title of [
        "Financial year",
        "Revenue",
        "Profit / Loss",
        "Source filing"
    ]) {
        const cell = document.createElement("th");
        cell.scope = "col";
        cell.textContent = title;
        head.append(cell);
    }

    const body = table.createTBody();

    for (const row of series) {
        const tr = body.insertRow();

        for (const value of [
            row.year,
            formatINR(row.revenue),
            formatINR(row.profit),
            row.filingId ?? "Unavailable"
        ]) {
            tr.insertCell().textContent = value;
        }
    }

    container.append(table);
}