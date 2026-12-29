import { useState, useCallback } from "react";
import { compressAndUploadImage } from "@/lib/imageUpload";

interface UploadResult {
  success: boolean;
  key: string;
  url: string;
}

interface UploadState {
  uploading: boolean;
  progress: number;
  error: string | null;
  result: UploadResult | null;
}

export function useFileUpload() {
  const [state, setState] = useState<UploadState>({
    uploading: false,
    progress: 0,
    error: null,
    result: null,
  });

  const upload = useCallback(async (file: File): Promise<UploadResult | null> => {
    setState({ uploading: true, progress: 0, error: null, result: null });

    try {
      const uploaded = await compressAndUploadImage(file, (progress) => {
        setState((current) => ({ ...current, progress }));
      });
      const result = { success: true, key: uploaded.key, url: uploaded.url };
      setState({ uploading: false, progress: 100, error: null, result });
      return result;
    } catch (err: any) {
      const message = err.message || "Upload failed";
      setState({ uploading: false, progress: 0, error: message, result: null });
      throw new Error(message);
    }
  }, []);

  const reset = useCallback(() => {
    setState({ uploading: false, progress: 0, error: null, result: null });
  }, []);

  return { ...state, upload, reset };
}
