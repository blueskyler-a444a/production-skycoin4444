# Sprint 741: HOPE AI conversation-history consent

## Behavior
- Conversation history is not loaded from the server by default when the HOPE AI page opens.
- Authenticated users can explicitly enable `Chat saving` for the current page session.
- User and assistant messages are persisted only while that opt-in is enabled.
- Turning the control off stops subsequent history reads and writes for the current page session.
- Existing server-side history is not silently deleted when consent is turned off. Users can use the existing **Clear chat** action to clear the current saved session.

## Privacy boundary
The opt-in is session-scoped and resets when the page is reloaded. It controls server-side conversation-history persistence only; it does not change the separate, explicitly enabled Gray Area analysis feature or provider processing needed to answer a chat request.

## Verification
The HOPE AI privacy regression suite checks that history reads and both user/assistant writes are gated by the opt-in. Run `npm run hope-ai:privacy:test` and `npm run check` before merge.
