import { getStrokePoints } from 'perfect-freehand'

// Streamline a stroke once when the pen lifts. Keep the original geometry
// of taps, short marks and explicitly patterned lines.
export function finishStroke(stroke) {
  if (!stroke || stroke.points.length < 5 || (stroke.dash && stroke.dash !== 'solid')) return
  const points = getStrokePoints(stroke.points, {
    size: Math.min(2, stroke.width),
    streamline: 0.34,
    last: true,
  })
  if (points.length > 1) stroke.points = points.map((p) => p.point)
}
