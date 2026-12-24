declare module "*.yarn" {
  const file: import("@yarnomancy/campaign").Package;
  export default file;
}
