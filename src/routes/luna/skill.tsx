import { Title } from "@solidjs/meta";
import { findSkillBySlug } from "../../inspector/skills";
import { SkillViewer } from "../../inspector/SkillViewer";
import { LunaNav } from "../../luna/LunaNav";

/** The Luna agent skill, the same text agents read. */
export default function LunaSkill() {
  const skill = findSkillBySlug("luna");
  return (
    <>
      <Title>Luna agent skill — solidUI</Title>
      <div class="mx-auto max-w-5xl px-6 pt-6"><LunaNav /></div>
      {skill ? <SkillViewer skill={skill} /> : <p class="p-6 text-sm text-text-secondary">Skill not found.</p>}
    </>
  );
}
