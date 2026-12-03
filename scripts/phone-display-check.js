// Checks phoneDisplay() in both app scripts: seller numbers shown with country code, spaced.
const fs = require("fs");
const assert = require("assert");
const path = require("path");

const cases = [
  ["0690111004", "+590 690 11 10 04"],
  ["0690 11 10 04", "+590 690 11 10 04"],
  ["06.90.11.10.04", "+590 690 11 10 04"],
  ["0590 87 12 34", "+590 590 87 12 34"],
  ["+590690111004", "+590 690 11 10 04"],
  ["00590 690111004", "+590 690 11 10 04"],
  ["5421234", "+1 721 542 1234"],
  ["7215421234", "+1 721 542 1234"],
  ["+1 721 5421234", "+1 721 542 1234"],
  ["+33 6 12 34 56 78", "+33 6 12 34 56 78"],
  ["call me 0690", "call me 0690"],
  ["", ""]
];

for (const file of ["app-index.js", "app-marketplace.js"]) {
  // Windows checkouts have CRLF line endings; the function lookup below expects \n.
  const src = fs.readFileSync(path.join(__dirname, "..", file), "utf8").replace(/\r\n/g, "\n");
  const grab = (name) => {
    const m = src.match(new RegExp(`function ${name}\\(phone\\)\\{[\\s\\S]*?\\n\\}\\n`));
    assert(m, `${file}: ${name} not found`);
    return m[0];
  };
  // Runs this repo's own functions, not outside input.
  const phoneDisplay = new Function(`${grab("whatsappNumber")}${grab("phoneDisplay")}; return phoneDisplay;`)();
  for (const [input, expected] of cases) assert.strictEqual(phoneDisplay(input), expected, `${file}: ${JSON.stringify(input)}`);
  assert(src.includes("${esc(phoneDisplay(phone))}"), `${file}: listing does not use phoneDisplay`);
}
console.log("phone display: country code + spacing passed");
