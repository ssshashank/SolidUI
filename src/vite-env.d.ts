/// <reference types="vite/client" />
/// <reference types="../file-routes.d.ts" />

declare module "*.wasm?init" {
  export default function initWasm(
    imports?: WebAssembly.Imports
  ): Promise<WebAssembly.Instance>;
}

declare module "*.wasm?url" {
  const src: string;
  export default src;
}

declare module "*.wasm" {
  const src: string;
  export default src;
}
