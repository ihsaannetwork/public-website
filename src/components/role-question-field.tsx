import { ChevronDown, ChevronUp } from "lucide-react";
import { FIELD, FIELD_ERROR, LABEL } from "@/components/contact-form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ROLE_ANSWER_MAX_LENGTH, wordCount, type RoleAnswer, type RoleQuestion } from "@/lib/volunteer-application";
import { cn } from "@/lib/utils";

type Answer = RoleAnswer["answer"];

/** A ranking starts in the listed order, so it is already a complete answer. */
export function initialAnswer(question: RoleQuestion): Answer {
  if (question.type === "checkboxes") return [];
  if (question.type === "ranking") return question.options ?? [];
  return "";
}

const NO_OUTLINE = "focus-visible:outline-none";
const MOVE_BUTTON = `inline-flex size-9 shrink-0 items-center justify-center rounded-full text-ink ring-1 ring-ink/25 disabled:opacity-30 ${NO_OUTLINE}`;

export function RoleQuestionField({
  question,
  value,
  onChange,
  error,
}: {
  question: RoleQuestion;
  value: Answer;
  onChange: (next: Answer) => void;
  error?: string;
}) {
  const id = `question-${question.id}`;
  const options = question.options ?? [];
  const text = typeof value === "string" ? value : "";
  const list = Array.isArray(value) ? value : [];
  const describedBy = error ? `${id}-error` : undefined;
  const label = (
    <>
      {question.label}
      {question.required ? null : <span className="font-normal text-ink/65"> (optional)</span>}
    </>
  );
  const message = error ? (
    <p id={`${id}-error`} className={FIELD_ERROR}>
      {error}
    </p>
  ) : null;
  const control = {
    id,
    value: text,
    required: question.required,
    maxLength: ROLE_ANSWER_MAX_LENGTH,
    "aria-invalid": Boolean(error),
    "aria-describedby": describedBy,
    className: cn(FIELD, NO_OUTLINE),
  };

  if (question.type === "short" || question.type === "paragraph" || question.type === "dropdown") {
    return (
      <div>
        <label htmlFor={id} className={cn(LABEL, "wrap-anywhere")}>
          {label}
        </label>
        {question.maxWords && question.type !== "dropdown" ? (
          <p className="mt-1 text-[13px] text-ink/65">
            {wordCount(text)} of {question.maxWords} words
          </p>
        ) : null}
        {question.type === "short" ? <input {...control} type="text" onChange={(event) => onChange(event.target.value)} /> : null}
        {question.type === "paragraph" ? <textarea {...control} rows={4} onChange={(event) => onChange(event.target.value)} /> : null}
        {question.type === "dropdown" ? (
          <Select value={text} onValueChange={onChange}>
            <SelectTrigger id={id} aria-invalid={Boolean(error)} aria-describedby={describedBy} className={cn("mt-2", NO_OUTLINE)}>
              <SelectValue placeholder="Choose an option" />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option} value={option} className="wrap-anywhere">
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        {message}
      </div>
    );
  }

  function move(from: number, to: number) {
    const next = [...list];
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
  }

  return (
    <fieldset className="min-w-0" aria-describedby={describedBy}>
      <legend className={cn(LABEL, "wrap-anywhere")}>{label}</legend>
      {question.type === "ranking" ? (
        <ol className="mt-2 space-y-2">
          {list.map((option, index) => (
            <li key={option} className="flex items-center gap-3 rounded-xl px-4 py-2 text-[15px] text-ink ring-1 ring-ink/15">
              <span className="w-5 shrink-0 font-semibold tabular-nums">{index + 1}.</span>
              <span className="min-w-0 flex-1 wrap-anywhere">{option}</span>
              <button type="button" aria-label={`Move ${option} up`} disabled={index === 0} onClick={() => move(index, index - 1)} className={MOVE_BUTTON}>
                <ChevronUp aria-hidden className="size-4" />
              </button>
              <button type="button" aria-label={`Move ${option} down`} disabled={index === list.length - 1} onClick={() => move(index, index + 1)} className={MOVE_BUTTON}>
                <ChevronDown aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
          {options.map((option) => (
            <label key={option} className="flex min-w-0 items-center gap-2 text-[15px] text-ink">
              <input
                type={question.type === "choice" ? "radio" : "checkbox"}
                name={id}
                value={option}
                checked={question.type === "choice" ? text === option : list.includes(option)}
                required={question.type === "choice" && question.required}
                onChange={(event) => {
                  if (question.type === "choice") onChange(option);
                  else onChange(event.target.checked ? [...list, option] : list.filter((item) => item !== option));
                }}
                className={cn("size-4 shrink-0 accent-[var(--color-accent)]", NO_OUTLINE)}
              />
              <span className="wrap-anywhere">{option}</span>
            </label>
          ))}
        </div>
      )}
      {message}
    </fieldset>
  );
}
