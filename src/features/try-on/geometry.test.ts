import { describe, expect, it } from "vitest";
import { framePlacement } from "./geometry";
import { filterProducts, products } from "./products";
describe("Local 2D positioning", () => {
  it("scales the frame with eye distance", () => {
    const a = framePlacement({ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.4 }, 1000, 1000);
    const b = framePlacement({ x: 0.3, y: 0.4 }, { x: 0.7, y: 0.4 }, 1000, 1000);
    expect(a.x).toBe(500);
    expect(a.y).toBe(400);
    expect(b.width).toBeCloseTo(a.width * 2);
  });
  it("rotates with head tilt", () => {
    expect(framePlacement({ x: 0.4, y: 0.4 }, { x: 0.6, y: 0.6 }, 1000, 1000).rotation).toBeCloseTo(
      Math.PI / 4,
    );
  });
});
describe("Catalog selection", () => {
  it("filters optical and sunglass collections", () => {
    expect(filterProducts("Ópticos", "", "Todas", false, []).map((p) => p.id)).toEqual([
      "nova",
      "aura",
      "luna",
      "alma",
    ]);
    expect(filterProducts("De sol", "", "Todas", false, []).map((p) => p.id)).toEqual([
      "rio",
      "solar",
    ]);
  });
  it("shows only selected favorites", () => {
    expect(filterProducts("Todos", "", "Todas", true, ["aura"]).map((p) => p.id)).toEqual(["aura"]);
  });
  it("includes products loaded from the local catalog", () => {
    const added = {
      ...products[0],
      id: "db-1",
      name: "Mi modelo",
      category: "De sol" as const,
      shape: "Aviador",
    };
    expect(
      filterProducts("De sol", "modelo", "Aviador", false, [], [added]).map((p) => p.id),
    ).toEqual(["db-1"]);
  });
});
