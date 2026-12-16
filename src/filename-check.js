import { validateFilename } from "@cmsgov/hpt-validator"

export const FILENAME_PATTERN =
  "<EIN>_<hospital-name>_standardcharges.<json|csv>"

export const checkFilename = (filename) => {
  const valid = validateFilename(filename)
  return {
    valid,
    message: valid
      ? `File name ${filename} follows the CMS naming convention.`
      : `File name ${filename} does not follow the CMS naming convention. Expected ${FILENAME_PATTERN}.`,
  }
}
