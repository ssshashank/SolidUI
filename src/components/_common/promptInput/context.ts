import { createContext, useContext } from "solid-js";

export type PromptInputStatus = "ready" | "submitted" | "streaming" | "error";

export interface PromptAttachment {
  id: string;
  file?: File;
  name: string;
  size?: number;
  type: string;
  url?: string;
}

export interface PromptInputMessage {
  text: string;
  files: PromptAttachment[];
}

export interface PromptInputAttachmentsContextValue {
  files: () => PromptAttachment[];
  add: (files: FileList | File[]) => void;
  remove: (id: string) => void;
  clear: () => void;
  openFileDialog: () => void;
}

export interface PromptInputControllerValue {
  text: () => string;
  setText: (value: string) => void;
  clearText: () => void;
  attachments: PromptInputAttachmentsContextValue;
  isDragging: () => boolean;
  disabled: () => boolean;
  submitForm: () => void;
}

export const PromptInputContext = createContext<PromptInputControllerValue | null>(null);

export function usePromptInputController(): PromptInputControllerValue {
  const ctx = useContext(PromptInputContext);
  if (!ctx) {
    throw new Error("PromptInput subcomponents must be used inside <PromptInput> or <PromptInputProvider>");
  }
  return ctx;
}

export function usePromptInputAttachments(): PromptInputAttachmentsContextValue {
  return usePromptInputController().attachments;
}
