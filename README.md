# GigFast Job Portal

A responsive job listing website with a private admin dashboard and fixed automated chat replies.

## Requirements
- Node.js 18 or newer
- VS Code (or another code editor)

## Setup in VS Code

1. Extract `gigfast-job-portal.zip`.
2. Open the extracted `gigfast-job-portal` folder in VS Code.
3. Open Terminal in VS Code.
4. Run:

   ```bash
   npm install
   ```

5. Copy `.env.example` to a new file named `.env`.
6. Edit `.env` and set a strong private admin password and a long random session secret. Example:

   ```env
   PORT=3000
   SESSION_SECRET=put-a-long-random-secret-here
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=your-own-strong-password
   ```

   Do not share `.env` or upload it to GitHub.

7. Start the website:

   ```bash
   npm start
   ```

8. Open `http://localhost:3000` for the public website.
9. Open `http://localhost:3000/admin` for the admin panel.

## Admin features
- Add, edit and delete job listings.
- Set job title, pay details, location, eligibility, description and work content.
- Set each job's Apply destination to an approved WhatsApp link or external HTTPS website.
- Change the website name and automated chat welcome/reply messages.

## Phone preview
Your phone and computer should be on the same Wi-Fi network. Find your computer's local IPv4 address, then open `http://COMPUTER-IP:3000` on your phone. Allow Node.js through your computer's private-network firewall if prompted. Do not expose this development server directly to the public internet.

## Before publishing
This starter stores data in a local JSON file and uses the default in-memory session store. It is suitable for local development and demonstration, not production hosting. Before public launch, use a managed database, persistent session store, HTTPS, secure hosting, backups, and proper monitoring. Review employment, privacy and consumer-protection requirements. Publish only genuine roles with clear employer identity, duties, eligibility and payment terms. Never ask applicants for OTPs, passwords, bank PINs or upfront fees.
