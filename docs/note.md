# Why I used AI this way

Scores on their own don't help anyone improve. The useful part of a check-in is the written feedback, and that's what suffers when a manager has 20 reviews to write. So I used AI on the **quality of the feedback**, not on the scoring. The manager still decides every score. The AI turns their rough notes into clear, specific feedback, and flags problems before the review is sent: a 2/5 with no explanation, a comment that contradicts the score, a big drop left unexplained, vague or personal wording. On the employee side, the same history becomes "what's going well / what to focus on next".

I kept the AI grounded: trends are calculated in code and passed in, the prompt forbids inventing facts, output is structured JSON, and the manager approves every word. If the AI is down, rule-based checks keep the tool working.

**With more time:** real authentication with per-user Row Level Security; cached summaries; a team-level view that spots patterns across the whole team (e.g. attendance falling on one shift); and a small test set of sample reviews to measure the prompts and tune them for fairness.
