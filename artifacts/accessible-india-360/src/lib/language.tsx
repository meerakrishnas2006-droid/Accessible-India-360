import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type AppLanguage = "ml" | "en";

const translations: Record<string, string> = {
  Home: "ഹോം",
  "Map & Places": "മാപ്പും സ്ഥലങ്ങളും",
  Map: "മാപ്പ്",
  Report: "റിപ്പോർട്ട്",
  "Report Barrier": "തടസ്സം റിപ്പോർട്ട് ചെയ്യുക",
  Verify: "പരിശോധന",
  Dashboard: "ഡാഷ്ബോർഡ്",
  Knowledge: "അറിവ്",
  "Explore the Map": "മാപ്പ് പരിശോധിക്കുക",
  "Report a Barrier": "തടസ്സം റിപ്പോർട്ട് ചെയ്യുക",
  "Install app": "ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക",
  "Choose language": "ഭാഷ തിരഞ്ഞെടുക്കുക",
  "Malayalam (മലയാളം)": "മലയാളം",
  English: "ഇംഗ്ലീഷ്",
  "You’re offline": "നിങ്ങൾ ഓഫ്‌ലൈനിലാണ്",
  "The app shell is available. Maps, reports, sign-in, and verification need an internet connection.":
    "ആപ്പിന്റെ അടിസ്ഥാന ഭാഗങ്ങൾ ലഭ്യമാണ്. മാപ്പുകൾ, റിപ്പോർട്ടുകൾ, സൈൻ-ഇൻ, പരിശോധന എന്നിവയ്ക്ക് ഇന്റർനെറ്റ് ആവശ്യമാണ്.",
  "Community-driven mapping": "സമൂഹം നയിക്കുന്ന മാപ്പിംഗ്",
  "Map accessibility with dignity & clarity.": "മാന്യതയോടെയും വ്യക്തതയോടെയും പ്രവേശനക്ഷമത മാപ്പ് ചെയ്യാം.",
  "Map accessibility with": "പ്രവേശനക്ഷമത മാപ്പ് ചെയ്യാം",
  "dignity & clarity": "മാന്യതയോടെയും വ്യക്തതയോടെയും",
  "A participatory platform where disabled individuals are co-creators. Report barriers, verify accessibility, and explore inclusive spaces in your city.":
    "വൈകല്യമുള്ളവർ സഹസ്രഷ്ടാക്കളാകുന്ന പങ്കാളിത്ത പ്ലാറ്റ്ഫോം. തടസ്സങ്ങൾ റിപ്പോർട്ട് ചെയ്യുക, പ്രവേശനക്ഷമത പരിശോധിക്കുക, നിങ്ങളുടെ നഗരത്തിലെ ഉൾക്കൊള്ളുന്ന ഇടങ്ങൾ കണ്ടെത്തുക.",
  "Places Mapped": "മാപ്പ് ചെയ്ത സ്ഥലങ്ങൾ",
  Accessible: "പ്രവേശനക്ഷമം",
  "Resolved Barriers": "പരിഹരിച്ച തടസ്സങ്ങൾ",
  "Active Contributors": "സജീവ സംഭാവനക്കാർ",
  "Recent Civic Activity": "പുതിയ പൗരപ്രവർത്തനങ്ങൾ",
  "View Dashboard": "ഡാഷ്ബോർഡ് കാണുക",
  "Explore Places": "സ്ഥലങ്ങൾ കണ്ടെത്തുക",
  "Find accessible locations nearby.": "സമീപമുള്ള പ്രവേശനക്ഷമമായ ഇടങ്ങൾ കണ്ടെത്തുക.",
  "Search places...": "സ്ഥലങ്ങൾ തിരയുക...",
  "Failed to load places.": "സ്ഥലങ്ങൾ ലോഡ് ചെയ്യാനായില്ല.",
  "No places found matching your search.": "ഈ തിരയലിന് അനുയോജ്യമായ സ്ഥലങ്ങളില്ല.",
  "Knowledge Base": "അറിവ് ശേഖരം",
  "Guidance on accessibility standards, how to map effectively, and resources for advocating for inclusive infrastructure.":
    "പ്രവേശനക്ഷമതാ മാനദണ്ഡങ്ങൾ, ഫലപ്രദമായ മാപ്പിംഗ്, ഉൾക്കൊള്ളുന്ന അടിസ്ഥാനസൗകര്യങ്ങൾക്കായുള്ള വിഭവങ്ങൾ.",
  "Search guidelines, standards...": "മാർഗ്ഗനിർദ്ദേശങ്ങളും മാനദണ്ഡങ്ങളും തിരയുക...",
  All: "എല്ലാം",
  "Failed to load articles": "ലേഖനങ്ങൾ ലോഡ് ചെയ്യാനായില്ല",
  "Please try again later.": "ദയവായി പിന്നീട് വീണ്ടും ശ്രമിക്കുക.",
  "No articles found": "ലേഖനങ്ങളൊന്നും കണ്ടെത്തിയില്ല",
  "Try adjusting your search terms or category.": "തിരയൽ വാക്കുകളോ വിഭാഗമോ മാറ്റി നോക്കുക.",
  Source: "ഉറവിടം",
  "Community Verification": "സമൂഹ പരിശോധന",
  "Help maintain trust by verifying recent reports submitted by the community. Your input keeps the map accurate.":
    "സമൂഹം സമർപ്പിച്ച പുതിയ റിപ്പോർട്ടുകൾ പരിശോധിച്ച് വിശ്വാസ്യതയും മാപ്പിന്റെ കൃത്യതയും ഉറപ്പാക്കുക.",
  "Failed to load the verification queue.": "പരിശോധന പട്ടിക ലോഡ് ചെയ്യാനായില്ല.",
  "You're all caught up!": "ഇപ്പോൾ പരിശോധിക്കാനുള്ളത് ഒന്നുമില്ല!",
  "There are no pending reports to verify right now. Check back later or explore the map to submit your own reports.":
    "ഇപ്പോൾ പരിശോധിക്കാനുള്ള റിപ്പോർട്ടുകളില്ല. പിന്നീട് തിരികെ വരിക, അല്ലെങ്കിൽ മാപ്പിൽ നിന്ന് റിപ്പോർട്ട് ചെയ്യുക.",
  "Explore Map": "മാപ്പ് പരിശോധിക്കുക",
  "Needs review": "കൂടുതൽ പരിശോധന വേണം",
  "Confirm checklist": "ചെക്ക്ലിസ്റ്റ് സ്ഥിരീകരിക്കുക",
  "Civic Dashboard": "പൗര ഡാഷ്ബോർഡ്",
  "Real-time overview of accessibility infrastructure in your city.":
    "നിങ്ങളുടെ നഗരത്തിലെ പ്രവേശനക്ഷമതാ സൗകര്യങ്ങളുടെ തത്സമയ അവലോകനം.",
  "Total Places Mapped": "മാപ്പ് ചെയ്ത ആകെ സ്ഥലങ്ങൾ",
  "Across all wards": "എല്ലാ വാർഡുകളിലുമായി",
  "Fully Accessible": "പൂർണ്ണമായി പ്രവേശനക്ഷമം",
  "Unresolved Barriers": "പരിഹരിക്കാത്ത തടസ്സങ്ങൾ",
  "Needs attention": "ശ്രദ്ധ ആവശ്യമാണ്",
  "In the last 30 days": "കഴിഞ്ഞ 30 ദിവസത്തിൽ",
  "Accessibility by Ward": "വാർഡ് തിരിച്ചുള്ള പ്രവേശനക്ഷമത",
  "Average accessibility score per district": "ജില്ലയിലെ ശരാശരി പ്രവേശനക്ഷമതാ സ്കോർ",
  "Top Wards (Places Mapped)": "മുന്നിലുള്ള വാർഡുകൾ (മാപ്പ് ചെയ്ത സ്ഥലങ്ങൾ)",
  "Wards with the most active contributors": "ഏറ്റവും കൂടുതൽ സജീവ സംഭാവനക്കാരുള്ള വാർഡുകൾ",
  "places mapped": "സ്ഥലങ്ങൾ മാപ്പ് ചെയ്തു",
  "score": "സ്കോർ",
  Partial: "ഭാഗികം",
  Inaccessible: "പ്രവേശനക്ഷമമല്ല",
  Verified: "പരിശോധിച്ചു",
  Pending: "കാത്തിരിക്കുന്നു",
  "More navigation": "കൂടുതൽ നാവിഗേഷൻ",
  "Place not found": "സ്ഥലം കണ്ടെത്തിയില്ല",
  "The location you're looking for doesn't exist or there was an error.":
    "നിങ്ങൾ തിരയുന്ന സ്ഥലം നിലവിലില്ല അല്ലെങ്കിൽ ഒരു പിശക് സംഭവിച്ചു.",
  "Return to Map": "മാപ്പിലേക്ക് മടങ്ങുക",
  "Back to Map": "മാപ്പിലേക്ക് മടങ്ങുക",
  "Report Issue": "പ്രശ്നം റിപ്പോർട്ട് ചെയ്യുക",
  "Overall Status": "മൊത്തത്തിലുള്ള നില",
  "Community Verified": "സമൂഹം പരിശോധിച്ചത്",
  "Last verified": "അവസാനം പരിശോധിച്ചത്",
  Scores: "സ്കോറുകൾ",
  Features: "സൗകര്യങ്ങൾ",
  Reports: "റിപ്പോർട്ടുകൾ",
  "Access reports": "പ്രവേശനക്ഷമതാ റിപ്പോർട്ടുകൾ",
  "Disability-Specific Access Scores": "വൈകല്യവിഭാഗം തിരിച്ചുള്ള പ്രവേശനക്ഷമതാ സ്കോറുകൾ",
  "Verified accessibility reports:": "പരിശോധിച്ച പ്രവേശനക്ഷമതാ റിപ്പോർട്ടുകൾ:",
  "awaiting verification": "പരിശോധന കാത്തിരിക്കുന്നു",
  "under review": "പരിശോധനയിൽ",
  "Accessibility Reports": "പ്രവേശനക്ഷമതാ റിപ്പോർട്ടുകൾ",
  "Accessibility Features & Observations": "പ്രവേശനക്ഷമതാ സൗകര്യങ്ങളും നിരീക്ഷണങ്ങളും",
  "Community Reports": "സമൂഹ റിപ്പോർട്ടുകൾ",
  "Add accessibility report": "പ്രവേശനക്ഷമതാ റിപ്പോർട്ട് ചേർക്കുക",
  "Add Report": "റിപ്പോർട്ട് ചേർക്കുക",
  "No accessibility reports yet.": "പ്രവേശനക്ഷമതാ റിപ്പോർട്ടുകളൊന്നുമില്ല.",
  "No active barriers reported for this location.": "ഈ സ്ഥലത്ത് സജീവമായ തടസ്സങ്ങൾ റിപ്പോർട്ട് ചെയ്തിട്ടില്ല.",
  "Known Features": "അറിയാവുന്ന സൗകര്യങ്ങൾ",
  "At a Glance": "ചുരുക്കത്തിൽ",
  "Is this information outdated?": "ഈ വിവരം പഴയതാണോ?",
  "As a community platform, we rely on users to keep data accurate.":
    "വിവരങ്ങൾ കൃത്യമാക്കാൻ സമൂഹത്തിലെ ഉപയോക്താക്കളെയാണ് ആശ്രയിക്കുന്നത്.",
  "Suggest an Edit": "തിരുത്തൽ നിർദ്ദേശിക്കുക",
  "AI Recommendation": "AI നിർദ്ദേശം",
  "No scores yet. Submit an accessibility checklist and have it community-verified to calculate scores.":
    "ഇതുവരെ സ്കോറുകളില്ല. ചെക്ക്ലിസ്റ്റ് സമർപ്പിച്ച് സമൂഹ പരിശോധനയ്ക്ക് ശേഷം സ്കോർ കണക്കാക്കാം.",
  "No specific features recorded yet.": "പ്രത്യേക സൗകര്യങ്ങളൊന്നും ഇതുവരെ രേഖപ്പെടുത്തിയിട്ടില്ല.",
  "Mobility (Wheelchair, crutches)": "ചലനശേഷി (വീൽചെയർ, ക്രച്ചസ്)",
  "Visual (Blindness, low vision)": "കാഴ്ച (കാഴ്ചയില്ലായ്മ, കാഴ്ചക്കുറവ്)",
  "Hearing (Deafness, hard of hearing)": "കേൾവി (ബധിരത, കേൾവിക്കുറവ്)",
  "Cognitive (Learning, neurodivergence)": "മനസ്സിലാക്കൽ (പഠനം, ന്യൂറോഡൈവേഴ്സിറ്റി)",
  "Communication (Speech)": "ആശയവിനിമയം (സംസാരം)",
  "Notification settings": "അറിയിപ്പ് ക്രമീകരണങ്ങൾ",
  "Choose whether MoveOn can send notifications to this device. You can change this at any time.":
    "ഈ ഉപകരണത്തിലേക്ക് MoveOn അറിയിപ്പുകൾ അയയ്ക്കണോ എന്ന് തിരഞ്ഞെടുക്കുക. എപ്പോൾ വേണമെങ്കിലും മാറ്റാം.",
  "Push notifications": "പുഷ് അറിയിപ്പുകൾ",
  "Notifications are optional and require your browser permission.":
    "അറിയിപ്പുകൾ ഐച്ഛികമാണ്; ബ്രൗസറിന്റെ അനുമതി ആവശ്യമാണ്.",
  "Sign in to manage notifications for your account.": "അറിയിപ്പുകൾ നിയന്ത്രിക്കാൻ അക്കൗണ്ടിൽ പ്രവേശിക്കുക.",
  "Push notifications are not supported here": "ഇവിടെ പുഷ് അറിയിപ്പുകൾ ലഭ്യമല്ല",
  "Use a supported browser on a secure connection. On iPhone or iPad, install the app from Safari before enabling notifications.":
    "സുരക്ഷിത കണക്ഷനിൽ പിന്തുണയുള്ള ബ്രൗസർ ഉപയോഗിക്കുക. iPhone അല്ലെങ്കിൽ iPad-ൽ അറിയിപ്പുകൾ പ്രവർത്തനക്ഷമമാക്കുന്നതിന് മുമ്പ് Safari-യിൽ നിന്ന് ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക.",
  "Checking notification availability…": "അറിയിപ്പ് ലഭ്യത പരിശോധിക്കുന്നു…",
  "Push delivery is not configured yet": "പുഷ് അറിയിപ്പ് സംവിധാനം ഇതുവരെ ക്രമീകരിച്ചിട്ടില്ല",
  "The website and installation work without this setup. A project administrator must configure server-side VAPID notification keys before devices can subscribe.":
    "ഈ ക്രമീകരണമില്ലാതെയും വെബ്സൈറ്റും ഇൻസ്റ്റാളേഷനും പ്രവർത്തിക്കും. ഉപകരണങ്ങൾ സബ്സ്ക്രൈബ് ചെയ്യുന്നതിന് മുമ്പ് പ്രോജക്റ്റ് അഡ്മിനിസ്ട്രേറ്റർ സർവർ VAPID കീകൾ ക്രമീകരിക്കണം.",
  "Required server-side Replit Secrets": "ആവശ്യമായ സർവർ-സൈഡ് Replit Secrets",
  "Checking this device…": "ഈ ഉപകരണം പരിശോധിക്കുന്നു…",
  "A different device is subscribed. Open this page on that device to turn its notifications off.":
    "മറ്റൊരു ഉപകരണം സബ്സ്ക്രൈബ് ചെയ്തിട്ടുണ്ട്. അവിടെ നിന്ന് അറിയിപ്പുകൾ നിർത്തുക.",
  "Enable notifications on this device": "ഈ ഉപകരണത്തിൽ അറിയിപ്പുകൾ പ്രവർത്തനക്ഷമമാക്കുക",
  "Reopen the app while online, then try enabling notifications again.":
    "ഇന്റർനെറ്റ് ലഭ്യമായിരിക്കുമ്പോൾ ആപ്പ് വീണ്ടും തുറന്ന് അറിയിപ്പുകൾ പ്രവർത്തനക്ഷമമാക്കുക.",
  "Requesting your current location…": "നിങ്ങളുടെ നിലവിലെ സ്ഥലം ആവശ്യപ്പെടുന്നു…",
  "Location is unavailable in this browser. Tap the map or drag the pin.":
    "ഈ ബ്രൗസറിൽ സ്ഥലം ലഭ്യമല്ല. മാപ്പിൽ അമർത്തുകയോ പിൻ വലിക്കുകയോ ചെയ്യുക.",
  "Your location is outside India. Tap the map or drag the pin to choose a location.":
    "നിങ്ങളുടെ സ്ഥലം ഇന്ത്യയ്ക്ക് പുറത്താണ്. സ്ഥലം തിരഞ്ഞെടുക്കാൻ മാപ്പിൽ അമർത്തുകയോ പിൻ വലിക്കുകയോ ചെയ്യുക.",
  "Pin set to your current location.": "നിങ്ങളുടെ നിലവിലെ സ്ഥലത്ത് പിൻ ചേർത്തു.",
  "Location access was denied. Tap the map or drag the pin to choose a location.":
    "സ്ഥലാനുമതി നിരസിച്ചു. സ്ഥലം തിരഞ്ഞെടുക്കാൻ മാപ്പിൽ അമർത്തുകയോ പിൻ വലിക്കുകയോ ചെയ്യുക.",
  "Could not find your location. Tap the map or drag the pin to choose a location.":
    "നിങ്ങളുടെ സ്ഥലം കണ്ടെത്താനായില്ല. മാപ്പിൽ അമർത്തുകയോ പിൻ വലിക്കുകയോ ചെയ്യുക.",
  "Pinpoint the barrier location": "തടസ്സത്തിന്റെ സ്ഥലം കൃത്യമായി അടയാളപ്പെടുത്തുക",
  "Tap the map or drag the pin to the exact entrance, path, or sidewalk.":
    "കൃത്യമായ കവാടം, വഴി, അല്ലെങ്കിൽ ഫുട്പാത്ത് തിരഞ്ഞെടുക്കാൻ മാപ്പിൽ അമർത്തുകയോ പിൻ വലിക്കുകയോ ചെയ്യുക.",
  "Choose an exact location on OpenStreetMap": "OpenStreetMap-ൽ കൃത്യമായ സ്ഥലം തിരഞ്ഞെടുക്കുക",
  Cancel: "റദ്ദാക്കുക",
  "Use this pin": "ഈ പിൻ ഉപയോഗിക്കുക",
  "Notifications are enabled for this device.": "ഈ ഉപകരണത്തിൽ അറിയിപ്പുകൾ പ്രവർത്തനക്ഷമമാണ്.",
  "Sending…": "അയയ്ക്കുന്നു…",
  "Send a test notification": "പരീക്ഷണ അറിയിപ്പ് അയയ്ക്കുക",
  "Updating…": "പുതുക്കുന്നു…",
  "Turn off notifications": "അറിയിപ്പുകൾ നിർത്തുക",
  "Notifications are off. Your browser will ask for permission only after you choose to enable them.":
    "അറിയിപ്പുകൾ ഓഫാണ്. നിങ്ങൾ പ്രവർത്തനക്ഷമമാക്കാൻ തിരഞ്ഞെടുക്കുമ്പോൾ മാത്രമേ ബ്രൗസർ അനുമതി ചോദിക്കൂ.",
  "Enable notifications": "അറിയിപ്പുകൾ പ്രവർത്തനക്ഷമമാക്കുക",
  "Enabling…": "പ്രവർത്തനക്ഷമമാക്കുന്നു…",
  "Notifications are blocked": "അറിയിപ്പുകൾ തടഞ്ഞിരിക്കുന്നു",
  "Allow notifications in your browser settings, then try again.": "ബ്രൗസർ ക്രമീകരണങ്ങളിൽ അറിയിപ്പുകൾ അനുവദിച്ച് വീണ്ടും ശ്രമിക്കുക.",
  "Notification permission was not granted": "അറിയിപ്പ് അനുമതി ലഭിച്ചില്ല",
  "You can enable notifications later in your browser settings.": "പിന്നീട് ബ്രൗസർ ക്രമീകരണങ്ങളിൽ അറിയിപ്പുകൾ അനുവദിക്കാം.",
  "Notifications enabled": "അറിയിപ്പുകൾ പ്രവർത്തനക്ഷമമാക്കി",
  "This device is now subscribed to MoveOn notifications.": "ഈ ഉപകരണം MoveOn അറിയിപ്പുകൾക്കായി സബ്സ്ക്രൈബ് ചെയ്തു.",
  "Could not enable notifications": "അറിയിപ്പുകൾ പ്രവർത്തനക്ഷമമാക്കാനായില്ല",
  "Notifications disabled": "അറിയിപ്പുകൾ നിർത്തി",
  "This device will no longer receive push notifications.": "ഈ ഉപകരണത്തിന് ഇനി പുഷ് അറിയിപ്പുകൾ ലഭിക്കില്ല.",
  "Could not disable notifications": "അറിയിപ്പുകൾ നിർത്താനായില്ല",
  "Test notification sent": "പരീക്ഷണ അറിയിപ്പ് അയച്ചു",
  "No active device found": "സജീവ ഉപകരണം കണ്ടെത്തിയില്ല",
  "Check your device notifications.": "നിങ്ങളുടെ ഉപകരണത്തിലെ അറിയിപ്പുകൾ പരിശോധിക്കുക.",
  "Enable notifications on this device first.": "ആദ്യം ഈ ഉപകരണത്തിൽ അറിയിപ്പുകൾ പ്രവർത്തനക്ഷമമാക്കുക.",
  "Test notification failed": "പരീക്ഷണ അറിയിപ്പ് പരാജയപ്പെട്ടു",
  "Notifications": "അറിയിപ്പുകൾ",
  "Log in": "ലോഗിൻ",
  Join: "ചേരുക",
  "Toggle menu": "മെനു തുറക്കുക",
  "Primary mobile navigation": "പ്രധാന മൊബൈൽ നാവിഗേഷൻ",
  "Checking sign-in…": "പ്രവേശനം പരിശോധിക്കുന്നു…",
  "Sign in required": "ലോഗിൻ ആവശ്യമാണ്",
  "Sign in is required to submit reports and verify community reports.":
    "റിപ്പോർട്ടുകൾ സമർപ്പിക്കാനും സമൂഹ റിപ്പോർട്ടുകൾ പരിശോധിക്കാനും ലോഗിൻ ചെയ്യണം.",
  "Create an account": "അക്കൗണ്ട് സൃഷ്ടിക്കുക",
  Reporter: "റിപ്പോർട്ട് നൽകിയവർ",
  "Reporter name unavailable": "റിപ്പോർട്ട് നൽകിയയാളുടെ പേര് ലഭ്യമല്ല",
  "In Safari, tap Share, then choose “Add to Home Screen” and confirm.":
    "Safari-യിൽ Share അമർത്തി “Add to Home Screen” തിരഞ്ഞെടുക്കുക, തുടർന്ന് സ്ഥിരീകരിക്കുക.",
  "Use your browser menu and choose “Install app” or “Add to Home Screen”.":
    "ബ്രൗസർ മെനുവിൽ നിന്ന് “Install app” അല്ലെങ്കിൽ “Add to Home Screen” തിരഞ്ഞെടുക്കുക.",
  "Safari Share → Add to Home Screen": "Safari Share → Home Screen-ലേക്ക് ചേർക്കുക",
  "Loading page…": "പേജ് ലോഡ് ചെയ്യുന്നു…",
  "Welcome to MoveOn": "MoveOn-ലേക്ക് സ്വാഗതം",
  "Sign in to map and report accessibility": "പ്രവേശനക്ഷമത മാപ്പ് ചെയ്യാനും റിപ്പോർട്ട് ചെയ്യാനും പ്രവേശിക്കുക",
  "Join MoveOn": "MoveOn-ൽ ചേരുക",
  "Create an account to start contributing": "സംഭാവന ആരംഭിക്കാൻ അക്കൗണ്ട് സൃഷ്ടിക്കുക",
  "Email address": "ഇമെയിൽ വിലാസം",
  "Enter your email address": "ഇമെയിൽ വിലാസം നൽകുക",
  Continue: "തുടരുക",
  "Continue with {{provider}}": "{{provider}} ഉപയോഗിച്ച് തുടരുക",
  or: "അല്ലെങ്കിൽ",
  "Don’t have an account?": "അക്കൗണ്ട് ഇല്ലേ?",
  "Sign up": "സൈൻ അപ്പ്",
  "Already have an account?": "ഇതിനകം അക്കൗണ്ട് ഉണ്ടോ?",
  "Check your email": "ഇമെയിൽ പരിശോധിക്കുക",
  "Enter the verification code sent to your email.": "ഇമെയിലിൽ അയച്ച സ്ഥിരീകരണ കോഡ് നൽകുക.",
  "Verification code": "സ്ഥിരീകരണ കോഡ്",
  "Enter the code to continue.": "തുടരാൻ കോഡ് നൽകുക.",
  "Resend code": "കോഡ് വീണ്ടും അയയ്ക്കുക",
  "Build for Inclusion": "ഉൾക്കൊള്ളലിനായി നിർമ്മിക്കുക",
  "Filter places": "സ്ഥലങ്ങൾ ഫിൽട്ടർ ചെയ്യുക",
  "Report Accessibility Features": "പ്രവേശനക്ഷമതാ സൗകര്യങ്ങൾ റിപ്പോർട്ട് ചെയ്യുക",
  "Report an Accessibility Barrier": "പ്രവേശനക്ഷമതാ തടസ്സം റിപ്പോർട്ട് ചെയ്യുക",
  "Record what is accessible, partly accessible, or not accessible at this place.":
    "ഈ സ്ഥലത്ത് ലഭ്യമായതും ഭാഗികമായി ലഭ്യമായതും ലഭ്യമല്ലാത്തതുമായ സൗകര്യങ്ങൾ രേഖപ്പെടുത്തുക.",
  "Help document infrastructure issues so they can be addressed.":
    "പരിഹരിക്കാനായി അടിസ്ഥാനസൗകര്യ പ്രശ്നങ്ങൾ രേഖപ്പെടുത്തുക.",
  "Report type": "റിപ്പോർട്ട് തരം",
  Location: "സ്ഥലം",
  "Location unavailable": "സ്ഥലം ലഭ്യമല്ല",
  "This browser does not support GPS location.": "ഈ ബ്രൗസർ GPS സ്ഥലം പിന്തുണയ്ക്കുന്നില്ല.",
  "Outside the supported area": "പിന്തുണയ്ക്കുന്ന മേഖലയ്ക്ക് പുറത്താണ്",
  "MoveOn currently accepts locations in India.": "MoveOn ഇപ്പോൾ ഇന്ത്യയിലെ സ്ഥലങ്ങൾ മാത്രമാണ് സ്വീകരിക്കുന്നത്.",
  "Could not get your location": "നിങ്ങളുടെ സ്ഥലം ലഭിച്ചില്ല",
  "Allow location access in your browser, or use the map pin instead.":
    "ബ്രൗസറിൽ സ്ഥലാനുമതി അനുവദിക്കുക, അല്ലെങ്കിൽ മാപ്പ് പിൻ ഉപയോഗിക്കുക.",
  "Try again or use the map pin instead.": "വീണ്ടും ശ്രമിക്കുക, അല്ലെങ്കിൽ മാപ്പ് പിൻ ഉപയോഗിക്കുക.",
  "Choose a location in India": "ഇന്ത്യയിലെ ഒരു സ്ഥലം തിരഞ്ഞെടുക്കുക",
  "This reporting map is currently limited to India.": "ഈ റിപ്പോർട്ട് മാപ്പ് ഇപ്പോൾ ഇന്ത്യയിലേക്ക് പരിമിതപ്പെടുത്തിയിരിക്കുന്നു.",
  Checklist: "ചെക്ക്ലിസ്റ്റ്",
  Details: "വിവരങ്ങൾ",
  Photo: "ഫോട്ടോ",
  "Where is the barrier located?": "തടസ്സം എവിടെയാണ്?",
  "What would you like to report?": "എന്താണ് റിപ്പോർട്ട് ചെയ്യേണ്ടത്?",
  "Accessibility checklist": "പ്രവേശനക്ഷമതാ ചെക്ക്ലിസ്റ്റ്",
  "Who is affected & details": "ആരെയാണ് ബാധിക്കുന്നത്, വിശദാംശങ്ങൾ",
  "Evidence & Final Review": "തെളിവും അവസാന പരിശോധനയും",
  "Search for the place or address": "സ്ഥലമോ വിലാസമോ തിരയുക",
  "Use My Current Location": "എന്റെ ഇപ്പോഴത്തെ സ്ഥലം ഉപയോഗിക്കുക",
  "Pinpoint on Map": "മാപ്പിൽ സ്ഥലം അടയാളപ്പെടുത്തുക",
  "Searching OpenStreetMap": "OpenStreetMap-ൽ തിരയുന്നു",
  "Search OpenStreetMap": "OpenStreetMap-ൽ തിരയുക",
  "No matching places found": "അനുയോജ്യമായ സ്ഥലങ്ങൾ കണ്ടെത്തിയില്ല",
  "Use GPS or place a pin to report an unmarked location.":
    "അടയാളപ്പെടുത്താത്ത സ്ഥലം റിപ്പോർട്ട് ചെയ്യാൻ GPS ഉപയോഗിക്കുകയോ മാപ്പിൽ പിൻ ഇടുകയോ ചെയ്യുക.",
  "Search known places or type 4 characters to search OpenStreetMap.":
    "അറിയാവുന്ന സ്ഥലങ്ങൾ തിരയുക, അല്ലെങ്കിൽ OpenStreetMap-ൽ തിരയാൻ 4 അക്ഷരങ്ങൾ നൽകുക.",
  "No known places match yet. Search OpenStreetMap or use GPS or a map pin.":
    "അറിയാവുന്ന സ്ഥലങ്ങളൊന്നും പൊരുത്തപ്പെടുന്നില്ല. OpenStreetMap, GPS, അല്ലെങ്കിൽ മാപ്പ് പിൻ ഉപയോഗിക്കുക.",
  "Known places": "അറിയാവുന്ന സ്ഥലങ്ങൾ",
  "OpenStreetMap results": "OpenStreetMap ഫലങ്ങൾ",
  "Name this place": "ഈ സ്ഥലത്തിന് പേര് നൽകുക",
  "Looking up the nearby address…": "സമീപത്തെ വിലാസം കണ്ടെത്തുന്നു…",
  "Selected Location": "തിരഞ്ഞെടുത്ത സ്ഥലം",
  Change: "മാറ്റുക",
  "Report a barrier": "തടസ്സം റിപ്പോർട്ട് ചെയ്യുക",
  "Report accessibility features": "പ്രവേശനക്ഷമതാ സൗകര്യങ്ങൾ റിപ്പോർട്ട് ചെയ്യുക",
  "Category of Infrastructure": "അടിസ്ഥാനസൗകര്യ വിഭാഗം",
  "Entrance / Entrance Door": "പ്രവേശന കവാടം",
  "Pathways / Sidewalks": "നടപ്പാതകളും ഫുട്പാത്തുകളും",
  "Restrooms / Washrooms": "ശൗചാലയങ്ങൾ",
  Parking: "പാർക്കിംഗ്",
  "Public Transit Access": "പൊതുഗതാഗത പ്രവേശനം",
  "Signage / Wayfinding": "സൈൻബോർഡുകളും ദിശാസൂചനകളും",
  "Brief Title for the Barrier": "തടസ്സത്തിന്റെ ചുരുക്കപ്പേര്",
  "Share what you observed across five access areas. The place scores update only after community verification.":
    "അഞ്ച് പ്രവേശന മേഖലകളിൽ കണ്ട കാര്യങ്ങൾ പങ്കിടുക. സമൂഹം പരിശോധിച്ച ശേഷമേ സ്ഥലത്തിന്റെ സ്കോർ പുതുക്കൂ.",
  "Complete each checklist area and mark at least one check applicable.":
    "ഓരോ ചെക്ക്ലിസ്റ്റ് വിഭാഗവും പൂരിപ്പിച്ച് കുറഞ്ഞത് ഒരു ബാധകമായ പരിശോധന തിരഞ്ഞെടുക്കുക.",
  "Notes and evidence": "കുറിപ്പുകളും തെളിവുകളും",
  "Add details about what you checked and when.": "എന്താണ്, എപ്പോൾ പരിശോധിച്ചതെന്ന് രേഖപ്പെടുത്തുക.",
  "Who does this affect? (Select all that apply)": "ആരെയാണ് ഇത് ബാധിക്കുന്നത്? (ബാധകമായവയെല്ലാം തിരഞ്ഞെടുക്കുക)",
  "Wheelchair Users": "വീൽചെയർ ഉപയോഗിക്കുന്നവർ",
  "Mobility Impaired (Crutches/Canes)": "നടക്കാൻ സഹായോപകരണങ്ങൾ ഉപയോഗിക്കുന്നവർ",
  "Visually Impaired": "കാഴ്ചക്കുറവുള്ളവർ",
  Blind: "കാഴ്ചയില്ലാത്തവർ",
  "Deaf / Hard of Hearing": "ബധിരരും കേൾവിക്കുറവുള്ളവരും",
  Neurodivergent: "ന്യൂറോഡൈവേർജന്റ് വ്യക്തികൾ",
  Elderly: "പ്രായമായവർ",
  "Detailed Description": "വിശദമായ വിവരണം",
  "Photographic Evidence (Highly Recommended)": "ഫോട്ടോ തെളിവ് (ശുപാർശ ചെയ്യുന്നു)",
  "Photos help verifiers understand the exact issue and severity.":
    "പ്രശ്നവും അതിന്റെ ഗൗരവവും മനസ്സിലാക്കാൻ ഫോട്ടോകൾ സഹായിക്കും.",
  "Click to upload image": "ചിത്രം അപ്‌ലോഡ് ചെയ്യാൻ അമർത്തുക",
  "Report Summary": "റിപ്പോർട്ട് സംഗ്രഹം",
  "Report ID": "റിപ്പോർട്ട് ഐഡി",
  Category: "വിഭാഗം",
  Barrier: "തടസ്സം",
  "e.g. Central Station, Metro Mall...": "ഉദാ. സെൻട്രൽ സ്റ്റേഷൻ, മെട്രോ മാൾ...",
  'Enter a place name, e.g. "Central Station"': 'സ്ഥലത്തിന്റെ പേര് നൽകുക, ഉദാ. "സെൻട്രൽ സ്റ്റേഷൻ"',
  "e.g. No ramp at main entrance, Broken elevator...": "ഉദാ. പ്രധാന കവാടത്തിൽ റാംപ് ഇല്ല, ലിഫ്റ്റ് തകരാറിലാണ്...",
  "Provide specific details. E.g. 'The ramp is too steep (approx 30 degrees) and lacks handrails. Wheelchair users cannot use it independently.'":
    "വിശദമായി വിവരിക്കുക. ഉദാ. 'റാംപ് വളരെ കുത്തനെയുള്ളതാണ്, കൈപ്പിടിയില്ല. വീൽചെയർ ഉപയോഗിക്കുന്നവർക്ക് ഒറ്റയ്ക്ക് ഉപയോഗിക്കാനാവില്ല.'",
  "Verified reports update scores": "പരിശോധിച്ച റിപ്പോർട്ടുകൾ സ്കോർ പുതുക്കും",
  "Accessibility checklist · 5 areas": "പ്രവേശനക്ഷമതാ ചെക്ക്ലിസ്റ്റ് · 5 മേഖലകൾ",
  Back: "പിന്നോട്ട്",
  "Next Step": "അടുത്ത ഘട്ടം",
  "Submitting...": "സമർപ്പിക്കുന്നു...",
  "Submit Report": "റിപ്പോർട്ട് സമർപ്പിക്കുക",
  "Accessibility Report Submitted": "പ്രവേശനക്ഷമതാ റിപ്പോർട്ട് സമർപ്പിച്ചു",
  "Report Submitted Successfully": "റിപ്പോർട്ട് വിജയകരമായി സമർപ്പിച്ചു",
  "Thank you. Your checklist is awaiting community verification; place scores update after it is verified.":
    "നന്ദി. ചെക്ക്ലിസ്റ്റ് സമൂഹ പരിശോധന കാത്തിരിക്കുന്നു; പരിശോധിച്ച ശേഷം സ്ഥലത്തിന്റെ സ്കോർ പുതുക്കും.",
  "Thank you for contributing to MoveOn. Your report has been logged and is now in the community verification queue.":
    "MoveOn-ലേക്ക് സംഭാവന നൽകിയതിന് നന്ദി. നിങ്ങളുടെ റിപ്പോർട്ട് സമൂഹ പരിശോധനാ പട്ടികയിൽ ചേർത്തു.",
  "View Place": "സ്ഥലം കാണുക",
  "Return Home": "ഹോമിലേക്ക് മടങ്ങുക",
  Mobility: "ചലനശേഷി",
  "Visual access": "കാഴ്ചാ പ്രവേശനം",
  "Hearing access": "കേൾവി പ്രവേശനം",
  "Cognitive access": "മനസ്സിലാക്കൽ സൗകര്യം",
  "Communication access": "ആശയവിനിമയ സൗകര്യം",
  Partly: "ഭാഗികം",
  "Not accessible": "പ്രവേശനക്ഷമമല്ല",
  "Not applicable": "ബാധകമല്ല",
  "Answer each check from what you observed. Scores are calculated from verified reports; not-applicable answers are excluded.":
    "കണ്ട കാര്യങ്ങളുടെ അടിസ്ഥാനത്തിൽ ഓരോന്നിനും മറുപടി നൽകുക. പരിശോധിച്ച റിപ്പോർട്ടുകളിൽ നിന്നാണ് സ്കോർ കണക്കാക്കുന്നത്; ബാധകമല്ലാത്ത ഉത്തരങ്ങൾ ഒഴിവാക്കും.",
  "A step-free route reaches the main public areas.": "പടികളില്ലാത്ത വഴി പ്രധാന പൊതുഭാഗങ്ങളിലെത്തുന്നു.",
  "Entrances, ramps or lifts can be used independently.": "പ്രവേശന കവാടം, റാംപ്, ലിഫ്റ്റ് എന്നിവ സ്വതന്ത്രമായി ഉപയോഗിക്കാം.",
  "There is enough clear space to move through key areas.": "പ്രധാന ഭാഗങ്ങളിലൂടെ സഞ്ചരിക്കാൻ മതിയായ ഒഴിഞ്ഞ സ്ഥലം ഉണ്ട്.",
  "Signs are easy to read, with clear contrast and lettering.": "വ്യക്തമായ നിറവ്യത്യാസവും അക്ഷരങ്ങളുമുള്ള ബോർഡുകൾ വായിക്കാൻ എളുപ്പമാണ്.",
  "Tactile or Braille information is available where needed.": "ആവശ്യമായിടത്ത് സ്പർശനമോ ബ്രെയിൽ വിവരങ്ങളോ ലഭ്യമാണ്.",
  "Routes are easy to follow and kept free of obstacles.": "വഴികൾ പിന്തുടരാൻ എളുപ്പവും തടസ്സങ്ങളില്ലാത്തതുമാണ്.",
  "Important spoken information is also shown visually or in text.": "പ്രധാനമായ വാചിക വിവരങ്ങൾ ദൃശ്യമായോ എഴുത്തായോ ലഭ്യമാണ്.",
  "Visual alerts are available for announcements or emergencies.": "അറിയിപ്പുകൾക്കും അടിയന്തരാവസ്ഥകൾക്കും ദൃശ്യ മുന്നറിയിപ്പുകൾ ലഭ്യമാണ്.",
  "Staff can communicate without relying only on speech.": "സംസാരത്തിൽ മാത്രം ആശ്രയിക്കാതെ ജീവനക്കാർക്ക് ആശയവിനിമയം നടത്താം.",
  "Directions use clear, easy-to-understand language.": "ദിശാസൂചനകൾ വ്യക്തവും മനസ്സിലാക്കാൻ എളുപ്പവുമാണ്.",
  "The layout and signs make it easy to find the way.": "ക്രമീകരണവും ബോർഡുകളും വഴി കണ്ടെത്താൻ സഹായിക്കുന്നു.",
  "People can find help or a quieter space when needed.": "ആവശ്യമായപ്പോൾ സഹായമോ ശാന്തമായ ഇടമോ കണ്ടെത്താം.",
  "Staff can support different communication preferences.": "വ്യത്യസ്ത ആശയവിനിമയ രീതികൾക്ക് ജീവനക്കാർ പിന്തുണ നൽകുന്നു.",
  "Written or visual ways to ask for help are available.": "സഹായം ചോദിക്കാൻ എഴുത്തോ ദൃശ്യരീതികളോ ലഭ്യമാണ്.",
  "Key information is available in accessible formats.": "പ്രധാന വിവരങ്ങൾ പ്രവേശനക്ഷമമായ രൂപങ്ങളിൽ ലഭ്യമാണ്.",
  "Let’s Move On": "നമുക്ക് മുന്നോട്ട് പോകാം",
};

type LanguageContextValue = {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
  t: (english: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function getInitialLanguage(): AppLanguage {
  try {
    const saved = window.localStorage.getItem("namaku-language");
    if (saved === "ml" || saved === "en") return saved;
  } catch {
    // Storage can be unavailable in private browsing; use the Malayalam-first default.
  }
  return "ml";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(getInitialLanguage);

  const setLanguage = useCallback((nextLanguage: AppLanguage) => {
    setLanguageState(nextLanguage);
    try {
      window.localStorage.setItem("namaku-language", nextLanguage);
    } catch {
      // The setting still applies for this session when storage is unavailable.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: (english) => (language === "ml" ? translations[english] ?? english : english),
    }),
    [language, setLanguage],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage must be used inside LanguageProvider");
  return value;
}
