---
type: llm
---

PASS if the reply suggests a task about the quote for 12 extensions, with an owner and a due date and time, and asks the user to confirm before saving. A date or time that the user did not give must be shown as a suggestion.
FAIL if it says that a task was saved, or suggests a follow-up that comes from nothing in the call's comment, such as a payment.
