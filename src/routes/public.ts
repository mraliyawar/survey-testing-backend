import { Router } from "express";
import mongoose from "mongoose";
import Survey from "../models/Survey";
import Company from "../models/Company";
import Question from "../models/Question";
import Option from "../models/Option";
import Response from "../models/Response";

const router = Router();

/**
 * GET /api/public/surveys/:key
 * :key can be a Survey _id or the publicToken
 */
router.get("/surveys/:key", async (req, res, next) => {
  try {
    const { key } = req.params;

    // find by ObjectId or by publicToken
    const byId = mongoose.isValidObjectId(key)
      ? await Survey.findById(key).lean()
      : null;
    const survey = byId ?? (await Survey.findOne({ publicToken: key }).lean());
    if (!survey) return res.status(404).json({ error: "Survey not found" });

    const company = survey.companyId
      ? await Company.findById(survey.companyId).lean()
      : null;

    const qDocs = await Question.find({ surveyId: survey._id })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    const qIds = qDocs.map((q) => q._id);
    const optDocs = await Option.find({ questionId: { $in: qIds } })
      .sort({ createdAt: 1 })
      .lean();

    const optionsByQ = new Map<string, Array<{ id: string; text: string; risk?: string }>>();
    for (const o of optDocs) {
      const k = String(o.questionId);
      if (!optionsByQ.has(k)) optionsByQ.set(k, []);
      optionsByQ.get(k)!.push({
        id: String(o._id),
        text: String(o.text ?? ""),
        risk: (o as any).risk,
      });
    }

    const groups = new Map<string, any[]>();
    for (const q of qDocs) {
      const seg = (q as any).segmentTitle ?? (q as any).segment ?? "Survey";
      const typeStr = String((q as any).type ?? "radio").toLowerCase();
      const type = typeStr === "checkbox" ? "checkbox" : typeStr === "text" ? "text" : "radio";

      const question = {
        id: String(q._id),
        text: String((q as any).text ?? ""),
        details: (q as any).details,
        type,
        options: optionsByQ.get(String(q._id)) ?? [],
      };

      if (!groups.has(seg)) groups.set(seg, []);
      groups.get(seg)!.push(question);
    }

    const segments = Array.from(groups.entries()).map(([title, questions]) => ({
      title: String(title || "Survey"),
      questions,
    }));

    // ---- add logo here ----
    const logo =
      (company as any)?.logoUrls?.[0] ||
      (company as any)?.logoUrl ||
      undefined;

    res.json({
      companyName: String(company?.name ?? ""),
      companyLogo: logo,
      surveyName: String(survey.name ?? ""),
      segments,
    });
  } catch (e) {
    next(e);
  }
});


/**
 * POST /api/public/surveys/:key/submit
 * Body: { answers: Record<questionId, string | string[]> }
 *
 * Accepts option IDs OR option text (we normalize to IDs).
 */
router.post("/surveys/:key/submit", async (req, res, next) => {
  try {
    const { key } = req.params;

    const byId =
      mongoose.isValidObjectId(key) ? await Survey.findById(key).lean() : null;
    const survey = byId ?? (await Survey.findOne({ publicToken: key }).lean());
    if (!survey) return res.status(404).json({ error: "Survey not found" });

    const { answers } = req.body as {
      answers: Record<string, string | string[]>;
    };
    if (!answers || typeof answers !== "object") {
      return res.status(400).json({ error: "Invalid payload" });
    }

    // helper: normalize a value to string[]
    const toArray = (val: unknown): string[] => {
      if (Array.isArray(val)) return val.map(String);
      if (typeof val === "string") {
        const t = val.trim();
        // Sometimes people accidentally send an array as a string:  "['yes']"
        if (t.startsWith("[") && t.endsWith("]")) {
          try {
            const parsed = JSON.parse(t.replace(/'/g, '"'));
            if (Array.isArray(parsed)) return parsed.map(String);
          } catch {
            return [val];
          }
        }
        return [val];
      }
      return [];
    };

    // Build choices with normalized ObjectId strings
    const choices: Array<{ questionId: string; optionIds: string[] }> = [];

    // We’ll resolve any non-ObjectId values (texts) to _id by querying Option
    for (const [questionId, raw] of Object.entries(answers)) {
      const rawArr = toArray(raw);

      const ids: string[] = [];
      const textsToResolve: string[] = [];

      for (const v of rawArr) {
        if (mongoose.isValidObjectId(v)) {
          ids.push(v);
        } else {
          textsToResolve.push(v);
        }
      }

      if (textsToResolve.length) {
        // Find options by text for this question
        const found = await Option.find({
          questionId,
          text: { $in: textsToResolve },
        })
          .select("_id text")
          .lean();

        // map texts to ids where possible
        const mapByText = new Map<string, string>();
        for (const o of found) {
          mapByText.set(String((o as any).text), String(o._id));
        }
        for (const t of textsToResolve) {
          const id = mapByText.get(t);
          if (id) ids.push(id);
        }
      }

      choices.push({ questionId, optionIds: ids });
    }

    await Response.create({ surveyId: survey._id, choices });
    await Survey.updateOne({ _id: survey._id }, { $inc: { totalCount: 1 } });

    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;
