import { createContext, useContext } from "solid-js";

interface InputContextType {
  error?: string;
}

const InputContext = createContext<InputContextType>({});

const useInputContext = () => {
  const ctx = useContext(InputContext);
  if (!ctx) {
    throw new Error("Input components must be used within [Input.Root]");
  }
  return ctx;
};

export { InputContext, useInputContext };
export type { InputContextType };
