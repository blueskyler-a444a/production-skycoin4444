# Sky School Course Readiness — Sprint 13

## Scope
Make the existing Sky School course-detail and lesson routes accurately represent the current product state.

## Delivered
- Course detail pages are curriculum outlines only.
- Eight current catalog slugs have curated topic outlines.
- Unknown course slugs show an unavailable state instead of displaying an unrelated default course.
- Lesson routes no longer simulate video playback, progress completion, XP rewards, saved notes, downloadable resources, or discussions.
- Catalog and learning-path cards no longer display unverified XP/token totals, lesson counts, or estimated durations.
- Course outline links are available from expanded catalog cards.

## Not delivered / still unavailable
- Actual lesson media or lesson text delivery.
- Enrollment and persisted progress tracking from this catalog.
- Notes persistence, discussion, quizzes, certificates, or reward settlement.
- Full production build, browser E2E, and database integration validation.

## Verification
- `node --test` focused project regression suite: 55 passing.
- TSX syntax transpilation and `package.json` JSON parse: pass.
- Full dependency install/build: not run; existing lockfile and dependency installation blockers remain.
