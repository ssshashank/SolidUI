import { Accessor, createContext, useContext } from "solid-js";

export type HorizontalSliderVariant = "slide" | "scroll";
export type HorizontalSliderLayout = "overlay" | "inline";

export type HorizontalSliderContextType = {
  variant: Accessor<HorizontalSliderVariant>;
  layout: Accessor<HorizontalSliderLayout>;
  canScrollPrevious: Accessor<boolean>;
  canScrollNext: Accessor<boolean>;
  scrollPrevious: () => void;
  scrollNext: () => void;
  trackTransformStyle: Accessor<string | undefined>;
  registerViewportElement: (el: HTMLElement | undefined) => void;
  registerTrackElement: (el: HTMLElement | undefined) => void;
  hideScrollbar: Accessor<boolean>;
};

const HorizontalSliderContext = createContext<HorizontalSliderContextType>();

const useHorizontalSlider = () => {
  const ctx = useContext(HorizontalSliderContext);
  if (!ctx) {
    throw new Error("HorizontalSlider components must be used inside [HorizontalSlider.Root]");
  }
  return ctx;
};

export { HorizontalSliderContext, useHorizontalSlider };
