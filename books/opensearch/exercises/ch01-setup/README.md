# Chapter 01 Exercise: Local OpenSearch Setup & Health Check

Verify that your local OpenSearch single-node cluster and OpenSearch Dashboards are running properly.

## 1. Start the Local Stack

From `books/opensearch/`:

```bash
mkdir -p opensearch-data
docker compose up -d
```

Wait 10–15 seconds for the JVM to boot.

## 2. Run the Verification Requests

### Option A: VS Code REST Client

Open [`cluster-health.http`](./cluster-health.http) in VS Code with the **REST Client** extension installed and click **Send Request** above each endpoint.

### Option B: `curl`

```bash
# Root cluster info
curl -s http://localhost:9200/

# Cluster health (pretty-printed)
curl -s "http://localhost:9200/_cluster/health?pretty"

# Nodes table
curl -s "http://localhost:9200/_cat/nodes?v"
```

## 3. Expected Output

- `GET /` returns JSON containing `"cluster_name": "tech-books-lab-cluster"` and `"version"`.
- `GET /_cluster/health?pretty` reports `"status": "green"` (with 0 indices) or `"yellow"` (if an index with replicas is created on 1 node) and `"number_of_nodes": 1`.
- OpenSearch Dashboards is reachable at `http://localhost:5601`.
