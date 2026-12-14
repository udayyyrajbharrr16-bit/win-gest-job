
"use strict";

const $ = (selector) => document.querySelector(selector);

let allJobs = [];
let currentJob = null;

let chatWelcome = "Hello! Welcome to GigFast.";
let chatMessages = [];

// FINAL APPLY BUTTON
const finalApply = document.createElement("button");

finalApply.type = "button";
finalApply.className = "apply-btn wide";
finalApply.textContent = "Apply For Job";
finalApply.hidden = true;

finalApply.style.display = "none";
finalApply.style.width = "100%";
finalApply.style.textAlign = "center";
finalApply.style.margin = "12px 0";

// Add final button below chat messages
$("#chatMessages").insertAdjacentElement("afterend", finalApply);


// LOAD JOBS
async function loadJobs() {

    try {

        const res = await fetch("/api/public");

        if (!res.ok) {
            throw new Error("Could not load jobs.");
        }

        const data = await res.json();

        document.title = `${data.brand || "GigFast"} - Find Work`;

        $(".brand").textContent = data.brand || "GigFast";

        allJobs = Array.isArray(data.jobs) ? data.jobs : [];

        chatWelcome = data.chatWelcome || chatWelcome;

        chatMessages = Array.isArray(data.chatMessages)
            ? data.chatMessages
            : [];

        renderJobs(allJobs);

    } catch (error) {

        console.error(error);

        $("#jobList").textContent =
            "Could not load jobs. Please refresh.";

    }
}


// RENDER JOBS
function renderJobs(jobs) {

    $("#jobCount").textContent = `${jobs.length} jobs`;

    const list = $("#jobList");

    list.replaceChildren();

    if (!jobs.length) {

        list.textContent = "No jobs found. Try another search.";

        return;
    }

    jobs.forEach(job => {

        const card = document.createElement("article");

        card.className = "job-card";

        const row = document.createElement("div");

        row.className = "job-title-row";

        const title = document.createElement("button");

        title.className = "card-open";
        title.type = "button";

        const h = document.createElement("h2");

        h.textContent = job.title;

        title.append(h);

        title.addEventListener("click", () => {
            openJob(job.id);
        });

        const salary = document.createElement("div");

        salary.className = "salary";

        salary.textContent =
            job.salary || "Salary details provided by employer";

        row.append(title, salary);

        const tags = document.createElement("div");

        tags.className = "tags";

        (job.tags || []).forEach(tag => {

            const el = document.createElement("span");

            el.className = "tag";
            el.textContent = tag;

            tags.append(el);

        });

        const bottom = document.createElement("div");

        bottom.className = "job-bottom";

        const loc = document.createElement("span");

        loc.textContent = job.location || "Location not specified";

        const apply = document.createElement("button");

        apply.type = "button";
        apply.className = "apply-btn";
        apply.textContent = job.applyLabel || "Apply";

        // IMPORTANT:
        // First open work content, NOT chat.
        apply.addEventListener("click", () => {
            openJob(job.id);
        });

        bottom.append(loc, apply);

        card.append(row, tags, bottom);

        list.append(card);

    });

}


// OPEN JOB DETAILS / WORK CONTENT
function openJob(id) {

    currentJob = allJobs.find(job => job.id === id);

    if (!currentJob) return;

    const d = $("#jobDetail");

    d.replaceChildren();

    const h = document.createElement("h2");

    h.className = "detail-title";

    h.textContent = currentJob.title;

    d.append(h);

    const fields = [
        ["Salary / payment", currentJob.salary],
        ["Location", currentJob.location],
        ["Age / eligibility", currentJob.age],
        ["Work content", currentJob.workContent],
        ["Job description", currentJob.description]
    ];

    fields.forEach(([label, value]) => {

        if (!value) return;

        const block = document.createElement("div");

        block.className = "detail-block";

        const strong = document.createElement("strong");

        strong.textContent = label + ": ";

        block.append(
            strong,
            document.createTextNode(value)
        );

        d.append(block);

    });

    $("#detailApply").textContent =
        "Apply For Job";

    $("#jobDialog").showModal();

}


