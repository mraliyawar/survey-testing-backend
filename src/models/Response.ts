import { Schema, model, Types, InferSchemaType } from "mongoose";

const ChoiceSchema = new Schema(
  {
    questionId: { type: Schema.Types.ObjectId, ref: "Question", required: true },
    optionIds: [{ type: Schema.Types.ObjectId, ref: "Option", required: true }],
  },
  { _id: false }
);

const ResponseSchema = new Schema(
  {
    surveyId: { type: Schema.Types.ObjectId, ref: "Survey", required: true },
    choices: { type: [ChoiceSchema], default: [] },
  },
  { timestamps: true }
);

// --- add a virtual `id` (derived from `_id`) ---
ResponseSchema.virtual("id").get(function (this: { _id: Types.ObjectId }) {
  return this._id.toHexString();
});

// --- configure JSON: include virtuals, remove `_id` & `__v` ---
ResponseSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    delete (ret as any)._id;
    return ret;
  },
});

// (Optional) typed model export
type Response = InferSchemaType<typeof ResponseSchema> & { id: string };
export default model<Response>("Response", ResponseSchema);
