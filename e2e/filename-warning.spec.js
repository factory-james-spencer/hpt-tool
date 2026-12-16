import { test, expect } from "@playwright/test"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const fixtures = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures"
)
const validJson = fs.readFileSync(path.join(fixtures, "v3-sample-valid.json"))

const upload = async (page, name) => {
  await page.goto("/online-validator/")
  await page
    .locator("#file-input")
    .setInputFiles({ name, mimeType: "application/json", buffer: validJson })
  await expect(page.getByText("No errors found in file")).toBeVisible()
}

test("warns when the file name breaks the CMS naming convention", async ({
  page,
}) => {
  await upload(page, "prices.json")
  const warning = page.getByTestId("filename-check")
  await expect(warning).toContainText(
    "does not follow the CMS naming convention"
  )
  await expect(warning).toContainText("prices.json")
  await expect(warning).toContainText(
    "<EIN>_<hospital-name>_standardcharges.<json|csv>"
  )
  await expect(
    warning.getByRole("link", { name: "File Name Wizard" })
  ).toHaveAttribute("href", /filename-wizard\/$/)
  // Advisory only: the validation outcome is unchanged.
  await expect(page.getByText("No alerts found in file")).toBeVisible()
})

test("does not warn when the file name follows the convention", async ({
  page,
}) => {
  await upload(page, "123456789_General-Hospital_standardcharges.json")
  const check = page.getByTestId("filename-check")
  await expect(check).toContainText("follows the CMS naming convention")
  await expect(check).not.toContainText("does not follow")
})

test("downloaded results include the file name check", async ({ page }) => {
  await upload(page, "prices.json")
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download results as spreadsheet" }).click(),
  ])
  const contents = fs.readFileSync(await download.path(), "utf-8")
  expect(contents).toContain("does not follow the CMS naming convention")
})

test("restored results without a stored check still show the advisory", async ({
  page,
}) => {
  // Simulates a result saved to session storage before filenameCheck existed.
  await page.addInitScript(() => {
    window.sessionStorage.setItem(
      "cms-hpt-validation-results",
      JSON.stringify({
        valid: true,
        filename: "prices.json",
        schemaVersion: "v3.0",
        schemaLabel: "Data Dictionary v3.0",
        schemaDateLabel: "January 1, 2026 and enforced April 1, 2026",
        loading: false,
        didMount: true,
        readError: false,
        errors: [],
        warnings: [],
        alerts: [],
        startTimestamp: "start",
        endTimestamp: "end",
      })
    )
  })
  await page.goto("/online-validator/")
  const warning = page.getByTestId("filename-check")
  await expect(warning).toContainText(
    "does not follow the CMS naming convention"
  )
  await expect(warning).toContainText("prices.json")
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Download results as spreadsheet" }).click(),
  ])
  const contents = fs.readFileSync(await download.path(), "utf-8")
  expect(contents).toContain(
    '"File name check: File name prices.json does not follow the CMS naming convention.'
  )
})
