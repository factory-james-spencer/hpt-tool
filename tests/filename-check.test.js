import { describe, expect, test } from "vitest"
import { checkFilename, FILENAME_PATTERN } from "../src/filename-check"

describe("checkFilename", () => {
  test.each([
    "123456789_General-Hospital_standardcharges.json",
    "12-3456789_General-Hospital_standardcharges.csv",
    "123456789-1234567890_General-Hospital_standardcharges.json",
    "123456789_General-Hospital_standardcharges.JSON",
  ])("accepts %s", (filename) => {
    const result = checkFilename(filename)
    expect(result.valid).toBe(true)
    expect(result.message).toContain("follows the CMS naming convention")
  })

  test.each([
    "prices.json",
    "General-Hospital_standardcharges.csv",
    "123456789_General-Hospital_charges.json",
    "123456789_General-Hospital_standardcharges.xlsx",
  ])("warns on %s", (filename) => {
    const result = checkFilename(filename)
    expect(result.valid).toBe(false)
    expect(result.message).toContain(
      "does not follow the CMS naming convention"
    )
    expect(result.message).toContain(filename)
    expect(result.message).toContain(FILENAME_PATTERN)
  })
})
