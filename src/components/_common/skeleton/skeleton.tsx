import { For, ParentComponent } from "solid-js";
import type { JSX } from "@solidjs/web";
import { _CN } from "../../../utils/cn";

type SkeletonRootProps = {
  children?: JSX.Element;
  class?: string;
  style?: string;
  "aria-label"?: string;
};

const SkeletonRoot: ParentComponent<SkeletonRootProps> = (props) => {
  return (
    <div
      class={props.class}
      style={props.style}
      aria-busy="true"
      aria-label={props["aria-label"] ?? "Loading"}
      role="status"
    >
      {props.children}
    </div>
  );
};

type SkeletonBoxProps = {
  class?: string;
  style?: string;
};

const SkeletonBox = (props: SkeletonBoxProps) => {
  return <div class={_CN("skeleton-shimmer rounded", props.class)} style={props.style} />;
};

type SkeletonCircleProps = {
  class?: string;
  style?: string;
  size?: string;
};

const SkeletonCircle = (props: SkeletonCircleProps) => {
  const sizeClass = () => props.size ?? "h-10 w-10";
  return (
    <div
      class={_CN("skeleton-shimmer shrink-0 rounded-full", sizeClass(), props.class)}
      style={props.style}
    />
  );
};

export type SkeletonTextWidth = "full" | "3/4" | "2/3" | "1/2" | "1/3" | "1/4";

const TEXT_WIDTH_CLASS: Record<SkeletonTextWidth, string> = {
  full: "w-full",
  "3/4": "w-3/4",
  "2/3": "w-2/3",
  "1/2": "w-1/2",
  "1/3": "w-1/3",
  "1/4": "w-1/4",
};

type SkeletonTextProps = {
  class?: string;
  style?: string;
  lines?: number;
  width?: SkeletonTextWidth;
  lineClass?: string;
};

const SkeletonText = (props: SkeletonTextProps) => {
  const lineCount = () => props.lines ?? 1;
  const widthClass = () => TEXT_WIDTH_CLASS[props.width ?? "full"];

  return (
    <div class={_CN("flex flex-col gap-2", props.class)} style={props.style}>
      <For each={Array.from({ length: lineCount() })}>
        {(_, index) => (
          <div
            class={_CN(
              "skeleton-shimmer h-3 rounded",
              index() === lineCount() - 1 && lineCount() > 1 ? "w-2/3" : widthClass(),
              props.lineClass
            )}
          />
        )}
      </For>
    </div>
  );
};

type SkeletonPillProps = {
  class?: string;
  style?: string;
  width?: string;
};

const SkeletonPill = (props: SkeletonPillProps) => {
  return (
    <div
      class={_CN("skeleton-shimmer h-6 rounded-full", props.width ?? "w-20", props.class)}
      style={props.style}
    />
  );
};

export const Skeleton = {
  Root: SkeletonRoot,
  Box: SkeletonBox,
  Circle: SkeletonCircle,
  Text: SkeletonText,
  Pill: SkeletonPill,
};
