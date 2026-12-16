#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "Usage: $0 <book-slug> \"<Book Title>\""
  echo "Example: $0 ddia \"Designing Data-Intensive Applications\""
  exit 1
fi

BOOK_SLUG="$1"
BOOK_TITLE="$2"

if [[ ! "$BOOK_SLUG" =~ ^[a-z0-9-]+$ ]]; then
  echo "Error: <book-slug> must contain only lowercase letters, numbers, and hyphens."
  exit 1
fi

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BOOK_DIR="${REPO_ROOT}/books/${BOOK_SLUG}"

if [[ -e "$BOOK_DIR" ]]; then
  echo "Error: Book directory already exists: ${BOOK_DIR}"
  exit 1
fi

mkdir -p "${BOOK_DIR}/summaries" "${BOOK_DIR}/exercises" "${BOOK_DIR}/quizzes"

cat > "${BOOK_DIR}/README.md" <<EOF
# ${BOOK_TITLE} — Study Notes & Labs

Chapter summaries, interactive self-check quizzes, and hands-on coding exercises for **${BOOK_TITLE}**.

## Chapter Progress

| Chapter | Title | Status | Summary | Exercise | Quiz |
| :---: | :--- | :--- | :--- | :--- | :--- |
| — | Add your first chapter with \`scripts/new-chapter.sh\` | Planned | — | — | — |
EOF

cat > "${BOOK_DIR}/summaries/index.html" <<EOF
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${BOOK_TITLE} — Chapter Summaries | tech-books-lab</title>
  <link rel="stylesheet" href="../../../assets/css/theme.css" />
  <script defer src="../../../assets/js/main.js"></script>
</head>
<body>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="../../../index.html">
        <span class="brand-mark">&gt;_</span>
        <span>tech-books-lab</span>
      </a>
      <div class="header-actions">
        <button id="theme-toggle" class="theme-toggle" type="button" aria-label="Toggle color theme">
          🌙 Dark mode
        </button>
      </div>
    </div>
  </header>

  <main class="container">
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="../../../index.html">Bookshelf</a>
      <span class="breadcrumb-sep">/</span>
      <span class="breadcrumb-current">${BOOK_TITLE}</span>
    </nav>

    <header class="page-header">
      <span class="eyebrow">Book Workspace</span>
      <h1>${BOOK_TITLE}</h1>
      <p class="page-subtitle">
        Chapter summaries, architecture notes, quizzes, and hands-on exercises.
      </p>
    </header>

    <section class="content-section">
      <h2>Table of Contents</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Chapter</th>
              <th>Topic</th>
              <th>Status</th>
              <th>Resources</th>
            </tr>
          </thead>
          <tbody>
            <!-- CHAPTER-ROWS-START -->
            <tr>
              <td colspan="4">No chapters scaffolded yet. Run <code>./scripts/new-chapter.sh ${BOOK_SLUG} 1 intro "Introduction"</code>.</td>
            </tr>
            <!-- CHAPTER-ROWS-END -->
          </tbody>
        </table>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <span>${BOOK_TITLE} &middot; tech-books-lab</span>
    <a href="../../../index.html">&larr; Back to Bookshelf</a>
  </footer>
</body>
</html>
EOF

echo "Scaffolded book '${BOOK_TITLE}' at: ${BOOK_DIR}"
echo "Next steps:"
echo "  1. Add Chapter 1: ./scripts/new-chapter.sh ${BOOK_SLUG} 1 introduction \"Introduction\""
echo "  2. Add a book card linking to ./books/${BOOK_SLUG}/summaries/index.html in index.html"
