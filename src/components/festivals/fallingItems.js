// Builds the list of pieces that drift down the screen for a festival (snowflakes, petals).
//
// Positions and speeds come from a small seeded generator (mulberry32) instead of
// Math.random, so the list is identical on every render: rendering stays pure and the pieces
// don't jump around when the app re-renders. Call it once at module level.
//
//   count            how many pieces
//   seed             any integer; a different seed gives a different-looking sky
//   pickSize(rand, index)   returns the piece's width/height in px
//   fall, sway       [shortest, longest] duration in seconds
//   opacity          [faintest, strongest]
export const buildFallingItems = ({
  count,
  seed,
  pickSize,
  fall = [9, 19],
  sway = [3, 6],
  opacity = [0.5, 0.95]
}) => {
  let state = seed;
  const rand = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const between = ([low, high]) => low + rand() * (high - low);

  return Array.from({ length: count }, (_, index) => {
    const size = Math.round(pickSize(rand, index));
    const fallSeconds = between(fall);
    const swaySeconds = between(sway);
    return {
      id: index,
      index,
      fallStyle: {
        left: `${(rand() * 100).toFixed(2)}%`,
        opacity: Number(between(opacity).toFixed(2)),
        animationDuration: `${fallSeconds.toFixed(1)}s`,
        // Negative delay = start part-way through, so the sky is already full on page load.
        animationDelay: `-${(rand() * fallSeconds).toFixed(1)}s`
      },
      swayStyle: {
        width: `${size}px`,
        height: `${size}px`,
        animationDuration: `${swaySeconds.toFixed(1)}s`,
        animationDelay: `-${(rand() * swaySeconds).toFixed(1)}s`
      }
    };
  });
};
