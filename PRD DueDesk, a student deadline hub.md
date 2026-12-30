# PRD: DueDesk, an Android deadline app

Dec 30, 2026 · @Jahidul Islam shuvo

## Problem and goals

DueDesk (working name) is a lightweight Android app that puts every university task in one dated list and reminds you early enough to finish it. Today, deadlines are split across the portal, class announcements, friends and notes you can’t find again.

**User:** a student at World University of Bangladesh. Version 1 is for you; classmates come later.

**Version 1 succeeds if, over one semester:**

- No submission or quiz is missed.
- Adding an offline task takes under 15 seconds.
- You never have to ask a friend what is due.

**Not in version 1:** submitting work, grades, chat, iPhone support, accounts or a server.

## How the portal feeds data

The portal [runs on Moodle](https://elearning.org.bd/login/index.php), and Moodle can [export your calendar as a private URL](https://docs.moodle.org/405/en/calendar/export). The app reads that URL directly from your phone, so it never needs your password.

![Diagram: Two ways in, one list, one reminder engine (data flow from portal and manual entry to reminders)](images/chart-251a344ae21de08f.png)

+ Portal (automatic) · Moodle calendar feed
+ Class and offline (manual) · Quick add or pasted notice
+ Inbox, then task list (highlighted) · You confirm type and date
+ Reminder engine · Lead time by work type
+ Your phone · Android notification
+ Portal (automatic) → Inbox, then task list
+ Class and offline (manual) → Inbox, then task list
+ Inbox, then task list → Reminder engine
+ Reminder engine → Your phone

**One-time setup:** log in, open Calendar, choose Export calendar, pick events related to courses, then Get URL address. Paste the URL into DueDesk. Treat it like a password.

**Not yet verified:** whether your university has export switched on. It needs a test from your login.

**What your screenshots show about the data:**

| Seen on the portal | Product rule |
| --- | --- |
| Quiz 2 closes 7 Dec, but its text gives 71F the date 5 Dec | Portal items can be overridden; flag section-wise dates in descriptions |
| Assignment due 00:00 on 8 Dec | Show it as “Mon 7 Dec, midnight” |
| Quiz open for only 10 minutes, 10:00 to 10:10 PM | Remind against the opening time |
| “Spring 2026” quiz inside a Fall 2026 course | Never work out dates or semester from titles |
| Submission status appears on the assignment page | Version 1: you tap Done; don’t rely on the feed for this |

## Features and priority logic

The list is ordered by **when you must start**, not only by when it is due. Start date = deadline minus the lead time for that work type.

**Must have**

- Portal sync when the app opens and in the background, with no duplicates and with date changes flagged.
- Quick add: title, course, date, work type. Course and type are one-tap chips.
- Paste a WhatsApp or forum notice and get a pre-filled task to confirm.
- Inbox for new portal items that need a work type.
- Status: To do, Doing, Done (submitted).
- Your own date and notes override the portal and survive the next sync.
- Works offline, with all tasks stored on the phone.
- Backup and restore to a file, so reinstalling doesn’t lose manual tasks.
- Search, course filter and a history of completed tasks.

**Version 1.5:** home screen widget with the next three deadlines, share a WhatsApp message straight into the app, photo of the whiteboard or question paper on a task.

**Later:** shared class task list (this one needs a server).

**Priority groups, top to bottom**

| Group | Rule |
| --- | --- |
| Overdue | Deadline passed, not done |
| Do now | Start date is today or earlier |
| Coming up | Start date within 7 days |
| Later | Everything else |

Inside a group, the earlier deadline comes first. On a tie, exams and quizzes go above assignments.

## Reminder rules

The work type sets the reminders. The portal can’t know whether something is handwritten, so you pick it once in the Inbox.

| Work type | Start reminder | Follow-ups |
| --- | --- | --- |
| Handwritten | 3 days before | 1 day before, morning of the deadline |
| Computer or Word file | 1 day before | 3 hours before |
| Forum post | 1 day before | 3 hours before |
| Timed online quiz | 1 day before opening | 1 hour and 10 minutes before opening |
| On-campus quiz or exam | 3 days before | Evening before |

- A task with no type yet gets the handwritten schedule, the safest one.
- A task added late sends one reminder at once, not a burst of missed ones.
- A digest at 8 PM lists what is due in the next 3 days.
- No ordinary reminders from 12 AM to 7 AM. Send them earlier instead.
- Done cancels all remaining reminders for that task.

## Notification guidelines

Every notification says what is due, when, and what to do now.

**Example:** title “Electronic Devices · Handwritten”, body “Assignment 2 is due Thu 9 PM. Start writing today.”

| Channel | Used for | Behaviour |
| --- | --- | --- |
| Urgent | Quizzes, deadlines within 3 hours | Sound and pop-up |
| Reminders | Start and follow-up reminders | Sound |
| Daily digest | 8 PM summary | Silent |
| App status | No sync for 24 hours, date changed | Silent |

- **Actions:** Done, Snooze 1 hour, Snooze to 8 PM. Tapping opens the task.
- Snooze never goes past the deadline.
- Several reminders at the same time are grouped into one.
- Reminders are restored after the phone restarts.
- Editing or finishing a task updates its scheduled reminders.

**Permissions, asked in context**

1. Notifications: after the first task is saved, with one line explaining why.
2. Exact alarms: when the first quiz is added.
3. Battery optimisation: a short guide for the phone brand, then a test notification.

## Screens and UX

Four main screens with a bottom navigation bar, Today as home, and a three-step first-run setup: portal URL, notifications, test alert.

| Screen | What it holds | Main action |
| --- | --- | --- |
| Today | Priority groups as a single list | Mark done |
| Inbox | New and changed portal items | Set work type |
| Calendar | Month view with date-sorted agenda | Open a task |
| Settings | Portal URL, lead times, quiet hours, backup, last sync | Sync now |

Quick add is a bottom sheet opened from a floating button on every screen.

**Task row:** title, course, “Due in 2 days, Thu 9 PM”, work-type icon, and a source tag (Portal or Manual). Urgency uses a label plus colour, never colour alone.

**States to design:** no courses yet (between semesters), sync failed, expired portal URL, nothing due, date changed by teacher.

**Figma components:** task row, type chip, group header, bottom sheet, sync banner. Use variables for urgency colours and both themes.

## Tech and build plan

Build the UI in React and wrap it with Capacitor as an Android APK. Everything runs on the phone.

| Layer | Choice |
| --- | --- |
| App | React, TypeScript, Vite, Tailwind, Capacitor |
| Storage | SQLite on the phone |
| Sync | Native HTTP on app open, [Background Runner](https://capacitorjs.com/docs/apis/background-runner) when closed |
| Feed parsing | ical.js |
| Notifications | Capacitor Local Notifications |
| Backup | Export and import a JSON file |

Background Runner runs apart from the app screen with a limited set of tools. It saves the fetched feed to its key-value store, and the app merges it into SQLite on the next open.

**Core task fields:** id, portal event id, title, course, work type, opens at, due at, override due at, source, status, notes.

**Phases**

1. Test the export URL, then test background sync and alarms on your own phone.
2. Manual add, priority list and local notifications.
3. Portal sync, Inbox and change detection.
4. Backup, paste-to-task and visual polish.
5. Share the APK with a few classmates, then write the portfolio case study.

## Risks and open questions

| Risk | Fallback |
| --- | --- |
| Calendar export is switched off | Paste-to-task and manual add; ask university IT about access |
| A teacher posts a task with no date | It never reaches the feed, so add it manually |
| Sync silently stops | Show last sync time and send an alert after 24 hours without one |
| Portal URL leaks | Store it encrypted; reset the token in Moodle if exposed |

**Android limits:** background sync is not guaranteed and some phones [restrict it to save battery](https://capacitorjs.com/docs/v7/apis/background-runner). If there has been no sync that day, an evening reminder asks you to open the app.

**Sharing the APK:** Google’s developer verification is [due to expand worldwide in 2027](https://android-developers.googleblog.com/2026/03/android-developer-verification.html). Plan to register before sharing widely.

Subscribing the URL in Google Calendar works as a stopgap, but [updates can take up to a day](https://nocal.app/help/ics-and-subscriptions/why-subscribed-calendars-dont-update-instantly). That is too slow for short-notice quizzes.

**Open questions**

- [ ] Does your Export calendar page give a URL?
- [ ] Do forum assignments show up in the portal calendar?
- [ ] What do the portal’s bell and the Moodle mobile app already notify you about?
- [ ] Which phone and Android version will you use?
