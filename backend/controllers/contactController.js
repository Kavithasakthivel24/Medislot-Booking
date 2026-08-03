import ContactMessage from "../models/ContactMessage.js";

// @route  POST /api/contact
// @access Public
export async function sendMessage(req, res, next) {
  try {
    const { name, email, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ message: "Name, email and message are required" });
    }
    const saved = await ContactMessage.create({ name, email, message });
    res.status(201).json({ message: "Message received", id: saved._id });
  } catch (err) {
    next(err);
  }
}
