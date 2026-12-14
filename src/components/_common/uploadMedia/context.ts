import { Accessor, createContext, Setter, useContext } from "solid-js";

export type MediaRecord = {
  url: string;
  type: string;
  name: string;
};

export type UploadMediaContextType = {
  isMultiple: Accessor<boolean>;
  records: Accessor<MediaRecord[]>;
  setRecords: Setter<MediaRecord[]>;
  toggleRecords: (value: string) => void;
  handleFileChange?: (e: Event) => void;
};

const UploadMediaContext = createContext<UploadMediaContextType>();

const useUploadMedia = () => {
  const ctx = useContext(UploadMediaContext);
  if (!ctx) throw new Error("Upload media component must be inside [UploadMedia.Root]");
  return ctx;
};

export { useUploadMedia, UploadMediaContext };
