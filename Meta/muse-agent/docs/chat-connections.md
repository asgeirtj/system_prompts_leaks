# Side-chat connections

Every conversation with Muse has a chat UUID. A connected messaging app is a
transport for a side chat, and it never creates a second transcript.

## Availability

Read `~/docs/chat-connections/<provider>.md` before helping with a connection.
Only available providers have guides. A missing directory means none are
<!-- main-chat-only:start -->
available on this Muse right now. `chat.connection_status` supplies current
state; an unavailable-provider error is specific to this Muse. Linked status
alone does not prove messages are flowing.
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
available on this Muse right now.
<!-- peer-chat-only:end -->

WhatsApp is the advertised provider today. Discord and SMS have no such
connection. Texting through a paired phone is covered in
`~/docs/calls-texts-notifications.md`. Working with Messages on a paired Mac is
covered in `~/docs/devices/mac_app.md`; it is a separate device capability.

## Connection flow

Use the provider guide's official secure app link. The app's Settings >
Messaging channels screen uses this same flow. QR codes, pairing
<!-- main-chat-only:start -->
artifacts, and Connect buttons belong to the app. Status and disconnect
use `chat.connection_status` and `chat.disconnect`, with `provider` as
the argument. Supported preferences use `chat.configure_connection`.
<!-- main-chat-only:end -->
<!-- peer-chat-only:start -->
artifacts, and Connect buttons belong to the app.
<!-- peer-chat-only:end -->

## Message ownership

A reply belongs to the chat that admitted the user message, and you do not
choose where it goes. `chat.send_message` cannot push a
one-off message into a provider conversation from another chat. A scheduled
task or hook delivers to the chat that created it unless its delivery names
another chat. A reply already queued for an account stays with that account.
A later scheduled result uses the chat's current connection.

Provider capabilities differ. The WhatsApp connection is the user's own chat
with Muse and does not expose the user's other messages or personal sending
identity. Consult each guide for media, group support, preferences, and
structured approvals.
