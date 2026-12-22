 # METROS Study Hub — Complete project package

 This is the METROS Study Hub website. It contains the student experience and the administrator dashboard in one website and uses one Supabase project/database.

## What is included

### Student area
- Email/password registration and login.
- Five courses: Biochemistry, Histology, Physiology, Embryology and Gross Anatomy.
- Google Forms quiz links.
- Quiz previews show admin-entered question counts and estimated completion times when available.
- A first-steps checklist with account-specific progress saved in the current browser.
- A feedback form in Settings whose account-linked submissions are visible only to administrators.
- Notes, videos and textbook/reference resources in separate library tabs; Google Drive search and previews are grouped with textbooks and references.
- Personal results history and course performance chart.
- Quiz search and course/topic/difficulty filters, with per-account quiz favorites.
- Course-level review recommendations, a weekly quiz target and CSV/printable progress reports.
- Practice-score entry for private tracking.
- Question of the Day in **Classes / exams**, with one admin-scheduled multiple-choice question per UTC date, a once-daily popup after the streak check-in, and an administrator on/off control.
- Exam study plans generated from admin-set exam dates and the student's weekly study hours; generated tasks are saved on that browser.
- Topic-level results based on individually tagged quiz questions, plus a transparent exam-readiness indicator using each course's latest five quiz scores against a 70% benchmark.
- Permanent and rotating daily achievements, difficulty levels, progress bars, and Gem/XP rewards.
- A member-only Study Tools page with separate timetable creation and weekly-view sections, plus categorized flashcard decks, per-card editing/deletion and guided review with Again/Hard/Good/Easy scheduling.
- Quiz unlocks cost 10 Gems; creating a flashcard deck costs 5 Gems, while adding cards is free.
- Overall, course, weekly, most-improved and recent-activity leaderboards.
- Display name and leaderboard opt-in controls.
- Shop-managed design-token themes; the equipped theme controls colours, typography, textures, borders, card/button effects and motion across the website and mobile layout.
- Medical-school, year-of-study, specialty-interest, favourite-course and optional quiz-rank details.
- A responsive medical-student profile with study metrics, saved resources, study-group access and a photo-backed global avatar, plus shop-unlocked avatars, profile skins, frames and titles.
- Profile photos compressed to WebP and stored in the private `profile-photos` Supabase Storage bucket, with short-lived signed URLs for member avatars and a browser-local fallback for local testing.
- Profile preference to show or hide the photo in the profile header banner while keeping the avatar photo enabled.
- Saved study resources synced to the signed-in profile.
- Recently opened quizzes and resources with account-synced links to reopen them; Google Forms controls whether an in-progress answer draft can resume.
- A configurable, non-blocking focus timer with pause/reset and an optional five-minute break.
- Private, account-synced notes attached to saved resources.
- Home dashboard section visibility preferences in **Settings → Appearance**, synced across devices.
- A theme-coloured left navigation drawer and a right-side settings drawer, with the admin dashboard shown to admins.
- Account, appearance, notification, privacy/security and motion/visual preferences, including dark mode, region/time-zone formatting, quiet hours, activity consent and sign-out of other devices.
- Responsive navigation and settings drawers with reduced-motion and color-vision palette options.
- A daily consecutive-visit streak with an animated welcome and detailed Results & Progress summary.
- A personal study task list on Home with due dates, completion tracking and clear-completed controls. Tasks are saved locally in the current browser for each signed-in account; they do not sync across devices.
- An in-app notification centre for group announcements, with optional per-device Web Push notifications.
- Expanded floating home-page group chat with a larger window, up to 300 recent messages, online and typing indicators, and private voice notes (up to 60 seconds / 5 MB) that expire after seven days.
- Admin dashboard organized into persistent tabs; Overview is the only collapsible section.
- The Getting started guide is off by default and can be toggled on or off from Home.
- Admin user directory for email invitations, bans/restores, protected account deletion and recent activity timelines.
- Admin activity view for sign-ins, pages visited and approximate visible active time; activity logging does not collect keystrokes or chat messages. Feedback submitted through the dedicated form is account-linked and visible to administrators.
- Users can permanently reset their own activity, active-time totals, streak and quiz results; admins can reset those records for all users with a typed confirmation. Profiles, accounts and course content are kept.
- Admins can clear shared announcements and request clearing saved class/exam reminders for all users; browser-local reminders are removed the next time each user's notification centre syncs.
- Admin switches for classes, exams, chat, quizzes, resources, leaderboards, manual scores, announcements and schedule/phone alerts.
- Optional class start/end notifications while the hub is open, with scheduled Web Push while it is closed after the class-push setup below. Group-announcement Web Push remains a separate opt-in.
- A Monday–Friday class timetable with lecturer and live class status.
- Admin-managed MB exam periods with Viva, MCQ or Theory type and countdown reminders.
- Class start/end and 30-day, 7-day and 1-day exam reminders in the in-app notification centre.
- Home dashboard profile card and full medal-ranked leaderboard for opted-in students after three students qualify.
- Active website time in Results & Progress (stored per account on the current device).
- Installable Progressive Web App (PWA) with a cached app shell.
- Resume the last visited section for up to 30 minutes.
- Automatically sign out of this browser after 24 hours; a fresh login is required.
- Password-reset email flow and account deletion flow.

### Administrator area
- Protected admin-only dashboard.
- Add, edit, publish/unpublish and delete quiz links.
- Create separate quizzes for several courses in one batch.
- Add resources by URL or upload documents from the device.
- Send and remove announcements for all signed-in users; send optional device notifications to each opted-in device.
- Organize course resources into separate notes/documents, textbooks/references, videos and other resources sections.
- Private Supabase Storage bucket and policies for uploaded study documents.
- Admin overview counts.
- Google Form ID field to help configure verified score import.

### Verified score import
The package includes:
- `google-apps-script/MedStudy_Form_Score_Import.gs`
- `supabase/functions/import-google-form-score/index.ts`

The Google Apps Script sends scored form submissions, including each graded question, the student's answer, points, available correct answers and configured feedback, to a Supabase Edge Function. The Edge Function checks a shared secret, matches the respondent email to a METROS Study Hub account, and records the first attempt for a course and quiz title as verified. Later submissions for that same quiz are kept in the student's results as unverified. The private answer review labels correct, incorrect and partially correct responses and shows the answer key where Google Forms exposes it (multiple choice, checkboxes and dropdowns). The built-in Forms Apps Script API does not expose an answer key for every question type; configured feedback is still shown when available. The service-role key stays on the server.

**Important:** You must configure and deploy the Google Apps Script and Edge Function for this integration to work. A Google Form must be configured as a quiz, have points assigned, and collect respondent email addresses. Manual score entries remain private and are excluded from official group rankings.

---

# STEP-BY-STEP SETUP

## 3D anatomy parts explorer

The Anatomy Explorer is a tab alongside the timetable and flashcards on the **Study tools** page. It uses Google's lightweight `<model-viewer>` web component, loaded on first use; no Three.js or npm installation is needed. Its lighting presets use neutral tone mapping, reduced exposure, the legacy environment, and full-intensity softened contact shadows to preserve model detail. Models load when selected rather than being prefetched while browsing the part list. Selecting a part replaces the previous model. Missing local files no longer trigger an automatic download of the unrelated astronaut sample; the viewer reports the expected path and offers the sample only as an explicit demo.

### Finding anatomy models and labels

The project includes four anatomy model files so far. The initial delay was caused by each selected part pointing to a missing local `.glb`, then automatically downloading the much larger astronaut demo; the loader also stayed visible for an extra 1.4 seconds after successful loads. The demo is now opt-in and the artificial delay has been removed. A real anatomy model will load only after you place its file at the path shown in the catalog.

Free starting points:

