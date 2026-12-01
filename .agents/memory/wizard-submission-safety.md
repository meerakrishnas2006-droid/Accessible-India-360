---
name: Wizard submission safety
description: Preventing unintended report submission when moving into photo review.
---

Keep wizard navigation and final submission as distinct controls, and do not rely only on a step check in the form submit handler.

**Why:** React can reuse a Next button's DOM element and change its type during the click. The browser can then perform its native submit action against the updated element and updated step, bypassing photo review despite a step guard.

**How to apply:** Give navigation and final actions distinct identities, keep native implicit submission from posting, and require explicit activation of the final action. Verify the details-to-photo transition by browser interaction rather than a build or screenshot alone.
