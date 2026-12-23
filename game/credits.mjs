// All devices use the room clock, including when a player reconnects mid-roll.
export function makeRoll(start, people, scenes) {
  const portraitMs = 6000
  const castStart = start + portraitMs * scenes
  const castMs = Math.max(8000, 4000 + 1800 * Math.ceil(people / 3))
  const thanksStart = castStart + castMs
  return {start, portraitMs, castStart, castMs, thanksStart, end:thanksStart + 5000}
}

export function creditFrame(roll, now) {
  const {start, portraitMs = 6000, credits, castMs, end} = roll
  const castStart = roll.castStart ?? start + credits.length * portraitMs
  const thanksStart = roll.thanksStart ?? castStart + castMs
  if (now >= end) return {stage:'finale'}
  if (now >= thanksStart) return {stage:'thanks'}
  if (now >= castStart) return {stage:'players', elapsed:now-castStart}
  return {stage:'portrait', index:Math.max(0,Math.floor((now-start)/portraitMs))}
}
