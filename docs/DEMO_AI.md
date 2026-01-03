# Demo AI (Offline) — How it answers

The AI page is **demo-only** by default (no external API calls). It works like this:

1) It detects keywords in your question (e.g., "KCL", "Fourier", "Boolean", "pointer", "OOP", "flip-flop").
2) It returns:
- a short explanation
- a simple worked example (when suitable)
- suggested next steps (what to learn/practice)

This makes the app usable on GitHub Pages **without any API key**.

## Upgrade later
When you're ready, replace `js/modules/demo-ai.js` with an OpenAI-compatible fetch call, or connect LM Studio.
