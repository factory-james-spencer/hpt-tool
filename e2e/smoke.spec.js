import { test, expect } from "@playwright/test"
import path from "node:path"
import { fileURLToPath } from "node:url"

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures")

test("home page links to the online validator", async ({ page }) => {
  await page.goto("/")
  await expect(page).toHaveTitle(/Price Transparency/i)
})

test("valid v3.0 JSON file passes validation", async ({ page }) => {
  await page.goto("/online-validator/")
  await expect(page.getByLabel(/Data Dictionary v3.0/)).toBeChecked()
  await page
    .locator("#file-input")
    .setInputFiles(path.join(fixtures, "v3-sample-valid.json"))
  const results = page.locator("#validation-results-body")
  await expect(results.getByText("No errors found in file")).toBeVisible()
  await expect(
    results.getByRole("link", { name: "Download results as spreadsheet" })
  ).toBeVisible()
})

test("invalid v3.0 JSON file reports errors", async ({ page }) => {
  await page.goto("/online-validator/")
  await page
    .locator("#file-input")
    .setInputFiles(path.join(fixtures, "v3-alerts-with-errors.json"))
  const results = page.locator("#validation-results-body")
  await expect(results.getByText(/There (is 1 error|are .* errors) found/)).toBeVisible()
  await expect(results.locator("table").first().locator("tbody tr").first()).toBeVisible()
})
