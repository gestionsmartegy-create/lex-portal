import { describe, expect, it } from "vitest";
import { isPersonName } from "@/lib/person-name";

// Noms du profil (décision du 2026-12-17, ADR 0046) : lettres, espaces, -, ', ’ et point seulement.
describe("isPersonName", () => {
  it.each([
    "Camille",
    "Zoë",
    "O'Brien-Lévesque",
    "Jean-François",
    "D’Amours",
    "St. Pierre",
    "J.-F.",
    "Jr.",
    "Nguyễn",
    "Ōtani",
    "Nguyê\u0303n",
    "محمد",
  ])("accepte %s", (name) => expect(isPersonName(name)).toBe(true));
  it.each([
    "",
    " Camille",
    "-Camille",
    "www.evil.test",
    "evil.test",
    "www.evil.test/x",
    "https://evil.test",
    "Roy 2",
    "a@b",
    "<b>",
    "Eve\nBcc",
    "Camille!",
    "Z" + "\u0301".repeat(4),
    "Eve\u3164",
    "\u3164",
    "Eve\u034F",
    "Eve\uFE0F",
  ])("refuse %j", (name) => expect(isPersonName(name)).toBe(false));
});
