#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 4 ]]; then
  echo "Usage: $0 <book-slug> <chapter-number> <chapter-slug> \"<Chapter Title>\""
  echo "Example: $0 opensearch 2 architecture \"Cluster Architecture & Shards\""
  exit 1
fi

BOOK_SLUG="$1"
CHAPTER_NUM_RAW="$2"
CHAPTER_SLUG="$3"
CHAPTER_TITLE="$4"

if [[ ! "$BOOK_SLUG" =~ ^[a-z0-9-]+$ ]]; then
  echo "Error: <book-slug> must contain only lowercase letters, numbers, and hyphens."
  exit 1
fi

if [[ ! "$CHAPTER_NUM_RAW" =~ ^[0-9]+$ ]]; then
  echo "Error: <chapter-number> must be a positive integer."
  exit 1
fi

if [[ ! "$CHAPTER_SLUG" =~ ^[a-z0-9-]+$ ]]; then
  echo "Error: <chapter-slug> must contain only lowercase letters, numbers, and hyphens."
  exit 1
fi

CHAPTER_NUM=$((10#$CHAPTER_NUM_RAW))
if [[ "$CHAPTER_NUM" -lt 1 ]]; then
  echo "Error: <chapter-number> must be >= 1."
  exit 1
fi

PAD_NUM="$(printf "%02d" "$CHAPTER_NUM")"
CH_PREFIX="ch${PAD_NUM}"
CH_FULL_SLUG="${CH_PREFIX}-${CHAPTER_SLUG}"

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BOOK_DIR="${REPO_ROOT}/books/${BOOK_SLUG}"

if [[ ! -d "$BOOK_DIR" ]]; then
  echo "Error: Book '${BOOK_SLUG}' not found at ${BOOK_DIR}. Run scripts/new-book.sh first."
  exit 1
fi

SUMMARY_FILE="${BOOK_DIR}/summaries/${CH_FULL_SLUG}.html"
EXERCISE_DIR="${BOOK_DIR}/exercises/${CH_FULL_SLUG}"
EXERCISE_README="${EXERCISE_DIR}/README.md"
QUIZ_FILE="${BOOK_DIR}/quizzes/${CH_PREFIX}-quiz.html"

if [[ -e "$SUMMARY_FILE" || -e "$EXERCISE_DIR" || -e "$QUIZ_FILE" ]]; then
  echo "Error: One or more targets for ${CH_FULL_SLUG} already exist."
  exit 1
fi

mkdir -p "${BOOK_DIR}/summaries" "${EXERCISE_DIR}" "${BOOK_DIR}/quizzes"

PREV_LINK="./index.html"
PREV_CLASS="btn btn-secondary is-disabled"
PREV_ATTR='aria-disabled="true"'
if [[ "$CHAPTER_NUM" -gt 1 ]]; then
  PREV_PAD="$(printf "%02d" "$((CHAPTER_NUM - 1))")"
  PREV_MATCH="$(find "${BOOK_DIR}/summaries" -maxdepth 1 -type f -name "ch${PREV_PAD}-*.html" | head -n 1 || true)"
  if [[ -n "$PREV_MATCH" ]]; then
    PREV_LINK="./$(basename "$PREV_MATCH")"
    PREV_CLASS="btn btn-secondary"
    PREV_ATTR=""
  fi
fi

cat > "$SUMMARY_FILE" <<EOF
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Chapter ${PAD_NUM}: ${CHAPTER_TITLE} — tech-books-lab</title>
  <link rel="stylesheet" href="../../../assets/css/theme.css" />
  <script defer src="../../../assets/js/main.js"></script>
</head>
<body class="study-all">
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
      <a href="./index.html">${BOOK_SLUG}</a>
      <span class="breadcrumb-sep">/</span>
      <span class="breadcrumb-current">Ch ${PAD_NUM}: ${CHAPTER_TITLE}</span>
    </nav>

    <header class="page-header">
      <span class="eyebrow">Chapter ${PAD_NUM}</span>
      <h1>${CHAPTER_TITLE}</h1>
      <p class="page-subtitle">
        Chapter summary, architecture notes, commands, and key takeaways.
      </p>
    </header>

    <section class="content-section" id="key-concepts">
      <h2>1. Key Concepts</h2>
      <ul>
        <li><strong>Concept 1:</strong> Summarize the primary concept from Chapter ${PAD_NUM}.</li>
        <li><strong>Concept 2:</strong> Add definitions, trade-offs, and mental models.</li>
      </ul>
    </section>

    <section class="content-section" id="visual-playground">
      <h2>2. Architecture &amp; Visual Playground</h2>
      <div class="playground-container">
        <strong>Interactive / Diagram Container</strong>
        <p>Add an SVG diagram, component flow, or interactive playground widget here.</p>
      </div>
    </section>

    <section class="content-section" id="commands-snippets">
      <h2>3. Commands &amp; Snippets</h2>
      <div class="code-block">
        <div class="code-header">
          <span>bash</span>
          <button class="copy-btn" type="button">Copy</button>
        </div>
        <pre><code># Add chapter commands or API requests here</code></pre>
      </div>
      <p>
        Lab links:
        <a href="../exercises/${CH_FULL_SLUG}/README.md">Exercise Guide</a> &middot;
        <a href="../quizzes/${CH_PREFIX}-quiz.html">Take Ch ${PAD_NUM} Quiz</a>
      </p>
    </section>

    <section class="content-section" id="takeaways">
      <h2>4. Takeaways</h2>
      <ol>
        <li>First key takeaway from ${CHAPTER_TITLE}.</li>
        <li>Second key takeaway from ${CHAPTER_TITLE}.</li>
      </ol>
    </section>

    <nav class="chapter-nav" aria-label="Chapter navigation">
      <a class="${PREV_CLASS}" ${PREV_ATTR} href="${PREV_LINK}">&larr; Previous Chapter</a>
      <a class="btn btn-secondary" href="./index.html">Table of Contents</a>
      <a class="btn btn-primary" href="../quizzes/${CH_PREFIX}-quiz.html">Chapter ${PAD_NUM} Quiz &rarr;</a>
    </nav>
  </main>

  <footer class="site-footer">
    <span>${BOOK_SLUG} &middot; Chapter ${PAD_NUM}</span>
    <a href="../../../index.html">Bookshelf</a>
  </footer>
</body>
</html>
EOF

cat > "$EXERCISE_README" <<EOF
# Chapter ${PAD_NUM} Exercise: ${CHAPTER_TITLE}

Hands-on lab notes and runnable verification steps for **Chapter ${PAD_NUM}: ${CHAPTER_TITLE}**.

## Prerequisites

- Ensure your local lab environment is running (see the book root \`README.md\`).

## Steps

1. Add your commands, scripts, or \`.http\` requests in this directory.
2. Document expected output and observations below.
EOF

cat > "$QUIZ_FILE" <<EOF
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Chapter ${PAD_NUM} Quiz: ${CHAPTER_TITLE} — tech-books-lab</title>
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
      <a href="../summaries/index.html">${BOOK_SLUG}</a>
      <span class="breadcrumb-sep">/</span>
      <a href="../summaries/${CH_FULL_SLUG}.html">Ch ${PAD_NUM}</a>
      <span class="breadcrumb-sep">/</span>
      <span class="breadcrumb-current">Quiz</span>
    </nav>

    <header class="page-header">
      <span class="eyebrow">Self-Check Quiz</span>
      <h1>Chapter ${PAD_NUM}: ${CHAPTER_TITLE}</h1>
      <p class="page-subtitle">Self-check questions for Chapter ${PAD_NUM}.</p>
    </header>

    <section data-quiz>
      <div class="quiz-scorebar">
        <strong id="quiz-score">Score: 0 / 1 (0 answered)</strong>
        <button id="quiz-reset" class="btn btn-secondary" type="button">Reset Quiz</button>
      </div>

      <article
        class="quiz-question"
        data-correct="0"
        data-explanation="Replace this placeholder with an explanation of the correct answer."
      >
        <h3>1. Sample question for ${CHAPTER_TITLE}?</h3>
        <div class="quiz-options">
          <button class="quiz-option" type="button">A. Option A (placeholder correct)</button>
          <button class="quiz-option" type="button">B. Option B</button>
          <button class="quiz-option" type="button">C. Option C</button>
          <button class="quiz-option" type="button">D. Option D</button>
        </div>
        <div class="quiz-feedback" role="status"></div>
      </article>
    </section>

    <nav class="chapter-nav" aria-label="Quiz navigation">
      <a class="btn btn-secondary" href="../summaries/${CH_FULL_SLUG}.html">&larr; Back to Chapter ${PAD_NUM} Summary</a>
      <a class="btn btn-secondary" href="../summaries/index.html">Table of Contents</a>
    </nav>
  </main>

  <footer class="site-footer">
    <span>${BOOK_SLUG} &middot; Chapter ${PAD_NUM} Quiz</span>
    <a href="../../../index.html">Bookshelf</a>
  </footer>
</body>
</html>
EOF

echo "Scaffolded Chapter ${PAD_NUM} (${CHAPTER_TITLE}):"
echo "  - Summary:  ${SUMMARY_FILE}"
echo "  - Exercise: ${EXERCISE_README}"
echo "  - Quiz:     ${QUIZ_FILE}"
echo "Remember to add a row for ${CH_FULL_SLUG}.html in books/${BOOK_SLUG}/summaries/index.html and books/${BOOK_SLUG}/README.md."
