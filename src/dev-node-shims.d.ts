declare module "node:fs/promises" {
  export function mkdir(path: string | URL, options?: { recursive?: boolean }): Promise<string | undefined>;
  export function readFile(path: string | URL, encoding: "utf8"): Promise<string>;
  export function rm(path: string | URL, options?: { force?: boolean; recursive?: boolean }): Promise<void>;
  export function unlink(path: string | URL): Promise<void>;
  export function writeFile(path: string | URL, data: string, encoding?: "utf8"): Promise<void>;
}
