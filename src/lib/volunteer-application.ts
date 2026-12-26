import { z } from "zod";

export const CV_MAX_BYTES = 10 * 1024 * 1024;
export const PORTFOLIO_MAX_BYTES = 100 * 1024 * 1024;
/** The last option reveals a free-text answer, so the stored value is that text. */
export const HEARD_ABOUT_OPTIONS = ["Instagram", "LinkedIn", "WhatsApp", "An IHSAAN event or webinar", "Other"] as const;

export function wordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export const ROLE_ANSWER_MAX_LENGTH = 2000;

/** An extra question staff added to one role in the member platform. */
export const roleQuestionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["short", "paragraph", "choice", "checkboxes", "dropdown", "ranking"]),
  label: z.string().min(1),
  required: z.boolean(),
  options: z.array(z.string()).optional(),
  maxWords: z.number().int().positive().optional(),
});

export type RoleQuestion = z.infer<typeof roleQuestionSchema>;

const attachmentRuleSchema = z.enum(["required", "optional", "off"]);

/** Whether a role asks for the CV, the LinkedIn link and the portfolio. */
export const attachmentsSchema = z.object({
  cv: attachmentRuleSchema,
  linkedin: attachmentRuleSchema,
  portfolio: attachmentRuleSchema,
});

export type Attachments = z.infer<typeof attachmentsSchema>;
export const DEFAULT_ATTACHMENTS: Attachments = { cv: "required", linkedin: "required", portfolio: "required" };

/** `checkboxes` and `ranking` answer with a list, every other type with text. */
const roleAnswerSchema = z.object({
  questionId: z.string().min(1).max(100),
  answer: z.union([z.string().max(ROLE_ANSWER_MAX_LENGTH), z.array(z.string().max(100)).max(20)]),
});

export type RoleAnswer = z.infer<typeof roleAnswerSchema>;

/** The fields every role asks for, shared by the browser and the server so both apply the same rules. */
export const volunteerApplicationFieldsSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your full name.").max(200, "Keep this under 200 characters."),
  gender: z.enum(["male", "female"], "Choose an option."),
  email: z.email("Enter a valid email address.").max(254, "Enter a valid email address."),
  phone: z.string().trim().min(1, "Enter your phone number.").max(40, "Enter a valid phone number."),
  city: z.string().trim().min(1, "Enter your city.").max(200, "Keep this under 200 characters."),
  /** Empty when the role does not require it. */
  linkedinUrl: z.union([
    z.literal(""),
    z.url({ protocol: /^https?$/, error: "Enter the full link, starting with https://" }).max(500, "Enter a shorter link."),
  ], "Enter the full link, starting with https://"),
  heardAbout: z.string().trim().min(1, "Tell us how you heard about us.").max(200, "Keep this under 200 characters."),
});

export type VolunteerApplicationFields = z.infer<typeof volunteerApplicationFieldsSchema>;

/** What the browser sends once its files are uploaded. */
export const volunteerApplicationSchema = volunteerApplicationFieldsSchema.extend({
  roleSlug: z.string().trim().min(1).max(100),
  cvStorageId: z.string().min(1).max(200).optional(),
  portfolioStorageId: z.string().min(1).max(200).optional(),
  /** Sent only with no file, because an uploaded file already proves a passed security check. */
  turnstileToken: z.string().max(2048).optional(),
  answers: z.array(roleAnswerSchema).max(20).optional(),
  /** A tab opened before staff set the questions sends these instead of `answers`. */
  whyJoin: z.string().max(ROLE_ANSWER_MAX_LENGTH).optional(),
  contentDesignExperience: z.string().max(ROLE_ANSWER_MAX_LENGTH).optional(),
  communication: z.string().max(ROLE_ANSWER_MAX_LENGTH).optional(),
  socialMediaIdea: z.string().max(ROLE_ANSWER_MAX_LENGTH).optional(),
  canCommit: z.enum(["yes", "no"]).optional(),
  website: z.string().max(0).optional(),
});

export const uploadUrlsRequestSchema = z.object({
  turnstileToken: z.string().min(1, "Complete the security check.").max(2048, "Complete the security check."),
  website: z.string().max(0).optional(),
});
