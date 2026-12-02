import { Button } from "@/components/ui/button";
import type { AccessibilityChecklist } from "@workspace/api-client-react";
import { useLanguage } from "@/lib/language";

export type ChecklistAnswers = {
  [Dimension in keyof AccessibilityChecklist]: (AccessibilityChecklist[Dimension][number] | "")[];
};

export const accessibilityChecklistItems: {
  key: keyof AccessibilityChecklist;
  label: string;
  items: string[];
}[] = [
  {
    key: "mobility",
    label: "Mobility",
    items: [
      "A step-free route reaches the main public areas.",
      "Entrances, ramps or lifts can be used independently.",
      "There is enough clear space to move through key areas.",
    ],
  },
  {
    key: "visual",
    label: "Visual access",
    items: [
      "Signs are easy to read, with clear contrast and lettering.",
      "Tactile or Braille information is available where needed.",
      "Routes are easy to follow and kept free of obstacles.",
    ],
  },
  {
    key: "hearing",
    label: "Hearing access",
    items: [
      "Important spoken information is also shown visually or in text.",
      "Visual alerts are available for announcements or emergencies.",
      "Staff can communicate without relying only on speech.",
    ],
  },
  {
    key: "cognitive",
    label: "Cognitive access",
    items: [
      "Directions use clear, easy-to-understand language.",
      "The layout and signs make it easy to find the way.",
      "People can find help or a quieter space when needed.",
    ],
  },
  {
    key: "communication",
    label: "Communication access",
    items: [
      "Staff can support different communication preferences.",
      "Written or visual ways to ask for help are available.",
      "Key information is available in accessible formats.",
    ],
  },
];

const answerChoices = [
  { value: "accessible", label: "Accessible" },
  { value: "partial", label: "Partly" },
  { value: "inaccessible", label: "Not accessible" },
  { value: "not-applicable", label: "Not applicable" },
] as const;

export function AccessibilityChecklistForm({
  answers,
  onChange,
}: {
  answers: ChecklistAnswers;
  onChange: (dimension: keyof AccessibilityChecklist, index: number, value: AccessibilityChecklist[keyof AccessibilityChecklist][number]) => void;
}) {
  const { t } = useLanguage();

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        {t("Answer each check from what you observed. Scores are calculated from verified reports; not-applicable answers are excluded.")}
      </p>
      {accessibilityChecklistItems.map((section) => (
        <section key={section.key} className="space-y-3 rounded-xl border p-4">
          <h3 className="font-semibold">{t(section.label)}</h3>
          {section.items.map((item, index) => {
            const selected = answers[section.key][index] ?? "";
            return (
              <fieldset key={item} className="space-y-2 border-t pt-3">
                <legend className="text-sm font-medium">{t(item)}</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {answerChoices.map((choice) => (
                    <Button
                      key={choice.value}
                      type="button"
                      size="sm"
                      variant={selected === choice.value ? "default" : "outline"}
                      aria-pressed={selected === choice.value}
                      onClick={() => onChange(section.key, index, choice.value)}
                      className="h-auto min-h-9 whitespace-normal px-2 py-2 text-xs"
                    >
                      {t(choice.label)}
                    </Button>
                  ))}
                </div>
              </fieldset>
            );
          })}
        </section>
      ))}
    </div>
  );
}
