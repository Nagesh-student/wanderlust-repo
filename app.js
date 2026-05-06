if (process.env.NODE_ENV !== "production") {
  require("dotenv").config();
}

const express = require("express");
const app = express();

const mongoose = require("mongoose");
const path = require("path");

const session = require("express-session");
const MongoStore = require("connect-mongo");

const flash = require("connect-flash");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");

const passport = require("passport");
const LocalStrategy = require("passport-local");

const User = require("./models/user.js");

// ROUTES
const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

// ================= VIEW ENGINE =================
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.engine("ejs", ejsMate);

// ================= MIDDLEWARE =================
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static("uploads"));

// ================= DB =================
const dbUrl = process.env.ATLASDB_URL;

if (!dbUrl) {
  throw new Error("ATLASDB_URL is missing in .env file");
}

mongoose
  .connect(dbUrl)
  .then(() => {
    console.log("MongoDB connected");

    // ✅🔥 FIXED SESSION STORE
    const store = MongoStore.create({
      mongoUrl: dbUrl,
      dbName: "wanderlust",              // 🔥 VERY IMPORTANT FIX
      collectionName: "sessions",        // 🔥 ADD THIS
      ttl: 7 * 24 * 60 * 60,             // 🔥 ADD THIS
    });

    store.on("error", (err) => {
      console.log("SESSION STORE ERROR:", err);
    });

    app.use(
      session({
        store: store,
        secret: "mysupersecretcode",
        resave: false,
        saveUninitialized: false,
        cookie: {
          maxAge: 7 * 24 * 60 * 60 * 1000,
          httpOnly: true,
        },
      })
    );

    // ================= FLASH =================
    app.use(flash());

    // ================= PASSPORT =================
    app.use(passport.initialize());
    app.use(passport.session());

    passport.use(new LocalStrategy(User.authenticate()));
    passport.serializeUser(User.serializeUser());
    passport.deserializeUser(User.deserializeUser());

    // ================= LOCALS =================
    app.use((req, res, next) => {
      res.locals.success = req.flash("success");
      res.locals.error = req.flash("error");
      res.locals.currUser = req.user || null;
      next();
    });

    // ================= ROUTES =================
    app.use("/listings", listingRouter);
    app.use("/listings/:id/reviews", reviewRouter);
    app.use("/", userRouter);

    // ================= ERROR HANDLING =================
    app.all("*", (req, res) => {
      res.status(404).send("Page Not Found");
    });

    app.use((err, req, res, next) => {
      console.log("ERROR:", err);

      if (res.headersSent) return next(err); // 🔥 FIX HEADERS ERROR

      res
        .status(err.statusCode || 500)
        .send(err.message || "Something went wrong");
    });

    // ================= START SERVER =================
    app.listen(8080, () => {
      console.log("Server running on port 8080");
    });
  })
  .catch((err) => {
    console.log("DB Connection Error:", err);
  });