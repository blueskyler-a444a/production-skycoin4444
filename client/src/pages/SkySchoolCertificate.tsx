import { useRef } from "react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { SKY444T_TOKEN } from "@shared/sky444t-treasury";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function drawCertificate(canvas: HTMLCanvasElement, input: { name: string; track: string; hash: string; issued: string }) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = 1200;
  canvas.height = 800;
  ctx.fillStyle = "#07090d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#00ff9d";
  ctx.lineWidth = 8;
  ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);
  ctx.fillStyle = "#67e8f9";
  ctx.font = "28px sans-serif";
  ctx.fillText("SKY SCHOOL 2.0", 80, 120);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 56px sans-serif";
  ctx.fillText("Certificate of completion", 80, 210);
  ctx.font = "32px sans-serif";
  ctx.fillText(input.name, 80, 300);
  ctx.fillStyle = "#fbbf24";
  ctx.fillText(input.track, 80, 360);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "20px sans-serif";
  ctx.fillText(`Issued ${input.issued}`, 80, 430);
  ctx.fillText(`Verify: ${window.location.origin}/sky-school/certificate/${input.hash}`, 80, 470);
  ctx.fillText(SKY444T_TOKEN.disclaimer.slice(0, 90), 80, 700);
}

function pdfFromText(lines: string[]) {
  const content = lines.map((line, index) => `BT /F1 14 Tf 50 ${740 - index * 24} Td (${line.replace(/[()\\]/g, "")}) Tj ET`).join("\n");
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
    `4 0 obj << /Length ${content.length} >> stream\n${content}\nendstream endobj`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
  ];
  let offset = 9;
  const offsets = [0];
  const body = objects.map((object) => {
    offsets.push(offset);
    offset += object.length + 1;
    return object;
  }).join("\n");
  const xref = `xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((value) => `${String(value).padStart(10, "0")} 00000 n `).join("\n")}\n`;
  return `%PDF-1.1\n${body}\n${xref}trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF`;
}

export default function SkySchoolCertificate() {
  const [, params] = useRoute("/sky-school/certificate/:hash");
  const hash = params?.hash ?? "";
  const cert = trpc.skySchoolAcademy.verifyCertificate.useQuery({ hash }, { enabled: hash.length >= 8 });
  const canvasRef = useRef<HTMLCanvasElement>(null);

  if (cert.isLoading) return <div className="min-h-screen bg-[#07050f] p-8 text-white/60">Checking certificate…</div>;
  if (!cert.data) {
    return (
      <div className="page-shell-safe min-h-screen overflow-x-hidden bg-[#07050f] p-6 text-white">
        <h1 className="text-2xl font-black">Certificate not found</h1>
        <p className="mt-2 text-sm text-white/60">That verify URL does not match a stored Sky School certificate.</p>
        <Link href="/sky-school" className="mt-4 inline-block text-cyan-300 underline">Back to Sky School</Link>
      </div>
    );
  }

  const data = cert.data;
  const issued = new Date(data.issuedAt).toLocaleDateString();
  const trackTitle = data.track?.title ?? data.trackId;

  return (
    <div className="page-shell-safe min-h-screen overflow-x-hidden bg-[#07050f] px-4 py-8 text-white">
      <div className="mx-auto max-w-lg space-y-4">
        <p className="font-mono text-xs tracking-[0.25em] text-cyan-300">VERIFY · LIVE</p>
        <h1 className="text-3xl font-black">Sky School certificate</h1>
        <div className="rounded-3xl border border-emerald-400/30 p-5">
          <p className="text-sm text-white/50">Awarded to</p>
          <p className="text-2xl font-semibold">{data.displayName}</p>
          <p className="mt-3 text-amber-200">{trackTitle}</p>
          <p className="mt-2 text-xs text-white/50">Issued {issued}</p>
          <p className="mt-3 break-all font-mono text-xs text-white/40">{data.verificationHash}</p>
          <p className="mt-3 text-xs text-white/50">{data.disclaimer}</p>
        </div>
        <canvas ref={canvasRef} className="hidden" />
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              const canvas = canvasRef.current;
              if (!canvas) return;
              drawCertificate(canvas, { name: data.displayName, track: trackTitle, hash: data.verificationHash, issued });
              canvas.toBlob((blob) => {
                if (blob) downloadBlob(blob, `sky-school-${data.trackId}.png`);
              });
            }}
          >
            Download PNG
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const pdf = pdfFromText([
                "SKY SCHOOL 2.0 Certificate",
                data.displayName,
                trackTitle,
                `Issued ${issued}`,
                `Verify ${window.location.origin}/sky-school/certificate/${data.verificationHash}`,
                "SKY444T rewards have $0 cash value.",
              ]);
              downloadBlob(new Blob([pdf], { type: "application/pdf" }), `sky-school-${data.trackId}.pdf`);
            }}
          >
            Download PDF
          </Button>
        </div>
        <Link href="/sky-school" className="inline-block text-sm text-cyan-300 underline">Back to Sky School</Link>
      </div>
    </div>
  );
}
