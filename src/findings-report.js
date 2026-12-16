export const DISCLAIMER =
  "Leveraging the Validator helps ensure adherence to CMS form and manner requirements (45 CFR 180.50(c)(2)), but it does not certify that your MRF fully complies with all HPT requirements at 45 CFR 180.50."

export const REPORT_COLUMNS = 3

const NEEDS_QUOTING = /[",\r\n]/

export const escapeCsvField = (value) => {
  const field = value == null ? "" : String(value)
  return NEEDS_QUOTING.test(field) ? `"${field.replace(/"/g, '""')}"` : field
}

const toRow = (fields) => {
  const padded = [...fields]
  while (padded.length < REPORT_COLUMNS) padded.push("")
  return padded.map(escapeCsvField).join(",")
}

export const buildFindingsReport = ({
  filename,
  schemaLabel,
  schemaVersion,
  startTimestamp,
  endTimestamp,
  errors = [],
  alerts = [],
  maxErrors,
}) => {
  const errorList = errors || []
  const alertList = alerts || []
  const rows = [
    ["Field", "Value"],
    ["File name", filename],
    ["Requirements version", schemaLabel || schemaVersion],
    ["Validator run started at", startTimestamp],
    ["Validator run completed at", endTimestamp],
    ["Error count", errorList.length],
    ["Alert count", alertList.length],
    [
      `Error limit (${maxErrors}) reached`,
      errorList.length >= maxErrors ? "Yes" : "No",
    ],
    ["Disclaimer", DISCLAIMER],
    [],
    ["Type", "Location", "Description"],
    ...errorList.map(({ path, message }) => ["Error", path, message]),
    ...alertList.map(({ path, message }) => ["Alert", path, message]),
  ]
  // BOM so Excel detects UTF-8; CRLF per RFC 4180.
  return "\uFEFF" + rows.map(toRow).join("\r\n") + "\r\n"
}

export const getReportFileName = (filename) => {
  const shortName = filename.slice(0, filename.lastIndexOf("."))
  return `cms-hpt-validator-results-${shortName}.csv`
}
