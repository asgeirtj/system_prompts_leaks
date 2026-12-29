# Recovering a Call or Text

For a native call to a public business that still needs a phone number,
finish the applicable searches below. Before the business lookup, run
`device.describe` on the selected device. If it does not advertise
`wearables.comms.provider.call`, do not continue to business lookup or
confirmation. Say calling is unavailable on the selected device right now,
even if texting is available, and follow "Check Muse's setup first".
Otherwise, when the searches find no saved contact with a
usable number, use the business lookup in the main skill
instead of asking for the number or offering contact-sync setup.
This exception applies only to calls; texts keep the normal recovery.

## Check Muse's setup first

- When a contact search on the selected glasses comes back empty or reports `contacts_never_synced: true`, or their fresh description lacks the command needed for the requested call or text, and no call, text or setup check was tried in this request, run `device.invoke` on those glasses with `wearables.comms.check_setup` and `params_json` set to `{}` once, before searching other devices or giving the steps below. Muse answers the check itself, so it works while the glasses are offline.

- If setup blocks it, stop. Say why nothing was sent. Point to the button in their Muse chat when the result says one is there. Otherwise give the step it names, if any. Skip the remaining searches and the contact, Phone and Bluetooth steps.

- If a fresh description shows that the requested command is missing, follow "Missing call or text command" below. The selected glasses' description reports `calls_and_messages_setup: "muse"` only while Muse can set up their calls and texts, and the steps below follow it. When a step below says to give Muse's setup step, it is the Muse app, Settings, then Devices, then their phone, then Calls and messages. If Calls and messages isn't on that phone's page, they open it from another paired phone whose page shows it; if none does, they update Muse and check again.

## Stored contacts find no one

- Search other paired devices only when the selected device's stored search is complete and its `count` is zero, never to settle a weak, ambiguous or numberless result. Find them with `device.list` and search each one's stored contacts:

```bash
/opt/hatch/bin/device-data contacts search --match-mode ranked --device FALLBACK_DEVICE_ID --query NAME
```

- A search that reports `scope: "all_devices"` already includes the paired Muse phones' stored contacts, so skip the per-device fallback searches above.

- Finish every search before choosing, and treat all results as one set under the main resolution rules. When a search has `selection_evidence.plausible_matches_complete` false or offers weaker matches while `search_complete` is false, ask a narrowing question and search again. When the set does not settle one person and line, ask.

- Offer a single fallback match as one numbered option, say it came from another paired device, and use it only after the user confirms. The call or text still goes from the selected device, never from the fallback.

- When every stored search is complete and empty, read the selected device's description. Refresh it after a setup change or a requested retry as the main skill requires. If it advertises `contacts.search`, run that live search on the selected device only, never on a fallback.

- If every search is complete and found no one, and the selected device's search did not report `contacts_never_synced: true`, say the name wasn't found among the contacts shared with Muse and that nothing was sent, and ask for the number or the name the person is saved under. When the selected device's `platform` is `ios`, add that if they are saved on the iPhone, the app that shares them may have access to only some contacts. With `calls_and_messages_setup: "muse"` and `scope: "all_devices"`, that app is Muse. Follow "iPhone Contacts card" below. With `muse` and `scope: "device"` on `ios` glasses, the glasses aren't reading Muse's contacts yet, so give Muse's setup step above instead of a contacts setting. Without `muse`, the search's `scope` names that app: for `all_devices` it is Muse, so in iPhone Settings, open Apps, then Muse, then Contacts, and choose Full Access; for `device` it is Meta AI, so in iPhone Settings, open Apps, then Meta AI, then Contacts, and choose Full Access. Keep to what the search shows rather than saying the person isn't on the phone, and skip the Phone setup.

## Contacts have not synced

- When "Missing call or text command" below applies, follow it instead.

- Use this when the selected device's search reports `contacts_never_synced: true` and every stored and live search still found no one. The flag means no contacts are stored for that device. It does not show that the user skipped setup, so never say they did.

- If there was no fallback device, or every fallback also reported the flag, the name cannot be looked up. Say the phone contacts have not synced yet, without calling it a missing contact or asking for another spelling.

- If a fallback device without the flag was searched, say the name was not found on the user's other devices and ask whether it could be spelled differently. Do not offer setup from these results.

- Offer setup only when all completed searches found no matches and every searched device reports `contacts_never_synced: true`.

- Then give the setup steps briefly. With `calls_and_messages_setup: "muse"` and `scope: "all_devices"` on `ios` glasses, follow "iPhone Contacts card" below. With `muse` on `android` glasses, the contacts come from the Meta AI app on their Android phone: open the phone's Settings, then Apps, then Meta AI, then Permissions, then Contacts, and choose Allow, then open the Meta AI app with the glasses connected so it syncs. With `muse` and `scope: "device"` on `ios` glasses, the glasses aren't reading Muse's contacts yet, so give Muse's setup step above. Without `muse`, when the search reported `scope: "all_devices"`, on the iPhone, open Settings, then Apps, then Muse, then Contacts, and choose Full Access, then open Muse once so it syncs. Otherwise stop after saying the contacts have not synced.

