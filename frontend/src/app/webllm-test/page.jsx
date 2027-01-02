import dynamic from "next/dynamic";

export const metadata = {
  title: "WebLLM stage 0 — WebDelta",
};

const WebLlmTest = dynamic(() => import("./WebLlmTest"), { ssr: false });

export default function WebLlmTestPage() {
  return <WebLlmTest />;
}
