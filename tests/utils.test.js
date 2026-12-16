import { Blob } from "node:buffer"
import { describe, expect, test } from "vitest"
import {
  compareDeclaredVersion,
  findTopLevelJsonVersion,
  readDeclaredJsonVersion,
  toMajorMinor,
} from "../src/utils"

describe("toMajorMinor", () => {
  test("strips a leading v and the patch version", () => {
    expect(toMajorMinor("v3.0")).toBe("3.0")
    expect(toMajorMinor("2.2.0")).toBe("2.2")
  })

  test("returns null for values that are not X.Y[.Z] strings", () => {
    expect(toMajorMinor("3")).toBeNull()
    expect(toMajorMinor("3.0.0.1")).toBeNull()
    expect(toMajorMinor(3)).toBeNull()
  })
})

describe("compareDeclaredVersion", () => {
  test("reports a mismatch between major.minor versions", () => {
    expect(compareDeclaredVersion("2.2.0", "v3.0")).toEqual({
      mismatch: true,
      declared: "2.2",
      selected: "3.0",
    })
  })

  test.each([
    ["3.0.0", "v3.0"],
    ["3.0", "v3.0"],
    ["3.0.1", "v3.0"],
  ])("no mismatch for %s against %s", (declared, selected) => {
    expect(compareDeclaredVersion(declared, selected).mismatch).toBe(false)
  })

  test.each([[undefined], [null], [300], ["abc"]])(
    "no mismatch when the declared version is %s",
    (declared) => {
      expect(compareDeclaredVersion(declared, "v2.2").mismatch).toBe(false)
    }
  )
})

describe("findTopLevelJsonVersion", () => {
  test("returns the value of a top-level version key", () => {
    expect(
      findTopLevelJsonVersion(
        '{"hospital_name": "West Mercy", "version": "2.2.0", "x": []}'
      )
    ).toBe("2.2.0")
  })

  test("ignores a version key inside a nested object", () => {
    expect(
      findTopLevelJsonVersion(
        '{"license_information": {"version": "2.2.0"}, "other": [{"version": "1.0"}]}'
      )
    ).toBeNull()
  })

  test("ignores version appearing inside a string value", () => {
    expect(
      findTopLevelJsonVersion(
        '{"note": "\\"version\\": \\"2.2.0\\"", "name": "version"}'
      )
    ).toBeNull()
  })

  test("finds the top-level key after nested ones and string values", () => {
    expect(
      findTopLevelJsonVersion(
        '{"a": {"version": "1.0"}, "b": "version", "version": "3.0.0"}'
      )
    ).toBe("3.0.0")
  })

  test("returns null when the key is missing", () => {
    expect(findTopLevelJsonVersion('{"hospital_name": "West Mercy"}')).toBe(
      null
    )
  })

  test("returns null for a non-string version value", () => {
    expect(findTopLevelJsonVersion('{"version": 300}')).toBeNull()
  })
})

describe("readDeclaredJsonVersion", () => {
  test("reads the version from a file", async () => {
    const file = new Blob(['{"version": "2.2.0"}'], {
      type: "application/json",
    })
    expect(await readDeclaredJsonVersion(file)).toBe("2.2.0")
  })

  test("returns null when the file cannot be read", async () => {
    expect(await readDeclaredJsonVersion({})).toBeNull()
  })
})
