# RRB JE Study Lab v2.0.1

An offline study app for RRB JE CBT 2 Mechanical & Allied Engineering. The Study Desk combines the supplied v1.9 Android project and Tutrix studio.

## Open the app

- **Windows or desktop browser** — extract the whole project and open `Open Study Lab.html` in Chrome or Edge. You can also open `app/src/main/assets/index.html` directly.
- **Android** — download `RRB_JE_Study_Lab_v2.0.1.apk` from the v2.0.1 release and open it on a phone with Android 6.0 or later and a current Android System WebView. This is a debug APK for local installation. Its package ID and signing certificate match the supplied v1.9 APK.

## Study features

- **Practice room** — run a 150-question, 120-minute mock with 100 technical, 15 general awareness, 15 physics and chemistry, 10 computer basics, and 10 environment questions. Or choose a shorter subject or mixed set. The timer continues if you close the app. Answers, flags and the last question are saved after each action.
- **Results** — get +1 for each correct answer, −⅓ for each incorrect answer and 0 for each skipped question. Review sections or filter flagged, incorrect and skipped questions. Incorrect answers enter the mistake queue until answered correctly in a Study Desk retry or another set.
- **Revision queue** — recall 20 formula cards. One missed review comes back the following day. Remembered cards return after 3, 7, 14 and then 30 days.
- **Chapter library** — search and read 156 note sections with diagrams and offline equation rendering. Scroll wider equations horizontally on small screens. Add personal chapter notes, mark chapters reviewed and reopen the last chapter from the Study Desk.
- **Engineering bench** — move a beam load, plot Mohr’s circle or change Otto cycle inputs and watch the calculated values update.
- **Project tools** — open the original Syllabus & Mock Tracker or Tutrix Studio, including YAML and JSON MCQ import, the full PYQ archive, daily study logs, the annotation tools and the supplied reference PDFs and keys.

The archive preserves all 500 questions from the supplied technical bank. The Study Desk uses 465 after filtering out key cautions, conflicts, unresolved figure references and known formatting issues. Technical answers come from the supplied key file. The 70 common-section items are original practice questions with explanations. The general awareness items cover static topics.

## Back up progress

Settings & Backup exports a JSON file of Study Desk attempts, the active session, chapter notes and reading status, review dates and settings. Import restores that file after showing a confirmation. The same importer can merge reviewed chapters and populate a missing exam date from a v1.9 backup.

For the full v1.9 syllabus, logs and imported MCQ bank, use the original tracker’s Settings page. Tutrix can export its notebook clips from the Notebook tab. Backups can be transferred between the Android and browser versions.

## Android Studio and content

Open the extracted project folder in Android Studio with Android SDK Platform 35 and JDK 17 available. Run **Build > Build APK(s)** or `gradlew.bat assembleDebug`. The APK is written to `app/build/outputs/apk/debug/app-debug.apk`. A rebuild uses that machine’s debug signing key unless it is configured to use the original signer.

Study notes, images, reference files, practice question data, fonts and rendering libraries are in `app/src/main/assets/`. Their libraries and licence notices are in `vendor/`.

Run `python -m unittest discover -s scripts` from the project directory to check the note converter’s equation handling.

The supplied note and PYQ data are already built. To regenerate that data from the original LaTeX notebooks and PDFs, place the original `Study app` directory beside this project and run `python scripts/build_study_content.py`. Then run `python scripts/prepare_desk_bank.py` to regenerate the selectable technical bank. The original common-section questions are in `common-bank.js`.

