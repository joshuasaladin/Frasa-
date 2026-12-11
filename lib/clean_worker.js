// Runs cleanImage in its own short-lived process, so the memory the
// background-removal model needs is handed back as soon as the photo is done.
// Input: raw image bytes on stdin, mode ("auto" | "always" | "never" | "recenter") as argv[2].
// Output: the finished JPEG on stdout; a JSON line {method} on stderr.
const { cleanImage } = require("./clean_image");

const chunks = [];
process.stdin.on("data", (c) => chunks.push(c));
process.stdin.on("end", async () => {
  try {
    const { jpeg, method } = await cleanImage(Buffer.concat(chunks), { removeBackground: process.argv[2] || "auto" });
    process.stderr.write(JSON.stringify({ method }) + "\n");
    process.stdout.end(jpeg);
  } catch (e) {
    process.stderr.write(JSON.stringify({ error: e.message || String(e) }) + "\n");
    process.exitCode = 1;
  }
});
