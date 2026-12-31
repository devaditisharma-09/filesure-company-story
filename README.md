# Company Story — FileSure Take-Home Project

A responsive company intelligence dashboard that transforms raw company filings into a clear, understandable business story.

Built as part of the FileSure internship selection process, the application helps business owners, chartered accountants and lawyers understand a company's financial performance, corporate developments and data-quality concerns without manually reviewing every filing.

## Live Demo

[View Live Application](https://devaditisharma-09.github.io/filesure-company-story/)

## Features

- Company overview with key financial indicators.
- Dynamically generated business and financial summary.
- Interactive revenue, profit and loss chart.
- Financial data table with missing-year handling.
- Chronological company timeline with event filters.
- Data-quality report with explanations, handling decisions and source filing references.
- Searchable original filing explorer.
- JSON upload and reset functionality.
- Responsive desktop and mobile layouts.

## Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Semantic application structure |
| CSS3 | Responsive layout and visual styling |
| JavaScript (ES Modules) | Validation, processing, calculations and UI rendering |
| Chart.js (CDN) | Interactive financial visualization |
| GitHub Pages | Static application hosting |

The application is frontend-only and does not require a backend, database, package manager or build process.

## System Architecture

The application separates data processing from presentation.

```text
Original JSON / Uploaded JSON
              |
              v
        Data Validation
              |
              v
       Data Normalization
              |
              v
        Filing Processing
              |
              v
       Business Services
              |
              v
       Dashboard Components
```

- **Validation:** Checks dataset structure and individual filing records.
- **Normalization:** Converts supported dates and monetary units into consistent formats.
- **Processing:** Handles duplicate filings, revised accounts and data-quality issues.
- **Services:** Generate financial summaries, company insights and timeline events.
- **UI:** Renders the processed information through modular dashboard components.

## Data Quality and Handling Decisions

The supplied dataset contains several inconsistencies. The application identifies these issues without modifying the original source data.

| Issue | Handling |
|---|---|
| Duplicate filing records | Excluded from processed calculations while retaining original records |
| Conflicting duplicate records | Excluded safely rather than selecting an arbitrary value |
| Revised financial accounts | Selected the applicable revised account for financial calculations |
| Mixed monetary units | Normalized rupees, lakhs and crores into INR |
| Mixed date formats | Normalized supported dates before chronological processing |
| Missing financial year | Displayed as unavailable instead of zero |
| Unusual revenue changes | Preserved reported values and generated verification warnings |
| Inconsistent loan chronology | Flagged the inconsistency without assuming a confirmed loan status |

Revenue warnings are associated with the affected financial year while preserving the source references used for comparison.

## Original Dataset Results

| Metric | Result |
|---|---|
| Company | Tarangini Packaging Private Limited |
| Original filings | 19 |
| Unique usable filings | 18 |
| Reported financial years | 8 |
| Profitable years | 6 |
| Loss-making years | 2 |
| Latest reported revenue | ₹11.25 Cr |
| Latest reported profit | ₹1.02 Cr |
| Latest profit margin | 9.10% |
| Data-quality findings | 8 |
| Warnings | 6 |
| Processing notes | 2 |

The company and financial figures in the supplied dataset are fictional.

## Running Locally

1. Clone or download this repository.
2. Open the project folder in Visual Studio Code.
3. Open `index.html` using the Live Server extension.
4. The original dataset loads automatically.

No npm installation or build commands are required.

## Testing

The application includes browser-based automated tests covering validation, normalization, financial calculations, filing processing and regression scenarios.

**Automated test results:**

- Total tests: 37
- Passed: 37
- Failed: 0

To run the automated tests, open `tests/index.html` using Live Server.

Additional manual checks were completed for:

- Empty datasets.
- Malformed JSON.
- Incorrect dataset structures.
- Large datasets.
- Mobile responsiveness.

## Design Decisions

- Vanilla JavaScript was selected to keep the application lightweight and maintainable.
- ES modules separate business logic from presentation.
- Chart.js provides interactive financial visualization without requiring a frontend framework.
- Expandable timeline and data-quality sections reduce unnecessary scrolling.
- Original filings remain accessible for transparency and traceability.
- Missing or suspicious financial values are not replaced with estimated figures.

## AI-Assisted Development

AI was used throughout development for requirement analysis, architecture discussions, implementation guidance, debugging and testing.

The implementation was reviewed iteratively. Identified issues included incorrect revenue-warning associations and misleading chart legend colors. These were corrected while preserving the original data and existing functionality.

Original AI conversation exports are included in the `ai-chats/` directory.

## Limitations

- The application depends on the supported filing JSON structure.
- Data-quality warnings identify potential inconsistencies but do not establish that reported figures are incorrect.
- The application does not independently verify financial filings against external regulatory sources.
- Interactive charts require access to the Chart.js CDN.

## Author

Nitesh Kumar

Developed for the FileSure internship selection process.