import { normalizeDate } from "./normalization.js";

const VALID_UNITS = new Set([
    "rupees",
    "lakhs",
    "crores"
]);

function isObject(value) {
    return (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
    );
}

function isNonEmptyString(value) {
    return (
        typeof value === "string" &&
        value.trim().length > 0
    );
}

function isNumber(value) {
    return Number.isFinite(value);
}

function isNonNegativeNumber(value) {
    return isNumber(value) && value >= 0;
}

function isNonNegativeInteger(value) {
    return Number.isSafeInteger(value) && value >= 0;
}

function isValidFinancialYear(value) {
    if (typeof value !== "string") {
        return false;
    }

    const match = /^(\d{4})-(\d{2})$/.exec(value);

    if (!match) {
        return false;
    }

    const startYear = Number(match[1]);
    const endYear = Number(match[2]);

    return (
        startYear > 0 &&
        startYear < 9999 &&
        (startYear + 1) % 100 === endYear
    );
}

export function validateDataset(data) {
    const result = {
        status: "valid",
        validFilings: [],
        invalidFilings: [],
        errors: [],
        warnings: []
    };

    // Dataset-level validation

    if (!isObject(data)) {
        result.status = "invalid";
        result.errors.push({
            field: "dataset",
            message: "Dataset must be a JSON object."
        });

        return result;
    }

    if (!isNonEmptyString(data.company)) {
        result.errors.push({
            field: "company",
            message: "Company name is required."
        });
    }

    if (!Array.isArray(data.filings)) {
        result.errors.push({
            field: "filings",
            message: "Filings must be an array."
        });
    }

    if (result.errors.length > 0) {
        result.status = "invalid";
        return result;
    }

    if (data.filings.length === 0) {
        result.status = "empty";
        return result;
    }

    // Individual filing validation

    data.filings.forEach((filing, index) => {
        const errors = [];
        const warnings = [];

        function addError(field, message) {
            errors.push({
                filingId: filing?.id ?? null,
                index,
                field,
                message
            });
        }

        function addWarning(field, message) {
            warnings.push({
                filingId: filing?.id ?? null,
                index,
                field,
                message
            });
        }

        if (!isObject(filing)) {
            addError("filing", "Filing must be an object.");
        } else {
            if (!isNonEmptyString(filing.id)) {
                addError("id", "Filing ID is required.");
            }

            if (!isNonEmptyString(filing.form)) {
                addError("form", "Form type is required.");
            }

            if (!normalizeDate(filing.filed)) {
                addError("filed", "Invalid filing date.");
            }

            validateFormFields(
                filing,
                addError,
                addWarning
            );
        }

        result.errors.push(...errors);
        result.warnings.push(...warnings);

        if (errors.length === 0) {
            result.validFilings.push(filing);
        } else {
            result.invalidFilings.push({
                index,
                filing,
                errors
            });
        }
    });

    if (result.invalidFilings.length > 0) {
        result.status = result.validFilings.length > 0
            ? "partial"
            : "invalid";
    }

    return result;
}

function validateFormFields(filing, addError, addWarning) {
    if (!isNonEmptyString(filing.form)) {
        return;
    }

    const form = filing.form.trim().toLowerCase();

    const requiresFinancialYear =
        form === "accounts" || form === "annual return";

    if (
        requiresFinancialYear ||
        filing.financial_year != null
    ) {
        if (!isValidFinancialYear(filing.financial_year)) {
            addError(
                "financial_year",
                "Invalid financial year."
            );
        }
    }

    switch (form) {
        case "accounts":
            if (
                typeof filing.unit !== "string" ||
                !VALID_UNITS.has(
                    filing.unit.trim().toLowerCase()
                )
            ) {
                addError("unit", "Unsupported monetary unit.");
            }

            if (!isNonNegativeNumber(filing.revenue)) {
                addError(
                    "revenue",
                    "Revenue must be a non-negative number."
                );
            }

            if (!isNumber(filing.profit)) {
                addError("profit", "Profit must be a number.");
            }

            break;

        case "annual return":
            if (!isNonNegativeInteger(filing.shareholders)) {
                addError(
                    "shareholders",
                    "Invalid shareholder count."
                );
            }
            break;

        case "incorporation":
            if (
                !Array.isArray(filing.directors) ||
                filing.directors.length === 0 ||
                !filing.directors.every(isNonEmptyString)
            ) {
                addError("directors", "Invalid directors list.");
            }

            if (!isNonNegativeNumber(filing.capital_inr)) {
                addError("capital_inr", "Invalid capital amount.");
            }
            break;

        case "share allotment":
            if (
                !Number.isSafeInteger(filing.shares) ||
                filing.shares <= 0
            ) {
                addError("shares", "Invalid number of shares.");
            }

            if (!isNonNegativeNumber(filing.raised_inr)) {
                addError("raised_inr", "Invalid raised amount.");
            }
            break;

        case "loan registered":
        case "loan repaid":
            if (!isNonEmptyString(filing.lender)) {
                addError("lender", "Lender name is required.");
            }

            if (
                !isNumber(filing.amount_inr) ||
                filing.amount_inr <= 0
            ) {
                addError("amount_inr", "Invalid loan amount.");
            }
            break;

        case "director joined":
        case "director left":
            if (!isNonEmptyString(filing.name)) {
                addError("name", "Director name is required.");
            }
            break;

        default:
            addWarning(
                "form",
                "Unrecognized form type. Filing retained."
            );
    }
}