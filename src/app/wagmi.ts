import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { base, mainnet, sepolia } from "wagmi/chains";

export const config = getDefaultConfig({
  appName: "Ghost of wysdom.eth",
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "demo",
  chains: [base, mainnet, sepolia],
  ssr: true,
});
