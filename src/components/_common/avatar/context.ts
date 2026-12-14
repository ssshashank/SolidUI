import { Accessor, createContext, Setter, useContext } from "solid-js";

type AvatarContextType = {
  isError: Accessor<boolean>;
  setError: Setter<boolean>;
  hasImage: Accessor<boolean>;
  setHasImage: Setter<boolean>;
};

const AvatarContext = createContext<AvatarContextType>();

const useAvatar = () => {
  const ctx = useContext(AvatarContext);
  if (!ctx) throw new Error("Avatar component must be inside [Avatar.Root]");
  return ctx;
};

export { useAvatar, AvatarContext };
export type { AvatarContextType };
