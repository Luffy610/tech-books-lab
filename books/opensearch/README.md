# OpenSearch — Study Notes & Local Lab

Hands-on chapter summaries, interactive quizzes, and REST API exercises for learning OpenSearch.

## Chapter Progress

| Chapter | Title | Status | Summary | Exercise | Quiz |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 01 | Introduction to OpenSearch | In Progress | [ch01-introduction.html](./summaries/ch01-introduction.html) | [ch01-setup](./exercises/ch01-setup/README.md) | [ch01-quiz.html](./quizzes/ch01-quiz.html) |

## Local Docker Stack

The `docker-compose.yml` in this directory launches a lightweight single-node OpenSearch cluster and OpenSearch Dashboards with the security plugin disabled for frictionless local experimentation.

### Start the stack

```bash
cd books/opensearch
mkdir -p opensearch-data
docker compose up -d
```

### Verify endpoints

- **OpenSearch REST API:** `http://localhost:9200`
- **OpenSearch Dashboards:** `http://localhost:5601`

Quick health check:

```bash
curl -s http://localhost:9200/_cluster/health?pretty
```

### View logs & stop the stack

```bash
# Follow container logs
docker compose logs -f

# Stop containers (preserves ./opensearch-data)
docker compose down
```
