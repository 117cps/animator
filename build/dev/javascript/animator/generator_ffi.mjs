// Trigonometry for generator.gleam. The draw language only has whole numbers, so
// the generator writes each rotation into the code as a pair of integers:
// scale * cos(angle) and scale * sin(angle), rounded.

// Adding 0 turns a rounded -0 into 0, so it prints as "0" in generated source.
export function cosScaled(degrees, scale) {
  return Math.round(Math.cos((degrees * Math.PI) / 180) * scale) + 0;
}

export function sinScaled(degrees, scale) {
  return Math.round(Math.sin((degrees * Math.PI) / 180) * scale) + 0;
}
