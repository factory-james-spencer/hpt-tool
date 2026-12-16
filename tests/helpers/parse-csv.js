// Strict RFC 4180 parser for tests. Throws on malformed quoting instead of guessing.
export const parseCsv = (input) => {
  const rows = []
  let row = []
  let field = ""
  let i = 0
  let atFieldStart = true
  const endField = () => {
    row.push(field)
    field = ""
    atFieldStart = true
  }
  const endRow = () => {
    endField()
    rows.push(row)
    row = []
  }
  while (i < input.length) {
    const ch = input[i]
    if (atFieldStart && ch === '"') {
      i++
      for (;;) {
        if (i >= input.length) throw new Error("Unterminated quoted field")
        if (input[i] === '"') {
          if (input[i + 1] === '"') {
            field += '"'
            i += 2
          } else {
            i++
            break
          }
        } else {
          field += input[i++]
        }
      }
      const next = input[i]
      if (next !== undefined && next !== "," && next !== "\r") {
        throw new Error(`Unexpected character after closing quote at ${i}`)
      }
      atFieldStart = false
      continue
    }
    if (ch === ",") {
      endField()
      i++
    } else if (ch === "\r") {
      if (input[i + 1] !== "\n") throw new Error(`Bare CR at ${i}`)
      endRow()
      i += 2
    } else if (ch === "\n") {
      throw new Error(`Bare LF at ${i}`)
    } else if (ch === '"') {
      throw new Error(`Quote inside unquoted field at ${i}`)
    } else {
      field += ch
      atFieldStart = false
      i++
    }
  }
  if (field !== "" || row.length > 0) endRow()
  return rows
}
