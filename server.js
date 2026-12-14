
require("dotenv").config();

const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const fs = require("fs");
const path = require("path");

const app = express();
app.set('trust proxy', 1);

const PORT = Number(process.env.PORT || 3000);

const DATA_DIR = path.join(__dirname, "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

// ================================
// ENVIRONMENT CHECK
// ================================

if (!process.env.SESSION_SECRET || !process.env.ADMIN_PASSWORD) {
    console.error("Missing SESSION_SECRET or ADMIN_PASSWORD in .env");
    process.exit(1);
}

if (process.env.ADMIN_PASSWORD === "ChangeThisPassword123!") {
    console.error("Please change the default admin password.");
    process.exit(1);
}

if (process.env.SESSION_SECRET.length < 32) {
    console.error("SESSION_SECRET must contain at least 32 characters.");
    process.exit(1);
}

// ================================
// INITIAL DATABASE
// ================================

const initialStore = {
    jobs: [
        {
            id: "job_demo_1",
            title: "Part-time Customer Support Assistant",
            salary: "Pay discussed transparently during interview",
            location: "Remote",
            tags: ["Remote", "Part-time", "Training provided"],
            age: "As permitted by applicable employment rules",
            description: "Help customers with basic questions through approved support channels. Review the role, duties and payment terms before accepting.",
            workContent: "Respond to customer questions and follow support guidelines.",
            applyUrl: "https://wa.me/910000000000",
            applyLabel: "Apply"
        }
    ],

    settings: {
        brand: "GigFast",
        chatWelcome: "Hello! How can I help you with this job?",
        chatReply: "Thanks for your message. Please review the job description and contact the employer for verified role details.",
        chatMessages: [
            "Hello! Welcome to GigFast.",
            "Please read the job description before applying."
        ]
    }
};

// ================================
// DATABASE FUNCTIONS
// ================================

function readStore() {
    try {
        fs.mkdirSync(DATA_DIR, { recursive: true });

        if (!fs.existsSync(STORE_FILE)) {
            fs.writeFileSync(
                STORE_FILE,
                JSON.stringify(initialStore, null, 2)
            );

            return JSON.parse(JSON.stringify(initialStore));
        }

        const data = JSON.parse(
            fs.readFileSync(STORE_FILE, "utf8")
        );

        return {
            jobs: Array.isArray(data.jobs) ? data.jobs : [],
            settings: {
                ...initialStore.settings,
                ...(data.settings || {})
            }
        };

    } catch (error) {
        console.error("Database error:", error.message);
        process.exit(1);
    }
}

let store = readStore();

function saveStore() {
    fs.mkdirSync(DATA_DIR, { recursive: true });

    const tempFile = STORE_FILE + ".tmp";

    fs.writeFileSync(
        tempFile,
        JSON.stringify(store, null, 2)
    );

    fs.renameSync(tempFile, STORE_FILE);
}

// ================================
// MIDDLEWARE
// ================================

app.disable("x-powered-by");

app.use(express.json({ limit: "100kb" }));

app.use(session({
    name: "gigfast.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        maxAge: 1000 * 60 * 60 * 8
    }
}));

app.use(
    "/api/admin/login",
    rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 8,
        standardHeaders: true,
        legacyHeaders: false
    })
);

// ================================
// ADMIN AUTHENTICATION
// ================================

const adminPasswordHash = bcrypt.hashSync(
    process.env.ADMIN_PASSWORD,
    12
);

function requireAdmin(req, res, next) {
    if (req.session && req.session.isAdmin) {
        return next();
    }

    return res.status(401).json({
        error: "Please log in as admin."
    });
}

function cleanText(value, max = 3000) {
    return typeof value === "string"
        ? value.trim().slice(0, max)
        : "";
}

function validHttpUrl(value) {
    try {
        const url = new URL(value);

        return (
            url.protocol === "http:" ||
            url.protocol === "https:"
        );

    } catch {
        return false;
    }
}

// ================================
// PUBLIC API
// ================================

app.get("/api/public", (req, res) => {
    res.json({
        brand: store.settings.brand,
        jobs: store.jobs,
        chatWelcome: store.settings.chatWelcome,
        chatMessages: store.settings.chatMessages
    });
});

// ================================
// AUTOMATED CHAT
// ================================

app.post("/api/chat", (req, res) => {
    const message = cleanText(req.body.message, 500);

    if (!message) {
        return res.status(400).json({
            error: "Please enter a message."
        });
    }

    res.json({
        reply: store.settings.chatReply
    });
});

// ================================
// ADMIN LOGIN
// ================================

app.post("/api/admin/login", async (req, res) => {
    try {
        const username = cleanText(req.body.username, 80);

        const password =
            typeof req.body.password === "string"
                ? req.body.password
                : "";

        const expectedUser =
            process.env.ADMIN_USERNAME || "admin";

        const ok =
            username === expectedUser &&
            await bcrypt.compare(password, adminPasswordHash);

        if (!ok) {
            return res.status(401).json({
                error: "Incorrect username or password."
            });
        }

        req.session.regenerate((error) => {
            if (error) {
                console.error(error);

                return res.status(500).json({
                    error: "Could not start admin session."
                });
            }

            req.session.isAdmin = true;

            req.session.save((saveError) => {
                if (saveError) {
                    console.error(saveError);

                    return res.status(500).json({
                        error: "Could not save admin session."
                    });
                }

                res.json({ ok: true });
            });
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            error: "Login server error."
        });
    }
});

