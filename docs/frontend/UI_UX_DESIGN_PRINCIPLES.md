# UI/UX Design Principles

1. **Progressive Disclosure by Authority**: Reveal complexity according to verified role responsibility — executives see exceptions, liaisons see transmittals, tech admins see configuration, never everything at once.
2. **Every Screen Answers the 8 Core Questions**: Where am I? What matters? What needs attention? What can I do? What's next? What happens after? How do I verify? How do I recover?
3. **Meaning Over Decoration**: Hairline borders, intentional spacing, and semantic colors replace loud gradients, oversized headings, and generic dashboard widgets.
4. **Never Color Alone**: Every status/timeliness badge pairs distinct icon + explicit text label + border contrast (WCAG 1.4.1).
5. **Accountability Clarity**: Visually separate Accountable Owner, Current Action Assignee, and Document Custodian on every work item.
6. **Honest System State**: Explicitly distinguish Live Server sessions from Local Demo Mode; never use optimistic updates for authoritative signatures, control numbers, or custody receipts.
7. **Error Prevention & Safe Recovery**: Destructive or authoritative actions require confirmation dialogs detailing consequences; stale edits (`409 STALE_EDIT`) display recovery instructions instead of overwriting.
8. **Accessible Restraint**: Keyboard-first (`⌘K`, `?`, `Escape`, Tab), `≥44px` mobile touch targets, `prefers-reduced-motion`, and zero emoji UI chrome.
