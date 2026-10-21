// Arrowheads on curved paths. CeTZ aims a mark set on an arc or Bezier curve off the curve's
// direction at its end, so one barb runs along the shaft while the other splays out. These helpers
// sample the curve and end it in a short straight chord that carries the head, which lines the head
// up with the shaft.
#import "@preview/cetz:0.5.3": draw

// points of an elliptical (or circular) arc swept from start to stop about center
#let arc-pts(center, start, stop, radius, samples: 48) = {
  let (rx, ry) = if type(radius) == array { radius } else { (radius, radius) }
  range(samples + 1).map(idx => {
    let angle = start + (stop - start) * idx / samples
    (center.at(0) + rx * calc.cos(angle), center.at(1) + ry * calc.sin(angle))
  })
}

// points of a quadratic (one control point) or cubic (two) Bezier curve from `from` to `to`
#let bezier-pts(from, to, ..ctrls, samples: 48) = {
  let ctrls = ctrls.pos()
  let nodes = (from,) + ctrls + (to,)
  range(samples + 1).map(idx => {
    let t = idx / samples
    // de Casteljau: blend neighbouring nodes until one point is left
    let level = nodes
    while level.len() > 1 {
      level = level
        .slice(0, -1)
        .zip(level.slice(1))
        .map(((a, b)) => a.zip(b).map(((p, q)) => (1 - t) * p + t * q))
    }
    level.first()
  })
}

// Stroke the curve through pts with an arrowhead at its end, or at both ends with `both`. `head`
// holds CeTZ mark style keys laid over the default head, a stealth filled with the stroke's paint
// (black when `stroke` gives none), so it only needs keys like `scale`. The path jumps straight to
// each headed tip from the last sample at least `reach` short of it, so the head sits on that chord,
// and CeTZ shortens the path under it as on a straight line. `reach` (canvas units) defaults to the
// head's length plus 20% slack so its base lands on the chord; CeTZ heads are 0.2cm long before
// scaling, which is more canvas units on a canvas with a shorter unit length.
#let curve-arrow(pts, head: (:), both: false, reach: auto, ..style) = draw.get-ctx(ctx => {
  let paint = stroke(style.named().at("stroke", default: black)).paint
  let head = (symbol: "stealth", fill: if paint == auto { black } else { paint }) + head
  let head-len = head.at("length", default: 0.2cm) * head.at("scale", default: 1)
  let reach = if reach == auto { 1.2 * head-len / ctx.length } else { reach }
  // index of the last sample at least `reach` short of the path's end
  let cut(path) = {
    let (end-x, end-y) = path.last()
    let back = path.rev().position(((x, y)) => calc.norm(x - end-x, y - end-y) >= reach)
    assert(back != none, message: "curve-arrow: curve shorter than its arrowhead")
    path.len() - 1 - back
  }
  let stop = cut(pts)
  let start = if both { pts.len() - 1 - cut(pts.rev()) } else { 0 }
  assert(start <= stop, message: "curve-arrow: curve too short for a head at both ends")
  let ends = if both { (pts.first(),) } else { () }
  draw.line(
    ..ends,
    ..pts.slice(start, stop + 1),
    pts.last(),
    mark: (start: if both { head }, end: head),
    ..style,
  )
})

// Style for the axes cetz-plot draws with axis-style "school-book" or "left", whose default open
// "straight" heads this swaps for the filled stealth heads of the hand-drawn figures. Place it in the
// canvas body before the plot: canvas({ plot-axis-heads; plot.plot(..) }).
#let plot-axis-heads = {
  let head = (end: "stealth", fill: black)
  draw.set-style(axes: (x: (mark: head), y: (mark: head)))
}
