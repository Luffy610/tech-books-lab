# OpenSearch — Study Notes & Local Lab

Hands-on chapter summaries, interactive quizzes, and REST API exercises for learning OpenSearch.

## Chapter Progress

| Chapter | Title | Status | Summary | Exercise | Quiz |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 01 | Overview of OpenSearch (3D Deck &amp; 10-Q Quiz) | Done | [summaries/index.html](./summaries/index.html) | [ch01-setup](./exercises/ch01-setup/README.md) | Built into [summaries/index.html](./summaries/index.html) |
| 02 | Installing and Configuring OpenSearch (3D Deck, Diagrams &amp; 10-Q Quiz) | Done | [ch02-installing-and-configuring.html](./summaries/ch02-installing-and-configuring.html) | [ch01-setup](./exercises/ch01-setup/README.md) | Built into [ch02-installing-and-configuring.html](./summaries/ch02-installing-and-configuring.html) |
| 03 | Deployment Options: Amazon OpenSearch Service &amp; Serverless (3D Deck, Diagrams &amp; 10-Q Quiz) | Done | [ch03-deployment-options.html](./summaries/ch03-deployment-options.html) | Interactive calculators &amp; 3D labs | Built into [ch03-deployment-options.html](./summaries/ch03-deployment-options.html) |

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
