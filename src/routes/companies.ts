import { Router } from "express";
import Company from "../models/Company";

const r = Router();

// LIST (oldest → newest so newly added is LAST)
r.get("/", async (_req, res, next) => {
  try {
    const list = await Company.find().sort({ createdAt: 1 }); // ASC
    res.json(list.map((c) => c.toJSON()));
  } catch (e) {
    next(e);
  }
});

// GET ONE
r.get("/:id", async (req, res, next) => {
  try {
    const doc = await Company.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Not found" });
    res.json(doc.toJSON());
  } catch (e) {
    next(e);
  }
});

// CREATE (accepts logoUrls[] OR legacy logoUrl)
r.post("/", async (req, res, next) => {
  try {
    const { name, logoUrl, logoUrls } = req.body as {
      name: string;
      logoUrl?: string;
      logoUrls?: string[];
    };

    const doc = await Company.create({
      name,
      logoUrl, // kept in case you still want a single
      logoUrls: Array.isArray(logoUrls)
        ? logoUrls
        : logoUrl
        ? [logoUrl]
        : [],
    });

    res.status(201).json(doc.toJSON());
  } catch (e) {
    next(e);
  }
});

// UPDATE (same shape as create)
r.put("/:id", async (req, res, next) => {
  try {
    const { name, logoUrl, logoUrls } = req.body as {
      name?: string;
      logoUrl?: string;
      logoUrls?: string[];
    };

    const doc = await Company.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Not found" });

    if (name !== undefined) doc.name = name;
    if (Array.isArray(logoUrls)) {
      doc.logoUrls = logoUrls;
    } else if (logoUrl !== undefined) {
      // allow legacy single to overwrite array
      doc.logoUrls = logoUrl ? [logoUrl] : [];
      doc.logoUrl = logoUrl;
    }

    await doc.save();
    res.json(doc.toJSON());
  } catch (e) {
    next(e);
  }
});

// DELETE
r.delete("/:id", async (req, res, next) => {
  try {
    const del = await Company.findByIdAndDelete(req.params.id);
    if (!del) return res.status(404).json({ error: "Not found" });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default r;
