// Input report uses an ISO timestamp ts, temperature in Celsius and integer aqi.
// Use one monotonic elapsed clock for choreography and wall time for expiry.
const ramp = (x, a, b) => {
  const t = Math.max(0, Math.min(1, (x-a)/(b-a)))
  return t*t*(3-2*t)
}
export function sign(seconds, report, now = Date.now(), override = '') {
  const title = '夜間通信'
  if (override) return { title, caption: override, mix: 1 }
  const age = now - Date.parse(report?.ts)
  const fresh = age >= -300000 && age < 28*3600000 &&
    Number.isFinite(report.temperature) && Number.isInteger(report.aqi) && report.aqi >= 0
  const cycle = Math.floor(seconds/7.8)
  const phase = seconds - cycle*7.8
  const mix = ramp(phase, 1.55, 2.4) * (1-ramp(phase, 4.96, 5.79))
  let caption = phase < 3.65 ? 'KEEP ON' : 'KEEPING ON'
  if (fresh && cycle%2 === 0) {
    const temp = 'TOKYO ' + Math.round(report.temperature) + '°C'
    const sky = typeof report.condition === 'string' ? report.condition.trim().toUpperCase() : ''
    caption = phase >= 3.59 ? 'TOKYO AQI ' + report.aqi :
      (cycle%4 === 2 && sky && sky.length <= 18 ? sky : temp)
  }
  return { title, caption, mix }
}
