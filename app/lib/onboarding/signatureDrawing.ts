export const signatureWidth = 600;
export const signatureHeight = 200;
export const maxSignatureStrokes = 32;
export const maxSignaturePoints = 1800;

export type SignaturePoint = [x: number, y: number];
export type SignatureDrawing = SignaturePoint[][];

export function parseSignatureDrawing(value: unknown): SignatureDrawing | null {
  if (!Array.isArray(value) || !value.length || value.length > maxSignatureStrokes) return null;

  const drawing: SignatureDrawing = [];
  let pointCount = 0;
  for (const stroke of value) {
    if (!Array.isArray(stroke) || stroke.length < 2) return null;
    pointCount += stroke.length;
    if (pointCount > maxSignaturePoints) return null;

    const points: SignaturePoint[] = [];
    for (const point of stroke) {
      if (!Array.isArray(point) || point.length !== 2) return null;
      const [x, y] = point;
      if (typeof x !== "number" || typeof y !== "number" || !Number.isInteger(x) || !Number.isInteger(y) ||
        x < 0 || x > signatureWidth || y < 0 || y > signatureHeight) return null;
      points.push([x, y]);
    }
    const [firstX, firstY] = points[0];
    if (!points.some(([x, y]) => x !== firstX || y !== firstY)) return null;
    drawing.push(points);
  }
  return drawing;
}