// FIRST APPLY BUTTON
// Work Content -> Automated Chat
$("#detailApply").addEventListener("click", event => {

    event.preventDefault();

    if (!currentJob) return;

    beginApplication(currentJob);

});


// START APPLICATION AND OPEN AUTOMATED CHAT
function beginApplication(job) {

    if (!job) return;

    if (!job.applyUrl) {

        alert("Application link is not available.");

        return;
    }

    currentJob = job;

    if ($("#jobDialog").open) {

        $("#jobDialog").close();

    }

    const messages = $("#chatMessages");

    messages.replaceChildren();

    // Show admin-controlled welcome messages
    if (chatMessages.length) {

        chatMessages.forEach(message => {

            addBubble(message, "bot");

        });

    } else {

        addBubble(chatWelcome, "bot");

    }

    // Job-specific automated message
    addBubble(
        `You selected: ${job.title}`,
        "bot"
    );

    addBubble(
        "Thank you for your interest! Please confirm your application by clicking the button below.",
        "bot"
    );

    // Show final Apply button
    finalApply.textContent = "Apply For Job";

    finalApply.hidden = false;

    finalApply.style.display = "block";

    // Open chat automatically
    $("#chatPanel").classList.remove("hidden");

    $("#chatInput").focus();

    messages.scrollTop = messages.scrollHeight;

}


// FINAL APPLY BUTTON -> REDIRECT
finalApply.addEventListener("click", () => {

    if (!currentJob || !currentJob.applyUrl) {

        addBubble(
            "Application link is not available.",
            "bot"
        );

        return;
    }

    try {

        const url = new URL(currentJob.applyUrl);

        if (
            url.protocol !== "http:" &&
            url.protocol !== "https:"
        ) {

            throw new Error("Invalid application URL.");

        }

        // Redirect to the job's saved application link
        window.location.assign(url.href);

    } catch (error) {

        addBubble(
            "Invalid application link. Please contact support.",
            "bot"
        );

    }

});


// CLOSE JOB DETAILS
$("#closeJob").addEventListener("click", () => {

    $("#jobDialog").close();

});


// SEARCH TOGGLE
$("#searchToggle").addEventListener("click", () => {

    $("#searchArea").classList.toggle("hidden");

    if (!$("#searchArea").classList.contains("hidden")) {

        $("#searchInput").focus();

    }

});


// SEARCH JOBS
$("#searchInput").addEventListener("input", event => {

    const q = event.target.value.toLowerCase().trim();

    const filteredJobs = allJobs.filter(job => {

        const searchable = [

            job.title,
            job.salary,
            job.location,
            job.description,
            job.workContent,
            ...(job.tags || [])

        ].join(" ").toLowerCase();

        return searchable.includes(q);

    });

    renderJobs(filteredJobs);

});


// CHAT BUBBLES
function addBubble(text, who) {

    const bubble = document.createElement("div");

    bubble.className = `bubble ${who}`;

    bubble.textContent = String(text || "");

    $("#chatMessages").append(bubble);

    $("#chatMessages").scrollTop =
        $("#chatMessages").scrollHeight;

}


// MANUAL CHAT LAUNCHER
$("#chatLauncher").addEventListener("click", () => {

    $("#chatPanel").classList.toggle("hidden");

});


// CLOSE CHAT
$("#closeChat").addEventListener("click", () => {

    $("#chatPanel").classList.add("hidden");

});


// AUTOMATED CHAT MESSAGES
$("#chatForm").addEventListener("submit", async event => {

    event.preventDefault();

    const input = $("#chatInput");

    const message = input.value.trim();

    if (!message) return;

    addBubble(message, "user");

    input.value = "";

    try {

        const res = await fetch("/api/chat", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message
            })

        });

        const data = await res.json();

        if (!res.ok) {

            throw new Error(
                data.error || "Chat response failed."
            );

        }

        addBubble(
            data.reply || "Please try again.",
            "bot"
        );

    } catch (error) {

        addBubble(
            error.message || "Connection error. Please try again.",
            "bot"
        );

    }

});


// START WEBSITE
loadJobs();
