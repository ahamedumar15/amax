import { sql } from "drizzle-orm";
import { expect, test } from "@playwright/test";
import { contextForViewer, installAuthorizer, setGrants, viewerForUser } from "@amax/auth";
import { configureRuntime } from "@amax/core/server";
import { createDb, withTenant } from "@amax/db";
import { lumen } from "@amax/testing";
import { createRelease, recordDeployment } from "../../../../modules/delivery/server/services";
import { signIn } from "./ask";

const T = lumen.tenant.id;

// A completed release of CON, made the way chat makes one: created for Prod, then deployed to UAT and Prod.
async function completedRelease(version: string) {
  const url = Object.assign(new URL(process.env.DATABASE_MIGRATE_URL ?? "postgres://amax:amax@127.0.0.1:5440/amax"), { pathname: `/${process.env.E2E_DB ?? "amax_e2e"}` }).toString();
  const { db, client } = createDb(url, { max: 1, connection: { options: "-c role=amax_app" } as never });
  try {
    configureRuntime({ db, auditKey: "e2e-audit-key-e2e-audit-key-e2e-audit" });
    setGrants([{ grants: { PM: ["delivery:read", "delivery:release:create", "delivery:deployment:record"] } }]);
    installAuthorizer();
    const [pm] = await withTenant(db, T, (tx) => tx.execute(sql`select id from auth.user where email = 'maya@lumenlabs.test'`));
    const ctx = () => withTenant(db, T, (tx) => viewerForUser(tx, T, pm.id as string)).then((v) => contextForViewer(v!, "ui"));
    await createRelease(await ctx(), { projectKey: "CON", version, name: "E2E note", category: "prod", startDate: "2026-10-01", targetDate: "2099-12-31" });
    for (const environment of ["UAT", "Prod"]) await recordDeployment(await ctx(), { projectKey: "CON", version, environment });
  } finally {
    await client.end();
  }
}

test("158 AC-9 a completed release's PROD note downloads as Word from its page", async ({ page }) => {
  test.setTimeout(120_000);
  const version = `v9.8.${Date.now() % 100000}`;
  await completedRelease(version);
  await signIn(page, "maya@lumenlabs.test", `/delivery/releases/CON/${version}`);
  const exports = page.getByRole("group", { name: "Export release note" });
  await expect(exports.getByRole("link", { name: "UAT .docx release note download" })).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), exports.getByRole("link", { name: "PROD .docx release note download" }).click()]);
  expect(download.suggestedFilename()).toBe(`Contoso Portal_PROD Release Note_${version}.docx`);
  const res = await page.request.get((await exports.getByRole("link", { name: /^PROD \.docx/ }).getAttribute("href"))!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  expect((await res.body()).subarray(0, 2).toString()).toBe("PK");
});

test("159 AC-1, AC-4 and AC-11 chat gives a release note's download and offers the release's pin", async ({ page }) => {
  test.setTimeout(120_000);
  const version = `v9.7.${Date.now() % 100000}`;
  await completedRelease(version);
  await signIn(page, "maya@lumenlabs.test", "/");
  await page.getByRole("button", { name: "Ask amax" }).click();
  await page.getByLabel("Message amax").fill(`Give me the release note for CON ${version}, PROD`);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  const chat = page.getByRole("complementary", { name: "amax chat" });
  const file = chat.getByRole("link", { name: `Download PROD .docx release note for ${version}` });
  await expect(file).toBeVisible();
  const res = await page.request.get((await file.getAttribute("href"))!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  await chat.getByRole("group", { name: "Suggested pins" }).getByRole("button", { name: `Pin Contoso Portal ${version} to chat` }).click();
  await expect(chat.locator(".pinchip > span").last()).toHaveText(`Contoso Portal ${version}`);
});
