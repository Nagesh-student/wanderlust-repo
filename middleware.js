const Listing = require("./models/listing");
const ExpressError = require("./utils/ExpressError.js");

// 🔥 FIX: correct import (important)
const schemas = require("./schema.js");

const listingSchema = schemas.listingSchema;
const reviewSchema = schemas.reviewSchema;


// ================= LOGIN CHECK =================
module.exports.isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    req.session.redirectUrl = req.originalUrl;
    req.flash("error", "You must be logged in");
    return res.redirect("/login");
  }
  next();
};


// ================= SAVE REDIRECT =================
module.exports.saveRedirectUrl = (req, res, next) => {
  res.locals.redirectUrl = req.session.redirectUrl || "/listings";
  next();
};


// ================= OWNER CHECK =================
module.exports.isOwner = async (req, res, next) => {
  let { id } = req.params;

  let listing = await Listing.findById(id);

  if (!listing) {
    req.flash("error", "Listing not found");
    return res.redirect("/listings");
  }

  if (!listing.owner.equals(req.user._id)) {
    req.flash("error", "Not owner");
    return res.redirect(`/listings/${id}`);
  }

  next();
};


// ================= LISTING VALIDATION =================
module.exports.validateListing = (req, res, next) => {

  // 🔥 SAFETY CHECK (prevents your crash)
  if (!listingSchema) {
    throw new Error("listingSchema is undefined → check schema.js export");
  }

  let { error } = listingSchema.validate(req.body);

  if (error) {
    let msg = error.details.map((e) => e.message).join(",");
    throw new ExpressError(400, msg);
  }

  next();
};


// ================= REVIEW VALIDATION =================
module.exports.validateReview = (req, res, next) => {

  // 🔥 SAFETY CHECK
  if (!reviewSchema) {
    throw new Error("reviewSchema is undefined → check schema.js export");
  }

  let { error } = reviewSchema.validate(req.body);

  if (error) {
    let msg = error.details.map((e) => e.message).join(",");
    throw new ExpressError(400, msg);
  }

  next();
};