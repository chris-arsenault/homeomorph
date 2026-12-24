import type {
  CharacterDefinition,
  EnemyDefinition,
  MissionDefinition,
  SkillChoiceDefinition,
} from "./types";

export interface GameContent {
  readonly missions: readonly Pick<MissionDefinition, "id" | "sequence">[];
  readonly characters: readonly CharacterDefinition[];
  readonly enemies: readonly EnemyDefinition[];
  readonly skills: readonly SkillChoiceDefinition[];
}

function duplicateIds(items: readonly { readonly id: string }[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();

  for (const item of items) {
    if (seen.has(item.id)) {
      duplicates.add(item.id);
    }
    seen.add(item.id);
  }

  return [...duplicates];
}

function validateSequences(
  missions: readonly Pick<MissionDefinition, "id" | "sequence">[]
): string[] {
  const sequences = missions.map((mission) => mission.sequence).sort((left, right) => left - right);
  const errors: string[] = [];

  sequences.forEach((sequence, index) => {
    if (sequence !== index) {
      errors.push(`Campaign sequence must be contiguous; expected ${index}, found ${sequence}.`);
    }
  });

  return errors;
}

function validateSkills(
  characters: readonly CharacterDefinition[],
  skills: readonly SkillChoiceDefinition[]
): string[] {
  const characterIds = new Set(characters.map((character) => character.id));
  const tierErrors = characters.flatMap((character) => validateCharacterSkills(character, skills));
  const referenceErrors = skills
    .filter((skill) => !characterIds.has(skill.characterId))
    .map((skill) => `${skill.name} references an unknown character: ${skill.characterId}.`);

  return [...tierErrors, ...referenceErrors];
}

function validateCharacterSkills(
  character: CharacterDefinition,
  skills: readonly SkillChoiceDefinition[]
): string[] {
  return ([1, 2, 3] as const).flatMap((tier) => {
    const choices = skills.filter(
      (skill) => skill.characterId === character.id && skill.tier === tier
    );
    const branches = new Set(choices.map((choice) => choice.branch));
    const countErrors =
      choices.length === 2 && branches.size === 2
        ? []
        : [`${character.id} must have two distinct choices at tier ${tier}.`];
    const branchErrors = [...branches]
      .filter((branch) => !character.branches.includes(branch))
      .map((branch) => `${character.id} has an unknown skill branch: ${branch}.`);

    return [...countErrors, ...branchErrors];
  });
}

export function validateContent(content: GameContent): string[] {
  const groups = [content.missions, content.characters, content.enemies, content.skills];
  const duplicateErrors = groups.flatMap((items) =>
    duplicateIds(items).map((id) => `Duplicate content id: ${id}.`)
  );

  return [
    ...validateBudget(content),
    ...duplicateErrors,
    ...validateSequences(content.missions),
    ...validateSkills(content.characters, content.skills),
  ];
}

function validateBudget(content: GameContent): string[] {
  const errors: string[] = [];
  if (content.missions.length !== 10)
    errors.push("Campaign requires nine missions and an epilogue.");
  if (content.characters.length !== 5) errors.push("The roster requires five protagonists.");
  if (content.enemies.length !== 8) errors.push("The opposition requires eight enemy roles.");
  if (content.skills.length !== 30) errors.push("Progression requires thirty skill choices.");
  return errors;
}
