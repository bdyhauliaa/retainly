import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { app } from "../../src/app";
import { pool } from "../../src/db/client";

test("R6: alur API, settings, dan recompute", async () => {
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));

  const port = (server.address() as { port: number }).port;
  const base = `http://127.0.0.1:${port}`;
  const email = `r6-${Date.now()}@retainly.local`;
  let token = "";

  const request = async (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (init.body && !(init.body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }
    return fetch(`${base}${url}`, { ...init, headers });
  };

  try {
    const health = await request("/api/health");
    assert.equal(health.status, 200);

    const invalidRegister = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        workspaceName: "",
        email: "bukan-email",
        password: "x",
      }),
    });
    const invalidRegisterBody: any = await invalidRegister.json();
    assert.equal(invalidRegister.status, 400);
    assert.ok(Array.isArray(invalidRegisterBody.details));

    const register = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        workspaceName: "R6 Audit",
        email,
        password: "retainly123",
      }),
    });
    const auth: any = await register.json();
    assert.equal(register.status, 201);
    token = auth.token;
    assert.ok(auth.workspace?.id);

    const wrongPassword = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: "password-salah" }),
    });
    assert.equal(wrongPassword.status, 401);
    const wrongPasswordBody: any = await wrongPassword.json();
    assert.equal(wrongPasswordBody.error, "Email atau password salah");

    const login = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.toUpperCase(),
        password: "retainly123",
      }),
    });
    assert.equal(login.status, 200);
    const loginBody: any = await login.json();
    assert.equal(loginBody.user.email, email);

    const malformed = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    assert.equal(malformed.status, 400);

    const invalidUuid = await request("/api/customers/not-a-uuid");
    assert.equal(invalidUuid.status, 400);

    const form = new FormData();
    form.append(
      "file",
      new Blob([fs.readFileSync(path.resolve("test", "fixtures", "integration.csv"))], {
        type: "text/csv",
      }),
      "integration.csv"
    );
    const upload = await request("/api/uploads", {
      method: "POST",
      body: form,
    });
    const uploadBody: any = await upload.json();
    assert.equal(upload.status, 201);
    assert.equal(uploadBody.validCount, 5);
    assert.equal(uploadBody.customers, 3);

    const beforeChurn = await request("/api/churn/summary");
    const beforeChurnBody: any = await beforeChurn.json();
    assert.equal(beforeChurn.status, 200);
    assert.deepEqual(beforeChurnBody.status, {
      active: 1,
      atRisk: 1,
      churn: 1,
      total: 3,
    });

    const settings = await request("/api/settings");
    const settingsBody: any = await settings.json();
    assert.equal(settings.status, 200);
    assert.equal(settingsBody.settings.churnMultiplier, 2);

    const patch = await request("/api/settings", {
      method: "PATCH",
      body: JSON.stringify({ churnMultiplier: 3, clvMargin: 0.5 }),
    });
    const patchBody: any = await patch.json();
    assert.equal(patch.status, 200);
    assert.equal(patchBody.recomputedCustomers, 3);

    const afterChurn = await request("/api/churn/summary");
    const afterChurnBody: any = await afterChurn.json();
    assert.equal(afterChurnBody.thresholdMultiplier, 3);
    assert.equal(afterChurnBody.status.churn, 0);
    assert.equal(afterChurnBody.status.atRisk, 2);

    const clv = await request("/api/clv");
    const clvBody: any = await clv.json();
    assert.equal(clv.status, 200);
    assert.equal(clvBody.assumptions.margin, 0.5);
    assert.equal(clvBody.assumptions.minObservationMonths, 3);

    const invalidSettings = await request("/api/settings", {
      method: "PATCH",
      body: JSON.stringify({ churnMultiplier: 0 }),
    });
    assert.equal(invalidSettings.status, 400);

    const invalidPageSize = await request(
      "/api/customers?page=1&pageSize=2.5"
    );
    assert.equal(invalidPageSize.status, 400);

    const invalidExport = await request(
      "/api/recommendations/export?segment=TidakAda"
    );
    assert.equal(invalidExport.status, 400);
  } finally {
    await pool.query("delete from users where email = $1", [email]);
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    await pool.end();
  }
});
