🎯 **What:** Extracted the repetitive card markup in `src/app/page.tsx` into a mapped array of configuration objects.
💡 **Why:** This reduces duplicated markup, making the codebase cleaner, smaller, and easier to maintain. Future edits to the cards (like changing the layout or adding new cards) can now be done centrally.
✅ **Verification:** Verified by checking the diff to ensure only the intended file changed, compiled using `npm run build`, linted using `npm run lint`, and confirmed visuals match exactly via Playwright screenshot.
✨ **Result:** Improved UI component maintainability without any change in functionality.
