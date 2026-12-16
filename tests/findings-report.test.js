import { describe, expect, test } from "vitest"
import {
  DISCLAIMER,
  buildFindingsReport,
  escapeCsvField,
  getReportFileName,
} from "../src/findings-report"
import { parseCsv } from "./helpers/parse-csv"

const base = {
  filename: "hospital.json",
  schemaLabel: "Data Dictionary v3.0",
  schemaVersion: "v3.0",
  startTimestamp: "Tue Dec 15 2026 10:02:11 GMT-0500 (Eastern Standard Time)",
  endTimestamp: "Tue Dec 15 2026 10:02:13 GMT-0500 (Eastern Standard Time)",
  errors: [],
  alerts: [],
  maxErrors: 250,
}

const parseReport = (report) => {
  expect(report.startsWith("\uFEFF")).toBe(true)
  return parseCsv(report.slice(1))
}

const findingsOf = (rows) =>
  rows.slice(rows.findIndex((r) => r[0] === "Type") + 1)

const summaryValue = (rows, field) => rows.find((r) => r[0] === field)?.[1]

describe("escapeCsvField", () => {
  test("leaves plain fields unquoted", () => {
    expect(escapeCsvField("plain text")).toBe("plain text")
    expect(escapeCsvField(12)).toBe("12")
    expect(escapeCsvField("")).toBe("")
    expect(escapeCsvField(undefined)).toBe("")
  })

  test("quotes fields with commas, quotes, CR or LF", () => {
    expect(escapeCsvField("a,b")).toBe('"a,b"')
    expect(escapeCsvField('say "hi"')).toBe('"say ""hi"""')
    expect(escapeCsvField("line1\nline2")).toBe('"line1\nline2"')
    expect(escapeCsvField("line1\r\nline2")).toBe('"line1\r\nline2"')
  })
})

describe("buildFindingsReport", () => {
  test("empty results produce the exact summary and an empty findings table", () => {
    const report = buildFindingsReport(base)
    expect(report).toBe(
      "\uFEFF" +
        [
          "Field,Value,",
          "File name,hospital.json,",
          "Requirements version,Data Dictionary v3.0,",
          `Validator run started at,${base.startTimestamp},`,
          `Validator run completed at,${base.endTimestamp},`,
          "Error count,0,",
          "Alert count,0,",
          "Error limit (250) reached,No,",
          `Disclaimer,"${DISCLAIMER}",`,
          ",,",
          "Type,Location,Description",
        ].join("\r\n") +
        "\r\n"
    )
  })

  test("uses CRLF only and 3 columns on every row", () => {
    const report = buildFindingsReport({
      ...base,
      errors: [{ path: "/a", message: "multi\nline" }],
      alerts: [{ path: "B2", message: "x" }],
    })
    expect(
      report.replace(/\r\n/g, "").replace(/"multi\nline"/, "")
    ).not.toMatch(/[\r\n]/)
    const rows = parseReport(report)
    expect(rows.every((r) => r.length === 3)).toBe(true)
  })

  test("round-trips commas, quotes and line breaks unchanged", () => {
    const errors = [
      {
        path: "/standard_charge_information/0/code_information/0",
        message: '"code" value "X, Y" is not\r\nvalid',
      },
      { path: "C1,D1", message: "plain" },
    ]
    const alerts = [{ path: "A5", message: 'Nine 9s used for "estimated"\n' }]
    const rows = parseReport(buildFindingsReport({ ...base, errors, alerts }))
    expect(findingsOf(rows)).toEqual([
      ["Error", errors[0].path, errors[0].message],
      ["Error", errors[1].path, errors[1].message],
      ["Alert", alerts[0].path, alerts[0].message],
    ])
    expect(summaryValue(rows, "Error count")).toBe("2")
    expect(summaryValue(rows, "Alert count")).toBe("1")
  })

  test.each([
    [250, "Yes"],
    [249, "No"],
  ])("%i errors with a limit of 250 reports limit reached = %s", (n, flag) => {
    const errors = Array.from({ length: n }, (_, i) => ({
      path: `/e/${i}`,
      message: `error ${i}`,
    }))
    const rows = parseReport(buildFindingsReport({ ...base, errors }))
    expect(summaryValue(rows, "Error limit (250) reached")).toBe(flag)
    expect(summaryValue(rows, "Error count")).toBe(String(n))
    expect(findingsOf(rows)).toHaveLength(n)
  })

  test("falls back to schemaVersion when schemaLabel is empty", () => {
    const rows = parseReport(buildFindingsReport({ ...base, schemaLabel: "" }))
    expect(summaryValue(rows, "Requirements version")).toBe("v3.0")
  })

  test("treats null errors and alerts as empty", () => {
    const rows = parseReport(
      buildFindingsReport({ ...base, errors: null, alerts: null })
    )
    expect(summaryValue(rows, "Error count")).toBe("0")
    expect(findingsOf(rows)).toEqual([])
  })
})

describe("getReportFileName", () => {
  test("replaces the extension with .csv", () => {
    expect(getReportFileName("hospital.json")).toBe(
      "cms-hpt-validator-results-hospital.csv"
    )
    expect(getReportFileName("my.hospital.file.csv")).toBe(
      "cms-hpt-validator-results-my.hospital.file.csv"
    )
  })
})

describe("parseCsv helper", () => {
  test("rejects malformed quoting", () => {
    expect(() => parseCsv('"abc\r\n')).toThrow()
    expect(() => parseCsv('"a"b,c\r\n')).toThrow()
    expect(() => parseCsv('a"b,c\r\n')).toThrow()
    expect(() => parseCsv("a\nb\r\n")).toThrow()
  })
})
