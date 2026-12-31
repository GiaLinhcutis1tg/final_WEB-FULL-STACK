import { afterAll, beforeAll, describe, expect, it } from "vitest";
import express from "express";
import { createServer, type Server } from "node:http";
import { teacherApi } from "./teacher-api";

let server: Server;
let baseUrl = "";
let originalMongoUri: string | undefined;

beforeAll(async () => {
  originalMongoUri = process.env.MONGODB_URI;
  delete process.env.MONGODB_URI;
  const app = express();
  app.use(express.json());
  app.use(teacherApi);
  server = createServer(app);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server did not open a TCP port");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  if (originalMongoUri !== undefined) process.env.MONGODB_URI = originalMongoUri;
  await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

describe("teacher management REST API", () => {
  it("returns a clear service-unavailable response when MongoDB is not configured", async () => {
    const response = await fetch(`${baseUrl}/teachers?page=1&limit=10`);
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ message: expect.stringContaining("MONGODB_URI") });
  });

  it("validates pagination before trying to connect to MongoDB", async () => {
    const response = await fetch(`${baseUrl}/teachers?page=0&limit=10`);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ message: expect.stringContaining("page") });
  });
});
