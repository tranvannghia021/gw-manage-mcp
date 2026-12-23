import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { pool } from "../src/db.ts";
import { DbOAuthProvider } from "../src/manager.ts";

mock.method(pool, "query", async () => ({ rows: [] }));

const provider = () =>
  new DbOAuthProvider("x", { clientInformation: { client_id: "c" }, tokens: { access_token: "a" }, codeVerifier: "v" }, "http://127.0.0.1/cb");

test("a rejected grant drops only the tokens, so the next attempt asks for login again", async () => {
  const p = provider();
  await p.invalidateCredentials("tokens");
  assert.equal(p.tokens(), undefined);
  assert.ok(p.clientInformation());
});

test("a rejected client drops everything", async () => {
  const p = provider();
  await p.invalidateCredentials("all");
  assert.equal(p.tokens(), undefined);
  assert.equal(p.clientInformation(), undefined);
  assert.throws(() => p.codeVerifier());
});
