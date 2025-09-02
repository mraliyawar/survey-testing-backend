import { Router } from "express";
import Question from "../models/Question";
import Option from "../models/Option";

const r = Router();

// List (optionally filter by surveyId)
r.get("/", async (req, res, next) => {
  try {
    const { surveyId } = req.query as any;
    const filter: any = {};
    if (surveyId) filter.surveyId = surveyId;
    const list = await Question.find(filter).sort({ order: 1, createdAt: 1 });
    res.json(list);
  } catch (e) { next(e); }
});

// Get one
r.get("/:id", async (req, res, next) => {
  try {
    const q = await Question.findById(req.params.id);
    if (!q) return res.status(404).json({ message: "Not found" });
    res.json(q);
  } catch (e) { next(e); }
});

// Create
r.post("/", async (req, res, next) => {
  try {
    const created = await Question.create(req.body);
    res.status(201).json(created);
  } catch (e) { next(e); }
});

// Update
r.put("/:id", async (req, res, next) => {
  try {
    const updated = await Question.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: "Not found" });
    res.json(updated);
  } catch (e) { next(e); }
});

// Delete (+ cascade delete options for this question)
r.delete("/:id", async (req, res, next) => {
  try {
    const deleted = await Question.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Not found" });
    await Option.deleteMany({ questionId: deleted._id });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default r;
