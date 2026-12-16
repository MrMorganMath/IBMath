# IB Math AI SL website

Static site for GitHub Pages. `docs/` is the published folder (GitHub Pages: main branch, /docs).

- `tools/build.py LESSONS_DIR docs` copies lesson files (named `N.M Title - Slides.pptx`, `- Worksheet.pdf`, `- Worksheet.docx`) into `docs/files/` and writes `docs/data/lessons.json`.
- `docs/data/chapters.json`: the 13 textbook chapters and IB topic colours.
- `docs/data/resources.json`: quizzes and revision (each with `chapter`, `title`, `url`), IA and additional resources (`title`, `url`), topicReview (`topic`: geo|stat|fn|num|calc, `title`, `url`), usefulLinks (`title`, `note`, `url`: external sites shown on the Useful Links page).
- "Taught in the last 2 weeks" reads a Google Sheet published as CSV (link in `docs/config.js`), or `docs/data/taught.csv` if none is set.
  Columns: Lesson, Title, Grade 11 taught, Grade 11 date, Grade 12 taught, Grade 12 date. Dates as YYYY-MM-DD or DD/MM/YYYY.
