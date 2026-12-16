import { test, expect } from "@playwright/test"
import path from "node:path"
import { fileURLToPath } from "node:url"

const fixtures = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures"
)

test("v3.0 JSON file validated against v2.2 shows version alerts", async ({
  page,
}) => {
  await page.goto("/online-validator/")
  // USWDS moves the radio input off-screen, so click its visible label instead.
  await page
    .locator('label[for="schema-version-v2.2"]')
    .click({ position: { x: 5, y: 10 } })
  await expect(page.getByLabel(/Data Dictionary v2.2/)).toBeChecked()
  await page
    .locator("#file-input")
    .setInputFiles(path.join(fixtures, "v3-sample-valid.json"))
  const results = page.locator("#validation-results-body")
  const mismatch = results.getByTestId("version-mismatch-alert")
  await expect(mismatch).toBeVisible()
  await expect(mismatch).toContainText("3.0")
  await expect(mismatch).toContainText("v2.2")
  await expect(mismatch).toHaveText(
    "This file declares Data Dictionary version 3.0 but was validated against v2.2."
  )
  const note = results.getByTestId("current-version-note")
  await expect(note).toBeVisible()
  await expect(note).toHaveText(
    "Data Dictionary v3.0 is the version currently enforced (effective January 1, 2026, enforced April 1, 2026)."
  )
})

test("v3.0 JSON file validated against v3.0 shows no version alerts", async ({
  page,
}) => {
  await page.goto("/online-validator/")
  await expect(page.getByLabel(/Data Dictionary v3.0/)).toBeChecked()
  await page
    .locator("#file-input")
    .setInputFiles(path.join(fixtures, "v3-sample-valid.json"))
  const results = page.locator("#validation-results-body")
  await expect(results.getByText("No errors found in file")).toBeVisible()
  await expect(results.getByTestId("version-mismatch-alert")).toHaveCount(0)
  await expect(results.getByTestId("current-version-note")).toHaveCount(0)
})
