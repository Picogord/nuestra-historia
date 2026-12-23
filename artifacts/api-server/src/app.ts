import express, { type Express } from "express";
import path from "node:path";
import { existsSync } from "node:fs";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.set("trust proxy", 1);
app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use("/api", (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

app.use("/api", router);

// Serve the compiled React application from the same origin as the API.
// This keeps authentication cookies same-site and avoids a second hosting service.
const frontendDirectory = path.resolve(
  process.cwd(),
  "artifacts/nuestra-historia/dist/public",
);
const frontendEntry = path.join(frontendDirectory, "index.html");
if (existsSync(frontendEntry)) {
  app.use(express.static(frontendDirectory, { index: false, maxAge: "1h" }));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path === "/api" || req.path.startsWith("/api/")) {
      next();
      return;
    }
    res.sendFile(frontendEntry, (error) => {
      if (error) next(error);
    });
  });
}

export default app;
