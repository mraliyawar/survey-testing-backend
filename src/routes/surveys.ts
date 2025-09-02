// server/src/routes/surveys.ts
import { Router } from "express";
import Survey from "../models/Survey";

const r = Router();

// Small helper to generate a URL-safe token
function makeToken(length = 12) {
  const chars =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let s = "";
  for (let i = 0; i < length; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

// Compute the public base for links (frontend base)
function publicBase(req: any) {
  // Use env in dev/prod, fallback to the current host
  return process.env.PUBLIC_SURVEY_BASE ?? `${req.protocol}://${req.get("host")}`;
}

// List surveys (+computed url)
r.get("/", async (req, res, next) => {
  try {
    const { companyId } = req.query as any;
    const filter: any = {};
    if (companyId) filter.companyId = companyId;

    const list = await Survey.find(filter).sort({ createdAt: 1 });
    const base = publicBase(req);

    res.json(
      list.map((s) => ({
        ...s.toJSON(),
        url: s.publicToken ? `${base}/s/${s.publicToken}` : null,
      }))
    );
  } catch (e) {
    next(e);
  }
});

// Get one
r.get("/:id", async (req, res, next) => {
  try {
    const s = await Survey.findById(req.params.id);
    if (!s) return res.status(404).json({ message: "Not found" });

    const base = publicBase(req);
    res.json({
      ...s.toJSON(),
      url: s.publicToken ? `${base}/s/${s.publicToken}` : null,
    });
  } catch (e) {
    next(e);
  }
});

// Create
r.post("/", async (req, res, next) => {
  try {
    const s = await Survey.create({
      companyId: req.body.companyId,
      name: req.body.name,
      status: req.body.status ?? "ACTIVE",
    });
    res.status(201).json(s.toJSON());
  } catch (e) {
    next(e);
  }
});

// Update
r.put("/:id", async (req, res, next) => {
  try {
    const s = await Survey.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!s) return res.status(404).json({ message: "Not found" });

    const base = publicBase(req);
    res.json({
      ...s.toJSON(),
      url: s.publicToken ? `${base}/s/${s.publicToken}` : null,
    });
  } catch (e) {
    next(e);
  }
});

// Delete
r.delete("/:id", async (req, res, next) => {
  try {
    const s = await Survey.findByIdAndDelete(req.params.id);
    if (!s) return res.status(404).json({ message: "Not found" });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

// 👉 Create URL (generate and save token, return full public link)
r.post("/:id/create-url", async (req, res, next) => {
  try {
    const s = await Survey.findById(req.params.id);
    if (!s) return res.status(404).json({ message: "Not found" });

    if (!s.publicToken) {
      s.publicToken = makeToken(12);
      await s.save();
    }

    const base = publicBase(req);
    res.json({ token: s.publicToken, url: `${base}/s/${s.publicToken}` });
  } catch (e) {
    next(e);
  }
});

export default r;
