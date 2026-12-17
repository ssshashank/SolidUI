import type { RouteProps } from "@solidjs/router";
import { DocPageView } from "../../luna-docs/DocPageView";

export default function LunaDocsPage(props: RouteProps<"/luna-docs/:slug">) {
  return <DocPageView slug={props.params.slug ?? ""} />;
}