// ================================
// CHECK LOGIN
// ================================

app.get("/api/admin/me", requireAdmin, (req, res) => {
    res.json({ ok: true });
});

// ================================
// ADMIN DATA
// ================================

app.get("/api/admin/data", requireAdmin, (req, res) => {
    res.json(store);
});

// ================================
// ADMIN LOGOUT
// ================================

app.post("/api/admin/logout", requireAdmin, (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                error: "Logout failed."
            });
        }

        res.clearCookie("gigfast.sid", {
            httpOnly: true,
            sameSite: "strict",
            secure: process.env.NODE_ENV === "production"
        });

        res.json({ ok: true });
    });
});

// ================================
// ADD JOB
// ================================

app.post("/api/admin/jobs", requireAdmin, (req, res) => {
    const body = req.body || {};

    const title = cleanText(body.title, 120);
    const applyUrl = cleanText(body.applyUrl, 1000);

    if (!title || !applyUrl || !validHttpUrl(applyUrl)) {
        return res.status(400).json({
            error: "A job title and valid HTTP/HTTPS application URL are required."
        });
    }

    const job = {
        id: "job_" + Date.now().toString(36) +
            Math.random().toString(36).slice(2, 7),

        title,
        salary: cleanText(body.salary, 160),
        location: cleanText(body.location, 100),

        tags: Array.isArray(body.tags)
            ? body.tags.slice(0, 6)
                .map(x => cleanText(x, 30))
                .filter(Boolean)
            : [],

        age: cleanText(body.age, 120),
        description: cleanText(body.description, 3000),
        workContent: cleanText(body.workContent, 3000),
        applyUrl,
        applyLabel: cleanText(body.applyLabel, 30) || "Apply"
    };

    store.jobs.unshift(job);

    saveStore();

    res.status(201).json(job);
});

// ================================
// EDIT JOB
// ================================

app.put("/api/admin/jobs/:id", requireAdmin, (req, res) => {
    const job = store.jobs.find(
        item => item.id === req.params.id
    );

    if (!job) {
        return res.status(404).json({
            error: "Job not found."
        });
    }

    const body = req.body || {};

    const title = cleanText(body.title, 120);
    const applyUrl = cleanText(body.applyUrl, 1000);

    if (!title || !applyUrl || !validHttpUrl(applyUrl)) {
        return res.status(400).json({
            error: "A job title and valid HTTP/HTTPS application URL are required."
        });
    }

    Object.assign(job, {
        title,
        salary: cleanText(body.salary, 160),
        location: cleanText(body.location, 100),

        tags: Array.isArray(body.tags)
            ? body.tags.slice(0, 6)
                .map(x => cleanText(x, 30))
                .filter(Boolean)
            : [],

        age: cleanText(body.age, 120),
        description: cleanText(body.description, 3000),
        workContent: cleanText(body.workContent, 3000),
        applyUrl,
        applyLabel: cleanText(body.applyLabel, 30) || "Apply"
    });

    saveStore();

    res.json(job);
});

// ================================
// DELETE JOB
// ================================

app.delete("/api/admin/jobs/:id", requireAdmin, (req, res) => {
    const previousLength = store.jobs.length;

    store.jobs = store.jobs.filter(
        job => job.id !== req.params.id
    );

    if (previousLength === store.jobs.length) {
        return res.status(404).json({
            error: "Job not found."
        });
    }

    saveStore();

    res.json({ ok: true });
});

// ================================
// WEBSITE & CHAT SETTINGS
// ================================

app.put("/api/admin/settings", requireAdmin, (req, res) => {
    const body = req.body || {};

    store.settings = {
        ...store.settings,

        brand: cleanText(body.brand, 50) || "GigFast",

        chatWelcome: cleanText(body.chatWelcome, 500),

        chatReply: cleanText(body.chatReply, 1000),

        chatMessages: Array.isArray(body.chatMessages)
            ? body.chatMessages.slice(0, 8)
                .map(x => cleanText(x, 500))
                .filter(Boolean)
            : []
    };

    saveStore();

    res.json({
        ok: true,
        settings: store.settings
    });
});

// ================================
// WEBSITE PAGES
// ================================

app.use(express.static(path.join(__dirname, "public")));

app.get("/admin", (req, res) => {
    res.sendFile(
        path.join(__dirname, "public", "admin.html")
    );
});

app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "public", "index.html")
    );
});

// UNKNOWN API ROUTES

app.use("/api", (req, res) => {
    res.status(404).json({
        error: "API endpoint not found."
    });
});

// GENERAL 404

app.use((req, res) => {
    res.status(404).send("Page not found.");
});

// ================================
// ERROR HANDLER
// ================================

app.use((error, req, res, next) => {
    console.error("Server error:", error);

    if (res.headersSent) {
        return next(error);
    }

    res.status(500).json({
        error: "Internal server error."
    });
});

// ================================
// START SERVER
// ================================

app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("GigFast server is running!");
    console.log(`Website: http://localhost:${PORT}`);
    console.log(`Admin:   http://localhost:${PORT}/admin`);
    console.log("--------------------------------");
});
