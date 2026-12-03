import { describe, expect, it } from "vitest";
import { summarizeLinkedChurches } from "./linked-churches-summary";

describe("summarizeLinkedChurches", () => {
  it("avisa quando o editor não tem igreja vinculada", () => {
    expect(summarizeLinkedChurches([])).toBe("Nenhuma igreja vinculada");
  });

  it("mostra o nome quando há uma igreja só", () => {
    expect(summarizeLinkedChurches(["Catedral"])).toBe(
      "1 igreja vinculada: Catedral",
    );
  });

  it("conta as igrejas quando há mais de uma", () => {
    expect(
      summarizeLinkedChurches(["Catedral", "São Paulo Apóstolo"]),
    ).toBe("2 igrejas vinculadas");
  });
});
