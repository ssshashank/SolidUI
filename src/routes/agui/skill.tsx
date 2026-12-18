import { Title } from "@solidjs/meta";
import { findSkillBySlug } from "../../inspector/skills";
import { SkillViewer } from "../../inspector/SkillViewer";
import { AguiNav } from "../../agui/AguiNav";

/** The AGUI agent skill, the same text agents read. */
export default function AguiSkill() {
  const skill = findSkillBySlug("agui");
  return (
    <>
      <Title>AGUI agent skill — solidUI</Title>
      <div class="mx-auto max-w-5xl px-6 pt-6"><AguiNav /></div>
      {skill ? <SkillViewer skill={skill} /> : <p class="p-6 text-sm text-text-secondary">Skill not found.</p>}
    </>
  );
}
