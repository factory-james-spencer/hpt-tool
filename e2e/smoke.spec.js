import { test, expect } from "@playwright/test"
import path from "node:path"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { DISCLAIMER } from "../src/findings-report.js"
import { parseCsv } from "../tests/helpers/parse-csv.js"

const fixtures = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures"
)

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
  await expect(
    results.getByText(/There (is 1 error|are .* errors) found/)
  ).toBeVisible()
  await expect(
    results.locator("table").first().locator("tbody tr").first()
  ).toBeVisible()
})

test("downloaded findings report is valid CSV with summary and findings", async ({
  page,
}) => {
  await page.goto("/online-validator/")
  await page
    .locator("#file-input")
    .setInputFiles(path.join(fixtures, "v3-alerts-with-errors.json"))
  const results = page.locator("#validation-results-body")
  const errorRows = results.locator("table").first().locator("tbody tr")
  await expect(errorRows.first()).toBeVisible()

  const downloadPromise = page.waitForEvent("download")
  await results
    .getByRole("link", { name: "Download results as spreadsheet" })
    .click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe(
    "cms-hpt-validator-results-v3-alerts-with-errors.csv"
  )

  const raw = await readFile(await download.path(), "utf8")
  expect(raw.startsWith("\uFEFF")).toBe(true)
  const rows = parseCsv(raw.slice(1))
  for (const row of rows) expect(row).toHaveLength(3)

  const summary = Object.fromEntries(
    rows.map(([field, value]) => [field, value])
  )
  expect(summary["File name"]).toBe("v3-alerts-with-errors.json")
  expect(summary["Requirements version"]).toBe("Data Dictionary v3.0")
  expect(summary["Error count"]).toBe(String(await errorRows.count()))
  expect(summary["Error limit (250) reached"]).toBe("No")
  expect(summary["Disclaimer"]).toBe(DISCLAIMER)

  const headerIndex = rows.findIndex((r) => r[0] === "Type")
  expect(rows[headerIndex]).toEqual(["Type", "Location", "Description"])
  const firstErrorCells = await errorRows
    .first()
    .locator("td")
    .allTextContents()
  expect(rows[headerIndex + 1]).toEqual(["Error", ...firstErrorCells])
})
