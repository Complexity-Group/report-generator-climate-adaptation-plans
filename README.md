# Climate Adaptation Report Generator

**Live page:** https://complexity-group.github.io/report-generator-climate-adaptation-plans/

Creates a PDF report on how other places plan to adapt to climate change, for any combination of ecosystems, landscapes, sectors and topics. It is for people whose place has no adaptation plan yet, and for anyone who wants to learn from places facing similar conditions.

## Report sections
Every report has the same layout:

1. **Summary:** The main findings for your selection, on one page.
2. **What this report covers:** What you chose and how plans were matched.
3. **Climate impacts:** What the plans say is happening or expected, and the most common concerns.
4. **What others are planning:** Planned measures for each of your choices, each with its place, plan and page.
5. **Approaches compared:** The same measures sorted by how they work, from warnings to working with nature.
6. **What these plans have in common:** Sectors, topics, landscapes and ecosystems across the matching plans.
7. **Places to learn from:** The ten plans closest to your selection.
8. **Questions for your own plan:** Prompts for local discussion, one for each of your choices.
9. **Steps to get started:** A five-step order of work.
10. **Limits of this report:** What it can and cannot tell you.
11. **Plans in this report:** The matching plans, with links.
12. **About this report:** Source, citation and license.

## How it works
1. The page reads the plans and their tags from the "Worldwide Database of Climate Action Plans" Google Sheet.
2. A plan matches when it has at least one chosen tag in every group the visitor used. Plans with the most shared tags come first.
3. The report combines the climate impacts and planned measures summarized from the matching plans, groups them by the visitor's choices, and compares approaches across plans.
4. The PDF is made in the visitor's browser. Nothing is sent to a server.

## Files

| File | Contents |
|---|---|
| `index.html`, `app.js`, `styles.css` | The page |
| `report.js` | The report template: matching, sections, questions, steps and layout |
| `data/plan_notes.csv` | Saved copy of the impacts and measures |
| `data/climate_action_plans.csv` | Saved copy of the plans and tags |
| `vendor/pdfmake.min.js` | [pdfmake](https://pdfmake.github.io/docs/) 0.2.20, which makes the PDF (MIT license, see `vendor/pdfmake-LICENSE.txt`) |
| `vendor/*.ttf` | The Newsreader and Manrope typefaces ([SIL Open Font License 1.1](https://openfontlicense.org)) |
| `CITATION.cff` | Citation details |
| `LICENSE` | GNU General Public License v3.0 |

## Updating
- **New plan:** add it to the `Database` tab of the Google Sheet. It counts in reports right away.
- **Impacts and measures for a plan:** add one row each to the `Summaries` tab. The `PDF Link` must be exactly the same as in the `Database` tab.
- **Replaced PDF:** when a plan's link changes, its old statements stop appearing. Add new rows for the new document.

| Column | What to enter |
|---|---|
| `Plan Name` | For reference only |
| `PDF Link` | The plan's link, exactly as in the `Database` tab |
| `Page` | Page number in the PDF |
| `Kind` | `Impact` or `Measure` |
| `Tags` | Tags from the database, separated by commas |
| `Summary` | One plain sentence |

If the sheet cannot be read, the page uses the saved copies in `data/`.

## How to cite

> Complexity Group. (2026). *Climate Adaptation Report Generator* [Web application]. https://complexity-group.github.io/report-generator-climate-adaptation-plans/

## Research methods disclosure

During the preparation of this page, Complexity Group used Claude (Claude Opus 5.6, Anthropic) on December 26, 2026 to assist with designing the page and report layout, writing the HTML, CSS and JavaScript code, selecting passages from the plans, summarizing and translating them into the impact and measure statements shown in the reports, and drafting the explanatory text and questions. After using this tool, the author reviewed, edited, and validated all code and outputs and takes full responsibility for the final product.

## License

GNU General Public License v3.0 only (SPDX: `GPL-3.0-only`). See `LICENSE`. The license does not cover the plans, which remain under their publishers' terms, or the files in `vendor/`, which have their own licenses.
