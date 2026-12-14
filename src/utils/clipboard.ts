/**
 * Generic clipboard utility function to copy text to clipboard.
 * Returns true if successful, false otherwise.
 */
export const copyToClipboard = async (text?: string): Promise<boolean> => {
  if (!text) return false;
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }

    if (typeof document !== "undefined") {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      textarea.remove();
      return copied;
    }

    return false;
  } catch (err) {
    console.error("Failed to copy:", err);
    return false;
  }
};
