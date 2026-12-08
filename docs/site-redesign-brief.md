# Redesign brief for 0to1withJesus

Redesign the site around the moment a person sits down to study. A first-time Bible reader should be able to open John. A learner following the theology course should be able to open the first Year 1 book, see exactly how much to read, and find the assignment that follows. Someone returning after Sunday church should be able to review a sermon. Preserve the beginner guide, the four-year self-study curriculum, the range of Christian voices, and existing bookmarks.

## Audit before moving pages

Walk the live site from the home page and from a deep link into each year, on a phone and a desktop. Inventory pages, navigation labels, anchors, and saved progress. Record where a reader must guess, where two links promise the same thing, where the same instruction is maintained twice, and where a working link leads to a catalog instead of the assigned text. Verify whether progress survives reload and which activities it actually tracks. Keep personal property, tax and legal material in Verse Legal.

## Give each destination one job

The homepage answers “What do you want to study today?” with a few meaningful choices. The Bible introduction opens John. The independent theology course opens a readable year index. A year page or section gives the learning outcomes, ordered shelf, units and assessment. A lesson opens with a passage and ends with a tangible action and a route back. The reference library answers lookup questions. Label the Bible-book reference and the assigned textbooks distinctly. Give the sermon worksheet an obvious path from a sermon lesson. Keep the existing progress map available to people who use it.

For each assigned book show title, author, a direct free reading link, where to start, and when to return. Mark books used throughout a term and identify excerpts. Keep sermons, videos and optional commentary alongside the lesson where they are used. Choose labels people say aloud, such as “Open the Greek workbook.” Remove project-status commentary, decorative phases and repeated directions from the reading path.

## Build and prove the flow

1. Sketch the page hierarchy and map old URLs and anchors to their new destinations. Preserve direct links and browser-back behavior.
2. Deliver one complete journey first: home → Year 1 books → first text → first exercise. Make it work in static HTML, with visible keyboard focus and readable mobile layouts. Explain the difference between an introduction starting in John and the theology course starting in 2 Timothy.
3. Apply the same reading pattern to the other years. Check that learners can find the next unit, revisit an earlier one, review a sermon, and tell what they have personally finished. Keep private notes on-device if offering saved notes, and distinguish individual progress from authoring status.
4. Test with keyboard only, narrow and wide viewports, JavaScript disabled for core reading, and direct-entry bookmarks. From the homepage the assigned shelf should take one selection and the first text one more. Test each book link against its title and edition. Run the repository audit and test suite. Verify the live revision after publishing.
5. Report observed problems, changes delivered, acceptance checks actually run, and outstanding work. Deliver in reversible increments on the existing site.
