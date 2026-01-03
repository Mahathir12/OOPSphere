# OOPSphere — RUET ECE Student Virtual Hub

OOPSphere is an all-in-one virtual student companion for **RUET ECE** (Series questions, quizzes, notebook, CGPA tools, announcements, student hub, emergency directory, and utilities like a Lab Report Cover Generator).

This repo is designed to be hosted on **GitHub Pages** (static frontend) with **Firebase** providing:
- Auth (Student / Teacher / Admin)
- Announcements delivered into each student's **Profile Inbox**
- Group chat rooms (batch + subject)
- Optional storage for shared hub resources

> ✅ Current build ships with **Demo AI** (offline) and demo data. You can later connect real AI.

---

## 1) Quick start (Local)
Just open `index.html` in a browser.

For best results (ES modules), run a simple local server:
```bash
python -m http.server 8080
# open http://localhost:8080
```

---

## 2) Deploy to GitHub Pages
1. Push this repo to GitHub
2. GitHub → **Settings → Pages**
3. Source: `main` → `/ (root)`
4. Save. Your site will be live.

---

## 3) Firebase setup (Option B)
This project includes Firebase scaffolding, rules, and a frontend config placeholder.

### Steps
1. Create a Firebase project
2. Enable **Authentication → Email/Password**
3. Create Firestore Database
4. Copy your Firebase config into: `js/firebase-config.js` (replace placeholders)
5. Deploy Firestore rules:
```bash
firebase deploy --only firestore
```

> If Firebase is not configured, the app falls back to **demo/local mode**.

---

## 4) Roles & permissions
- **Student**: view announcements, series, quizzes, notes, CGPA, tools; chat.
- **Teacher**: post course/lab announcements; moderate subject rooms.
- **Admin**: department + emergency announcements; manage users/roles; manage hub items.

Role is stored in Firestore under `/profiles/{uid}` as `role: "student" | "teacher" | "admin"`.

---

## 5) Logo replacement
Replace these files with your own:
- `assets/icons/logo-512.png`
- `assets/icons/logo-192.png`
- `assets/icons/favicon-32.png`
- `assets/icons/logo.svg`

Sizes guide: see `docs/LOGO_GUIDE.md`

---

## 6) Demo AI behavior
The AI tab runs offline. It uses:
- keyword-based routing (ECE concepts)
- canned examples + a short "next steps"

See: `docs/DEMO_AI.md`

---

## Founders
- Mahathir Mohammad Mahi
- Moshiour Rahman
- Md. Mobaseruzzaman Siam


## Updates (v2)
- **Home page** landing route with quick links.
- **Syllabus-based CGPA**: preloaded RUET ECE semester-wise subjects + credits, editable per semester.
- **Teachers** directory seeded from syllabus, with local custom additions.
- Included RUET ECE syllabus PDF in `assets/docs/`.
