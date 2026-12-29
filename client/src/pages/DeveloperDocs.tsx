import { DEVELOPER_OPENAPI } from "@shared/developer-api";

export default function DeveloperDocs() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#07090d] px-4 py-8 text-white" data-testid="developer-docs-page">
      <div className="mx-auto max-w-3xl space-y-4">
        <p className="font-mono text-[10px] tracking-[0.24em] text-cyan-300">OPENAPI</p>
        <h1 className="text-3xl font-black">Developer API docs</h1>
        <p className="text-sm text-white/60">Send the key in `X-Api-Key`. Endpoints are read-only. Live OpenAPI JSON is also served at `/api/v1/openapi.json`.</p>
        <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-black/40 p-4 text-xs">{JSON.stringify(DEVELOPER_OPENAPI, null, 2)}</pre>
      </div>
    </div>
  );
}
