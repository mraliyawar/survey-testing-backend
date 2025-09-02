// import { Router } from "express";
// import Option from "../models/Option";

// const r = Router();

// // List (optionally filter by questionId)
// r.get("/", async (req, res, next) => {
//   try {
//     const { questionId } = req.query as any;
//     const filter: any = {};
//     if (questionId) filter.questionId = questionId;
//     const list = await Option.find(filter).sort({ order: 1, createdAt: 1 });
//     res.json(list);
//   } catch (e) { next(e); }
// });

// // Get one
// r.get("/:id", async (req, res, next) => {
//   try {
//     const o = await Option.findById(req.params.id);
//     if (!o) return res.status(404).json({ message: "Not found" });
//     res.json(o);
//   } catch (e) { next(e); }
// });

// // Create
// r.post("/", async (req, res, next) => {
//   try {
//     const created = await Option.create(req.body);
//     res.status(201).json(created);
//   } catch (e) { next(e); }
// });

// // Update
// r.put("/:id", async (req, res, next) => {
//   try {
//     const updated = await Option.findByIdAndUpdate(req.params.id, req.body, { new: true });
//     if (!updated) return res.status(404).json({ message: "Not found" });
//     res.json(updated);
//   } catch (e) { next(e); }
// });

// // Delete
// r.delete("/:id", async (req, res, next) => {
//   try {
//     const deleted = await Option.findByIdAndDelete(req.params.id);
//     if (!deleted) return res.status(404).json({ message: "Not found" });
//     res.json({ ok: true });
//   } catch (e) { next(e); }
// });

// export default r;

// server/src/routes/options.ts
import { Router } from "express";
import Option from "../models/Option";

const router = Router();

// GET /api/options?questionId=...
router.get("/", async (req, res, next) => {
  try {
    const { questionId } = req.query as { questionId?: string };
    const q: any = {};
    if (questionId) q.questionId = questionId;
    const rows = await Option.find(q).sort({ createdAt: 1 });
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

// POST /api/options
router.post("/", async (req, res, next) => {
  try {
    const {
      questionId,
      text,
      optionText, // tolerate alternative names
      option,
      label,
      risk,
    } = req.body;

    const normalizedText = text || optionText || option || label;
    if (!questionId) return res.status(400).json({ error: "questionId is required" });
    if (!normalizedText) return res.status(400).json({ error: "Option text is required" });

    let normalizedRisk = String(risk || "Green").toLowerCase();
    if (["green", "amber", "red"].indexOf(normalizedRisk) === -1) normalizedRisk = "green";
    const RiskProper = normalizedRisk.charAt(0).toUpperCase() + normalizedRisk.slice(1); // Green/Amber/Red

    const created = await Option.create({
      questionId,
      text: normalizedText,
      risk: RiskProper,
    });

    res.status(201).json(created);
  } catch (e) {
    next(e);
  }
});

// PUT /api/options/:id
router.put("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const body: any = { ...req.body };
    if (!body.text) body.text = body.optionText || body.option || body.label;

    if (body.risk) {
      const low = String(body.risk).toLowerCase();
      if (["green", "amber", "red"].includes(low)) {
        body.risk = low.charAt(0).toUpperCase() + low.slice(1);
      } else {
        delete body.risk;
      }
    }

    const updated = await Option.findByIdAndUpdate(id, body, { new: true });
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  } catch (e) {
    next(e);
  }
});

// DELETE /api/options/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const ok = await Option.findByIdAndDelete(id);
    if (!ok) return res.status(404).json({ error: "Not found" });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;