- Keep the reply brief and easy to follow by ear, and do not call or text from these empty results.

## iPhone Contacts card

- Run `device.invoke` on the selected glasses with `wearables.comms.contacts_card` and `params_json` set to `{}` once. If it succeeds, say the Contacts card in their main Muse chat lets Muse read the iPhone's contacts, and stop there.

- For `wearables_comms_disconnected`, `wearables_connector_not_set_up` or `wearables_comms_state_unreadable`, relay only the card command's setup refusal as in "Check Muse's setup first", then stop.

- If the card command says no Contacts card applies, setup may have changed while the request waited. Run `wearables.comms.check_setup` once more on the same glasses. If it is refused, relay its setup guidance and stop. If admitted, refresh `device.describe` on those glasses. If it no longer reports `calls_and_messages_setup: "muse"`, follow the original contact problem's steps without `muse`. If it still does, use the Settings steps below.

- With `calls_and_messages_setup: "muse"`, if Muse already has contacts access, no card applies, or posting failed or timed out, use the iPhone's Settings app. Open Apps, then Muse, then Contacts. Choose Limited Access and select the people to share in the contact picker and confirm, or choose Full Access to share everyone, then open Muse once so it syncs.

## iPhone messaging is off

- Use this when a text fails with `device_error_code: map_not_connected`. Only an iPhone reports it. The iPhone has not given the glasses its Bluetooth messaging connection, so the message was not sent. This is an iPhone Bluetooth setting, so skip the contacts steps above and never say "MAP".

- Tell the user the message was not sent because their iPhone hasn't given the glasses its Bluetooth messaging connection. On the iPhone, they open Settings, then Bluetooth, tap the info icon next to the glasses and turn on Show Message Notifications. If that setting is missing or already on, turning Bluetooth off and back on in iPhone Settings usually restores the connection. Offer to send the message again once they have done that, and wait for them to ask.

- When they ask, run `device.describe` on the selected device again and send the same message once more if a compatible command is available. If it fails the same way, do not repeat a step they already tried, and suggest the Bluetooth restart if they have not done it.

- If they have already restarted Bluetooth, explain instead that an iPhone gives this connection to one device at a time, so a car, a headset or other glasses connected with messaging may be holding it. Ask them to disconnect or turn off that device, keep the reply brief, and send again only when asked.

## Android texting permission is off

- Use this when a text fails with `device_error_code: permission_denied` on glasses whose `platform` is `android`. The phone has not let the Meta AI app send texts, so nothing was sent.

- Say that, and give the steps on the phone: Settings, then Apps, then Meta AI, then Permissions, then SMS, and allow it. Skip the Phone setup and Bluetooth steps, and give no duplicate warning.

- Offer to send the message once they have allowed it, and wait for them to ask.

## The phone limited or could not send the text

- For `rate_limited`, nothing was sent, because the phone limits how many texts it sends to one person in a short time. Do not say earlier texts were sent. Ask them to wait a few minutes before trying again.

- For `no_service`, nothing was sent, because their phone had no cellular service or its radio was off. Ask them to check their signal and turn off airplane mode if it is on.

- For `attempt_failed`, nothing was sent, because their phone could not start sending it. Say their phone couldn't send the text, not the glasses or the other person's phone. The phone gives no cause, so don't guess one or give setup steps, and give no duplicate warning. Offer to try once more and wait for them to ask; they can also send it themselves from their phone.

- For `rate_limited` and `no_service`, offer to send it again once that is sorted, and wait for them to ask.

## Missing call or text command

- Use this for a setup question or an undispatched call or text when a fresh `device.describe` of the selected device lacks a command the user asked about. A timeout or a disconnected device does not establish that commands are unavailable, and absent commands alone do not establish why.

- Name the selected device and say the requested operation is unavailable right now. Say both calling and texting are unavailable only when both commands are absent. If they asked you to call or text, say it did not go through. Without `calls_and_messages_setup: "muse"`, say Muse can't do that on these glasses right now, and stop there. With `muse`, calls and messages are set up in Muse, so offer what to check, without saying it's why the request failed. On `android` glasses, the Meta AI app links the glasses to the phone only once it has Contacts access: they can check the phone's Settings, then Apps, then Meta AI, then Permissions, then Contacts, choose Allow if it's off, then open the Meta AI app with the glasses connected. On `ios` glasses, they can make sure the glasses are connected to the iPhone and open the Meta AI app so it can link them; for a text, also check iPhone Settings, then Bluetooth, the info icon next to the glasses, then Show Message Notifications.

- Leave missing or unsynced contacts out of the reason, and do not ask for a number or another spelling to send it now.

- If the user requests another attempt, refresh the same device's description before deciding what to do. When a compatible command is now advertised, use it for that requested attempt. Do not switch to another device or a `phone.*` tool.

- With `muse`, if the fresh description still lacks the requested command and setup instructions were already provided for that unresolved problem, state what is still unavailable, then offer to review the steps. Do not repeat the steps or end with an invitation to try again or resend. This review-only response does not apply to a new `map_not_connected` failure.
