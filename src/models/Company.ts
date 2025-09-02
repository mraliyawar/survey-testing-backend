import { Schema, model, Types, InferSchemaType } from "mongoose";

const CompanySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },

    // keep old single image for backward compatibility
    logoUrl: { type: String },

    // new: multiple images
    logoUrls: { type: [String], default: [] },
  },
  { timestamps: true }
);

// expose `id` and hide `_id`/__v
CompanySchema.virtual("id").get(function (this: { _id: Types.ObjectId }) {
  return this._id.toHexString();
});
CompanySchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    delete (ret as any)._id;
    return ret;
  },
});

type Company = InferSchemaType<typeof CompanySchema> & { id: string };
export default model<Company>("Company", CompanySchema);
