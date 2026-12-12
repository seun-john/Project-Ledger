// Lets `node --test` load the app's TypeScript helpers without installing
// anything: Node strips the types itself (Node 22.18+), and this hook maps the
// "@/..." path alias and extensionless imports the way tsconfig does.
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const extensions = [".ts", ".tsx", "/index.ts"];

function withExtension(filePath) {
  if (existsSync(filePath) && !filePath.endsWith("/")) {
    const isFile = path.extname(filePath) !== "";
    if (isFile) return filePath;
  }
  for (const ext of extensions) {
    if (existsSync(filePath + ext)) return filePath + ext;
  }
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    let candidate = null;
    if (specifier.startsWith("@/")) {
      candidate = path.join(root, "src", specifier.slice(2));
    } else if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
      candidate = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
    }
    if (candidate) {
      const resolved = withExtension(candidate);
      if (resolved && resolved !== candidate) {
        const isRequire = context.conditions?.includes("require");
        return nextResolve(isRequire ? resolved : pathToFileURL(resolved).href, context);
      }
      if (resolved && specifier.startsWith("@/")) return nextResolve(pathToFileURL(resolved).href, context);
    }
    return nextResolve(specifier, context);
  },
});
