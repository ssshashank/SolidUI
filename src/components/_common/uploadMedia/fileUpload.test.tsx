import { captureArtifact, expectNoDiagnostics } from "@solidjs/diagnostics";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { FileUpload, type FileUploadItem } from "./fileUpload";

describe("<FileUpload />", () => {
  it("renders completed and uploading files with progress bar and handles removal without diagnostics", async () => {
    const { artifact } = await captureArtifact(() => {
      const host = document.createElement("div");
      document.body.appendChild(host);

      const onRemoveFile = vi.fn();
      const onCancelFile = vi.fn();
      const files: FileUploadItem[] = [
        {
          id: "1",
          name: "Product Catalog.pdf",
          badge: "PDF",
          sizeBytes: 20 * 1024 * 1024,
          status: "done",
        },
        {
          id: "2",
          name: "Blender Project File.zip",
          badge: "ZIP",
          sizeBytes: 300 * 1024 * 1024,
          uploadedBytes: 150 * 1024 * 1024,
          progress: 50,
          status: "uploading",
        },
      ];

      const dispose = render(
        () => (
          <FileUpload
            title="Upload Files"
            files={files}
            onRemoveFile={onRemoveFile}
            onCancelFile={onCancelFile}
          />
        ),
        host
      );
      flush();

      expect(host.textContent).toContain("Product Catalog.pdf");
      expect(host.textContent).toContain("150 MB of 300 MB");
      expect(host.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow")).toBe("50");

      const removeBtn = host.querySelector('button[aria-label="Remove Product Catalog.pdf"]') as HTMLButtonElement;
      const cancelBtn = host.querySelector('button[aria-label="Cancel upload Blender Project File.zip"]') as HTMLButtonElement;
      removeBtn.click();
      cancelBtn.click();

      expect(onRemoveFile).toHaveBeenCalledWith("1");
      expect(onCancelFile).toHaveBeenCalledWith("2");

      dispose();
      host.remove();
    });

    expectNoDiagnostics(artifact);
  });
});
