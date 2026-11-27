export type Point = { x: number; y: number };
export function framePlacement(left: Point, right: Point, width: number, height: number) {
  const dx = (right.x - left.x) * width,
    dy = (right.y - left.y) * height;
  return {
    x: ((left.x + right.x) / 2) * width,
    y: ((left.y + right.y) / 2) * height,
    width: Math.hypot(dx, dy) * 2.15,
    rotation: Math.atan2(dy, dx),
  };
}
