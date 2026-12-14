import { Download } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { Button } from "../../components/ui/Button";
import { getImageUrl } from "../../services/accountService";
import { listDiseases } from "../../services/diseaseService";
import type { PredictionResult } from "../../types/prediction";
import { useAuth } from "../auth/authContext";
import { downloadBlob } from "./downloadBlob";
import type { ResultImageSource } from "./ResultImageViewer";

type Format = "pdf" | "source" | "all" | "filtered";

async function exportSource(source: ResultImageSource, owner: string | undefined, signal: AbortSignal) {
  if ("file" in source) return source.file;
  if (!owner) throw new Error("Vui lòng đăng nhập để tải ảnh riêng tư.");
  for (let attempt = 0; attempt < 2; attempt++) {
    const signed = await getImageUrl(source.id, signal, owner);
    const response = await fetch(signed.url, { signal, cache: "no-store", referrerPolicy: "no-referrer",
      credentials: "omit", redirect: "error" });
    if (response.ok) return response.blob();
    if (![400, 401, 403].includes(response.status)) break;
  }
  throw new Error("Không tải được ảnh riêng tư. Vui lòng thử lại.");
}

export function ResultExports({ source, result, classFilter, savedId, savedAt }: {
  source: ResultImageSource; result: PredictionResult; classFilter: string | null; savedId?: string; savedAt?: string;
}) {
  const { session, isCurrentAccount } = useAuth();
  const owner = session?.user.id;
  const active = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => {
    active.current?.abort();
    active.current = null;
  }, [owner]);

  async function run(format: Format) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    setBusy(true);
    setError("");
    const filename = savedId ? `tomatocare-${savedId}` : "tomatocare-nhan-dien";
    try {
      const image = await exportSource(source, owner, signal);
      let blob: Blob = image;
      let suffix = `-anh-nhan-dien.${image.type === "image/png" ? "png" : image.type === "image/webp" ? "webp" : "jpg"}`;
      if (format === "pdf") {
        const [generator, catalog] = await Promise.all([import("./exportReportPdf"), listDiseases(signal)]);
        blob = await generator.exportReportPdf(image, result, { catalog, id: savedId, savedAt, signal });
        suffix = ".pdf";
      } else if (format !== "source") {
        const { renderExportImages } = await import("./renderExportImage");
        const boxes = format === "filtered" ? result.detections.filter((item) => item.className === classFilter) : result.detections;
        blob = (await renderExportImages(image, boxes, { expected: result.imageWidth && result.imageHeight
          ? { width: result.imageWidth, height: result.imageHeight } : undefined })).annotated;
        suffix = format === "filtered" ? "-vung-da-loc.jpg" : "-cac-vung.jpg";
      }
      signal.throwIfAborted();
      if (owner && !isCurrentAccount(owner)) return;
      downloadBlob(blob, filename + suffix);
    } catch (issue) {
      if (!signal.aborted) {
        setError(issue instanceof Error && !("response" in issue) && !("request" in issue) &&
          /^(Không |Vui lòng |Ảnh |Kích thước |Thiết bị )/.test(issue.message)
          ? issue.message : "Không thể xuất kết quả. Vui lòng thử lại.");
      }
    } finally {
      if (active.current === controller) active.current = null;
      if (!signal.aborted) setBusy(false);
    }
  }

  const itemClass = "cursor-pointer rounded-lg px-3 py-2 text-sm outline-none data-highlighted:bg-mist data-highlighted:text-forest";
  return <div className="space-y-2">
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button type="button" variant="secondary" disabled={busy} aria-busy={busy}><Download />
          {busy ? "Đang xuất…" : "Tải kết quả"}
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="z-50 min-w-52 rounded-xl border border-line bg-white p-1.5 shadow-lg">
          <DropdownMenu.Item className={itemClass} onSelect={() => void run("pdf")}>Tải báo cáo PDF</DropdownMenu.Item>
          <DropdownMenu.Item className={itemClass} onSelect={() => void run("source")}>Tải ảnh dùng để nhận diện</DropdownMenu.Item>
          {result.detections.length > 0 && <DropdownMenu.Item className={itemClass} onSelect={() => void run("all")}>
            Tải ảnh có toàn bộ khung
          </DropdownMenu.Item>}
          {classFilter && <DropdownMenu.Item className={itemClass} onSelect={() => void run("filtered")}>Tải ảnh theo lớp đang lọc</DropdownMenu.Item>}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
    {error && <p role="alert" className="max-w-80 text-sm text-alert">{error}</p>}
  </div>;
}
