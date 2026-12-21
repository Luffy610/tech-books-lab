# tech-books-lab

Interactive HTML chapter summaries and hands-on coding exercises from technical books.

## Live Site

- **GitHub Pages:** https://luffy610.github.io/tech-books-lab/

All HTML pages use relative asset and navigation links so the site works identically when opened locally or hosted under a GitHub Pages repository subpath (`/tech-books-lab/`).

## Repository Structure

```text
tech-books-lab/
├── index.html                        # Root bookshelf landing page
├── README.md
├── .gitignore
├── assets/
│   ├── css/
│   │   ├── theme.css                 # Shared responsive light/dark styling
│   │   └── diagrams.css              # Interactive 2D/3D diagram theater styling
│   └── js/
│       ├── main.js                   # Theme toggle, breadcrumbs, copy & quiz helpers
│       ├── diagrams.js               # Zero-dependency 3D orbit canvas & SVG animation engine
│       ├── ch01-diagrams.js          # Chapter 1 animated 2D/3D diagrams
│       ├── ch02-diagrams.js          # Chapter 2 animated 2D/3D diagrams
│       └── ch03-diagrams.js          # Chapter 3 animated 2D/3D diagrams
├── scripts/
│   ├── new-book.sh                   # Scaffold a new book folder
│   └── new-chapter.sh                # Scaffold a chapter summary, exercise, and quiz
└── books/
    └── opensearch/
        ├── README.md
        ├── docker-compose.yml
        ├── summaries/
        │   ├── index.html
        │   ├── ch02-installing-and-configuring.html
        │   └── ch03-deployment-options.html
        └── exercises/
            └── ch01-setup/
                ├── README.md
                └── cluster-health.http
```

## Reading Tracker

| Book | Status | Summaries | Labs / Exercises |
| :--- | :--- | :--- | :--- |
| **OpenSearch** | In Progress | [Table of Contents](./books/opensearch/summaries/index.html) | [books/opensearch/](./books/opensearch/README.md) |

## Adding Books & Chapters

Use the helper scripts in `scripts/` (run from bash / Git Bash / WSL):

```bash
# 1. Create a new book workspace
./scripts/new-book.sh designing-data-intensive-apps "Designing Data-Intensive Applications"

# 2. Add a zero-padded chapter summary, exercise folder, and quiz
./scripts/new-chapter.sh opensearch 2 architecture "Cluster Architecture & Shards"
```

After running `new-book.sh`, add a matching card inside `index.html` (between `<!-- BOOK-GRID-START -->` and `<!-- BOOK-GRID-END -->`) to feature the new book on the bookshelf.
