import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.mytikstats.app",
  appName: "MyTikStats",
  webDir: "dist",
  bundledWebRuntime: false,
  backgroundColor: "#10110f",
  ios: { contentInset: "automatic" },
  android: { allowMixedContent: false }
};

export default config;