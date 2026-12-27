# Climate Adaptation Report Generator

**Live page:** https://complexity-group.github.io/report-generator-climate-adaptation-plans/

Creates a PDF report on how other places plan to adapt to climate change, for any combination of ecosystems, human landscapes, sectors, and challenges and responses. It is for people whose place has no adaptation plan yet, and for anyone who wants to learn from places facing similar conditions.

## Report sections
Reports share one order. Parts 4 to 8 follow a climate action plan: each section says what it is for, what existing plans include, and gives examples with page numbers.

1. **Summary:** The main findings for your selection.
2. **What this report covers:** What you chose and how plans were matched.
3. **How your choices connect:** Only with two or more choices: which topics they share, and which belong to one of them.
4. **Setting the scene:** Local circumstances, laws, and how plans are put together.
5. **Climate risks:** Past and projected climate, impacts, and loss and damage.
6. **Adaptation:** Goals, then a section for each topic that matters for your choices, such as water, wildfire or health.
7. **Cutting emissions:** Targets and measures, with topics such as energy, transport or waste where they apply.
8. **Making it happen:** Equity, actions, costs, skills, coordination and monitoring.
9. **More measures from the matching plans:** Planned measures for each choice, each with its place, plan and page.
10. **Approaches compared:** The measures sorted by how they work, from warnings to working with nature.
11. **Places to learn from:** The ten plans closest to your selection.
12. **Questions for your own plan:** Prompts for local discussion.
13. **Steps to get started:** A five-step order of work.
14. **Limits, plans and sources:** What the report can and cannot tell you, the matching plans with links, and how to cite it.

**One category:** the report uses that category's own list of sections. "How your choices connect" is left out.

**Several categories:** the lists are merged. A section that several categories share appears once, with what is particular to each choice listed under it. Topics that serve several choices come first. Examples take turns between the choices, and plans that match the whole selection are used first. An example from any other plan is labeled.

## How it works
1. The page reads the plans, their categories, the plan sections and the statements from the "Worldwide Database of Climate Action Plans" Google Sheet.
2. A plan matches when it has at least one chosen tag in every group the visitor used. Plans with the most shared tags come first.
3. The report merges the plan sections of the chosen categories, picks examples for them, adds other climate impacts and planned measures from the matching plans, and compares approaches.
4. The PDF is made in the visitor's browser. Nothing is sent to a server.

## Files

| File | Contents |
|---|---|
| `index.html`, `app.js` | The page |
| `report.js` | The report template: matching, merging sections, examples, questions, steps and layout |
| `data/plan_notes.csv` | Saved copy of the impacts and measures |
| `data/plan_sections.csv` | Saved copy of the plan sections of each category |
| `data/climate_action_plans.csv` | Saved copy of the plans and tags |
| `vendor/pdfmake.min.js` | [pdfmake](https://pdfmake.github.io/docs/) 0.2.20, which makes the PDF (MIT license, see `vendor/pdfmake-LICENSE.txt`) |
| `vendor/*.ttf` | The typefaces of the PDF reports: Newsreader, and Manrope for the small headings (both [SIL Open Font License 1.1](https://openfontlicense.org)) |
| `styles.css` | Page design. Embeds the Newsreader typeface, and Manrope for the small capital headings and labels (both [SIL Open Font License 1.1](https://openfontlicense.org)) |
| `CITATION.cff` | Citation details |
| `LICENSE` | GNU General Public License v3.0 |

## Updating
- **New plan:** add it to the `Database` tab of the Google Sheet. It counts in reports right away.
- **Impacts and measures for a plan:** add one row each to the `Summaries` tab. The `PDF Link` must be exactly the same as in the `Database` tab.
- **Plan sections:** edit the `Ecosystems`, `Human Landscapes`, `Sectors`, and `Challenges and Responses` tabs. In the examples column, keep one example per line in the form `• Text (Place, p. 12)`, and put its PDF link on the same line of the last column. New plans do not change these tabs by themselves.
- **Replaced PDF:** when a plan's link changes, its old statements stop appearing. Add new rows for the new document.

| Column | What to enter |
|---|---|
| `Plan Name` | For reference only |
| `PDF Link` | The plan's link, exactly as in the `Database` tab |
| `Page` | Page number in the PDF |
| `Kind` | `Impact` or `Measure` |
| `Tags` | Tags from the database, separated by commas |
| `Summary` | One plain sentence |

When you change `app.js`, `report.js` or `styles.css`, also change the `?v=` value after their names in `index.html`, so browsers load the new files together.

If the sheet cannot be read, the page uses the saved copies in `data/`.

## How to cite

A report, using the title on its cover. Replace the parts in brackets with your choices and the date on the cover:

> Complexity Group. (2026). *How others plan to adapt: [your choices]* [Report created on [date]]. Climate Adaptation Report Generator. https://complexity-group.github.io/report-generator-climate-adaptation-plans/

For example:

> Complexity Group. (2026). *How others plan to adapt: Marine, Coastal and Tourism* [Report created on December 26, 2026]. Climate Adaptation Report Generator. https://complexity-group.github.io/report-generator-climate-adaptation-plans/

The report generator itself:

> Complexity Group. (2026). *Climate Adaptation Report Generator* [Web application]. https://complexity-group.github.io/report-generator-climate-adaptation-plans/

## Research methods disclosure

During the preparation of this page, Complexity Group used Claude (Claude Opus 5.6, Anthropic) to assist with designing the page and report layout, writing the HTML, CSS and JavaScript code, identifying the sections of the plans and describing them, selecting passages from the plans, summarizing and translating them into the examples, impacts and measures shown in the reports, and drafting the explanatory text and questions. After using this tool, Complexity Group reviewed, edited, and validated all code and outputs and takes full responsibility for the final product.

## License

GNU General Public License v3.0 only (SPDX: `GPL-3.0-only`). See `LICENSE`. The license does not cover the plans, which remain under their publishers' terms, or the files in `vendor/`, which have their own licenses.
