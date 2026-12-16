import { validateFilename } from "@cmsgov/hpt-validator"

export const FILENAME_PATTERN =
  "<EIN>_<hospital-name>_standardcharges.<json|csv>"

// validateFilename accepts whitespace as the hospital-name component, so a
// name that is blank after trimming must be rejected separately.
const HOSPITAL_NAME_REGEX = /^[^_]*_(.*)_standardcharges\.[^.]+$/i

const hasHospitalName = (filename) => {
  const match = filename.match(HOSPITAL_NAME_REGEX)
  return Boolean(match && match[1].trim())
}

export const checkFilename = (filename) => {
  const valid = validateFilename(filename) && hasHospitalName(filename)
  return {
    valid,
    message: valid
      ? `File name ${filename} follows the CMS naming convention.`
      : `File name ${filename} does not follow the CMS naming convention. Expected ${FILENAME_PATTERN}.`,
  }
}

const toCsvField = (value) => `"${value.replace(/"/g, '""')}"`

export const filenameCheckCsvRow = (filenameCheck) =>
  toCsvField(`File name check: ${filenameCheck.message}`)
