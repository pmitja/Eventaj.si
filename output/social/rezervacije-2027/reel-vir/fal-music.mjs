// Usage: node fal-music.mjs <envFile> <outFile> <lengthMs> <prompt>
//    or: node fal-music.mjs <envFile> <outFile> --plan <plan.json>
import fs from "node:fs";

const [envFile, outFile, lengthMs, prompt, seed] = process.argv.slice(2);
const key = fs.readFileSync(envFile, "utf8").match(/^FAL_KEY=(.*)$/m)[1].trim().replace(/^["']|["']$/g, "");

const res = await fetch("https://fal.run/elevenlabs/music/v2", {
  method: "POST",
  headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
  body: JSON.stringify(lengthMs === "--plan"
    ? { composition_plan: JSON.parse(fs.readFileSync(prompt, "utf8")), output_format: "mp3_44100_192", ...(seed ? { seed: Number(seed) } : {}) }
    : { prompt, music_length_ms: Number(lengthMs), force_instrumental: true, output_format: "mp3_44100_192" }),
});
const json = await res.json();
if (!res.ok) {
  console.error(res.status, JSON.stringify(json).slice(0, 1500));
  process.exit(1);
}
const buf = Buffer.from(await (await fetch(json.audio.url)).arrayBuffer());
fs.writeFileSync(outFile, buf);
console.log("saved", outFile, buf.length);
