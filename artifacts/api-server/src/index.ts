import app from "./app";
import { logger } from "./lib/logger";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

// SERVICE_NAME identifies which logical microservice role this container plays
// in the AKS topology (api-gateway, customer-service, claim-search-service, ...).
// All roles run from the same image; path-based routing + independent Deployments
// make them independently scalable. Defaults to "api-gateway" for local/dev.
const serviceName = process.env["SERVICE_NAME"] ?? "api-gateway";

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port, serviceName }, "Server listening");
});
