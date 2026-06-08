const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const dirs = ["src", "scripts"];
const files = [];

for (const dir of dirs) {
  const absDir = path.join(root, dir);
  for (const name of fs.readdirSync(absDir)) {
    if (name.endsWith(".js")) {
      files.push(path.join(absDir, name));
    }
  }
}

let failed = false;

for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", file], {
    cwd: root,
    encoding: "utf8"
  });

  if (result.status !== 0) {
    failed = true;
    process.stderr.write(result.stderr || result.stdout);
  } else {
    console.log(`OK ${path.relative(root, file)}`);
  }
}

if (failed) {
  process.exit(1);
}
