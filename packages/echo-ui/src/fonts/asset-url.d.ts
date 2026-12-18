// Bundlers (Vite) resolve `?url` imports to the emitted asset's public path.
declare module "*.woff2?url" {
  const url: string;
  export default url;
}
