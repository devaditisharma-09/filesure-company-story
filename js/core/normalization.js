export function normalizeDate(value) {
    if (typeof value !== "string") {
        return null;
    }

    let isoDate;

    const isoPattern = /^\d{4}-\d{2}-\d{2}$/;
    const indianPattern = /^\d{2}\/\d{2}\/\d{4}$/;

    if (isoPattern.test(value)) {
        isoDate = value;
    } else if (indianPattern.test(value)) {
        const [day, month, year] = value.split("/");
        isoDate = `${year}-${month}-${day}`;
    } else {
        return null;
    }

    const date = new Date(`${isoDate}T00:00:00Z`);

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== isoDate
    ) {
        return null;
    }

    return isoDate;
}

const UNIT_MULTIPLIERS = Object.freeze({
    rupees: 1,
    lakhs: 100000,
    crores: 10000000
});

export function normalizeAmount(amount, unit) {
    if (!Number.isFinite(amount) || typeof unit !== "string") {
        return null;
    }

    const multiplier =
        UNIT_MULTIPLIERS[unit.trim().toLowerCase()];

    if (!Number.isFinite(multiplier)) {
        return null;
    }

    const normalized = amount * multiplier;

    if (
        !Number.isFinite(normalized) ||
        Math.abs(normalized) > Number.MAX_SAFE_INTEGER / 100
    ) {
        return null;
    }

    return Math.round(normalized * 100) / 100;
}

export function normalizeFiling(filing) {
    const normalized = {
        ...filing,
        id: filing.id.trim(),
        form: filing.form.trim().toLowerCase(),
        filed: normalizeDate(filing.filed)
    };

    if (normalized.form === "accounts") {
        normalized.revenue_inr = normalizeAmount(
            filing.revenue,
            filing.unit
        );

        normalized.profit_inr = normalizeAmount(
            filing.profit,
            filing.unit
        );
    }

    return normalized;
}