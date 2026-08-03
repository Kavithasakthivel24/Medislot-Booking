import User from "../models/User.js";
import { generateToken } from "../utils/generateToken.js";
import { logActivity } from "../utils/logActivity.js";

// @route  POST /api/auth/register
// @access Public
// Patient self-signup only. Any "role" sent in the body is ignored — staff
// accounts (doctor/nurse/receptionist/admin) are provisioned separately by an
// admin via POST /api/staff, which requires an authenticated admin token.
// Trusting a client-supplied role here used to let anyone curl themselves a
// doctor or admin account, so this endpoint no longer looks at req.body.role at all.
export async function register(req, res, next) {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !password || (!email && !phone)) {
      return res.status(400).json({ message: "Name, password, and an email or phone are required" });
    }

    const orClauses = [];
    if (email) orClauses.push({ email });
    if (phone) orClauses.push({ phone });

    const existing = orClauses.length ? await User.findOne({ $or: orClauses }) : null;
    if (existing) {
      return res.status(400).json({ message: "An account with that email or phone already exists" });
    }

    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: "patient",
    });

    res.status(201).json({
      user: user.toSafeObject(),
      token: generateToken(user._id),
    });
  } catch (err) {
    next(err);
  }
}

// @route  POST /api/auth/login
// @access Public
export async function login(req, res, next) {
  try {
    const { identifier, password } = req.body; // identifier = email or phone

    if (!identifier || !password) {
      return res.status(400).json({ message: "Email/phone and password are required" });
    }

    const user = await User.findOne({
      $or: [{ email: identifier.toLowerCase() }, { phone: identifier }],
    })
      .select("+password")
      .populate("doctorProfile");

    if (!user || !(await user.matchPassword(password))) {
      logActivity("login_failed", `Failed login attempt for "${identifier}"`, user?._id);
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.isActive === false) {
      logActivity("login_failed", `Deactivated account tried to log in: ${user.name}`, user._id);
      return res.status(403).json({ message: "This account has been deactivated. Contact an admin." });
    }

    logActivity("login_success", `${user.name} logged in`, user._id);

    res.json({
      user: user.toSafeObject(),
      token: generateToken(user._id),
    });
  } catch (err) {
    next(err);
  }
}

// @route  GET /api/auth/me
// @access Private
export async function getMe(req, res) {
  const user = await req.user.populate("doctorProfile");
  res.json({ user: user.toSafeObject() });
}
