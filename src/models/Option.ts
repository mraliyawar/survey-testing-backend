// import { Schema, model, InferSchemaType, Types } from "mongoose";

// const OptionSchema = new Schema(
//   {
//     questionId: { type: Schema.Types.ObjectId, ref: "Question", required: true },
//     text:       { type: String, required: true, trim: true },
//     // risk colors used in your UI: "Green" | "Amber" | "Red"
//     risk:       { type: String, enum: ["Green","Amber","Red"], default: "Green" },
//     score:      { type: Number, default: 0 },
//     order:      { type: Number, default: 0 },
//   },
//   { timestamps: true }
// );

// // virtual id
// OptionSchema.virtual("id").get(function (this: { _id: Types.ObjectId }) {
//   return this._id.toHexString();
// });

// OptionSchema.set("toJSON", {
//   virtuals: true,
//   versionKey: false,
//   transform: (_doc, ret) => { delete (ret as any)._id; return ret; },
// });

// type Option = InferSchemaType<typeof OptionSchema> & { id: string };
// export default model<Option>("Option", OptionSchema);

// server/src/models/Option.ts
import { Schema, model, Types } from "mongoose";

const OptionSchema = new Schema(
  {
    questionId: { type: Schema.Types.ObjectId, ref: "Question", required: true },
    text: { type: String, required: true }, // option label
    risk: {
      type: String,
      enum: ["Green", "Amber", "Red"],
      default: "Green",
    },
  },
  { timestamps: true }
);

// virtual id
OptionSchema.virtual("id").get(function (this: { _id: Types.ObjectId }) {
  return this._id.toHexString();
});

OptionSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    delete (ret as any)._id;
    return ret;
  },
});

export default model("Option", OptionSchema);
