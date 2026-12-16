export const CURRENT_SCHEMA_VERSION = "v3.0"

const DECLARED_VERSION_READ_BYTES = 1024 * 1024

export const getFileExtension = (filename) => {
  const splitFilename = filename.toLowerCase().split(".")
  if (splitFilename.length < 1) return null
  return splitFilename.slice(-1)[0]
}

export const toMajorMinor = (v) => {
  if (typeof v !== "string") return null
  const match = v.trim().match(/^v?(\d+)\.(\d+)(?:\.(\d+))?$/i)
  if (!match) return null
  return `${parseInt(match[1], 10)}.${parseInt(match[2], 10)}`
}

export const compareDeclaredVersion = (declared, selected) => {
  const declaredMajorMinor = toMajorMinor(declared)
  const selectedMajorMinor = toMajorMinor(selected)
  return {
    mismatch:
      declaredMajorMinor !== null &&
      selectedMajorMinor !== null &&
      declaredMajorMinor !== selectedMajorMinor,
    declared: declaredMajorMinor,
    selected: selectedMajorMinor,
  }
}

const decodeJsonString = (raw) => {
  try {
    return JSON.parse(`"${raw}"`)
  } catch {
    return null
  }
}

// Scans without parsing so that a truncated prefix of a large file still works.
export const findTopLevelJsonVersion = (text) => {
  if (typeof text !== "string") return null
  const length = text.length
  const stack = []

  const readString = (start) => {
    let i = start + 1
    while (i < length) {
      const ch = text[i]
      if (ch === "\\") {
        i += 2
      } else if (ch === '"') {
        return { raw: text.slice(start + 1, i), end: i + 1 }
      } else {
        i++
      }
    }
    return null
  }

  const skipWhitespace = (start) => {
    let i = start
    while (i < length && /\s/.test(text[i])) i++
    return i
  }

  let i = 0
  while (i < length) {
    const ch = text[i]
    if (ch === '"') {
      const str = readString(i)
      if (!str) return null
      i = str.end
      if (stack.length === 1 && stack[0] === "{") {
        const next = skipWhitespace(i)
        if (text[next] === ":") {
          if (decodeJsonString(str.raw) === "version") {
            const valueStart = skipWhitespace(next + 1)
            if (text[valueStart] !== '"') return null
            const value = readString(valueStart)
            return value ? decodeJsonString(value.raw) : null
          }
          i = next + 1
        }
      }
    } else if (ch === "{" || ch === "[") {
      stack.push(ch)
      i++
    } else if (ch === "}" || ch === "]") {
      stack.pop()
      if (stack.length === 0) return null
      i++
    } else {
      i++
    }
  }
  return null
}

export const readDeclaredJsonVersion = async (file) => {
  try {
    const text = await file.slice(0, DECLARED_VERSION_READ_BYTES).text()
    return findTopLevelJsonVersion(text)
  } catch {
    return null
  }
}
