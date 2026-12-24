// The public pages arrive as finished HTML and React takes them over where they stand. For that, its first drawing has
// to be exactly the one the build wrote: nothing random, nothing that depends on this browser. Components that would
// normally ask (is there WebGL? which line today? is this in view yet?) check `firstDraw.on` and start from the plain
// answer instead, then settle in an effect. It's on in the build and during that first drawing, and off for good after.
export const firstDraw = { on: false };
