// Prints how many minutes each zone that Node knows is ahead of UTC, at noon on
// every day from 2024 to 2030.
const zones = {};
for (const zone of Intl.supportedValuesOf("timeZone")) {
  const clock = new Intl.DateTimeFormat("en-US", {
    timeZone: zone, hourCycle: "h23",
    year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric",
  });
  const minutes = [];
  for (let at = Date.UTC(2024, 0, 1, 12); at < Date.UTC(2031, 0, 1); at += 864e5) {
    const p = {};
    for (const { type, value } of clock.formatToParts(at)) p[type] = Number(value);
    const there = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    minutes.push((there - at) / 6e4);
  }
  zones[zone] = minutes;
}
console.log(JSON.stringify({ Node: process.version, Copy: process.versions.tz, Zones: zones }));
