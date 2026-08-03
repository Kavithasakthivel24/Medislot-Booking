import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Verifies the Bearer token and attaches req.user
export async function protect(req, res, next) {
  let token;
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token provided" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "Not authorized, user no longer exists" });
    }
    if (user.isActive === false) {
      return res.status(401).json({ message: "This account has been deactivated" });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Not authorized, token invalid or expired" });
  }
}

// Restricts a route to one or more roles, e.g. authorize('nurse', 'doctor')
export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "You do not have permission to perform this action" });
    }
    next();
  };
}

// Attaches req.user if a valid token is present, but does not block the request otherwise.
// Used on routes like "create appointment" that support both guest and logged-in bookings.
export async function attachUserIfPresent(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(" ")[1];
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user) req.user = user;
    } catch {
      // ignore invalid token for optional auth
    }
  }
  next();
}

// Verifies a short-lived guest lookup token (minted by verifyLookupOtp after
// a guest proves control of a phone number) and attaches req.lookupPhone.
// Deliberately separate from protect() above — this token proves control of
// a phone number, not a User account, so it must never be accepted by routes
// that expect a real req.user.
export function requireLookupToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;

  if (!token) {
    return res.status(401).json({ message: "Missing lookup token" });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.purpose !== "guest_lookup" || !decoded.phone) {
      return res.status(401).json({ message: "Invalid lookup token" });
    }
    req.lookupPhone = decoded.phone;
    next();
  } catch {
    return res.status(401).json({ message: "Lookup session expired. Please verify your phone number again." });
  }
}

// Accepts EITHER a real user token (attaches req.user, same as protect()) OR
// a guest phone-lookup token (attaches req.lookupPhone, same as
// requireLookupToken() above) — whichever the caller happens to be holding.
// Used on cancel/reschedule: a signed-in patient has a user token; a guest
// who verified their phone via the OTP flow only ever has a lookup token,
// and previously had no way to cancel/reschedule at all because those routes
// required a real user token. The controller is still responsible for
// checking that a lookup-token holder's phone actually matches the
// appointment being touched — this middleware only establishes *which* of
// the two the caller is, not that they're allowed to act on this particular
// appointment.
export async function protectOrLookup(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;

  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token provided" });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Not authorized, token invalid or expired" });
  }

  if (decoded.purpose === "guest_lookup") {
    if (!decoded.phone) {
      return res.status(401).json({ message: "Invalid lookup token" });
    }
    req.lookupPhone = decoded.phone;
    return next();
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    return res.status(401).json({ message: "Not authorized, user no longer exists" });
  }
  if (user.isActive === false) {
    return res.status(401).json({ message: "This account has been deactivated" });
  }
  req.user = user;
  next();
}