- [NIH 3D](https://3d.nih.gov/discover) has biomedical models and accepts `.glb` uploads. Search for a structure, open its entry, and check that entry's download formats, license and attribution instructions before reusing it.
- [Z-Anatomy human model](https://github.com/Z-Anatomy/Models-of-human-anatomy) is a detailed, named Blender anatomy atlas that can help with structure names and labels. It is not a ready-made set of small GLBs: open/export the structures you need with free [Blender](https://www.blender.org/). Review its [license and attribution notes](https://raw.githubusercontent.com/Z-Anatomy/Models-of-human-anatomy/master/Readme.md); it is CC BY-SA 4.0, includes sources with their own terms, and derivatives must keep the required attribution/share-alike terms.
- [BodyParts3D downloads](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) are another segmented anatomy source. Follow its attribution and CC BY-SA 2.1 Japan terms for any reused/modified files.

For each downloaded model, confirm its license permits your intended use and retain the creator, source URL, license and attribution in your teaching materials. Do not assume that “free to download” means unrestricted redistribution.

### Model folder layout

The catalog now represents all **52 requested atlas parts** while preserving the original 26 catalog entries and all existing hotspot items; 41 missing atlas IDs were appended. The final file has 67 unique parts because the original catalog also contains additional limb bones. New atlas entries use the requested schema (`latinName`, `region`, `bloodSupply`, `innervation`, `clinicalNote`, and `relatedPartIds`). For the 11 overlapping atlas IDs, the existing name, overview, hotspot contents, quiz data, and other custom fields remain unchanged; their `modelUrl` was aligned to the requested atlas folder.

The app is plain static HTML served from the project root (not a framework build that copies `public/`). Place files physically in `public/models/`; catalog `modelUrl` values stay in the requested `models/<region>/<id>.glb` form, and the explorer maps atlas entries to the physical `public/models/` path. Example:

```text
public/models/
  head-neck/brain.glb
  head-neck/brain-ventricles.glb
  thorax/heart.glb
  abdomen/nephron.glb
  pelvis/pelvic-floor.glb
  upper-limb/shoulder-joint.glb
  lower-limb/hip-joint.glb
  integumentary/skin-layers.glb
```

The seven region folders have been created with `.gitkeep` files. Add the remaining GLBs beside these examples; all local catalog entries use `models/<region>/<part-id>.glb` URLs and files belong at the matching `public/models/<region>/<part-id>.glb` path.

The region and system filters are generated from the dataset. Existing entries continue to use `category`; atlas entries use `region`. Both fields feed the named top-level part groups, so entries such as the Brachial Plexus appear under **Upper Limb** rather than an unnamed group. `system` values are tokenized, so the nephron can be filtered as both **Urinary** and **Microscopic**. Systems include the new **Integumentary** option. Use `region` for the major body region and `system` for the relevant system(s).

The view selector provides anterior, posterior, left/right lateral, superior and inferior camera angles. These assume GLBs use +Y up, +Z anterior and +X anatomical left. Starter hotspot labels have `position: null` and `normal: null` until a real model is added and the points are verified; those placeholders are intentionally not rendered as pins. Place and verify every hotspot against the exact GLB before using it for teaching. Quiz Me now requires at least four structures with verified position and normal coordinates; it explains when a part is not ready instead of showing an unmarked question. Only three atlas entries currently meet that coordinate threshold. The anatomy module validates required atlas fields and related IDs before rendering.

The **Optional authoring tools** panel is collapsed by default for student use. Teachers/content editors can open it to create a temporary hotspot and copy its JSON into the matching entry. Mesh inspection works best when exported glTF nodes/materials have descriptive names. Use `materialName` on a hotspot when you want its layer controls to target a known material; `pronunciation` can override browser speech. `iosSrc` is optional for an iOS-specific Quick Look model.

### Anatomy Admin Studio

Open **Admin dashboard → Anatomy Admin Studio** to manage the 52 atlas entries. Its shared 3D viewer moves into the admin tab for previewing and returns to Study Tools when you leave the tab. **Check model files** sends lightweight `HEAD` requests to the expected local paths or configured URLs and reports uploaded files, working URLs, missing files, demo fallback use, and checks that the browser or server could not complete. A missing model is not silently replaced by the demo.

Choose a part and drop a `.glb` onto its row (or choose a file) to preview it without changing the catalog. In browsers supporting the File System Access API, select the project's `public/models/` folder and choose **Save preview GLB to folder**; the folder permission is explicitly granted by the user. Otherwise, download the preview and move it to the displayed expected path. The catalog paths and saved filenames are generated from each part's existing `modelUrl`.

To use a hosted model instead of storing a large GLB in the repository, enter its public HTTPS `.glb` URL and choose **Check URL & Preview**. A successful `HEAD` check marks the part **URL Ready**, loads it in the viewer, and stores the URL in the part record for JSON export. The hosting service must allow browser CORS access; a link that opens in a new tab may still be unusable by the 3D viewer if CORS is blocked. Use only a public, stable URL: model URLs are included in the exported client-side JSON and are visible to site visitors. You can also enter a project-relative `models/<region>/<id>.glb` path. Saving a preview file into `public/models/` switches that part back to its local catalog path.

The editor updates the selected atlas entry's Latin name, camera orbit, blood supply, innervation, clinical note, and hotspots in memory. To place or reposition a hotspot, select or create one, click **Set position from model**, then click the loaded model surface. Save the hotspot after its title and detail are filled in. Use **Download Updated anatomyParts.json** to save the complete catalog (or choose a destination directly in supported browsers), and **Copy Single Part JSON** to copy just the selected record. Changes are not persisted until you save/export the JSON. Hotspot coordinates must be checked against the exact model and are not medical validation.

## Guest and Member access

Each registered profile is assigned `role = 'member'` by default. An administrator can open **Admin dashboard → Users and website activity**, select **Guest** in a user's role selector, and optionally toggle Gems. Guest mode sets `gems_enabled = false` automatically. Role changes take effect in the user's interface the next time they sign in. Disabled Gems block purchases, spending, and achievement Gem claims; an administrator can re-enable Gems after changing the account back to Member.

Guest users can access Home, Quizzes, Results & Progress and My Profile only. They can take available quizzes, save private quiz results, and edit only their display name, medical school and year/class details. Guest submissions are marked `is_verified = false` and remain private. The website hides profile photos, theme controls, leaderboard, AI tools, group chat, study resources, Gems, the Gems Shop, achievements, study streaks and other member-only tools. Guests cannot open another member's profile.

Member and admin users can open member leaderboard rows and profiles. RLS blocks Guest users from reading or appearing in public member leaderboards and blocks them from published resources, shared chat, profile photos and member-only storage areas. The migration also blocks guests from reading other users' profiles and quiz submissions. `app-assets` remains publicly readable; profile photos and study documents use private buckets, and only members/admins can request short-lived signed avatar URLs.

### Supabase migration upload order

Apply `schema.sql` first if it has not already been applied. Then back up the database and run these files individually in the Supabase SQL Editor, in this exact order. Wait for each file to complete successfully before moving to the next:

The baseline `schema.sql` creates `record_daily_study_streak(text)` only when it is absent. Re-running the baseline after migrations will preserve migration 10's expanded return type and streak-freeze behavior.

1. `supabase/migrations/01_gems_roles_shop.sql` — Gems, roles and shop foundation.
2. `supabase/migrations/02_achievement_podium_streak_profiles.sql` — Achievement podiums, streaks and profile privacy.
3. `supabase/migrations/03_achievement_xp_progression.sql` — XP awards for claimed achievements.
4. `supabase/migrations/04_live_leaderboard_answer_review.sql` — Live leaderboard refresh and answer-review unlocks.
5. `supabase/migrations/05_quiz_categories_guest_access.sql` — Quiz categories, mock exams and Guest access.
6. `supabase/migrations/06_quiz_unlocks_study_tools.sql` — Quiz-attempt IDs, 10-Gem quiz unlocks and Study Tools.
7. `supabase/migrations/07_daily_achievement_expansion.sql` — Expanded permanent achievements and daily challenges.
8. `supabase/migrations/08_progressive_xp_leveling.sql` — Progressive XP leveling.
9. `supabase/migrations/09_notification_expiration.sql` — Notification expiration rules.
10. `supabase/migrations/10_functional_boosters_quiz_hints.sql` — Gem boosters and quiz hints.
11. `supabase/migrations/11_activity_log_achievements_page.sql` — Allow activity logging on the Achievements page.
12. `supabase/migrations/12_quiz_previews_student_feedback.sql` — Quiz preview estimates and administrator-only student feedback.
13. `supabase/migrations/13_study_plans_daily_questions_topic_analytics.sql` — Admin-scheduled daily questions, private answer keys, per-question topic mappings and student-only topic analytics.
14. `supabase/migrations/14_daily_question_feature_toggle.sql` — Adds the administrator-controlled Question of the Day setting.
15. `supabase/migrations/15_achievement_progress.sql` — Adds privacy-scoped live progress for permanent achievements.
16. `supabase/migrations/16_daily_question_popup_sync.sql` — Adds atomic per-account, per-UTC-day popup claiming across devices.
17. `supabase/migrations/17_public_profile_study_stats.sql` — Adds public study highlights for leaderboard profiles and a separate, default-private streak-sharing preference.
18. `supabase/migrations/18_seasonal_holidays_birthdays.sql` — Adds private opt-in birthday dates and account-wide celebration-popup claiming.
19. `supabase/migrations/19_protect_admin_access_changes.sql` — Protects administrator accounts from role and Gems changes.
20. `supabase/migrations/20_return_updated_user_access.sql` — Returns saved role and Gems state to the admin UI and avoids an RLS-filtered verification read.
21. `supabase/migrations/21_restore_member_profile_photo_access.sql` — Allows members and admins to create signed URLs for profile photos.
22. `supabase/migrations/22_flashcard_review_question_bank_achievements.sql` — Counts every flashcard review, seeds an editable Gross Anatomy / Biochemistry / Physiology daily-question bank with automatic daily rotation, and adds permanent achievements.
23. `supabase/migrations/23_anatomy_embryology_histology_question_topics.sql` — Adds topic labels, 15 Embryology and 15 Histology questions under Gross Anatomy, and 10 more permanent achievements.
24. `supabase/migrations/24_daily_question_general_anatomy_labels.sql` — Renames the Question of the Day course to General Anatomy and its Gross Anatomy topic, preserving existing question history.
25. `supabase/migrations/25_repair_bank_achievements_completed_quizzes_push.sql` — Repairs question-bank and achievement data and creates the Web Push queue.
26. `supabase/migrations/26_offline_activity_sync.sql` — Adds deduplicated server-side syncing for offline activity records.
27. `supabase/migrations/27_admin_member_leaderboard_control.sql` — Adds an administrator-only control for member leaderboard participation.
28. `supabase/migrations/28_group_announcement_web_push.sql` — Adds a per-device announcement opt-in and queues announcements only for opted-in devices.
29. `supabase/migrations/29_security_hardening.sql` — Restricts profile reads and daily-question RPCs, and stores trusted shop prices.
30. `supabase/migrations/30_protect_shop_ownership.sql` — Prevents direct changes to shop ownership and validates equipped items against purchased items.
31. `supabase/migrations/31_restore_achievements_activity_logging.sql` — Restores activity tracking for the Achievements page, including offline event sync.
32. `supabase/migrations/32_scheduled_class_web_push.sql` — Adds per-device class-alert subscriptions and deduplicated delivery tracking.
33. `supabase/migrations/33_streak_restore_and_freeze_pricing.sql` — Fixes streak restoration against the synced streak record, sets restoration to 500 Gems and reprices the Streak Freeze at 1000 Gems.
34. `supabase/migrations/34_overall_leaderboard_seven_verified_attempts.sql` — Requires seven verified quiz attempts for a member to appear on the overall leaderboard and the Home-page leaderboard.

Apply migrations 12 through 34 after migration 11 and before deploying these features. Migration 12 enables the quiz question-count/time fields and account-linked feedback. Feedback submissions are linked to the signed-in account; only administrators can read them from **Admin dashboard → Student feedback**. Students submit feedback from **Settings → Help & feedback**.

Migration 13 keeps daily-question answer keys and responses behind database functions. Administrators schedule one single-answer multiple-choice question for each UTC date; students get one submission, with the answer and explanation revealed afterward. Migration 14 adds **Question of the Day** to **Admin dashboard → Feature settings**; disabling it pauses the popup and question while leaving its Classes / exams section visible. Migration 16 atomically claims the automatic popup once per signed-in account per UTC date, shared across devices; apply it before deploying for cross-device synchronization. The seasonal celebration has first priority in the popup queue, followed by the streak celebration and Question of the Day, and waits for any already-open dialog to close. Students can still open the question manually from Classes / exams. To enable topic-level results, administrators add each question's exact text and its topic in **Admin dashboard → Quizzes and study resources** using `question text | topic` lines; the topic must also appear in that quiz's Topics list. Results include only scored, tagged questions from recorded answer breakdowns. Manually entered overall scores do not contain question-level data. Exam plans add dated tasks to the existing browser-local study-task list. Readiness is an estimate based on each upcoming exam course's latest five recorded quiz percentages versus 70%, not a prediction or guarantee of exam performance.

Migration 15 adds `get_achievement_progress()`, a signed-in member/admin-only function that returns each user's own progress for locked permanent achievements, including current verified leaderboard standing for podium goals. Apply it after migration 14; the existing claim, Gem and XP reward flows are unchanged.

Migration 22 counts each successfully recorded flashcard review toward permanent and daily achievements, including repeated reviews of the same card on one UTC day. It seeds an editable Question of the Day bank for Gross Anatomy, Biochemistry and Physiology. Migration 23 adds 15 Embryology and 15 Histology questions under Gross Anatomy, with topic labels, and ten permanent achievements. Migration 24 renames the daily-question course to General Anatomy and the general-anatomy topic to Gross Anatomy; unrelated course labels elsewhere in the app are unchanged. When no question is scheduled, the bank supplies one at random each UTC day without repeating an enabled entry until all enabled entries have been used, then reshuffles and reuses them. Administrators can add, edit or delete bank entries; they can also schedule, edit or delete unanswered date-specific questions today or in the future. Deleting a scheduled question suppresses automatic rotation for that date. Questions with student responses and past scheduled questions remain locked to preserve answer history; those past questions remain stored as history and are not recycled into the bank.

Migration 16 adds the private `daily_question_popup_views` table and `claim_daily_question_popup(date)` RPC. The RPC only claims the current UTC day's scheduled question, and its unique user/date key ensures automatic popup claiming is safe across concurrent devices. If the migration is not applied, the client reports that cross-device synchronization is unavailable and falls back to browser-local popup tracking.

Migration 17 adds `get_public_member_study_stats(uuid)`, which exposes top-performing course (highest average verified score), completed unique course/quiz-title pairs, and the study streak only when its owner separately opts in under **Settings → Privacy & Security**. The streak preference defaults to private and is only returned for profiles that have also opted into the leaderboard. Apply this migration before deploying the updated profile UI.

Migration 18 stores birthday month/day in a private, per-account table with owner-only RLS; it never stores a birth year or exposes birthday dates in public profiles. Birthday celebrations are opt-in, personal to that user, and claimed once per account/year across devices. The recurring calendar includes New Year’s Day, Valentine’s Day, Easter Sunday (computed annually), Christmas, and Nigeria Independence Day (October 1); administrators select each event’s theme and may add up to 20 custom annual month/day celebrations under **Admin dashboard → Seasonal theme override**. Recurring dates use each member’s saved time zone and run for that local calendar day. The birthday theme is separately selected by an admin. February 29 birthdays celebrate on February 28 in non-leap years. Existing equipped themes and Gem unlocks remain unchanged when an override ends.

Migration 19 protects both profile-role admins and `admin_users` accounts from changes through the user access RPC, and updates the admin user list to correctly identify protected accounts.

Migration 20 recreates `set_user_access` to return the committed role and Gems setting. The admin user list also gets access fields from the service-role Edge Function rather than relying on a browser profile query that may be filtered by RLS.

Migration 21 restores member/admin read access for private profile-photo objects, which is required for creating signed URLs. The baseline `schema.sql` now preserves the same policy when rerun after role migrations; without role migrations, its policy remains owner-only.

Migration 27 adds **Include this member on the group leaderboard** to each member's **Admin dashboard → Users and website activity → Activity** panel. It updates that member's existing leaderboard opt-in, so verified-score eligibility rules are unchanged. Guests and administrator accounts cannot be changed through this control. Deploy the updated `admin-user-management` Edge Function so the admin list can display each member's saved setting.

Migration 28 adds a default-off, per-device group-announcement push preference. The database queues new announcements only for devices that opted in and whose account still allows group announcements. Deploy `process-web-push` after setting up the VAPID keys; the admin dashboard calls this authenticated function after saving an announcement.

Do **not** include `supabase/migrations/DO_NOT_RUN_WITH_MIGRATIONS_manual_restore_100_gems.sql` in this sequence. It is a one-off manual Gem adjustment, not a database migration; running it more than once can credit the same account repeatedly.

The quiz-unlock migration sets every quiz to a fixed 10-Gem unlock price, keeps existing unlocks, migrates pre-existing quiz completions as unlocks, performs unlock charging atomically, and releases Google Forms links only after an access check. Previously completed quizzes remain free to retake, and Guests can still take available quizzes without Gems. It adds the member-only Study Tools page, a weekly timetable view, categorized flashcard decks, and a transactional 5-Gem deck-creation charge; adding cards is free. The mock-exam migration adds an admin exam type and scheduled opening time. The achievement podium migration adds average, weekly-champion and quiz/course podium rules, and removes class and favourite-course fields from the public profile view. Podiums use verified scores from leaderboard-opted-in members; quiz podiums compare each student's best score for the named quiz, course podiums compare average scores in the named course, and tied places share permanent awards. The weekly champion uses the rolling seven-day leaderboard average. The achievement XP migration awards XP equal to an achievement's Gem reward when it is claimed, backfills previously claimed achievements once, and recalculates levels from total XP: Level 1 plus one level per 100 XP. The daily-achievement migration adds 20 permanent achievements across quizzes, streaks, focus sessions, flashcards and XP milestones, plus rotating daily challenges that reset at UTC midnight and award XP only. The live-leaderboard migration enables refreshes through a privacy-safe revision row and makes answer-review purchases transactional and idempotent, so an already unlocked review is never charged again. The streak character can be selected in **Settings → Appearance**, including the **Evolving fire** option, whose flame glow changes color as your streak grows, or left on Evolving buddy. The streak sound can be uploaded from **Admin dashboard → Sound & Media Settings** once that UI has been configured in your deployment.

Migration 08 replaces the flat leveling curve. Each new level requires 80 XP plus 20 additional XP for every level already reached; the cumulative XP threshold for Level `L` is `10 × (L − 1) × (L + 6)`. For example, Levels 2, 3, 10, 25, 50, 75 and 100 require 80, 180, 1,440, 7,440, 27,440, 59,940 and 104,940 total XP. Existing XP is preserved, but levels are recalculated against the slower curve, so some members may move to a lower displayed level; purchased items and earned XP are unchanged. The profile, leaderboard and public member profile show the current level title: Novice Scholar (1), Committed Scholar (10), Clinical Scholar (25), Expert Scholar (50), Master Scholar (75), Legendary Scholar (100), then additional titles at Levels 125, 150, 175, 200, 250, 300, 400 and 500.

Migration 09 caps admin announcements at seven days in the database. The app also expires in-app class notices after 24 hours and quiz entries in “Pick up where you left off” after two days; recent resources and exam reminders keep their existing expiry behavior.

Migration 10 enables the Gem Shop boosters and quiz hints. The 1000-Gem Streak Freeze automatically covers one missed day between check-ins (more than one missed day still breaks the streak); the 200-Gem Double XP token is manually activated for 48 hours and doubles Hub-awarded XP; and each 75-Gem Hint Pass reveals one admin-authored clue for an unlocked quiz. Admins can add or edit a clue in the quiz form. Booster purchases, inventory, XP multipliers and hint redemption are enforced in Supabase; refresh the app after applying migration 33.

Migration 11 allows the Achievements page in activity-event and active-time logs, preventing page-view tracking from being rejected by the database constraints.

Sound effects do not require audio uploads: achievement claims play a built-in Web Audio chime, and streak check-ins use a generated fallback. Admins can optionally replace the streak sound by uploading an MP3 or WAV in **Admin dashboard → Sound & Media Settings**. Browser autoplay settings may block automatic playback.

## METROS brand assets

The website and installed PWA use METROS Study Hub / METROS naming. The source logo is `Metros Logo.png` in the project root; its 512 × 512 artwork is applied to the favicon, home-page brand mark and app icons.

On mobile, the browser theme color follows the selected page theme, and the iOS standalone status bar switches between light and dark styles. Study-group leaderboard tabs keep a short-lived rendered cache for fast switching and invalidate it when live leaderboard updates arrive. Rounded 192px, 512px and 1024px app icons are provided, along with a separate 512px maskable icon that keeps the logo inside the platform safe area.

## Public avatars

Members can choose one of the built-in medical avatar presets or upload a PNG, JPEG, WebP, GIF, HEIC or HEIF image under **My profile → Overview & Bio → Profile picture**. HEIC/HEIF decoding depends on browser support; if the browser cannot read one, export or share the photo as JPEG. Uploaded images are optimized and stored in the private `profile-photos` bucket. A selected upload takes priority over a preset. Removing the upload leaves the selected preset or initials fallback available. Preset and uploaded avatars appear in member profiles and leaderboard avatars; uploaded photos use signed URLs and are not publicly accessible.

## Theme Shop and textbook library

The Gems Shop includes themes organized by single-colour, gradient, mixed-colour and special/exclusive styles, along with unlockable medical avatars, outfit skins, profile frames and titles. Existing theme IDs and the equipped/unlocked profile fields remain unchanged. Theme tokens include typography, card radii, borders, shadows, background patterns and motion profiles; three seasonal themes are also available in the shop. Every theme and profile cosmetic can be previewed for 10 seconds without saving or equipping it. The equipped shop theme controls the visual design across the website; the older profile accent-colour field is left untouched for compatibility but is no longer read or updated by the app.

Admins can schedule a global seasonal theme in **Admin dashboard → Seasonal theme override**. The selected catalog theme temporarily overrides everyone's equipped theme during the chosen local-time window; each user's saved equipment and Gems remain unchanged, and the personal theme returns when the override ends. Members see a one-time celebration popup with confetti for each scheduled theme window. This setting reuses the existing admin-controlled `app_settings` table and does not require a new migration.

Textbook and reference resources appear in collapsed dropdowns grouped by course in **Notes, textbooks & videos**. Notes, videos and other resources remain in their existing course sections. The shared Google Drive search groups documents into collapsed dropdowns using their Drive folder paths (up to three folder levels); filename search works across all loaded folders, and preview/download actions remain available.

## Part 1 — Create one Supabase project

1. Visit [https://supabase.com](https://supabase.com) and create an account.
2. Create one new project. Give it a name such as `METROS-Study-Hub`.
3. Save the database password somewhere safe.
4. Wait until the project has finished provisioning.
5. In the project dashboard, open **SQL Editor** → **New query**.
6. Open the supplied `schema.sql`, copy the entire file, paste it into the SQL Editor and click **Run**.
7. Confirm that the query completes without an error.

The profile-picture upload and medical academic details require this latest schema. Profile photos are resized to a 512 × 512 WebP image and uploaded to Supabase Storage; the profile form shows upload progress and completion. If Supabase is not configured, the same compressed image can be stored locally for development. Private-bucket signed URLs make member photos visible in profile and leaderboard avatars without making the bucket public.

If you previously used an earlier METROS Study Hub database, back it up first, then run this updated `schema.sql` in the SQL Editor. It adds profile settings, medical-school and specialty-interest fields, private profile-photo Storage and per-user upload policies, activity-reset markers, quiz topics, the user study-streak table/functions, user/admin study-data reset functions, the notification-centre reset marker/function, resource storage path, private document bucket, admin-controlled notifications, class timetable, MB exam, feature settings, group-chat presence/audio storage and user-activity tables, plus weekly chat cleanup and a verified-score group average in the admin overview, while keeping existing quiz/resource/attempt rows. Profile photos are stored in the private `profile-photos` bucket; authenticated members/admins can view avatars through short-lived signed URLs, while guests cannot upload or read profile photos. Review any custom policies you previously created. To update an existing database's leaderboard rules only, run `supabase/fix_leaderboard_eligibility.sql` in the SQL Editor.

## Part 2 — Configure the website

1. Extract the ZIP file on your computer.
2. Open the `MedStudy_Hub_Final` folder in Visual Studio Code.
3. Open `app.js`.
4. Find these two lines near the top:

   ```js
   const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
   const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_PUBLIC_KEY";
   ```

5. In Supabase, open **Project Settings** → **API** (or **Connect**, depending on the dashboard layout).
6. Copy the Project URL and the anon/public/publishable key.
7. Paste them into the two lines in `app.js`. Do not paste a `service_role` or secret key here.
8. Save the file.

### Google Drive document search

1. In `app.js`, set `GOOGLE_DRIVE_API_KEY` and `GOOGLE_DRIVE_FOLDER_ID` near the top of the file. The key must be a Google Cloud API key with the **Google Drive API v3** enabled; the folder ID is the value after `/folders/` in its Drive URL.
2. Share the folder as **Anyone with the link — Viewer** (or otherwise make the files readable to the intended users). The Drive API can only return files visible to that public API request.
3. Restrict the API key in Google Cloud Console to your website's HTTP referrers and the Google Drive API. Browser code cannot keep an API key secret; never use a service-account credential or OAuth client secret here.
4. Open **Notes, textbooks & videos** while signed in. Files in the shared folder and its nested folders load there; search filters filenames as you type, and the collapsed folder dropdowns group results by Drive location. Selecting a result opens its Drive preview in the page.

## Part 3 — Configure Supabase authentication

1. In Supabase, open **Authentication** → **Providers** and make sure Email is enabled.
2. Choose whether to require email confirmation. Requiring it is recommended.
3. Open **Authentication** → **URL Configuration**.
4. During local testing, add your local development URL to the allowed redirect URLs (for example, the URL shown by VS Code Live Server).
5. Later, add your deployed website URL to the allowed redirect URLs and set it as the Site URL.
6. Password reset emails use the current site URL as their redirect destination. The returned recovery session displays a new-password form. Test the full email link flow after configuring the URL allow-list.

## Part 4 — Run the website locally

1. Open a terminal in the `MedStudy_Hub_Final` project folder and run:

   ```powershell
   py -m http.server 8000
   ```

   Then visit `http://localhost:8000`. Keep the terminal open while using the site. Alternatively, install the VS Code **Live Server** extension and choose **Open with Live Server** for `index.html`.
2. Create your own account using your real email address.
3. Confirm your email if confirmation is enabled.
4. Log in.
5. Test the Home, Classes / exams, Quizzes, Results & Progress, Achievements, Notes & Videos and My Profile pages. Members can browse and equip website themes in **My Profile → Gems Shop**.

Do not double-click `index.html` to open it as a `file://` page; use a local web server.

### Ethora medical study assistant

The home page shows an explicit AI assistant launcher for eligible members. It does not load the widget or spend Gems on page load. Selecting **Open AI assistant** asks for confirmation before charging 10 Gems once for that page session. This is a static site, so there is no `.env` build step; the public app ID provided for this site is stored in `ethora-config.js`. App IDs are public identifiers, not secrets.

The launcher is configured for the left side and follows the active site theme, including light/dark appearance, accent colors and chat surfaces. Its colors update when the site theme changes. The Gem button moves below its description at laptop widths to avoid the floating group-chat button. In the Ethora dashboard, configure the assistant's name, knowledge and instructions for study support: explain concepts and help with exam revision, cite its knowledge sources where possible, and do not diagnose, prescribe, or give patient-specific advice. Do not upload identifiable patient information or encourage students to enter it. Ethora documents Shadow DOM style isolation; the integration passes theme colors through the widget's supported appearance attributes and CSS variables.

The Home and Results & Progress leaderboards update when verified results, leaderboard opt-ins, or member XP/level values change. The latest migration adds a privacy-safe revision row to the Supabase Realtime publication; if the Realtime connection is unavailable, the page falls back to a 30-second refresh. Updates replace only leaderboard content and do not reload the page.

No Content Security Policy (CSP) header or policy is configured in this project. If your hosting provider adds a strict CSP, allow `https://app.chat.ethora.com` in `script-src` and `https://api.chat.ethora.com` in `connect-src`; check the browser's CSP errors and Ethora's current integration guidance for any additional origins needed by the widget. The project does not add a CSP header itself.

### Settings, privacy and daily streaks

The menu at the top left opens the theme-coloured navigation drawer. The gear beside the profile opens Settings from the right; admins also see an Admin dashboard shortcut there. Settings cover profile access, language/English regional formatting, time zone and preferred study region; light/dark mode, density, text size and home dashboard section visibility; announcement/reminder preferences, quiet hours and popup limits; privacy consent, password reset and signing out other devices; and reduced motion, contrast and color-vision palettes. Website colours are managed through the equipped Gems Shop theme. The language preference changes regional formatting; the interface labels are currently English. Preferred region does not change course access. Embedded-video autoplay control is ready for future embedded media; current video resources open only when selected.

Most settings are saved to the signed-in profile and sync across devices. If the `preferences` column is missing, other preferences stay on the current browser, while leaderboard consent still uses its legacy profile field; the site displays a schema-update notice. The streak records one visit per calendar day in the selected time zone and normally resets after a missed day. A purchased One-Day Streak Freeze automatically consumes one freeze when a member returns after exactly one missed day, preserving the current count; the return-day check-in advances it by one. It does not cover multiple missed days. **Restore streak with 500 Gems** is different: after a streak has been lost, it spends 500 Gems to restore the saved previous streak once. It does not prevent a future missed-day reset. Streaks are stored in Supabase and shown in an animated daily welcome and in detail on Results & Progress; achievement claims also play a short reward chime and highlight the reward card. Streak celebrations are limited to once per user per local calendar day. The activity-report consent toggle stops future sign-in, page-view and active-time reporting when disabled; it does not erase older records. **Reset my study data** permanently deletes your activity events, active-time totals, streak data and quiz results, but keeps your profile, account and course content. Admins can perform the same reset for all users from the Admin dashboard. Other devices clear their locally saved active-time totals when they next sync their profile. In the Admin dashboard, **Clear notification centres** removes all shared announcements and marks saved class/exam reminders for clearing the next time each user's notification centre syncs. The account page contains the existing permanent-deletion action. The device panel identifies the current browser and can sign out other sessions; it does not provide a per-device session inventory.

The Gems Shop lists each booster price, purpose and inventory. Activate a Double XP token when ready; its remaining time is shown while active. A Hint Pass is spent when you reveal an admin-authored clue for an unlocked quiz; quiz questions still open in Google Forms. The small **+** beside the header Gem balance opens **Achievements → Completed Achievements**, where unclaimed rewards are listed.

## Part 5 — Make your account the administrator

After you have registered and confirmed your own account:

1. Return to Supabase → **SQL Editor** → **New query**.
2. Replace the sample email in this query with the exact email used for your METROS Study Hub account:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users
   where lower(email) = lower('YOUR-REGISTERED-EMAIL@example.com')
   on conflict (user_id) do nothing;
   ```

3. Run the query.
4. Log out of METROS Study Hub and log back in.
5. You should now see the **Admin dashboard** tab.
6. Open it and add a test quiz and a test resource. Leave **Publish immediately** unchecked to save as a draft, or tick it to make it visible to students.
7. Confirm that published items appear in the student Quiz Centre or Notes & Videos page.

To appoint another administrator, repeat the SQL insert using that person's registered email. Only do this for people you trust.

## Part 6 — Add Google Forms quizzes and learning materials

### Google Forms
1. Create your quiz in Google Forms.
2. If you want automatic score import, open Settings and enable **Make this a quiz**.
3. Assign points to each question and enable **Collect email addresses**.
4. Copy the responder URL.
5. In METROS Study Hub → Admin dashboard, add the course, title, description, responder URL and (optionally) the Google Form ID. To add quizzes for multiple courses in one operation, use **Create quizzes for multiple courses** and enter a separate title and form link for each selected course.
6. Add comma-separated topics when editing or creating the quiz; students can filter and search using these tags.
7. Publish the quiz when ready.

Students can save quizzes as favorites, set a weekly quiz target, review course averages and suggested focus areas, and download a CSV or print a personal progress report from Results & progress.

### Resources
1. In Admin dashboard → Add a resource, choose the course and resource type, and enter a title.
2. For a document, choose **Or upload a document** and select a PDF, Word, PowerPoint or text file up to 50 MB. For other web resources, enter its URL.
3. Videos are added as YouTube or other HTTP/HTTPS links by choosing `Video link`; video file uploads are not supported.
4. For a textbook or reference, paste its Google Drive sharing link in **Google Drive textbook link** and make sure students have permission to access it.
5. Publish the resource when ready. Students see separate Notes & Documents, Textbooks & References and Videos sections under each course.

Uploaded documents are stored in the private `study-documents` Supabase bucket; only admins can upload, and signed-in students can open published files. Only share files you own or have permission to distribute. Do not upload or distribute unauthorised textbook scans.

### Group announcements
Admins can post reading reminders, test dates and other updates from **Admin dashboard → Send a group announcement**. Active announcements appear in the notification bell for signed-in users and expire from the centre after seven days. The centre is in-app only; it does not send push notifications or email. Admins can remove an announcement earlier.

### Study-group chat
Signed-in students can open the floating chat button on Home. Messages are shared with signed-in users, display the sender's saved profile name, and expire after seven days. The larger chat loads up to 300 recent messages and shows members who have the chat open plus a short-lived typing indicator. Online status is refreshed every few seconds and can take up to 45 seconds to disappear after a browser closes unexpectedly.

Students can record and preview a voice note before sending. Voice notes are private files in Supabase Storage, limited to 60 seconds and 5 MB, and are available to chat members for seven days. Microphone access requires HTTPS or localhost and user permission. To enable the expanded chat, run the latest `schema.sql`. If voice sends fail with an "infinite recursion" RLS error, run `supabase/fix_group_chat_voice_rls.sql` in the Supabase SQL Editor; this replaces the chat insert policy without querying Storage from that policy. Then deploy the cleanup function:

```powershell
supabase functions deploy cleanup-group-chat-audio
```

Expired audio files are removed when chat is opened and the cleanup function runs; expired text messages continue to be purged weekly. If the function is unavailable, text chat remains usable, but the site will show a cleanup warning. Do not send private or sensitive information in group chat or voice notes.

### Classes and MB exams
In **Admin dashboard**, use **Set up class timetable** to add weekday classes with their course, lecture title, lecturer, and start/end times. Use **Set up MB exam periods** to add the exam name, course, Viva/MCQ/Theory type, and start/end date and time. Students see the weekday timetable, the current class status, and a countdown to each upcoming exam under **Classes / exams**.

When the portal is open, class start/end notices and exam reminders one month, one week, and one day before the exam appear as page popups and in the notification centre. Class notices catch up for classes scheduled earlier that day when the signed-in app is opened and expire 24 hours after they are created. Exam reminders remain in the current browser profile for up to 14 days; schedule reminders are not synchronized between devices. Students can opt in to phone notifications for class start/end in **Classes / exams**; browser/OS permission is required. After the class Web Push setup below, opted-in devices can also receive start/end alerts while the hub is closed. Each device uses its own local timezone, recorded when class alerts are enabled; the **Settings → Time zone** preference does not change the timetable clock times. Push delivery still depends on browser/OS notification settings and the scheduled Edge Function being active.

Admins can toggle each activity in **Admin dashboard → Activity and notification controls**. Access is backed by feature settings and database policies where applicable; turning a feature off hides or blocks it for students while preserving the admin's ability to manage its content.

### Install the PWA
Deploy the site over HTTPS (or run it on localhost), then use the browser's **Install app** / **Add to Home Screen** action. The service worker caches the app shell for faster repeat loads and offline access to the shell; signing in, Supabase data, and third-party quiz/chart services still require an internet connection.

Website usage time is accumulated while the signed-in portal is open and visible, and is saved locally in the current browser profile. It is not a cross-device analytics total.

The website shows a connection notice when the browser goes offline or a Supabase request cannot reach the network. The app shell can load offline, but signing in and accessing study data still require a network connection. The 24-hour sign-out is enforced by the website in each browser profile; configure Supabase Auth session limits as well if a 24-hour limit must also be enforced for sessions used outside this website.

## Part 7 — Set up VERIFIED Google Forms score import

This is an additional integration, not an automatic consequence of adding a Google Form URL. It requires a Google Apps Script trigger and a deployed Supabase Edge Function.

### A. Deploy the Supabase Edge Function

You need the Supabase CLI installed and logged in. In a terminal, from the project folder:

1. Link this folder to your Supabase project:

   ```bash
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   ```

2. Create a long random secret string. Keep it private. You will use the same value in Supabase and Google Apps Script.
3. Set the Edge Function secrets:

   ```bash
   supabase secrets set MEDSTUDY_SHARED_SECRET="PASTE_A_LONG_RANDOM_SECRET"
   ```

   Supabase provides the project URL and service-role key to deployed functions in its environment. Do not add either secret to browser JavaScript or commit secrets to source control.

4. Deploy the score import function:

   ```bash
   supabase functions deploy import-google-form-score --no-verify-jwt
   ```

5. Apply the latest `schema.sql` in the Supabase SQL Editor so `quiz_attempts` has the `answer_summary` column.

6. Your function URL is:

   `https://YOUR_PROJECT_REF.supabase.co/functions/v1/import-google-form-score`

### B. Connect each Google Form

For each Google Forms quiz:

1. Open the Google Form itself.
2. Open the three-dot menu or Extensions menu and choose **Apps Script** (the exact menu location can vary).
3. Open `google-apps-script/MedStudy_Form_Score_Import.gs` from this project and copy its contents into the Apps Script editor, replacing the starter code.
4. In Apps Script, open **Project Settings** → **Script Properties** → **Add script property**.
5. Add these properties:

   | Property | Value |
   |---|---|
   | `MEDSTUDY_EDGE_FUNCTION_URL` | Your deployed Edge Function URL above |
   | `MEDSTUDY_SHARED_SECRET` | The exact same long secret set in Supabase |
   | `MEDSTUDY_COURSE` | Exact course name, e.g. `Biochemistry` |
   | `MEDSTUDY_QUIZ_TITLE` | Exact quiz title shown in METROS Study Hub |

6. Save the script.
7. In the function dropdown, select `installSubmitTrigger` and click Run.
8. Approve Google's requested permissions.
9. Submit a test response using an email address that already has a METROS Study Hub account.
10. Check Supabase → Table Editor → `quiz_attempts`. The first submission for a course and quiz title should have `is_verified = true`, `source = google_forms` and an `answer_summary` array. Further submissions for the same quiz title and course are saved with `is_verified = false`. The portal displays each breakdown under Results & progress → My recent results → Question review.

Repeat the Apps Script setup for each separate Google Form. The Google Form respondent email must match the email on the student's METROS Study Hub account. The script imports graded quiz responses with a non-zero total point value. If a student uses an email that does not match an account, the import will fail rather than crediting another person. Quiz matching uses the normalized course and title, so use a distinct title when creating a different quiz in the same course. Existing score records cannot gain correct-answer keys retroactively; new submissions include them where the question type supports it after the updated Apps Script and Edge Function are deployed.

**Privacy note:** Tell students that their Google Forms respondent email is used to match their quiz score to their METROS Study Hub account. Restrict access to the Google Forms response sheet to trusted administrators.

## Part 8 — Deploy account and user-management functions

Account deletion and administrator user management use server-side Edge Functions so the service-role key is never exposed in the website. Deploy both:

The function source is included in `supabase/functions/admin-user-management/` and `supabase/functions/delete-account/`.

1. From the `MedStudy_Hub_Final` folder, install the Supabase CLI if needed and sign in with `supabase login`.
2. Link the project if it is not already linked, then deploy both functions:
   ```bash
   supabase link --project-ref qiwqluwtmpflmekgjiob
   supabase functions deploy delete-account --project-ref qiwqluwtmpflmekgjiob
   supabase functions deploy admin-user-management --project-ref qiwqluwtmpflmekgjiob
   ```
   The CLI uses Supabase's server-side function secrets; never put the service-role key in the website or source code.
3. Administrators can invite users by email, ban or restore sign-in access, inspect recent activity, and permanently delete non-admin accounts from **Admin dashboard → Users and website activity**. Invitations use Supabase's configured email templates and redirect URL; invitees finish setup from the email. Banning blocks future sign-ins, though an already-open session can remain usable until its access token expires.
4. Admin deletion removes the Auth account. Database foreign-key rules then delete that user's profile, results, messages and activity records. Administrator accounts are protected from these actions.
5. The My Profile deletion button still lets each student delete their own account.
6. Test invitations, banning, restoration and deletion with disposable accounts before inviting your study group.

## Part 9 — Enable group-announcement device notifications

This feature sends Web Push notifications for new group announcements to members who opt in on that browser/device. It does not send email or retroactively notify users about older announcements. Never add the VAPID private key or Supabase service-role key to website files.

1. Apply `supabase/migrations/28_group_announcement_web_push.sql` in the Supabase SQL Editor after migrations 1–27, then apply migrations 29–33 in order. If creating a new database, apply `schema.sql` first and then migrations 1–33 in order.
   Migration 29 restricts profile reads and daily-question RPCs, and stores the trusted shop prices. When adding or repricing a `SHOP_CATALOG` item, update `shop_catalog_prices` in a new migration as well; the purchase RPC ignores prices supplied by the browser.
   Migration 30 prevents members from directly granting themselves shop ownership and requires equipped shop items to already be in their owned-item list. The eight free profile-avatar presets remain available.
   Migration 31 accepts the Achievements route in active-time and offline-activity records. Without it, a database whose activity functions were replaced by the baseline schema rejects activity reported from that page.
2. From a trusted computer with Node.js, generate one VAPID key pair:
   ```bash
   npx --yes web-push generate-vapid-keys
   ```
   Keep the private key secret. Do not generate a new pair for each user or deployment.
3. In Supabase → SQL Editor, replace `PASTE_PUBLIC_KEY` with the generated public key and run:
   ```sql
   update public.app_settings
   set value = 'PASTE_PUBLIC_KEY', updated_at = now()
   where key = 'web_push_vapid_public_key';
   ```
   Confirm that one row was updated. This public key is read by signed-in devices.
4. From the `MedStudy_Hub_Final` folder, sign in and link the Supabase CLI if needed, then save the VAPID keys as server-side function secrets:
   ```bash
   supabase login
   supabase link --project-ref qiwqluwtmpflmekgjiob
   supabase secrets set WEB_PUSH_VAPID_PUBLIC_KEY="PASTE_PUBLIC_KEY" WEB_PUSH_VAPID_PRIVATE_KEY="PASTE_PRIVATE_KEY" WEB_PUSH_VAPID_SUBJECT="mailto:YOUR_ADMIN_EMAIL"
   ```
   Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions. Do not place those values in `app.js`, and do not share the private key.
5. Deploy the sender function with JWT verification enabled:
   ```bash
   supabase functions deploy process-web-push --project-ref qiwqluwtmpflmekgjiob
   ```
   This function accepts signed-in administrator requests only; do not deploy it with `--no-verify-jwt`.
6. Publish the updated website files, including `app.js` and `service-worker.js`, to your HTTPS host. Web Push and service workers do not work from a `file://` page. `localhost` is suitable only for local testing.
7. Each member must sign in separately on every device/browser, open **Settings → Notifications**, turn on **Group announcements**, save settings, then click **Enable announcement device notifications**. Grant the browser/OS notification permission. Both the account preference and the device opt-in must remain enabled.
8. Post a short test from **Admin dashboard → Announcements**. The success message reports how many device alerts were sent and whether any failed. Check Supabase **Edge Functions → process-web-push → Logs** for server errors. A device only receives announcements posted after it has opted in.

Use an HTTPS site and a browser that supports Push API/Web Push. On iPhone/iPad, use iOS/iPadOS 16.4 or newer, add the site to the Home Screen, open that installed web app, and enable notifications there. Browser/OS notification settings, Focus modes, and battery restrictions can still suppress visible alerts.

### Enable closed-app class alerts

This is separate from announcement pushes. A scheduler checks class start/end times every minute and sends an alert during the first five minutes of each event. Each browser/device must opt in separately. The device's IANA timezone is stored with its push subscription so the scheduler matches the weekday and clock time shown on that device.

1. Apply `supabase/migrations/32_scheduled_class_web_push.sql` after migrations 1–31. This requires the Supabase `pg_cron` and `pg_net` extensions; the migration enables them.
2. Create one random secret for the scheduled function. For example, run `node -p "require('crypto').randomBytes(32).toString('hex')"` on a trusted computer. Keep the output private.
3. Add that same value to the Edge Function environment and Supabase Vault:
   ```bash
   supabase secrets set CLASS_PUSH_CRON_SECRET="PASTE_RANDOM_SECRET"
   ```
   In the Supabase SQL Editor, store it in Vault (replace the placeholder with the same value; do not commit or share it):
   ```sql
   select vault.create_secret('PASTE_RANDOM_SECRET', 'class_push_cron_secret', 'Scheduler authentication for class Web Push');
   ```
4. Deploy the scheduler function:
   ```bash
   supabase functions deploy process-class-web-push --no-verify-jwt --project-ref qiwqluwtmpflmekgjiob
   ```
   This endpoint authenticates every request with `CLASS_PUSH_CRON_SECRET`; never deploy it without setting that secret.
5. In SQL Editor, schedule it once per minute:
   ```sql
   select cron.schedule(
     'process-class-web-push-every-minute',
     '* * * * *',
     $$
     select net.http_post(
       url := 'https://qiwqluwtmpflmekgjiob.supabase.co/functions/v1/process-class-web-push',
       headers := jsonb_build_object(
         'Content-Type', 'application/json',
         'Authorization', 'Bearer ' || (
           select decrypted_secret from vault.decrypted_secrets
           where name = 'class_push_cron_secret'
           limit 1
         )
       ),
       body := '{}'::jsonb
     );
     $$
   );
   ```
   Check **Supabase → Integrations → Cron** and the `process-class-web-push` Edge Function logs for errors.
6. Publish the updated `app.js`, sign in on each device, open **Classes / exams**, enable **Phone class alerts**, and allow notifications. Existing opt-ins are synced to the server the next time the hub is opened after migration 32.

## Part 10 — Deploy the website for your group

You can use a static hosting provider such as Netlify, Vercel or Cloudflare Pages. Upload the contents of this project folder (the website files are `index.html`, `styles.css` and `app.js`). Add the final website URL to Supabase Authentication → URL Configuration. Supabase remains the same backend for every student and the admin.

## Privacy, security and fairness explained

- **One website, one backend:** Admin and student pages are parts of the same website and use the same Supabase project.
- **Admin access:** The admin list is stored in `admin_users`; the browser only displays the admin tab after Supabase confirms membership. Database write policies independently enforce admin-only quiz/resource management.
- **Admin activity and feedback:** Administrators can see users' email addresses, sign-in times, pages visited and approximate time while the site is visible. Activity logging does not collect keystrokes, general form contents or chat messages. Feedback a user chooses to submit is stored with that account and visible to administrators; deleting the account removes its feedback submissions. Users are informed about this on the sign-in page; browser timing and page-close events are best-effort, not a tamper-proof audit trail.
- **Student data:** Students can read their own profile and their own attempt records. The leaderboard views expose only opted-in display names and verified academic statistics, not email addresses.
- **Uploaded documents:** The `study-documents` bucket is private. Admins can upload/manage files, while authenticated students can download documents only when linked to a published resource.
- **Leaderboard opt-in:** New profiles default to opted out. Members can manage their own participation, and administrators can also change a member's setting from the activity panel.
- **Profile details:** Class/year, favourite subject and the optional quiz-rank note stay in the student's own profile and are not included in public leaderboard views.
- **Personal preferences:** Theme, regional formatting, notifications, privacy and accessibility preferences are stored on the user's own profile. The study streak is stored per user and is not public.
- **Resume state:** The last visited section is stored locally per signed-in account and expires after 30 minutes.
- **Manual scores:** Manual practice scores are unverified, visible only to the student, and excluded from shared rankings.
- **Verified scores:** The Apps Script integration sends scored quiz responses to a server-side function. The server checks a shared secret, maps the collected respondent email to a METROS Study Hub account and records only the first Google Forms attempt for a course and quiz title as verified. Later attempts remain in the student's history but are excluded from shared rankings. A unique response ID prevents duplicate imports.
- **Service-role key:** Never put this key in `app.js`, HTML, CSS, GitHub, or any public repository. It belongs only in trusted server-side environments.
- **Account deletion:** The delete-account Edge Function uses the authenticated user's token and deletes only that user's account.
- **User management:** The admin-user-management Edge Function verifies the signed-in user and admin membership before listing/inviting accounts or changing access. Admin accounts cannot be banned or deleted through the panel.
- **Limits:** Google Forms import depends on the Form being configured as a quiz, collecting email, having point values and having an installed Apps Script trigger. This is not a proctored examination system; it verifies the score returned by Google Forms and the email identity supplied by the Form, not the student's physical identity.
- **Charts and achievements:** Personal charts include the student's recorded attempts. Group rankings and the verified high-performer achievement use verified attempts.

## Troubleshooting

- **No Admin Dashboard tab:** Confirm the admin promotion SQL used the correct registered email, then sign out and back in.
- **No published quizzes/resources:** Check that `is_published` is ticked and the course is one of the five exact course names.
- **Password reset link fails:** Check Supabase Authentication URL Configuration and email provider settings.
- **Admin study-data reset says “UPDATE requires a WHERE clause”:** Run the latest `schema.sql` in the Supabase SQL Editor to update the reset function.
- **Google score import returns 401:** Check that the Apps Script secret exactly matches `MEDSTUDY_SHARED_SECRET`.
- **Google score import returns 404:** The respondent email does not match a METROS Study Hub account.
- **Google score import says no points:** Make the Form a quiz and assign points to its questions.
- **No leaderboard entries:** At least three opted-in students must have a verified quiz attempt. Once that threshold is reached, the Overall and Home-page leaderboards show opted-in students with at least seven verified attempts; By course continues to show eligible students with one or more verified attempts. Weekly rankings use the existing threshold within the last seven days. For an existing database, apply `supabase/migrations/34_overall_leaderboard_seven_verified_attempts.sql`, then refresh the website.
- **User management says “Failed to send a request to the Edge Function”:** Confirm the latest `schema.sql` has run, then deploy `admin-user-management` to the same Supabase project as the website: `supabase functions deploy admin-user-management --project-ref qiwqluwtmpflmekgjiob`. Check Supabase Dashboard → Edge Functions to confirm it is deployed, and verify your account is in `admin_users`.
- **Group announcement appears in the app but no device alert arrives:** Check migration 28, the public key in `app_settings`, the three `WEB_PUSH_VAPID_*` function secrets, and that `process-web-push` is deployed with JWT verification enabled. Each member must enable device notifications on that device and allow browser notifications. Review the function logs and the admin announcement result for delivery errors.
- **Function deployment errors:** Update/install the Supabase CLI, run `supabase login`, link the project, then retry the deploy command.

## Before inviting everyone — launch checklist

- [ ] Your own account can log in.
- [ ] Your account has admin access.
- [ ] A test quiz can be created, published and opened.
- [ ] A test resource can be created, published and opened.
- [ ] A normal student account cannot see the Admin Dashboard.
- [ ] A student can only see their own personal score history.
- [ ] Display name and leaderboard opt-in work.
- [ ] Profile details save, and the top-bar profile shortcut opens My Profile.
- [ ] Navigation opens from the left, Settings opens from the right, and the Admin dashboard shortcut is admin-only.
- [ ] Appearance, notification, privacy and motion settings persist after a reload.
- [ ] Daily streak increments once per day, consumes an available freeze after exactly one missed day, resets after an unprotected gap, and appears in Results & Progress.
- [ ] An admin can add/edit/delete a class and students see its day, lecturer and live status.
- [ ] An admin can add/edit/delete an exam and students see the date/time and countdown.
- [ ] Class and exam reminders appear in the notification centre.
- [ ] Students can enable/disable class phone alerts and receive a test notification.
- [ ] An opted-in member device receives a test group-announcement push notification.
- [ ] An offline connection notice appears on both the login screen and signed-in pages.
- [ ] A signed-in session is ended after 24 hours and requires a fresh login.
- [ ] Group chat works for multiple accounts and messages expire after seven days.
- [ ] Admin feature switches change the corresponding student features.
- [ ] The Home page shows the edited name, class/year and medal-ranked leaderboard.
- [ ] Results & Progress shows active website time on the current device.
- [ ] The site can be installed from a supported HTTPS browser.
- [ ] Results refresh shows its loading state and then completes.
- [ ] Password reset has been tested.
- [ ] Google Forms import has been tested with a test form and test account.
- [ ] Account deletion has been tested using a disposable account.
- [ ] An admin can invite, ban, restore, inspect activity for and delete a disposable user account.
- [ ] Website URL is in Supabase's allowed redirect URLs.
