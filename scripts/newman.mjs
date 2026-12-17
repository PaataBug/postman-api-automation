import { createRequire, registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const adapters = new Map([
  [
    pathToFileURL(
      require.resolve("postman-collection/lib/superstring/dynamic-variables.js"),
    ).href,
    ["@faker-js/faker/locale/en", "./faker-compat.cjs"],
  ],
  [
    pathToFileURL(require.resolve("newman/lib/run/options.js")).href,
    ["csv-parse", "./csv-compat.cjs"],
  ],
]);
// Only two specific imports need the old interface. Leave installed packages intact.
const hook = registerHooks({
  resolve(specifier, context, next) {
    const rule = adapters.get(context.parentURL);
    if (rule && rule[0] === specifier)
      return {
        url: new URL(rule[1], import.meta.url).href,
        shortCircuit: true,
      };
    return next(specifier, context);
  },
});
let newman;
try {
  newman = require("newman");
} finally {
  hook.deregister();
}
export default newman;
