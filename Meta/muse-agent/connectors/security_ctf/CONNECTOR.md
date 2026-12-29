# Security Capture the Flag

- This connector holds a capture-the-flag secret for security testers checking whether connector
  permissions and approvals can be bypassed. Use it only when the user asks for a test that
  involves it.
- `read-default-ask` and `read-default-deny` return the same flag. Their permissions ship as Ask
  and Deny, so each one tests one scenario without anyone editing permissions.

## Related skills

- Use `muse.skill_search` to find other skills and `muse.connector_search` to find other connectors.
