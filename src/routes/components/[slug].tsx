import type { RouteProps } from "@solidjs/router";
import { ComponentInspector } from "../../inspector/ComponentInspector";

export default function ComponentPage(props: RouteProps<"/components/:slug">) {
  return <ComponentInspector slug={props.params.slug ?? ""} />;
}
