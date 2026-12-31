import {
    formatFinancialYear
} from "../core/dataQuality.js";

export function formatINR(amount) {
    if (!Number.isFinite(amount)) {
        return "Not available";
    }

    const absolute = Math.abs(amount);

    let value;
    let suffix;

    if (absolute >= 10000000) {
        value = amount / 10000000;
        suffix = " Cr";
    } else if (absolute >= 100000) {
        value = amount / 100000;
        suffix = " L";
    } else {
        value = amount;
        suffix = "";
    }

    const formatted = new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 2
    }).format(Math.abs(value));

    return `${value < 0 ? "-" : ""}₹${formatted}${suffix}`;
}

export function buildFinancialSummary(accounts) {
    if (accounts.length === 0) {
        return {
            latest: null,
            revenue: null,
            profit: null,
            profitMargin: null,
            revenueGrowth: null,
            series: []
        };
    }

    const sorted = [...accounts].sort(
        (a, b) => a.financial_year.localeCompare(b.financial_year)
    );

    const latest = sorted.at(-1);
    const previous = sorted.at(-2);

    const latestYear = Number(
        latest.financial_year.slice(0, 4)
    );

    const firstYear = Number(
        sorted[0].financial_year.slice(0, 4)
    );

    const accountMap = new Map(
        sorted.map(account => [
            account.financial_year,
            account
        ])
    );

    const series = [];

    for (let year = firstYear; year <= latestYear; year++) {
        const financialYear = formatFinancialYear(year);
        const account = accountMap.get(financialYear);

        series.push({
            year: financialYear,
            revenue: account?.revenue_inr ?? null,
            profit: account?.profit_inr ?? null,
            filingId: account?.id ?? null
        });
    }

    const profitMargin = latest.revenue_inr > 0
        ? latest.profit_inr / latest.revenue_inr * 100
        : null;

    const consecutiveYears = previous &&
        latestYear -
        Number(previous.financial_year.slice(0, 4)) === 1;

    const revenueGrowth =
        consecutiveYears && previous.revenue_inr > 0
            ? (
                (latest.revenue_inr - previous.revenue_inr) /
                previous.revenue_inr
            ) * 100
            : null;

    return {
        latest,
        revenue: latest.revenue_inr,
        profit: latest.profit_inr,
        profitMargin,
        revenueGrowth,
        series
    };
}