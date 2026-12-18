import type { RouteProps } from "@solidjs/router";
import { DocPageView } from "../../agui-docs/DocPageView";

export default function AguiDocsPage(props: RouteProps<"/agui-docs/:slug">) {
  return <DocPageView slug={props.params.slug ?? ""} />;
}
