// Wraps the CommonJS client bundle so it loads both as a plain CJS module and through
// the DSH web module loader (window.__ModuleLoader__), whichever this Harness build uses.
import { readFileSync, writeFileSync } from 'node:fs'
const src = process.argv[2], out = process.argv[3]
const body = readFileSync(src, 'utf8')
writeFileSync(out, `(function () {
var factory = function (require) {
var module = { exports: {} }; var exports = module.exports;
${body}
return module.exports;
};
if (typeof module === "object" && module && typeof require === "function") { module.exports = factory(require); }
else if (typeof window !== "undefined" && window.__ModuleLoader__) { window.__ModuleLoader__.load({ id: "awesomejulie-dsh-plugin-farspace-boot", factory: factory }); }
})();
`)
console.log('wrapped', out)
